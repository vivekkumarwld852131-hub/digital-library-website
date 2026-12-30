import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, BookOpen, GraduationCap, Layers3 } from 'lucide-react'
import { loadCatalogue, type Catalogue } from '../lib/catalogue'
import { BookArt, CatalogueCard } from '../pages/Explorer'

export function CatalogueSpotlight() {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null)
  const [error, setError] = useState('')
  const reduced = useReducedMotion()
  useEffect(() => { loadCatalogue().then(setCatalogue).catch(() => setError('Catalogue is currently unavailable.')) }, [])
  const reveal = { initial: reduced ? false as const : { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, amount: .1 }, transition: { duration: .45 } }
  const week = catalogue?.books.find(b => b.book_of_week)
  const arrivals = catalogue?.books.filter(b => b.new_arrival).slice(0,4) || []
  return <>
    <motion.section {...reveal} id="collections" className="section container home-collection">
      <div className="section-row"><div className="section-title"><div className="kicker"><span /> CURATED COLLECTION</div><h2>Featured engineering books</h2><p>Explore reference titles across engineering disciplines.</p></div>
        <a className="primary-button" href="#/explorer">Explore catalogue <ArrowRight size={17} /></a></div>
      {error && <p role="alert">{error}</p>}
      {!catalogue && !error && <div className="spotlight-grid" aria-label="Loading catalogue">{[1,2,3,4].map(n => <div className="home-skeleton" key={n} />)}</div>}
      {catalogue && <div className="spotlight-grid">{catalogue.books.filter(b => b.featured).slice(0,4).map(b => <CatalogueCard key={b.id} book={b} catalogue={catalogue} />)}</div>}
      {catalogue && !catalogue.books.some(b => b.featured) && <p className="empty">No featured books have been selected.</p>}
    </motion.section>
    <div className="section-band"><motion.section {...reveal} className="section container" id="departments">
      <div className="section-title"><div className="kicker"><span /> ACADEMIC DISCIPLINES</div><h2>Explore by department</h2><p>Find books connected to your branch of study.</p></div>
      <div className="home-departments">{catalogue?.departments.map((d,i) => <a key={d.id} href={'#/explorer?department='+encodeURIComponent(d.id)}>
        <span className="home-dept-icon"><GraduationCap size={22} /></span><span><small>DEPARTMENT {String(i+1).padStart(2,'0')}</small><strong>{d.name}</strong></span><ArrowRight size={17} />
      </a>)}</div>
    </motion.section></div>
    <motion.section {...reveal} className="section container" id="book-of-week">
      <div className="home-week"><div className="home-week-art">{week ? <BookArt book={week} /> : <BookOpen size={42} />}</div>
        <div><div className="kicker"><span /> BOOK OF THE WEEK</div><h2>{week?.title || 'Weekly selection'}</h2>
          <p>{week ? week.authors.join(', ') : 'A weekly selection will appear when a title is designated.'}</p>
          {week && <><p>{week.description}</p>{week.is_demo && <small>Demo catalogue selection</small>}
            <a className="text-button" href={'#/books/'+encodeURIComponent(week.id)}>View book details <ArrowRight size={17} /></a></>}</div></div>
    </motion.section>
    <div className="section-band"><motion.section {...reveal} className="section container" id="new-arrivals">
      <div className="section-row"><div className="section-title"><div className="kicker"><span /> COLLECTION UPDATES</div><h2>New arrivals</h2><p>Recently designated additions to the catalogue.</p></div>
        <a className="text-button" href="#/explorer?collection=new">View all arrivals <ArrowRight size={17} /></a></div>
      <div className="home-arrivals">{arrivals.map(b => <a key={b.id} href={'#/books/'+encodeURIComponent(b.id)}><Layers3 size={21} /><span><strong>{b.title}</strong><small>{b.is_demo ? 'Demo catalogue' : b.authors.join(', ')}</small></span><ArrowRight size={17} /></a>)}</div>
      {catalogue && !arrivals.length && <p className="empty">No new arrivals are currently listed.</p>}
    </motion.section></div>
  </>
}
