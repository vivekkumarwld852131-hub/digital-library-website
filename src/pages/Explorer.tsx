import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BookOpen, Bookmark, ChevronDown, Filter, LibraryBig, Moon, Search, SlidersHorizontal, Sparkles, Sun } from 'lucide-react'
import { copyCounts, loadCatalogue, saveCatalogueBook, type Catalogue, type CatalogueBook } from '../lib/catalogue'
import { catalogueSupabase as supabase } from '../lib/supabase'
import './explorer.css'

const colors = ['#284773','#735140','#28605d','#664365','#46576b','#83632d']
function colorFor(id: string) {
  return colors[Array.from(id).reduce((sum,c) => sum + c.charCodeAt(0), 0) % colors.length]
}
export function BookArt({ book }: { book: CatalogueBook }) {
  const [failed, setFailed] = useState(false)
  return <div className="catalog-art">
    {book.cover_url && !failed
      ? <img src={book.cover_url} alt={'Cover of '+book.title} loading="lazy" onError={() => setFailed(true)} />
      : <div className="catalog-placeholder" style={{ backgroundColor: colorFor(book.id) }} aria-hidden="true">
          <div className="placeholder-top">SCE / REFERENCE</div><div className="placeholder-title">{book.title}</div><div className="placeholder-bottom"><BookOpen size={16} /> STUDY</div>
        </div>}
  </div>
}
function ExplorerBrand() {
  return <a className="brand" href="#discover"><img src="/assets/sce-seal.png" alt="" /><span><strong>SCE Digital Library</strong><small>Supaul College of Engineering</small></span></a>
}
const labelSemester = (n: number | null) => n ? 'Semester '+n : 'Reference / Semester not verified'
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '')
function Names({ ids, catalogue }: { ids: string[]; catalogue: Catalogue['departments'] }) {
  return <>{ids.map(id => catalogue.find(d => d.id === id)?.name || id).join(' · ')}</>
}
function Inventory({ book, catalogue }: { book: CatalogueBook; catalogue: Catalogue }) {
  const counts = copyCounts(book.id, catalogue.copies)
  return counts ? <div className="inventory-line">{counts.available} available · {counts.issued} issued · {counts.reserved} reserved · {counts.total} total</div>
    : <div className="inventory-line">Availability not verified</div>
}
function getSaved(): string[] {
  try { return JSON.parse(localStorage.getItem('sce-explorer-saved') || '[]') } catch { return [] }
}
function toggleBook(id: string) {
  const saved = getSaved()
  localStorage.setItem('sce-explorer-saved', JSON.stringify(saved.includes(id) ? saved.filter(x => x !== id) : [...saved,id]))
  window.dispatchEvent(new Event('sce-bookmarks'))
}
function useSavedBooks() {
  const [saved, setSaved] = useState(getSaved)
  useEffect(() => {
    const update = () => setSaved(getSaved())
    window.addEventListener('sce-bookmarks', update)
    window.addEventListener('storage', update)
    return () => { window.removeEventListener('sce-bookmarks', update); window.removeEventListener('storage', update) }
  }, [])
  return saved
}
export function CatalogueCard({ book, catalogue }: { book: CatalogueBook; catalogue: Catalogue }) {
  const saved = useSavedBooks().includes(book.id)
  return <article className="catalog-card">
    <a className="catalog-art-link" href={'#/books/'+encodeURIComponent(book.id)} aria-label={'View '+book.title}><BookArt book={book} /></a>
    <div className="catalog-card-body">
      <div className="catalog-card-label"><div className="catalog-chip"><Names ids={book.department_ids.slice(0,1)} catalogue={catalogue.departments} /></div>
      <button className="catalog-bookmark" aria-label={(saved ? 'Remove saved ' : 'Save ')+book.title} aria-pressed={saved} onClick={() => toggleBook(book.id)}><Bookmark size={17} fill={saved ? 'currentColor' : 'none'} /></button></div>
      <h3><a href={'#/books/'+encodeURIComponent(book.id)}>{book.title}</a></h3>
      <p>{book.authors.join(', ')}</p><Inventory book={book} catalogue={catalogue} />
      {book.is_demo && <small className="catalog-demo-label">Demo reference</small>}
      <a className="catalog-detail-link" href={'#/books/'+encodeURIComponent(book.id)}>Book details <ArrowRight size={16} /></a>
    </div>
  </article>
}
function Dashboard({ catalogue, refresh }: { catalogue: Catalogue; refresh: () => Promise<void> }) {
  const [id, setId] = useState(catalogue.books[0]?.id || '')
  const [draft, setDraft] = useState<CatalogueBook | null>(catalogue.books[0] ? structuredClone(catalogue.books[0]) : null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [authorText, setAuthorText] = useState(draft?.authors.join(', ') || '')
  const [topicText, setTopicText] = useState(draft?.topics.join(', ') || '')
  const choose = (next: string) => {
    const b = catalogue.books.find(x => x.id === next)
    if (!b) return
    setId(next); setDraft(structuredClone(b)); setAuthorText(b.authors.join(', ')); setTopicText(b.topics.join(', ')); setMessage('')
  }
  const change = <K extends keyof CatalogueBook,>(key: K, value: CatalogueBook[K]) => setDraft(d => d ? { ...d, [key]: value } : d)
  const toggle = (key: 'department_ids' | 'subject_ids', value: string) => {
    if (!draft) return
    change(key, draft[key].includes(value) ? draft[key].filter(x => x !== value) : [...draft[key], value])
  }
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!draft) return
    if (!draft.title.trim() || !authorText.trim() || !draft.department_ids.length || !draft.subject_ids.length) {
      setMessage('Enter a title and author, and select at least one department and subject.'); return
    }
    setBusy(true); setMessage('')
    try {
      await saveCatalogueBook({ ...draft, title: draft.title.trim(), authors: authorText.split(',').map(s => s.trim()).filter(Boolean), topics: topicText.split(',').map(s => s.trim()).filter(Boolean) })
      await refresh(); setMessage(supabase ? 'Catalogue changes saved to Supabase.' : 'Demo changes saved in this browser.')
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Could not save changes.') }
    finally { setBusy(false) }
  }
  if (!draft) return <p>No books to edit.</p>
  return <div className="dashboard-layout">
    <aside className="dashboard-picker"><label htmlFor="choose-book">Catalogue record</label><select id="choose-book" value={id} onChange={e => choose(e.target.value)}>{catalogue.books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}</select>
    <p>{supabase ? 'Changes are sent to the connected Supabase project.' : 'Offline demo edits are saved in this browser only.'}</p></aside>
    <form className="dashboard-form" onSubmit={submit}>
      <h2>Edit book</h2>
      <label>Title<input required value={draft.title} onChange={e => change('title',e.target.value)} /></label>
      <label>Authors, separated by commas<input value={authorText} onChange={e => setAuthorText(e.target.value)} /></label>
      <label>Description<textarea rows={4} value={draft.description} onChange={e => change('description',e.target.value)} /></label>
      <div className="form-grid">
        <label>Semester<select value={draft.semester ?? ''} onChange={e => change('semester',e.target.value ? Number(e.target.value) : null)}><option value="">Reference / Semester not verified</option>{Array.from({length:8},(_,i) => <option key={i+1} value={i+1}>Semester {i+1}</option>)}</select></label>
        <label>Publisher<input value={draft.publisher || ''} onChange={e => change('publisher',e.target.value || null)} /></label>
        <label>ISBN<input value={draft.isbn || ''} onChange={e => change('isbn',e.target.value || null)} /></label>
        <label>Cover URL<input value={draft.cover_url || ''} onChange={e => change('cover_url',e.target.value || null)} /></label>
      </div>
      <label>Topics, separated by commas<input value={topicText} onChange={e => setTopicText(e.target.value)} /></label>
      <fieldset><legend>Departments</legend><div className="check-grid">{catalogue.departments.map(d => <label key={d.id}><input type="checkbox" checked={draft.department_ids.includes(d.id)} onChange={() => toggle('department_ids',d.id)} />{d.name}</label>)}</div></fieldset>
      <fieldset><legend>Subjects</legend><div className="check-grid scroll-checks">{catalogue.subjects.map(d => <label key={d.id}><input type="checkbox" checked={draft.subject_ids.includes(d.id)} onChange={() => toggle('subject_ids',d.id)} />{d.name}</label>)}</div></fieldset>
      <fieldset><legend>Catalogue labels</legend><div className="check-grid">{(['is_demo','featured','new_arrival','book_of_week'] as const).map((key,i) => <label key={key}><input type="checkbox" checked={draft[key]} onChange={e => change(key,e.target.checked)} />{['Demo record','Featured','New arrival','Book of the Week'][i]}</label>)}</div></fieldset>
      <button className="catalog-primary" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save changes'}</button>
      {message && <p role="status">{message}</p>}
    </form>
  </div>
}

export default function Explorer({ route }: { route: string }) {
  const [catalogue, setCatalogue] = useState<Catalogue | null>(null)
  const [error, setError] = useState('')
  const [theme, setTheme] = useState(() => localStorage.getItem('sce-theme') || 'light')
  const [query, setQuery] = useState(() => new URLSearchParams(route.split('?')[1] || '').get('q') || '')
  const [department, setDepartment] = useState(() => new URLSearchParams(route.split('?')[1] || '').get('department') || 'all')
  const [semester, setSemester] = useState('all')
  const [subject, setSubject] = useState('all')
  const [sort, setSort] = useState('title')
  const [collection, setCollection] = useState(() => new URLSearchParams(route.split('?')[1] || '').get('collection') === 'new' ? 'New arrivals' : 'All')
  const saved = useSavedBooks()
  const [limit, setLimit] = useState(12)
  const [filtersOpen, setFiltersOpen] = useState(false)
  const refresh = async () => {
    try { setCatalogue(await loadCatalogue()); setError('') }
    catch (err) { setError(err instanceof Error ? err.message : 'Unable to load catalogue.') }
  }
  useEffect(() => { void refresh() }, [])
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('sce-theme',theme) }, [theme])
  const detailId = route.startsWith('/books/') ? decodeURIComponent(route.slice(7).split('?')[0]) : null
  const admin = route.startsWith('/admin')
  const selected = catalogue?.books.find(b => b.id === detailId)
  const results = useMemo(() => {
    if (!catalogue) return []
    const terms = normalize(query).split(/\s+/).filter(Boolean)
    return catalogue.books.filter(b => {
      const dept = catalogue.departments.filter(d => b.department_ids.includes(d.id)).map(d => d.name+' '+d.id)
      const subj = catalogue.subjects.filter(s => b.subject_ids.includes(s.id)).map(s => s.name)
      const haystack = normalize([b.title,...b.authors,...b.topics,...dept,...subj,b.publisher || '',b.isbn || ''].join(' '))
      return terms.every(t => haystack.includes(t)) &&
        (department === 'all' || b.department_ids.includes(department)) &&
        (semester === 'all' || (semester === 'reference' ? b.semester === null : b.semester === Number(semester))) &&
        (subject === 'all' || b.subject_ids.includes(subject)) &&
        (collection === 'All' || (collection === 'Featured' && b.featured) || (collection === 'New arrivals' && b.new_arrival) || (collection === 'Book of the Week' && b.book_of_week) || (collection === 'Saved' && saved.includes(b.id)))
    }).sort((a,b) => sort === 'author' ? (a.authors[0] || '').localeCompare(b.authors[0] || '') :
      sort === 'semester' ? (a.semester ?? 99) - (b.semester ?? 99) || a.title.localeCompare(b.title) :
      sort === 'reverse' ? b.title.localeCompare(a.title) : a.title.localeCompare(b.title))
  }, [catalogue,query,department,semester,subject,sort,collection,saved])
  const reset = () => { setQuery(''); setDepartment('all'); setSemester('all'); setSubject('all'); setCollection('All'); setSort('title'); setLimit(12) }
  return <div className="explorer-app">
    <div className="nav-wrap explorer-nav"><header className="nav container"><ExplorerBrand /><div className="nav-actions">
      <a className="nav-text" href="#/explorer">Explorer</a><a className="nav-text" href="#/admin">Dashboard</a><a className="nav-text" href="#/contact">Contact</a>
      <button className="icon-button" aria-label="Toggle theme" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button>
    </div></header></div>
    <main>
      <section className="explorer-banner"><div className="container">
        <a className="explorer-back" href={admin || detailId ? '#/explorer' : '#discover'}><ArrowLeft size={15} /> {admin || detailId ? 'Back to explorer' : 'Back to library'}</a>
        <div className="kicker"><span /> SCE KNOWLEDGE COLLECTION</div>
        <h1>{admin ? 'Catalogue dashboard' : detailId ? 'Book details' : 'Smart Book Explorer'}</h1>
        <p>{admin ? 'Manage catalogue records and their academic associations.' : detailId ? 'Reference information and recorded copy status.' : 'Discover engineering textbooks across departments, subjects and topics.'}</p>
      </div></section>
      <div className="container explorer-content">
        {error && <div className="catalog-alert" role="alert">Could not load Supabase catalogue. {error} <button onClick={() => void refresh()}>Retry</button></div>}
        {!catalogue && !error && <p role="status">Loading catalogue…</p>}
        {catalogue && <>
          {catalogue.books.some(b => b.is_demo) && <div className="demo-notice"><BookOpen size={18} /><span>Demo Catalogue – Actual Library Availability Not Verified</span></div>}
          {admin ? <Dashboard catalogue={catalogue} refresh={refresh} /> : detailId ? selected ?
            <article className="book-detail-layout"><BookArt book={selected} /><div className="detail-copy">
              <div className="catalog-chip"><Names ids={selected.department_ids} catalogue={catalogue.departments} /></div>
              <h2>{selected.title}</h2><p className="detail-authors">{selected.authors.join(', ')}</p><p>{selected.description}</p>
              <dl className="detail-metadata"><div><dt>Semester</dt><dd>{labelSemester(selected.semester)}</dd></div>
                <div><dt>Publisher</dt><dd>{selected.publisher || 'Not verified'}</dd></div><div><dt>ISBN</dt><dd>{selected.isbn || 'Not verified'}</dd></div>
                <div><dt>Subjects</dt><dd><Names ids={selected.subject_ids} catalogue={catalogue.subjects} /></dd></div></dl>
              <h3>Topics</h3><div className="topic-list">{selected.topics.map(t => <span key={t}>{t}</span>)}</div>
              <h3>Physical inventory</h3><Inventory book={selected} catalogue={catalogue} />
              <a className="catalog-detail-link" href="#/admin">Open catalogue dashboard <ArrowRight size={16} /></a>
            </div></article> : <p>Book not found. <a href="#/explorer">Return to explorer</a></p> :
            <>
              <div className="explorer-search"><Search size={21} /><input aria-label="Global book search" placeholder="Search titles, authors, subjects, topics or ISBN…" value={query} onChange={e => { setQuery(e.target.value); setLimit(12) }} /></div>
              <div className="collection-tabs">{['All','Featured','New arrivals','Book of the Week','Saved'].map(c => <button key={c} aria-pressed={collection === c} className={collection === c ? 'active' : ''} onClick={() => { setCollection(c); setLimit(12) }}>{c}</button>)}</div>
              <div className="explorer-layout">
                <aside className={'filter-panel '+(filtersOpen ? 'filters-open' : '')}>
                  <button className="filter-heading" onClick={() => setFiltersOpen(!filtersOpen)}><SlidersHorizontal size={19} /> Filters <ChevronDown size={16} /></button>
                  <div className="filter-fields">
                    <label>Department<select value={department} onChange={e => { setDepartment(e.target.value); setLimit(12) }}><option value="all">All departments</option>{catalogue.departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
                    <label>Semester<select value={semester} onChange={e => { setSemester(e.target.value); setLimit(12) }}><option value="all">All semesters</option>{Array.from({length:8},(_,i) => <option key={i+1} value={i+1}>Semester {i+1}</option>)}<option value="reference">Reference / Semester not verified</option></select></label>
                    <label>Subject<select value={subject} onChange={e => { setSubject(e.target.value); setLimit(12) }}><option value="all">All subjects</option>{[...catalogue.subjects].sort((a,b) => a.name.localeCompare(b.name)).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
                    <button className="reset-filters" onClick={reset}>Clear filters</button>
                  </div>
                </aside>
                <div className="results-panel"><div className="results-heading"><div><h2>Catalogue</h2><p aria-live="polite">{results.length} {results.length === 1 ? 'book' : 'books'} found</p></div>
                <label className="sort-control">Sort <select value={sort} onChange={e => setSort(e.target.value)}><option value="title">Title A–Z</option><option value="reverse">Title Z–A</option><option value="author">Author A–Z</option><option value="semester">Semester</option></select></label></div>
                {results.length ? <div className="catalog-grid">{results.slice(0,limit).map(b => <CatalogueCard key={b.id} book={b} catalogue={catalogue} />)}</div> : <div className="no-results"><Filter size={24} /><h3>No matching books</h3><p>Try another search or clear the filters.</p><button className="catalog-primary" onClick={reset}>Clear filters</button></div>}
                {results.length > limit && <button className="load-more" onClick={() => setLimit(limit+12)}>Show more books <ArrowRight size={16} /></button>}
                </div>
              </div>
            </>}
        </>}
      </div>
    </main>
    <footer className="footer"><div className="container footer-bottom"><span>© {new Date().getFullYear()} SCE Digital Library · All Rights Reserved</span><span>Designed & Developed by <a href="mailto:vivekartprofile@gmail.com">VIVEK KUMAR</a></span></div></footer>
  </div>
}

