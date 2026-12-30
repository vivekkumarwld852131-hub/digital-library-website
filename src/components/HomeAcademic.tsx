import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight, Clock3, Pause, Play, RotateCcw, Square, Target } from 'lucide-react'
import { addDays, elapsed, formatClock, localDay, newTimer, useStudySuite, weekStart } from '../lib/study-suite'
import { cachedPreferences } from '../lib/library-preferences'

const istDay = (time: number) => {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(time)
  const part = (name: string) => parts.find(p => p.type === name)?.value || ''
  return part('year')+'-'+part('month')+'-'+part('day')
}
const dateLabel = (day: string, options: Intl.DateTimeFormatOptions) => new Date(day+'T12:00:00').toLocaleDateString('en-IN', options)
function shiftMonth(day: string, n: number) {
  const d = new Date(day+'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth()+n); return localDay(d)
}
function LiveClock() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer) }, [])
  return <div className="home-clock"><Clock3 size={19} /><span>
    <small>{new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(now)} · IST</small>
    <strong>{new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true }).format(now)}</strong>
  </span></div>
}
export default function HomeAcademic() {
  const reduced = useReducedMotion()
  const reveal = { initial: reduced ? false as const : { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: .1 }, transition: { duration: .45 } }
  const suite = useStudySuite(1000)
  const { state, now } = suite
  const [today, setToday] = useState(() => istDay(Date.now()))
  const [month, setMonth] = useState(today)
  const [selected, setSelected] = useState(today)
  const sundayFirst = cachedPreferences(localStorage.getItem('sce-workspace-user')).weekStarts === 'sunday'
  useEffect(() => { const id = window.setInterval(() => setToday(istDay(Date.now())), 60000); return () => clearInterval(id) }, [])
  const days = useMemo(() => {
    const first = shiftMonth(month, 0)
    const weekday = new Date(first+'T12:00:00').getDay()
    const start = addDays(first, -(sundayFirst ? weekday : (weekday+6)%7))
    return Array.from({ length: 42 }, (_,i) => {
      const day = addDays(start,i)
      return { day, label: dateLabel(day,{ weekday:'long', day:'numeric', month:'long', year:'numeric' }) }
    })
  }, [month,sundayFirst])
  const events = state.events.filter(e => e.date === selected).sort((a,b) => a.time.localeCompare(b.time))
  const reminders = state.notices.filter(n => istDay(n.at) === selected)
  const timer = state.timer
  const spent = elapsed(timer, now)
  const remaining = timer.mode === 'stopwatch' ? spent : Math.max(0,timer.durationMs-spent)
  const todayLocal = localDay(now)
  const monday = weekStart(todayLocal)
  const daily = state.sessions.filter(s => localDay(s.endedAt) === todayLocal).reduce((sum,s) => sum+s.durationMs,0)
  const weekly = state.sessions.filter(s => localDay(s.endedAt) >= monday && localDay(s.endedAt) <= addDays(monday,6)).reduce((sum,s) => sum+s.durationMs,0)
  const setPhase = (phase: 'focus' | 'break') => {
    if (timer.mode === 'pomodoro' && timer.phase === phase) return
    if (timer.running || timer.baseMs) suite.finish()
    suite.change(s => ({ ...s, timer: newTimer('pomodoro',s.settings,phase) }))
  }
  return <>
    <div className="section-band"><motion.section {...reveal} id="study-suite" className="section container home-academic">
      <div className="section-row"><div className="section-title"><div className="kicker"><span /> ACADEMIC WORKSPACE</div><h2>Study Suite</h2><p>Focus, track sessions and build a consistent study routine.</p></div>
        <a className="primary-button" href="#/study">Open study planner <ArrowRight size={17} /></a></div>
      <div className="home-study-grid">
        <div className="home-focus"><div className="kicker"><span /> FOCUS STATION</div>
          <div className="home-phase">{(['focus','break'] as const).map(phase => <button key={phase} aria-pressed={timer.mode === 'pomodoro' && timer.phase === phase} onClick={() => setPhase(phase)}>{phase === 'focus' ? 'Focus' : 'Break'}</button>)}</div>
          <strong role="timer">{formatClock(remaining,timer.mode !== 'stopwatch')}</strong>
          <div className="home-timer-actions"><button onClick={timer.running ? suite.pause : suite.start}>{timer.running ? <Pause size={16} /> : <Play size={16} />}{timer.running ? 'Pause' : spent ? 'Resume' : 'Start'}</button>
            <button aria-label="Reset timer" onClick={suite.reset}><RotateCcw size={17} /></button><button aria-label="Finish and save session" onClick={suite.finish}><Square size={16} /></button></div>
        </div>
        <div className="home-study-stats"><div><Clock3 size={20} /><span>Today</span><strong>{(daily/3600000).toFixed(1)}h</strong></div>
          <div><CalendarDays size={20} /><span>This week</span><strong>{(weekly/3600000).toFixed(1)}h</strong></div>
          <div><Target size={20} /><span>Daily goal</span><strong>{Math.round(daily/60000)} / {state.settings.dailyGoal}m</strong>
            <progress value={Math.min(daily/60000,state.settings.dailyGoal)} max={state.settings.dailyGoal} /></div>
          <div><Target size={20} /><span>Weekly goal</span><strong>{Math.round(weekly/60000)} / {state.settings.weeklyGoal}m</strong>
            <progress value={Math.min(weekly/60000,state.settings.weeklyGoal)} max={state.settings.weeklyGoal} /></div>
          <small>{suite.sync}</small>
        </div>
      </div>
    </motion.section></div>
    <motion.section {...reveal} id="calendar" className="section container home-calendar-section">
      <div className="section-row"><div className="section-title"><div className="kicker"><span /> ACADEMIC CALENDAR</div><h2>Plan your month</h2><p>Your study schedule and reminders, with live Indian Standard Time.</p></div><LiveClock /></div>
      <div className="home-calendar-grid"><div className="home-calendar">
        <div className="home-calendar-head"><strong>{dateLabel(month,{ month:'long', year:'numeric' })}</strong><div>
          <button aria-label="Previous month" onClick={() => { const next = shiftMonth(month,-1); setMonth(next); setSelected(next) }}><ChevronLeft size={19} /></button>
          <button aria-label="Next month" onClick={() => { const next = shiftMonth(month,1); setMonth(next); setSelected(next) }}><ChevronRight size={19} /></button></div></div>
        <div className="home-calendar-days">{(sundayFirst ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] : ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']).map(d => <span key={d}>{d}</span>)}
          {days.map(({ day,label }) => <button key={day} className={(day.slice(0,7) !== month.slice(0,7) ? 'outside ' : '')+(day === today ? 'today ' : '')}
            aria-pressed={day === selected} aria-label={label}
            onClick={() => { setSelected(day); if (day.slice(0,7) !== month.slice(0,7)) setMonth(day) }}>{Number(day.slice(-2))}
            {state.events.some(e => e.date === day) && <i />}</button>)}</div>
      </div><div className="home-agenda"><div className="kicker"><span /> SELECTED DATE</div><h3>{dateLabel(selected,{ weekday:'long', month:'long', day:'numeric' })}</h3>
        {events.map(e => <p key={e.id}><strong>{e.time}</strong> · {e.title}</p>)}
        {reminders.map(n => <p key={n.id}>Reminder · {n.text}</p>)}
        {!events.length && !reminders.length && <div className="home-agenda-empty"><CalendarDays size={25} /><p>No study events or reminders scheduled for this date.</p></div>}
        <a className="text-button" href="#/study">Manage study calendar <ArrowRight size={17} /></a>
      </div></div>
    </motion.section>
  </>
}
