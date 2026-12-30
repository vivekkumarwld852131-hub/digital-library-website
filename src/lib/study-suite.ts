import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import { cachedPreferences } from './library-preferences'

export type TimerMode = 'pomodoro' | 'stopwatch' | 'countdown'
export type Timer = { id: string; mode: TimerMode; phase: 'focus' | 'break'; running: boolean; baseMs: number; startedAt: number | null; firstStartedAt: number | null; durationMs: number }
export type StudySession = { id: string; startedAt: number; endedAt: number; durationMs: number; kind: TimerMode }
export type StudyTask = { id: string; title: string; due: string; done: boolean; priority: 'Low' | 'Medium' | 'High' }
export type StudyEvent = { id: string; title: string; date: string; time: string; duration: number }
export type StudyNotice = { id: string; text: string; at: number; read: boolean }
export type StudyState = {
  version: 1; updatedAt: number; timer: Timer; sessions: StudySession[]; tasks: StudyTask[]; events: StudyEvent[];
  settings: { focus: number; shortBreak: number; countdown: number; dailyGoal: number; weeklyGoal: number; reminders: boolean; reminderTime: string; browserAlerts: boolean };
  notices: StudyNotice[]; delivered: string[]
}
export const uid = () => crypto.randomUUID()
export function newTimer(mode: TimerMode, settings: StudyState['settings'], phase: Timer['phase'] = 'focus'): Timer {
  return { id:uid(), mode, phase, running:false, baseMs:0, startedAt:null, firstStartedAt:null,
    durationMs:(mode === 'pomodoro' ? phase === 'focus' ? settings.focus : settings.shortBreak : settings.countdown)*60000 }
}
function empty(): StudyState {
  const preferences = cachedPreferences(localStorage.getItem('sce-workspace-user'))
  const settings = { focus:preferences.focus, shortBreak:preferences.breakMinutes, countdown:30, dailyGoal:120, weeklyGoal:600, reminders:false, reminderTime:'18:00', browserAlerts:false }
  return { version:1,updatedAt:0,settings,timer:newTimer('pomodoro',settings),sessions:[],tasks:[],events:[],notices:[],delivered:[] }
}
export function elapsed(timer: Timer, now: number) {
  return Math.max(0,timer.baseMs + (timer.running && timer.startedAt !== null ? now-timer.startedAt : 0))
}
export function localDay(value: number | Date = Date.now()) {
  const d = new Date(value)
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')
}
export function addDays(day: string, n: number) {
  const d = new Date(day+'T12:00:00'); d.setDate(d.getDate()+n); return localDay(d)
}
export function weekStart(day: string) {
  const d = new Date(day+'T12:00:00')
  const sunday = cachedPreferences(localStorage.getItem('sce-workspace-user')).weekStarts === 'sunday'
  return addDays(day,-(sunday ? d.getDay() : (d.getDay()+6)%7))
}
export function formatClock(ms: number, roundUp = true) {
  const seconds = Math.max(0,roundUp ? Math.ceil(ms/1000) : Math.floor(ms/1000))
  const h = Math.floor(seconds/3600), m = Math.floor(seconds%3600/60), s = seconds%60
  return (h ? String(h).padStart(2,'0')+':' : '')+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')
}
function read(key: string): StudyState {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || 'null') as StudyState | null
    return stored?.version === 1 && stored.timer && stored.settings && Array.isArray(stored.sessions) ? stored : empty()
  } catch { return empty() }
}
const storageKey = (id: string | null) => 'sce-study-suite-v1:'+(id || 'guest')

// Cloud storage uses the existing Supabase session. The project must provide the
// study_sessions and user_preferences tables described in the README.
async function pullCloud(id: string): Promise<Partial<StudyState> | null> {
  if (!supabase) return null
  const [{ data:pref, error:prefError },{ data:sessions, error:sessionError }] = await Promise.all([
    supabase.from('user_preferences').select('value').eq('user_id',id).eq('preference_key','productivity_suite').maybeSingle(),
    supabase.from('study_sessions').select('id,started_at,ended_at,duration_ms,kind').eq('user_id',id)
  ])
  if (prefError || sessionError) throw new Error(prefError?.message || sessionError?.message || 'Cloud sync unavailable')
  const value = pref?.value as Partial<StudyState> | undefined
  return { ...value, sessions:(sessions || []).map(r => ({ id:r.id,startedAt:new Date(r.started_at).getTime(),endedAt:new Date(r.ended_at).getTime(),durationMs:Number(r.duration_ms),kind:r.kind as TimerMode })) }
}
async function pushCloud(id: string, state: StudyState) {
  if (!supabase) return
  const { sessions, ...value } = state
  const writes = [
    supabase.from('user_preferences').upsert({ user_id:id,preference_key:'productivity_suite',value },{ onConflict:'user_id,preference_key' })
  ]
  if (sessions.length) writes.push(supabase.from('study_sessions').upsert(sessions.map(s => ({
    id:s.id,user_id:id,started_at:new Date(s.startedAt).toISOString(),ended_at:new Date(s.endedAt).toISOString(),duration_ms:Math.round(s.durationMs),kind:s.kind
  })),{ onConflict:'id' }))
  const results = await Promise.all(writes)
  const error = results.find(r => r.error)?.error
  if (error) throw new Error(error.message)
}
export function useStudySuite(tickMs = 250) {
  const [userId, setUserId] = useState<string | null>(null)
  const [ready, setReady] = useState(!supabase)
  const [sync, setSync] = useState(supabase ? 'Checking session' : 'Local only')
  const [state, setState] = useState<StudyState>(() => read(storageKey(null)))
  const [now, setNow] = useState(Date.now)
  const stateRef = useRef(state)
  const activeId = useRef<string | null>(null)
  const cloudReady = useRef(false)
  const generation = useRef(0)
  const saveQueue = useRef<Promise<void>>(Promise.resolve())
  stateRef.current = state
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    let alive = true
    const switchUser = async (id: string | null) => {
      const token = ++generation.current
      activeId.current = id; cloudReady.current = false; setReady(false); setUserId(id)
      const local = read(storageKey(id))
      const preferences = cachedPreferences(id)
      local.settings = { ...local.settings,focus:preferences.focus,shortBreak:preferences.breakMinutes }
      if (!local.timer.running && !local.timer.baseMs && local.timer.mode === 'pomodoro') {
        local.timer.durationMs = (local.timer.phase === 'break' ? preferences.breakMinutes : preferences.focus)*60000
      }
      setState(local)
      if (!id) { setSync('Local only'); setReady(true); return }
      setSync('Loading cloud records')
      try {
        const remote = await pullCloud(id)
        if (!alive || token !== generation.current) return
        if (remote?.version === 1) {
          const newer = (remote.updatedAt || 0) > local.updatedAt ? { ...local,...remote } as StudyState : local
          const merged = new Map([...local.sessions,...(remote.sessions || [])].map(s => [s.id,s]))
          setState({ ...newer,sessions:[...merged.values()] })
        } else if (remote?.sessions?.length) {
          setState({ ...local,sessions:[...new Map([...local.sessions,...remote.sessions].map(s => [s.id,s])).values()] })
        }
        cloudReady.current = true; setSync('Cloud connected'); setReady(true)
      } catch {
        if (!alive || token !== generation.current) return
        setSync('Cloud unavailable · local changes only'); setReady(true)
        // Do not overwrite a cloud workspace after a failed load.
        cloudReady.current = false
      }
    }
    void client.auth.getSession().then(({ data }) => { if (alive && generation.current === 0) void switchUser(data.session?.user.id || null) }).catch(() => { if (alive) { setSync('Local only'); setReady(true) } })
    const { data } = client.auth.onAuthStateChange((_event, session) => {
      if (alive && (generation.current === 0 || activeId.current !== (session?.user.id || null))) void switchUser(session?.user.id || null)
    })
    return () => { alive = false; data.subscription.unsubscribe() }
  }, [])
  useEffect(() => {
    if (!ready) return
    localStorage.setItem(storageKey(userId),JSON.stringify(state))
    if (!userId || activeId.current !== userId || !cloudReady.current) return
    const timer = window.setTimeout(() => {
      saveQueue.current = saveQueue.current.catch(() => {}).then(async () => {
        if (activeId.current !== userId || !cloudReady.current) return
        try { await pushCloud(userId,state); setSync('Cloud connected') }
        catch { setSync('Cloud sync failed · saved locally') }
      })
    },800)
    return () => window.clearTimeout(timer)
  }, [state,ready,userId])
  const change = useCallback((fn: (s: StudyState) => StudyState) => {
    setState(current => ({ ...fn(current),updatedAt:Date.now() }))
  }, [])
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const interval = window.setInterval(tick,tickMs)
    document.addEventListener('visibilitychange',tick)
    window.addEventListener('focus',tick)
    return () => { clearInterval(interval); document.removeEventListener('visibilitychange',tick); window.removeEventListener('focus',tick) }
  }, [tickMs])
  useEffect(() => {
    if (!ready) return
    const timer = state.timer
    if (!timer.running || timer.mode === 'stopwatch' || elapsed(timer,now) < timer.durationMs) return
    change(s => {
      const t = s.timer
      if (!t.running || t.id !== timer.id) return s
      const end = (t.startedAt || now) + Math.max(0,t.durationMs-t.baseMs)
      const sessions = t.phase === 'focus' && !s.sessions.some(x => x.id === t.id)
        ? [...s.sessions,{ id:t.id,startedAt:t.firstStartedAt || end-t.durationMs,endedAt:end,durationMs:t.durationMs,kind:t.mode }]
        : s.sessions
      const nextPhase = t.mode === 'pomodoro' && t.phase === 'focus' ? 'break' : 'focus'
      return { ...s,sessions,timer:newTimer(t.mode,s.settings,nextPhase),
        notices:[{ id:uid(),text:t.phase === 'break' ? 'Break finished. Ready for focus.' : 'Study timer finished.',at:end,read:false },...s.notices].slice(0,100) }
    })
  }, [now,state.timer,ready,change])
  useEffect(() => {
    if (!ready) return
    const day = localDay(now), s = stateRef.current
    const due: { id: string; text: string }[] = []
    if (s.settings.reminders && new Date(now).getHours()*60+new Date(now).getMinutes() >=
      Number(s.settings.reminderTime.slice(0,2))*60+Number(s.settings.reminderTime.slice(3,5))) {
      due.push({ id:'daily:'+day,text:'Time to review your study plan.' })
    }
    for (const event of s.events) {
      const at = new Date(event.date+'T'+event.time).getTime()
      if (at > now && at-now <= 600000) due.push({ id:'event:'+event.id,text:'Upcoming: '+event.title })
    }
    const fresh = due.filter(n => !s.delivered.includes(n.id))
    if (!fresh.length) return
    change(current => {
      const unique = fresh.filter(n => !current.delivered.includes(n.id))
      return { ...current,delivered:[...current.delivered,...unique.map(n => n.id)].slice(-500),
        notices:[...unique.map(n => ({ ...n,at:now,read:false })),...current.notices].slice(0,100) }
    })
    if (s.settings.browserAlerts && 'Notification' in window && Notification.permission === 'granted') {
      for (const n of fresh) {
        try { new Notification('SCE Study Suite',{ body:n.text }) } catch { /* In-app notice remains available. */ }
      }
    }
  }, [Math.floor(now/15000),ready,change])
  const start = () => change(s => s.timer.running ? s : ({ ...s,timer:{ ...s.timer,running:true,startedAt:Date.now(),firstStartedAt:s.timer.firstStartedAt || Date.now() } }))
  const pause = () => change(s => ({ ...s,timer:{ ...s.timer,baseMs:elapsed(s.timer,Date.now()),running:false,startedAt:null } }))
  const reset = () => change(s => ({ ...s,timer:newTimer(s.timer.mode,s.settings,s.timer.phase) }))
  const finish = () => change(s => {
    const t = s.timer, duration = elapsed(t,Date.now()), end = Date.now()
    const sessions = t.phase === 'focus' && duration >= 1000 && !s.sessions.some(x => x.id === t.id)
      ? [...s.sessions,{ id:t.id,startedAt:t.firstStartedAt || end-duration,endedAt:end,durationMs:t.mode === 'stopwatch' ? duration : Math.min(duration,t.durationMs),kind:t.mode }]
      : s.sessions
    return { ...s,sessions,timer:newTimer(t.mode,s.settings,t.mode === 'pomodoro' && t.phase === 'focus' ? 'break' : 'focus') }
  })
  const mode = (m: TimerMode) => change(s => {
    if (s.timer.mode === m) return s
    const t = s.timer, duration = elapsed(t,Date.now()), end = Date.now()
    const sessions = t.phase === 'focus' && duration >= 1000 && !s.sessions.some(x => x.id === t.id)
      ? [...s.sessions,{ id:t.id,startedAt:t.firstStartedAt || end-duration,endedAt:end,durationMs:t.mode === 'stopwatch' ? duration : Math.min(duration,t.durationMs),kind:t.mode }]
      : s.sessions
    return { ...s,sessions,timer:newTimer(m,s.settings) }
  })
  return { state,change,now,userId,sync,start,pause,reset,finish,mode }
}

