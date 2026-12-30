import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Activity, ArrowLeft, Bell, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Flag, History, LayoutDashboard, ListTodo, Pause, Play, Plus, RotateCcw, Settings2, Square, Target, Timer as TimerIcon, Trash2 } from 'lucide-react'
import { addDays, elapsed, formatClock, localDay, newTimer, uid, useStudySuite, weekStart, type StudyState, type TimerMode, type StudyEvent, type StudyTask } from '../lib/study-suite'
import './study-suite.css'
import { cachedPreferences } from '../lib/library-preferences'

const sections = [
  ['Dashboard',LayoutDashboard],['Planner',ListTodo],['Calendar',CalendarDays],['History',History],['Goals',Target],['Settings',Settings2]
] as const
type Section = typeof sections[number][0]
const minutes = (ms: number) => ms / 60000
const hoursText = (ms: number) => (ms/3600000).toFixed(1)+'h'
const readableDay = (day: string, options: Intl.DateTimeFormatOptions = { month:'short',day:'numeric' }) => new Date(day+'T12:00:00').toLocaleDateString(undefined,options)
const sessionDay = (ended: number) => localDay(ended)
function monthShift(day: string, n: number) {
  const d = new Date(day+'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth()+n); return localDay(d)
}
function Header({ sync, noticeCount, onNotices }: { sync: string; noticeCount: number; onNotices: () => void }) {
  return <div className="nav-wrap suite-nav"><header className="nav container">
    <a className="brand" href="#discover"><img src="/assets/sce-seal.png" alt="" /><span><strong>SCE Digital Library</strong><small>Supaul College of Engineering</small></span></a>
    <div className="suite-header-actions"><span className="sync-label"><i />{sync}</span><button className="suite-bell" onClick={onNotices} aria-label={'Study notifications, '+noticeCount+' unread'}><Bell size={19} />{noticeCount > 0 && <b>{noticeCount}</b>}</button></div>
  </header></div>
}
function Card({ title, icon: Icon, children, className = '' }: { title: string; icon: typeof Activity; children: React.ReactNode; className?: string }) {
  return <section className={'suite-card '+className}><div className="suite-card-heading"><span><Icon size={19} /></span><h2>{title}</h2></div>{children}</section>
}
function Chart({ state }: { state: StudyState }) {
  const [offset, setOffset] = useState(0)
  const reduced = useReducedMotion()
  const start = addDays(weekStart(localDay()),offset*7)
  const days = Array.from({length:7},(_,i) => addDays(start,i))
  const values = days.map(d => state.sessions.filter(s => sessionDay(s.endedAt) === d).reduce((n,s) => n+s.durationMs,0))
  const max = Math.max(3600000,...values)
  return <Card title="Study activity" icon={Activity} className="activity-card">
    <div className="chart-controls"><span>{readableDay(start)} – {readableDay(addDays(start,6))}</span><div>
      <button aria-label="Previous week" onClick={() => setOffset(offset-1)}><ChevronLeft size={17} /></button>
      <button aria-label="Next week" disabled={offset >= 0} onClick={() => setOffset(offset+1)}><ChevronRight size={17} /></button></div></div>
    <div className="bar-chart" role="img" aria-label={days.map((d,i) => readableDay(d)+': '+Math.round(minutes(values[i]))+' minutes').join(', ')}>
      {days.map((d,i) => <div className="bar-column" key={d}><div className="bar-track">
        <motion.div className={'chart-bar '+(d === localDay() ? 'today' : '')} initial={false} animate={{ height:Math.max(values[i] ? 3 : 1,values[i]/max*100)+'%' }} transition={{ duration:reduced ? 0 : .4 }} />
      </div><span>{readableDay(d,{ weekday:'short' })}</span></div>)}
    </div>
    <p className="chart-foot">Study time is grouped by the day each session ends.</p>
  </Card>
}
function TimerPanel({ suite }: { suite: ReturnType<typeof useStudySuite> }) {
  const { state,now,start,pause,reset,finish,mode } = suite
  const t = state.timer
  const spent = elapsed(t,now)
  const remaining = t.mode === 'stopwatch' ? spent : Math.max(0,t.durationMs-spent)
  const progress = t.mode === 'stopwatch' ? 0 : Math.min(1,spent/t.durationMs)
  const [settings, setSettings] = useState(false)
  const [focus, setFocus] = useState(state.settings.focus)
  const [rest, setRest] = useState(state.settings.shortBreak)
  const [countdown, setCountdown] = useState(state.settings.countdown)
  const save = (e: FormEvent) => {
    e.preventDefault()
    suite.change(s => {
      const settings = { ...s.settings,focus,shortBreak:rest,countdown }
      return { ...s,settings,timer:!s.timer.running && s.timer.baseMs === 0 ? newTimer(s.timer.mode,settings,s.timer.phase) : s.timer }
    })
    setSettings(false)
  }
  return <section className="focus-panel">
    <div className="focus-top"><div><div className="kicker"><span /> FOCUS STATION</div><h2>Study timer</h2></div>
      <button className="focus-settings" aria-label="Timer settings" aria-expanded={settings} onClick={() => { if (!settings) { setFocus(state.settings.focus); setRest(state.settings.shortBreak); setCountdown(state.settings.countdown) } setSettings(!settings) }}><Settings2 size={19} /></button></div>
    <div className="timer-modes">{(['pomodoro','stopwatch','countdown'] as TimerMode[]).map(m => <button key={m} aria-pressed={t.mode === m} className={t.mode === m ? 'active' : ''} onClick={() => mode(m)}>{m[0].toUpperCase()+m.slice(1)}</button>)}</div>
    <div className="timer-dial" style={{ background:'conic-gradient(#e7c587 '+progress*360+'deg, #ffffff26 0deg)' }}>
      <div className="timer-dial-inner"><span>{t.mode === 'stopwatch' ? 'Elapsed time' : t.phase === 'break' ? 'Break time' : 'Focus time'}</span>
        <strong role="timer" aria-label={formatClock(remaining,t.mode !== 'stopwatch')}>{formatClock(remaining,t.mode !== 'stopwatch')}</strong><small>{t.running ? 'Running' : spent > 0 ? 'Paused' : 'Ready'}</small></div>
    </div>
    <div className="timer-actions">
      <button className="timer-secondary" aria-label="Reset timer" onClick={reset}><RotateCcw size={19} /></button>
      <button className="timer-start" onClick={t.running ? pause : start}>{t.running ? <Pause size={18} /> : <Play size={18} />}{t.running ? 'Pause' : spent ? 'Resume' : 'Start'}</button>
      <button className="timer-secondary" aria-label="Finish and save session" title="Finish and save session" onClick={finish}><Square size={17} /></button>
    </div>
    {settings && <form className="timer-settings" onSubmit={save}>
      <label>Focus minutes<input type="number" required min={1} max={180} value={focus} onChange={e => setFocus(Number(e.target.value))} /></label>
      <label>Break minutes<input type="number" required min={1} max={60} value={rest} onChange={e => setRest(Number(e.target.value))} /></label>
      <label>Countdown minutes<input type="number" required min={1} max={1440} value={countdown} onChange={e => setCountdown(Number(e.target.value))} /></label>
      <button type="submit">Save durations</button><small>Active timers retain their current duration until reset.</small>
    </form>}
  </section>
}
function Planner({ suite }: { suite: ReturnType<typeof useStudySuite> }) {
  const [title, setTitle] = useState('')
  const [due, setDue] = useState(localDay())
  const [priority, setPriority] = useState<StudyTask['priority']>('Medium')
  const [filter, setFilter] = useState('All')
  const [editing, setEditing] = useState<string | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    suite.change(s => ({ ...s,tasks:editing
      ? s.tasks.map(t => t.id === editing ? { ...t,title:title.trim(),due,priority } : t)
      : [...s.tasks,{ id:uid(),title:title.trim(),due,priority,done:false }] }))
    setTitle(''); setEditing(null)
  }
  const tasks = suite.state.tasks.filter(t => filter === 'All' || (filter === 'Open' ? !t.done : t.done)).sort((a,b) => Number(a.done)-Number(b.done) || a.due.localeCompare(b.due))
  return <div className="suite-stack"><Card title={editing ? 'Edit task' : 'Add a task'} icon={Plus}><form className="suite-form" onSubmit={submit}>
    <label>Task<input required maxLength={150} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Review linear algebra" /></label>
    <div className="suite-form-row"><label>Due date<input type="date" required value={due} onChange={e => setDue(e.target.value)} /></label>
      <label>Priority<select value={priority} onChange={e => setPriority(e.target.value as StudyTask['priority'])}>{['Low','Medium','High'].map(p => <option key={p}>{p}</option>)}</select></label></div>
    <div className="suite-inline"><button className="suite-primary" type="submit"><Plus size={16} /> {editing ? 'Save task' : 'Add task'}</button>
      {editing && <button type="button" className="suite-text" onClick={() => { setEditing(null); setTitle('') }}>Cancel</button>}</div>
  </form></Card>
  <Card title="Study tasks" icon={ListTodo}><div className="suite-tabs">{['All','Open','Completed'].map(f => <button key={f} className={f === filter ? 'active' : ''} onClick={() => setFilter(f)}>{f}</button>)}</div>
    {tasks.length ? tasks.map(t => <div className="suite-list-line" key={t.id}><label className={t.done ? 'task-done' : ''}><input type="checkbox" checked={t.done} onChange={e => suite.change(s => ({ ...s,tasks:s.tasks.map(x => x.id === t.id ? { ...x,done:e.target.checked } : x) }))} /><span><strong>{t.title}</strong><small>{readableDay(t.due)} · {t.priority} priority</small></span></label>
      <div className="suite-inline"><button className="suite-text" onClick={() => { setEditing(t.id); setTitle(t.title); setDue(t.due); setPriority(t.priority) }}>Edit</button>
      <button className="suite-icon" aria-label={'Delete task '+t.title} onClick={() => { suite.change(s => ({ ...s,tasks:s.tasks.filter(x => x.id !== t.id) })); if (editing === t.id) { setEditing(null); setTitle('') } }}><Trash2 size={16} /></button></div></div>) : <p className="suite-empty">No tasks in this view.</p>}
  </Card></div>
}
function Calendar({ suite }: { suite: ReturnType<typeof useStudySuite> }) {
  const [view, setView] = useState<'Month' | 'Week'>('Month')
  const [selected, setSelected] = useState(localDay())
  const [anchor, setAnchor] = useState(localDay())
  const [adding, setAdding] = useState(false)
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(selected)
  const [time, setTime] = useState('09:00')
  const [duration, setDuration] = useState(60)
  const [editing, setEditing] = useState<string | null>(null)
  const first = view === 'Month' ? weekStart(monthShift(anchor,0)) : weekStart(anchor)
  const days = Array.from({length:view === 'Month' ? 42 : 7},(_,i) => addDays(first,i))
  const navigate = (n: number) => {
    const next = view === 'Month' ? monthShift(anchor,n) : addDays(anchor,n*7)
    setAnchor(next); setSelected(next)
  }
  const openEvent = (event?: StudyEvent) => {
    setEditing(event?.id || null); setTitle(event?.title || ''); setDate(event?.date || selected)
    setTime(event?.time || '09:00'); setDuration(event?.duration || 60); setAdding(true)
  }
  const save = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    const event = { id:editing || uid(),title:title.trim(),date,time,duration }
    suite.change(s => ({ ...s,events:editing ? s.events.map(x => x.id === editing ? event : x) : [...s.events,event] }))
    setSelected(date); setAnchor(date); setAdding(false)
  }
  const events = suite.state.events.filter(e => view === 'Week' ? days.includes(e.date) : e.date === selected).sort((a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
  return <div className="suite-stack"><Card title="Academic calendar" icon={CalendarDays}>
    <div className="calendar-toolbar"><div className="suite-tabs">{(['Month','Week'] as const).map(v => <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>{v}</button>)}</div>
      <div className="calendar-nav"><button aria-label="Previous period" onClick={() => navigate(-1)}><ChevronLeft size={17} /></button><strong>{readableDay(anchor,{ month:'long',year:'numeric' })}</strong><button aria-label="Next period" onClick={() => navigate(1)}><ChevronRight size={17} /></button></div>
      <button className="suite-primary" onClick={() => openEvent()}><Plus size={16} /> Event</button></div>
    <div className={'calendar-grid '+(view === 'Week' ? 'week-view' : '')}>
      {(cachedPreferences(localStorage.getItem('sce-workspace-user')).weekStarts === 'sunday' ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] : ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']).map(d => <div className="calendar-day-name" key={d}>{d}</div>)}
      {days.map(d => <button key={d} className={'calendar-cell '+(d.slice(0,7) !== anchor.slice(0,7) && view === 'Month' ? 'outside ' : '')+(d === selected ? 'selected ' : '')+(d === localDay() ? 'current' : '')}
        onClick={() => setSelected(d)} aria-label={readableDay(d,{ weekday:'long',month:'long',day:'numeric' })}>
        <strong>{Number(d.slice(-2))}</strong>{suite.state.events.filter(e => e.date === d).slice(0,view === 'Month' ? 2 : undefined).map(e => <small key={e.id}>{e.title}</small>)}
      </button>)}
    </div>
  </Card>
  <Card title={view === 'Week' ? 'Weekly agenda' : readableDay(selected,{ weekday:'long',month:'long',day:'numeric' })} icon={Clock3}>
    {events.length ? events.map(e => <div className="suite-list-line" key={e.id}><span><strong>{e.title}</strong><small>{view === 'Week' ? readableDay(e.date)+' · ' : ''}{e.time} · {e.duration} min</small></span>
      <div className="suite-inline"><button className="suite-text" onClick={() => openEvent(e)}>Edit</button><button className="suite-icon" aria-label={'Delete event '+e.title} onClick={() => suite.change(s => ({ ...s,events:s.events.filter(x => x.id !== e.id) }))}><Trash2 size={16} /></button></div></div>) : <p className="suite-empty">No events scheduled.</p>}
  </Card>
  {adding && <Card title={editing ? 'Edit event' : 'Create event'} icon={CalendarDays}><form className="suite-form" onSubmit={save}>
    <label>Event title<input required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} /></label>
    <div className="suite-form-row"><label>Date<input required type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
    <label>Time<input required type="time" value={time} onChange={e => setTime(e.target.value)} /></label>
    <label>Minutes<input required type="number" min={1} max={1440} value={duration} onChange={e => setDuration(Number(e.target.value))} /></label></div>
    <div className="suite-inline"><button className="suite-primary" type="submit">Save event</button><button type="button" className="suite-text" onClick={() => setAdding(false)}>Cancel</button></div>
  </form></Card>}</div>
}
function Goals({ suite, settingsOnly = false }: { suite: ReturnType<typeof useStudySuite>; settingsOnly?: boolean }) {
  const [settings, setSettings] = useState(suite.state.settings)
  const [message, setMessage] = useState('')
  useEffect(() => { setSettings(suite.state.settings) }, [suite.state.settings])
  const save = (e: FormEvent) => {
    e.preventDefault()
    suite.change(s => ({ ...s,settings,timer:!s.timer.running && !s.timer.baseMs ? newTimer(s.timer.mode,settings,s.timer.phase) : s.timer }))
    setMessage('Preferences saved.')
  }
  const alerts = async () => {
    if (!('Notification' in window)) { setMessage('Browser notifications are unavailable here. In-app reminders still work.'); return }
    const permission = await Notification.requestPermission()
    setSettings(s => ({ ...s,browserAlerts:permission === 'granted' }))
    setMessage(permission === 'granted' ? 'Browser alerts enabled. Save preferences to keep this setting.' : 'Browser alerts were not enabled.')
  }
  return <Card title={settingsOnly ? 'Reminder preferences' : 'Study goals'} icon={settingsOnly ? Bell : Flag}>
    <form className="suite-form" onSubmit={save}>
      {!settingsOnly && <div className="suite-form-row"><label>Daily goal (minutes)<input required type="number" min={1} max={1440} value={settings.dailyGoal} onChange={e => setSettings({ ...settings,dailyGoal:Number(e.target.value) })} /></label>
      <label>Weekly goal (minutes)<input required type="number" min={1} max={10080} value={settings.weeklyGoal} onChange={e => setSettings({ ...settings,weeklyGoal:Number(e.target.value) })} /></label></div>}
      <label className="suite-check"><input type="checkbox" checked={settings.reminders} onChange={e => setSettings({ ...settings,reminders:e.target.checked })} /> Daily study reminder</label>
      <label>Reminder time<input type="time" required value={settings.reminderTime} onChange={e => setSettings({ ...settings,reminderTime:e.target.value })} /></label>
      <label className="suite-check"><input type="checkbox" checked={settings.browserAlerts} onChange={e => { if (e.target.checked) void alerts(); else setSettings({ ...settings,browserAlerts:false }) }} /> Browser notifications</label>
      <p className="suite-muted">Reminders appear while the suite is open or when you return to it. Browser alerts require permission.</p>
      <button className="suite-primary" type="submit">Save preferences</button>{message && <p role="status" className="suite-muted">{message}</p>}
    </form>
  </Card>
}
export default function StudySuite() {
  const suite = useStudySuite()
  const { state } = suite
  const [section, setSection] = useState<Section>('Dashboard')
  const [notices, setNotices] = useState(false)
  const today = localDay(), start = weekStart(today)
  const daily = state.sessions.filter(s => sessionDay(s.endedAt) === today).reduce((n,s) => n+s.durationMs,0)
  const weekly = state.sessions.filter(s => sessionDay(s.endedAt) >= start && sessionDay(s.endedAt) <= addDays(start,6)).reduce((n,s) => n+s.durationMs,0)
  const unread = state.notices.filter(n => !n.read).length
  const sorted = useMemo(() => [...state.sessions].sort((a,b) => b.endedAt-a.endedAt),[state.sessions])
  const go = (s: Section) => { setSection(s); setNotices(false) }
  return <div className="suite-app"><Header sync={suite.sync} noticeCount={unread} onNotices={() => setNotices(!notices)} />
    <div className="suite-hero"><div className="container"><a className="explorer-back" href="#discover"><ArrowLeft size={15} /> Back to library</a>
      <div className="kicker"><span /> ACADEMIC WORKSPACE</div><h1>Productivity Suite</h1><p>Focus, plan and track your study time in one place.</p></div></div>
    <div className="container suite-layout">
      <aside className="suite-sidebar"><div className="suite-sidebar-label">WORKSPACE</div><nav aria-label="Productivity sections">{sections.map(([label,Icon]) => <button key={label} className={section === label ? 'active' : ''} onClick={() => go(label)}><Icon size={18} />{label}</button>)}</nav></aside>
      <main className="suite-main">
        {notices && <Card title="Notifications" icon={Bell}><div className="suite-inline"><button className="suite-text" onClick={() => suite.change(s => ({ ...s,notices:s.notices.map(n => ({ ...n,read:true })) }))}>Mark all read</button><button className="suite-text" onClick={() => setNotices(false)}>Close</button></div>
          {state.notices.length ? state.notices.map(n => <button className={'notice-line '+(!n.read ? 'unread' : '')} key={n.id} onClick={() => suite.change(s => ({ ...s,notices:s.notices.map(x => x.id === n.id ? { ...x,read:true } : x) }))}>{n.text}<small>{new Date(n.at).toLocaleString()}</small></button>) : <p className="suite-empty">No notifications yet.</p>}</Card>}
        {section === 'Dashboard' && <>
          <div className="suite-welcome"><div className="kicker"><span /> STUDY OVERVIEW</div><h2>Your study workspace</h2><p>{readableDay(today,{ weekday:'long',month:'long',day:'numeric' })}</p></div>
          <div className="suite-metrics">
            {[['Today',hoursText(daily),Math.min(1,daily/(state.settings.dailyGoal*60000))],['This week',hoursText(weekly),Math.min(1,weekly/(state.settings.weeklyGoal*60000))],['Sessions',String(state.sessions.length),null]].map(([label,value,progress]) => <article key={String(label)}>
              <span>{label}</span><strong>{value}</strong>{typeof progress === 'number' ? <><div className="goal-track"><i style={{ width:progress*100+'%' }} /></div><small>{Math.round(progress*100)}% of goal</small></> : <small>All recorded sessions</small>}</article>)}
          </div>
          <div className="suite-dashboard-grid"><TimerPanel suite={suite} /><Chart state={state} /></div>
          <Card title="Upcoming tasks" icon={ListTodo}>{state.tasks.filter(t => !t.done).sort((a,b) => a.due.localeCompare(b.due)).slice(0,4).map(t => <div className="suite-list-line" key={t.id}><span><strong>{t.title}</strong><small>{readableDay(t.due)} · {t.priority}</small></span></div>)}
            {!state.tasks.some(t => !t.done) && <p className="suite-empty">No open tasks yet.</p>}<button className="suite-text" onClick={() => go('Planner')}>Open planner →</button></Card>
        </>}
        {section === 'Planner' && <Planner suite={suite} />}
        {section === 'Calendar' && <Calendar suite={suite} />}
        {section === 'History' && <Card title="Study session history" icon={History}>
          {sorted.length ? sorted.map(s => <div className="suite-list-line" key={s.id}><span><strong>{s.kind[0].toUpperCase()+s.kind.slice(1)}</strong><small>{new Date(s.endedAt).toLocaleString()}</small></span><b>{Math.round(s.durationMs/1000)} sec</b></div>) : <p className="suite-empty">Finish a focus session to see it here.</p>}
        </Card>}
        {section === 'Goals' && <><Goals suite={suite} /><Chart state={state} /></>}
        {section === 'Settings' && <Goals suite={suite} settingsOnly />}
      </main>
    </div>
  </div>
}

