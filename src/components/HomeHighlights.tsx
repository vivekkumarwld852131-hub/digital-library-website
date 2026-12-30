import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, Bell, BookOpen, Mail, MessageSquare, Sparkles, Star } from 'lucide-react'
import { aiTools } from '../data/ai-tools'
import { collectNotices } from '../lib/library-notices'
import { useLibraryWorkspace, type LibraryNotice } from '../lib/library-preferences'
import ContactForm from './ContactForm'

export function HomeAI() {
  const reduced = useReducedMotion()
  return <motion.section id="ai-tools" className="section container home-ai" initial={reduced ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .1 }} transition={{ duration: .45 }}>
    <div className="section-row"><div className="section-title"><div className="kicker"><span /> INTELLIGENT STUDY TOOLS</div><h2>AI Tools Hub</h2>
      <p>Explore external AI platforms for explanations, research and technical writing.</p></div>
      <a className="primary-button" href="#/ai-tools">Explore all AI tools <ArrowRight size={17} /></a></div>
    <div className="home-ai-grid">{aiTools.map(tool => <motion.article key={tool.id} className="home-ai-card" whileHover={reduced ? undefined : { y: -5 }} transition={{ duration: .2 }}>
      <div className="home-ai-top"><span className="home-ai-icon">{tool.icon ? <img src={tool.icon} alt="" loading="lazy" /> : <Sparkles size={24} />}</span><small>{tool.provider}</small></div>
      <h3>{tool.name}</h3><p>{tool.description}</p>
      <a className="text-button" href={tool.url} target="_blank" rel="noopener noreferrer" aria-label={'Open '+tool.name+' in a new tab'}>Open tool <ArrowUpRight size={16} /></a>
    </motion.article>)}</div>
    <p className="home-caption">Links open the providers’ websites. Features and access vary by provider.</p>
  </motion.section>
}
export function HomeUpdates() {
  const reduced = useReducedMotion()
  const { userId, ready } = useLibraryWorkspace()
  const [updates, setUpdates] = useState<LibraryNotice[]>([])
  useEffect(() => {
    if (!ready) return
    let active = true
    const refresh = () => { void collectNotices(userId).then(n => { if (active) setUpdates(n.filter(x => x.kind === 'announcements').slice(0,3)) }) }
    refresh()
    const timer = window.setInterval(refresh, 60000)
    return () => { active = false; clearInterval(timer) }
  }, [ready,userId])
  return <div className="section-band"><motion.section id="announcements" className="section container" initial={reduced ? false : { opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: .1 }} transition={{ duration: .45 }}>
    <div className="home-community-grid">
      <article className="home-community-card"><div className="home-card-icon"><Bell size={22} /></div><div className="kicker"><span /> LIBRARY UPDATES</div>
        <h2>Announcements</h2>
        {updates.length ? updates.map(n => <div key={n.id}><strong>{n.title}</strong><p>{n.body}</p></div>) : <p>No published announcements are currently available.</p>}
        <a className="text-button" href="#/notifications">Notification centre <ArrowRight size={17} /></a></article>
      <article className="home-community-card" id="feedback"><div className="home-card-icon"><Star size={22} /></div><div className="kicker"><span /> STUDENT VOICE</div>
        <h2>Ratings & feedback</h2><p>Share a 1–5 star rating or a written suggestion about a book or library service.</p>
        <a className="text-button" href="#/feedback"><MessageSquare size={16} /> Share feedback <ArrowRight size={17} /></a></article>
    </div>
  </motion.section></div>
}
export function HomeContact() {
  return <section id="contact" className="section container"><div className="home-contact">
    <div><div className="kicker"><span /> LIBRARY SUPPORT</div><h2>Contact the library</h2>
      <p>For library enquiries, reach the SCE Digital Library team by email.</p></div>
    <a className="primary-button" href="mailto:vivekartprofile@gmail.com"><Mail size={17} /> Email the library</a>
  </div><ContactForm /></section>
}
export function HomeServiceActions() {
  return <div className="home-service-actions">
    <a className="primary-button" href="#/explorer"><BookOpen size={17} /> Browse catalogue</a>
    <a className="text-button" href="mailto:vivekartprofile@gmail.com">Contact support <ArrowRight size={17} /></a>
    <a className="text-button" href="#/study">Study planner <ArrowRight size={17} /></a>
  </div>
}
