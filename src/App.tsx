import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowDown, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, ChevronDown, Computer, FileText, LibraryBig, Search, Layers3, ScanLine, PanelsTopLeft, X, WandSparkles, ExternalLink } from 'lucide-react'
import gsap from 'gsap'
import { services, rules, staff } from './data/library'
import { CatalogueSpotlight } from './components/CatalogueSpotlight'
import { resources } from './data/resources'
import { supabase } from './lib/supabase'
import HomeNavigation from './components/HomeNavigation'
import HomeAcademic from './components/HomeAcademic'
import { HomeAI, HomeContact, HomeServiceActions, HomeUpdates } from './components/HomeHighlights'
import LibraryFooter from './components/LibraryFooter'

const serviceIcons = { reading: BookOpen, journal: FileText, computer: Computer, catalogue: LibraryBig, display: PanelsTopLeft, scan: ScanLine }
const categories = ['All','Journals','Theses','E-books','E-content','Learning']
const searchDestinations = [
  ['Featured books','#collections','catalogue engineering'],
  ['Departments','#departments','branches courses'],
  ['Book of the Week','#book-of-week','featured'],
  ['New arrivals','#new-arrivals','books'],
  ['Digital resources','#resources','journals theses ebooks'],
  ['AI Tools Hub','#/ai-tools','chatgpt gemini claude perplexity'],
  ['Study Suite','#/study','timer planner goals'],
  ['Academic calendar','#calendar','schedule clock'],
  ['Notifications','#/notifications','updates announcements'],
  ['Library services','#services','reading facilities'],
  ['About the library','#about','staff rules'],
  ['Contact','#contact','email support']
]
const motionSection = { hidden: { opacity: 0, y: 24 }, visible: { opacity: 1, y: 0 } }

function AnimatedMetric({ value, suffix, label }: { value: number; suffix?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [number, setNumber] = useState(value)
  const reduced = useReducedMotion()
  useEffect(() => {
    const element = ref.current
    if (!element || reduced || !('IntersectionObserver' in window)) return
    let frame = 0
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      const start = performance.now()
      const tick = (now: number) => {
        const progress = Math.min((now - start) / 700, 1)
        setNumber(Math.round(value * (1 - Math.pow(1 - progress, 3))))
        if (progress < 1) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.4 })
    observer.observe(element)
    return () => { observer.disconnect(); cancelAnimationFrame(frame) }
  }, [value, reduced])
  return <div className="metric" ref={ref}><strong aria-label={String(value)+(suffix || '')}>{String(number).padStart(suffix ? 1 : 2, '0')}{suffix}</strong><span>{label}</span></div>
}

function SectionTitle({ kicker, title, description }: { kicker: string; title: string; description?: string }) {
  return <div className="section-title"><div className="kicker"><span />{kicker}</div><h2>{title}</h2>{description && <p>{description}</p>}</div>
}
function App() {
  const [theme, setTheme] = useState(() => localStorage.getItem('sce-theme') || 'light')
  const [dialog, setDialog] = useState<'search' | 'planner' | null>(null)
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [plannerTopic, setPlannerTopic] = useState('')
  const [plan, setPlan] = useState('')
  const [resourceQuery, setResourceQuery] = useState('')
  const modalRef = useRef<HTMLDivElement>(null)
  const photoRef = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('sce-theme', theme) }, [theme])
  useEffect(() => {
    const update = () => setTheme(document.documentElement.dataset.theme || 'light')
    window.addEventListener('sce-preferences-change', update)
    return () => window.removeEventListener('sce-preferences-change', update)
  }, [])
  useEffect(() => {
    if (!photoRef.current || reduced || document.documentElement.dataset.motion === 'reduced') return
    const context = gsap.context(() => { gsap.fromTo(photoRef.current, { scale: 1.035 }, { scale: 1, duration: 1.2, ease: 'power2.out' }) })
    return () => context.revert()
  }, [reduced])
  useEffect(() => {
    if (!dialog) return
    const previous = document.activeElement as HTMLElement | null
    const focusable = () => Array.from(modalRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), [tabindex="0"]') || [])
    const frame = requestAnimationFrame(() => (modalRef.current?.querySelector<HTMLElement>('input') || focusable()[0])?.focus())
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDialog(null)
      if (e.key === 'Tab') {
        const items = focusable()
        const first = items[0], last = items[items.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }
    window.addEventListener('keydown', close)
    document.body.style.overflow = 'hidden'
    return () => { cancelAnimationFrame(frame); window.removeEventListener('keydown', close); document.body.style.overflow = ''; if (previous?.isConnected) previous.focus() }
  }, [dialog])
  const filteredResources = useMemo(() => resources.filter(r => (category === 'All' || r.category === category) && r.name.toLowerCase().includes(resourceQuery.toLowerCase())), [category, resourceQuery])
  const reveal = { initial: reduced ? false as const : 'hidden', whileInView: 'visible', viewport: { once: true, amount: 0.1 }, variants: motionSection, transition: { duration: 0.5 } }
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <HomeNavigation theme={theme} search={() => { setQuery(''); setDialog('search') }} toggleTheme={() => {
      const next = theme === 'light' ? 'dark' : 'light'
      setTheme(next); document.documentElement.dataset.theme = next; localStorage.setItem('sce-theme', next)
      window.dispatchEvent(new CustomEvent('sce-theme-change', { detail: next }))
    }} />
    <main id="main">
      <section className="hero" id="discover">
        <div className="hero-photo" ref={photoRef} role="img" aria-label="SCE Central Library entrance" />
        <div className="hero-shade" />
        <div className="hero-grid" />
        <div className="floating-books" aria-hidden="true"><div className="float-book one"><span /></div><div className="float-book two"><span /></div><div className="float-book three"><span /></div></div>
        <div className="container hero-inner">
          <motion.div className="hero-copy" initial={reduced ? false : { opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}>
            <div className="hero-label"><span className="label-line" /> SCE CENTRAL LIBRARY <span className="label-line short" /></div>
            <h1>Knowledge, <em>within reach.</em></h1>
            <p>Discover the digital home of Supaul College of Engineering’s library. Explore collections, research resources and spaces for learning.</p>
            <div className="hero-actions"><a className="primary-button" href="#collections">Explore collections <ArrowRight size={18} /></a><a className="outline-button" href="#resources">Digital resources <ArrowUpRight size={17} /></a></div>
          </motion.div>
          <div className="photo-caption"><span className="caption-dot" /> SCE Central Library <span className="caption-divider" /> Supaul, Bihar</div>
        </div>
        <div className="hero-bottom container"><a href="#overview"><ArrowDown size={15} /> Scroll to explore</a></div>
      </section>
      <section className="overview container" id="overview">
        <div className="overview-intro"><div className="kicker"><span /> THE LIBRARY AT A GLANCE</div><h2>A space for discovery.</h2></div>
        <div className="metrics">
          <AnimatedMetric value={services.length} label="Library facilities" />
          <AnimatedMetric value={resources.length} label="Digital portals" />
          <AnimatedMetric value={11} suffix="h" label="Reading room hours" />
        </div>
      </section>
      <CatalogueSpotlight />
      <div className="section-band"><motion.section {...reveal} className="section container" id="resources">
        <SectionTitle kicker="RESEARCH DIRECTORY" title="Digital resources" description="Browse journals, theses, books and learning portals supplied by the library." />
        <div className="resource-controls"><div className="filter-tabs" aria-label="Resource categories">{categories.map(c => <button key={c} className={category === c ? 'active' : ''} aria-pressed={category === c} onClick={() => setCategory(c)}>{c}</button>)}</div>
        <label className="resource-search"><Search size={17} /><input placeholder="Find a portal" value={resourceQuery} onChange={e => setResourceQuery(e.target.value)} /></label></div>
        <div className="resource-grid">{filteredResources.map(r => <a className="resource-card" key={r.name} href={r.url} target="_blank" rel="noreferrer"><div className="resource-icon"><Layers3 size={20} /></div><span><strong>{r.name}</strong><small>{r.category}</small></span><ExternalLink size={16} /></a>)}</div>
        {filteredResources.length === 0 && <p className="empty">No portals match your search.</p>}
      </motion.section></div>
      <HomeAI />
      <HomeAcademic />
      <HomeUpdates />
      <div className="section-band"><motion.section {...reveal} className="section container" id="services">
        <SectionTitle kicker="LIBRARY FACILITIES" title="Services & facilities" description="Support for focused study, research and everyday library use." />
        <div className="service-grid">{services.map(s => { const Icon = serviceIcons[s.icon as keyof typeof serviceIcons]; return <article className="service-card" key={s.title}><div className="service-icon"><Icon size={23} /></div><h3>{s.title}</h3><p>{s.text}</p></article> })}</div>
        <HomeServiceActions />
        <button className="text-button" onClick={() => { setPlan(''); setPlannerTopic(''); setDialog('planner') }}><WandSparkles size={16} /> Create a study outline</button>
      </motion.section></div>
      <motion.section {...reveal} className="section container" id="about">
        <SectionTitle kicker="ABOUT THE LIBRARY" title="Rooted in learning." />
        <div className="about-grid"><div><p className="about-copy">The SCE library at Supaul College of Engineering is fully air-conditioned and supports students and faculty with textbooks, reference books and other learning materials. Its objective is to deliver quality library services through books, journals, newspapers, magazines and related resources.</p>
        <h3 className="minor-title">Library team</h3><div className="staff-grid">{staff.map(([name,role,dept],i) => <div className="staff-card" key={i}><div className="staff-initial">{name.replace(/^(Dr\.|Mrs\.|Mr\.) /,'').split(' ').map(x => x[0]).join('')}</div><div><strong>{name}</strong><small>{role} · {dept}</small></div></div>)}</div></div>
        <div className="rules-panel"><h3><CalendarDays size={21} /> Rules & regulations</h3>{rules.map(r => <details key={r.title}><summary>{r.title}<ChevronDown size={17} /></summary><ul>{r.items.map(item => <li key={item}>{item}</li>)}</ul></details>)}</div></div>
      </motion.section>
      <HomeContact />
    </main>
    <LibraryFooter />
    {dialog && <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setDialog(null) }}><div ref={modalRef} className="modal" role="dialog" aria-modal="true" aria-label={dialog === 'search' ? 'Search library' : 'Study planner'}>
      <button className="modal-close icon-button" aria-label="Close dialog" onClick={() => setDialog(null)}><X size={20} /></button>
      {dialog === 'search' && <><div className="kicker"><span /> LIBRARY SEARCH</div><h2>Search the library</h2>
        <form onSubmit={e => { e.preventDefault(); window.location.hash = '/explorer?q='+encodeURIComponent(query); setDialog(null) }}>
          <input autoFocus aria-label="Search library" className="modal-input" placeholder="Search sections, titles or topics" value={query} onChange={e => setQuery(e.target.value)} />
          {query.trim() && <div className="search-results">{searchDestinations.filter(([name,,keywords]) => query.toLowerCase().trim().split(/\s+/).every(word => (name+' '+keywords).toLowerCase().includes(word))).map(([name,href]) =>
            <a key={href} href={href} onClick={() => setDialog(null)}>{name} <ArrowRight size={15} /></a>)}</div>}
          <button className="primary-button" type="submit">Open Smart Book Explorer <ArrowRight size={17} /></button>
        </form></>}
      {dialog === 'planner' && <><div className="kicker"><span /> STUDY COMPANION</div><h2>Study planner</h2><p>Enter a topic to create a simple three-step study outline.</p><input autoFocus className="modal-input" placeholder="e.g. Linear algebra" value={plannerTopic} onChange={e => setPlannerTopic(e.target.value)} /><button className="primary-button" disabled={!plannerTopic.trim()} onClick={() => setPlan(plannerTopic.trim())}>Create outline <ArrowRight size={17} /></button>{plan && <ol className="plan-list"><li>Review the core concepts of {plan}.</li><li>Work through examples and practise problems.</li><li>Summarise key ideas and test your understanding.</li></ol>}</>}
    </div></div>}
    <div className="sr-only" aria-live="polite">{supabase ? 'Library client configured' : ''}</div>
  </>
}
export default App



