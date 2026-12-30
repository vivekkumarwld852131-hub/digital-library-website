import { supabase, catalogueSupabase } from './supabase'
import type { LibraryNotice, NoticeKind } from './library-preferences'
import { localDay, type StudyNotice, type StudyEvent, type StudyState } from './study-suite'

type Row = Record<string, unknown>
const stamp = (value: unknown, fallback: string) => {
  const date = new Date(typeof value === 'number' ? value : String(value || ''))
  return Number.isNaN(date.getTime()) ? fallback : date.toISOString()
}
export async function collectNotices(userId: string | null): Promise<LibraryNotice[]> {
  const now = new Date().toISOString()
  const result: LibraryNotice[] = []
  const studyKey = 'sce-study-suite-v1:' + (userId || 'guest')
  try {
    const study = JSON.parse(localStorage.getItem(studyKey) || '{}') as { notices?: StudyNotice[]; events?: StudyEvent[]; settings?: StudyState['settings'] }
    const notices = [...(study.notices || [])]
    const current = new Date(), day = localDay(current)
    const reminder = study.settings?.reminderTime
    if (study.settings?.reminders && reminder && current.getHours()*60 + current.getMinutes() >= Number(reminder.slice(0,2))*60 + Number(reminder.slice(3,5))) {
      const id = 'daily:' + day
      if (!notices.some(n => n.id === id)) notices.push({ id, text: 'Time to review your study plan.', at: current.getTime(), read: false })
    }
    for (const event of study.events || []) {
      const at = new Date(event.date + 'T' + event.time).getTime(), id = 'event:' + event.id
      if (at > current.getTime() && at-current.getTime() <= 600000 && !notices.some(n => n.id === id)) {
        notices.push({ id, text: 'Upcoming: ' + event.title, at: current.getTime(), read: false })
      }
    }
    for (const n of notices) result.push({
      id: 'study:' + n.id, kind: 'study', title: 'Study reminder', body: n.text,
      at: stamp(n.at, now), read: n.read, href: '#/study'
    })
  } catch { /* Ignore an unreadable local study record. */ }
  const client = supabase
  const query = async (table: string, filter: (q: ReturnType<NonNullable<typeof client>['from']>) => unknown) => {
    if (!client) return [] as Row[]
    try {
      const response = await filter(client.from(table)) as { data: Row[] | null; error: unknown }
      return response.error ? [] : response.data || []
    } catch { return [] }
  }
  const add = (rows: Row[], kind: NoticeKind, prefix: string, title: string, href: string) => {
    for (const row of rows) {
      if (!row.id) continue
      const status = String(row.status || '')
      result.push({ id: prefix + ':' + row.id + (status ? ':' + status : ''), kind, title,
        body: String(row.title || row.book_name || row.message || 'Your request has an update.') + (status ? ' · ' + status : ''),
        at: stamp(row.updated_at || row.created_at, now), read: false, href })
    }
  }
  if (catalogueSupabase) {
    try {
      const { data } = await catalogueSupabase.from('books').select('id,title,created_at,new_arrival,book_of_week')
        .eq('is_demo', false).or('new_arrival.eq.true,book_of_week.eq.true').limit(30)
      for (const b of data || []) {
        if (b.new_arrival) result.push({ id: 'arrival:' + b.id, kind: 'arrivals', title: 'New book arrival', body: b.title, at: stamp(b.created_at, now), read: false, href: '#/books/' + encodeURIComponent(b.id) })
        if (b.book_of_week) result.push({ id: 'week:' + b.id, kind: 'week', title: 'Book of the Week', body: b.title, at: stamp(b.created_at, now), read: false, href: '#/books/' + encodeURIComponent(b.id) })
      }
    } catch { /* Catalogue is not connected yet. */ }
  }
  const announcements = await query('announcements', q => q.select('*').eq('published', true).limit(30))
  add(announcements, 'announcements', 'announcement', 'Library announcement', '#/notifications')
  if (userId) {
    const sources = [
      ['book_requests', 'requests', 'Request update'],
      ['contact_messages', 'requests', 'Request update'],
      ['reservations', 'requests', 'Reservation update'],
      ['return_appointments', 'appointments', 'Appointment update'],
    ] as const
    for (const [table, kind, title] of sources) {
      const rows = await query(table, q => q.select('*').eq('user_id', userId).limit(50))
      add(rows, kind, table, title, '#/requests')
    }
  }
  return result
}
