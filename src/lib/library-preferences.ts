import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'

export type Preferences = {
  theme: 'light' | 'dark'; name: string; language: 'en' | 'hi'; weekStarts: 'monday' | 'sunday';
  focus: number; breakMinutes: number; reducedMotion: boolean; largeText: boolean;
  email: boolean; notifications: Record<NoticeKind, boolean>
}
export const noticeKinds = ['arrivals', 'week', 'announcements', 'requests', 'appointments', 'study'] as const
export type NoticeKind = typeof noticeKinds[number]
export const kindLabels: Record<NoticeKind, string> = {
  arrivals: 'New arrivals', week: 'Book of the Week', announcements: 'Announcements',
  requests: 'Request updates', appointments: 'Appointments', study: 'Study reminders'
}
export const defaults: Preferences = {
  theme: 'light', name: '', language: 'en', weekStarts: 'monday', focus: 25, breakMinutes: 5,
  reducedMotion: false, largeText: false, email: false,
  notifications: { arrivals: true, week: true, announcements: true, requests: true, appointments: true, study: true }
}
export type LibraryNotice = { id: string; kind: NoticeKind; title: string; body: string; at: string; read: boolean; href?: string }
export type Review = { id: string; title: string; rating: number; body: string; status: 'Pending' | 'Published' | 'Rejected'; at: string }
type Workspace = { preferences: Preferences; notices: LibraryNotice[]; reviews: Review[] }
const key = (id: string | null) => 'sce-library-workspace-v1:' + (id || 'guest')
function read(id: string | null): Workspace {
  try {
    const data = JSON.parse(localStorage.getItem(key(id)) || '{}') as Partial<Workspace>
    return { preferences: { ...defaults, theme: localStorage.getItem('sce-theme') === 'dark' ? 'dark' : 'light',
      ...data.preferences, notifications: { ...defaults.notifications, ...data.preferences?.notifications } },
      notices: Array.isArray(data.notices) ? data.notices : [], reviews: Array.isArray(data.reviews) ? data.reviews : [] }
  } catch { return { preferences: defaults, notices: [], reviews: [] } }
}
export function applyPreferences(p: Preferences) {
  document.documentElement.dataset.theme = p.theme
  document.documentElement.dataset.motion = p.reducedMotion ? 'reduced' : 'normal'
  document.documentElement.dataset.text = p.largeText ? 'large' : 'normal'
  document.documentElement.lang = p.language
  localStorage.setItem('sce-theme', p.theme)
  window.dispatchEvent(new Event('sce-preferences-change'))
}
export function cachedPreferences(id: string | null = null) { return read(id).preferences }
function updateStudyDefaults(id: string | null, p: Preferences) {
  const studyKey = 'sce-study-suite-v1:' + (id || 'guest')
  try {
    const study = JSON.parse(localStorage.getItem(studyKey) || 'null')
    if (!study?.settings) return
    study.settings.focus = p.focus
    study.settings.shortBreak = p.breakMinutes
    study.updatedAt = Date.now()
    if (study.timer && !study.timer.running && !study.timer.baseMs && study.timer.mode === 'pomodoro') {
      study.timer.durationMs = (study.timer.phase === 'break' ? p.breakMinutes : p.focus) * 60000
    }
    localStorage.setItem(studyKey, JSON.stringify(study))
  } catch { /* An unreadable study record is left untouched. */ }
}
export function initializePreferences() {
  // The theme is shared with the library's existing theme switch.
  const p = cachedPreferences(localStorage.getItem('sce-workspace-user'))
  document.documentElement.dataset.motion = p.reducedMotion ? 'reduced' : 'normal'
  document.documentElement.dataset.text = p.largeText ? 'large' : 'normal'
  document.documentElement.lang = p.language
}
export function useLibraryWorkspace() {
  const [workspace, setWorkspace] = useState<Workspace>(() => read(null))
  const [userId, setUserId] = useState<string | null>(null)
  const [ready, setReady] = useState(!supabase)
  const [sync, setSync] = useState(supabase ? 'Checking session' : 'Guest · saved on this device')
  const idRef = useRef<string | null>(null)
  const loaded = useRef(false)
  const queue = useRef<Promise<void>>(Promise.resolve())
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let active = true
    let version = 0
    const load = async (user: { id: string; user_metadata: Record<string, unknown> } | null) => {
      const current = ++version
      loaded.current = false
      idRef.current = user?.id || null
      setUserId(idRef.current); setReady(false)
      if (idRef.current) localStorage.setItem('sce-workspace-user', idRef.current)
      else localStorage.removeItem('sce-workspace-user')
      const local = read(idRef.current)
      const remote = user?.user_metadata?.sce_library_workspace as Workspace | undefined
      const value = remote?.preferences ? { ...local, ...remote, preferences: {
        ...defaults, ...remote.preferences, notifications: { ...defaults.notifications, ...remote.preferences.notifications }
      } } : local
      if (!active || current !== version) return
      setWorkspace(value); applyPreferences(value.preferences)
      localStorage.setItem(key(idRef.current), JSON.stringify(value))
      loaded.current = true; setReady(true)
      setSync(user ? 'Signed in · cloud preferences' : 'Guest · saved on this device')
    }
    void client.auth.getSession().then(({ data }) => { if (active && version === 0) void load(data.session?.user || null) })
      .catch(() => { if (active) { loaded.current = true; setReady(true); setSync('Session unavailable · local only') } })
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (active && (!loaded.current || (session?.user.id || null) !== idRef.current)) void load(session?.user || null)
    })
    return () => { active = false; data.subscription.unsubscribe() }
  }, [])
  const save = useCallback(async (next: Workspace) => {
    const id = idRef.current
    const previous = read(id).preferences
    if (previous.focus !== next.preferences.focus || previous.breakMinutes !== next.preferences.breakMinutes) updateStudyDefaults(id, next.preferences)
    localStorage.setItem(key(id), JSON.stringify(next))
    window.dispatchEvent(new Event('sce-workspace-change'))
    setWorkspace(next); applyPreferences(next.preferences)
    if (!id || !supabase) return true
    const client = supabase
    setSync('Saving to cloud')
    let ok = true
    queue.current = queue.current.catch(() => {}).then(async () => {
      if (idRef.current !== id) { ok = false; return }
      const { error } = await client.auth.updateUser({ data: { sce_library_workspace: next } })
      ok = !error
      setSync(error ? 'Cloud save failed · saved on this device' : 'Signed in · cloud preferences')
    })
    await queue.current
    return ok
  }, [])
  return { workspace, save, userId, ready, sync }
}
