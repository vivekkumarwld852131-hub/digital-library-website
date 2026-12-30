import { useEffect } from 'react'
import { Bell, Settings2 } from 'lucide-react'
import { useLibraryWorkspace } from '../lib/library-preferences'
import { collectNotices } from '../lib/library-notices'

export default function WorkspaceLinks() {
  const { workspace, save, userId, ready } = useLibraryWorkspace()
  const unread = workspace.notices.filter(n => !n.read && workspace.preferences.notifications[n.kind]).length
  useEffect(() => {
    const updateTheme = (event: Event) => {
      const theme = (event as CustomEvent<'light' | 'dark'>).detail
      void save({ ...workspace, preferences: { ...workspace.preferences, theme } })
    }
    if (!ready) return
    window.addEventListener('sce-theme-change', updateTheme)
    return () => window.removeEventListener('sce-theme-change', updateTheme)
  }, [ready, workspace, save])
  useEffect(() => {
    if (!ready) return
    let active = true
    const refresh = async () => {
      const incoming = await collectNotices(userId)
      if (!active) return
      const known = new Map(workspace.notices.map(n => [n.id, n]))
      for (const n of incoming) if (!known.has(n.id)) known.set(n.id, n)
      const notices = [...known.values()].sort((a,b) => b.at.localeCompare(a.at)).slice(0,100)
      if (JSON.stringify(notices) !== JSON.stringify(workspace.notices)) await save({ ...workspace, notices })
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 60000)
    window.addEventListener('focus', refresh)
    return () => { active = false; clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [ready, userId, workspace, save])
  return <>
    <a className="icon-button workspace-bell" href="#/notifications" aria-label={'Notifications' + (unread ? ', ' + unread + ' unread' : '')}><Bell size={19} />{unread > 0 && <b>{unread > 99 ? '99+' : unread}</b>}</a>
    <a className="icon-button workspace-gear" href="#/settings" aria-label="General settings"><Settings2 size={19} /></a>
  </>
}
