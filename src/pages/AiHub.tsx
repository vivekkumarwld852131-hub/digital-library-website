import { useEffect, useMemo, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, ArrowUpRight, BookOpen, Compass, GraduationCap, Moon, Search, Sparkles, Sun, X } from 'lucide-react'
import { aiTools, toolCategories, type ExternalAITool } from '../data/ai-tools'
import './ai-hub.css'

function ToolIcon({ tool }: { tool: ExternalAITool }) {
  return <span className={'ai-icon ai-icon-' + tool.id}>
    {tool.icon ? <img src={tool.icon} alt="" /> : <Sparkles size={25} aria-hidden="true" />}
  </span>
}

function ToolCard({ tool }: { tool: ExternalAITool }) {
  const reduced = useReducedMotion()
  return <motion.article className="ai-card" whileHover={reduced ? undefined : { y: -5 }}
    transition={{ duration: 0.2 }} layout={!reduced}>
    <div className="ai-card-heading"><ToolIcon tool={tool} /><div><h3>{tool.name}</h3><p>{tool.provider}</p></div></div>
    <p className="ai-description">{tool.description}</p>
    <div className="ai-tags">{tool.categories.map(category => <span key={category}>{category}</span>)}</div>
    <div className="ai-card-details">
      <div><h4>Key features</h4><ul>{tool.features.map(feature => <li key={feature}>{feature}</li>)}</ul></div>
      <div><h4>Student use cases</h4><ul>{tool.useCases.map(use => <li key={use}>{use}</li>)}</ul></div>
    </div>
    <a className="ai-open" href={tool.url} target="_blank" rel="noopener noreferrer"
      aria-label={'Open ' + tool.name + ' on its official website in a new tab'}>Open Tool <ArrowUpRight size={17} /></a>
  </motion.article>
}

export default function AiHub() {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('All')
  const [theme, setTheme] = useState(() => localStorage.getItem('sce-theme') || 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('sce-theme', theme)
  }, [theme])
  const filtered = useMemo(() => aiTools.filter(tool => {
    const text = [tool.name, tool.provider, tool.description, ...tool.categories, ...tool.features, ...tool.useCases].join(' ').toLowerCase()
    return (category === 'All' || tool.categories.some(c => c === category)) &&
      query.trim().toLowerCase().split(/\s+/).every(word => text.includes(word))
  }), [query, category])
  const explore = (id: string) => {
    setQuery(id)
    setCategory('All')
    document.getElementById('directory')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }
  return <>
    <a className="skip" href="#ai-main" onClick={e => { e.preventDefault(); document.getElementById('ai-main')?.focus() }}>Skip to content</a>
    <div className="nav-wrap ai-nav"><header className="nav container">
      <a className="brand" href="#discover"><img src="/assets/sce-seal.png" alt="" /><span><strong>SCE Digital Library</strong><small>Supaul College of Engineering</small></span></a>
      <nav className="ai-nav-links" aria-label="Library navigation">
        <a href="#discover"><ArrowLeft size={15} /> Library home</a><a href="#/study">Study Suite</a><a href="#/ai-tools" aria-current="page">AI Tools Hub</a>
      </nav>
      <button className="icon-button" aria-label={'Switch to ' + (theme === 'light' ? 'dark' : 'light') + ' theme'} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</button>
    </header></div>
    <main id="ai-main" tabIndex={-1}>
      <section className="ai-hero"><div className="container ai-hero-inner">
        <div><div className="ai-eyebrow"><Sparkles size={15} /> SCE LEARNING RESOURCES</div>
          <h1>AI Tools Hub</h1><p>A curated guide to AI platforms for engineering study, research and technical writing.</p>
          <a className="ai-hero-link" href="#directory" onClick={e => { e.preventDefault(); document.getElementById('directory')?.scrollIntoView({ behavior: 'smooth' }) }}>Explore the directory <ArrowUpRight size={16} /></a>
        </div>
        <div className="ai-hero-art" aria-hidden="true"><div className="ai-orbit"><Compass size={42} /></div>
          <span className="ai-art-dot dot-one" /><span className="ai-art-dot dot-two" /><span className="ai-art-dot dot-three" />
        </div>
      </div></section>
      <div className="container ai-content">
        <section className="ai-recommended" aria-labelledby="recommended-title">
          <div className="ai-section-label"><GraduationCap size={17} /> STUDENT PICKS</div>
          <h2 id="recommended-title">Recommended by use case</h2>
          <div className="ai-picks">{aiTools.map(tool => <button key={tool.id} className="ai-pick" onClick={() => explore(tool.id)}>
            <ToolIcon tool={tool} /><span><strong>{tool.name}</strong><small>{tool.recommendation}</small></span><ArrowUpRight size={16} />
          </button>)}</div>
        </section>
        <section id="directory" className="ai-directory" aria-labelledby="directory-title">
          <div className="ai-section-label"><BookOpen size={17} /> TOOL DIRECTORY</div>
          <h2 id="directory-title">Explore platforms</h2>
          <p className="ai-intro">Search by platform, feature or study task. Links open the provider’s website in a new tab.</p>
          <label className="ai-search"><Search size={20} /><span className="sr-only">Search AI tools</span>
            <input type="search" placeholder="Search tools, features or use cases" value={query} onChange={e => setQuery(e.target.value)} />
            {query && <button type="button" aria-label="Clear search" onClick={() => setQuery('')}><X size={17} /></button>}
          </label>
          <div className="ai-filters" aria-label="Filter by category">
            {['All', ...toolCategories].map(item => <button key={item} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</button>)}
          </div>
          <p className="ai-result-count" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'platform' : 'platforms'}</p>
          {filtered.length ? <div className="ai-grid">{filtered.map(tool => <ToolCard key={tool.id} tool={tool} />)}</div> :
            <div className="ai-empty"><p>No platforms match your search.</p><button onClick={() => { setQuery(''); setCategory('All') }}>Clear filters</button></div>}
          <p className="ai-disclaimer">These are external links. Features and access depend on each provider. Verify AI-generated answers and follow your college’s academic guidelines.</p>
        </section>
      </div>
    </main>
    <footer className="ai-footer"><div className="container">© SCE Digital Library. All Rights Reserved <span>Designed &amp; Developed by <a href="mailto:vivekartprofile@gmail.com">VIVEK KUMAR</a></span></div></footer>
  </>
}
