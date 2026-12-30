import { useEffect, useState, type FormEvent } from 'react'
import { Bell, Check, CheckCheck, ChevronRight, Globe, Mail, Moon, Settings2, Star, Sun, UserRound, X } from 'lucide-react'
import { kindLabels, noticeKinds, useLibraryWorkspace, type LibraryNotice, type Preferences, type Review } from '../lib/library-preferences'
import { collectNotices } from '../lib/library-notices'
import { supabase } from '../lib/supabase'
import './library-settings.css'

type Tab = 'Notifications' | 'Feedback' | 'Settings' | 'Moderation'
const icons = { Notifications: Bell, Feedback: Star, Settings: Settings2, Moderation: CheckCheck }
const hindi: Record<string, string> = {
  Notifications: 'सूचनाएँ', Feedback: 'प्रतिक्रिया', Settings: 'सेटिंग्स', Moderation: 'समीक्षा प्रबंधन',
  'Library workspace': 'लाइब्रेरी कार्यक्षेत्र', 'Notification centre': 'सूचना केंद्र',
  'General preferences': 'सामान्य प्राथमिकताएँ', 'All': 'सभी', 'Unread': 'अपठित', 'Read': 'पढ़ी गई',
  'Save preferences': 'प्राथमिकताएँ सहेजें', 'Submit review': 'समीक्षा भेजें',
  'Profile & appearance': 'प्रोफ़ाइल और रूप', 'Display name': 'प्रदर्शित नाम',
  'light': 'हल्का', 'dark': 'गहरा', 'Notifications & email': 'सूचनाएँ और ईमेल',
  'New arrivals': 'नई पुस्तकें', 'Book of the Week': 'सप्ताह की पुस्तक', 'Announcements': 'घोषणाएँ',
  'Request updates': 'अनुरोध अपडेट', 'Appointments': 'नियुक्तियाँ', 'Study reminders': 'अध्ययन अनुस्मारक',
  'Prefer email updates': 'ईमेल अपडेट पसंद करें', 'Language & calendar': 'भाषा और कैलेंडर',
  'Workspace language': 'कार्यस्थल की भाषा', 'Week starts on': 'सप्ताह शुरू होता है',
  'Monday': 'सोमवार', 'Sunday': 'रविवार', 'Study timer & accessibility': 'अध्ययन टाइमर और सुलभता',
  'Focus minutes': 'अध्ययन के मिनट', 'Break minutes': 'विश्राम के मिनट',
  'Reduce motion': 'एनीमेशन कम करें', 'Larger text': 'बड़ा पाठ', 'Mark all read': 'सभी पढ़े हुए चिह्नित करें',
  'Write a review': 'समीक्षा लिखें', 'Book or service': 'पुस्तक या सेवा',
  'Review or suggestion': 'समीक्षा या सुझाव', 'Save private draft': 'निजी मसौदा सहेजें'
}
export default function LibrarySettings() {
  const { workspace, save, userId, ready, sync } = useLibraryWorkspace()
  const [tab, setTab] = useState<Tab>(location.hash === '#/notifications' ? 'Notifications' : location.hash === '#/feedback' ? 'Feedback' : 'Settings')
  const [prefs, setPrefs] = useState<Preferences>(workspace.preferences)
  const [filter, setFilter] = useState('All')
  const [kind, setKind] = useState('All')
  const [message, setMessage] = useState('')
  const [admin, setAdmin] = useState(false)
  const [remoteReviews, setRemoteReviews] = useState<Review[]>([])
  const [reviewError, setReviewError] = useState('')
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [rating, setRating] = useState(5)
  const [editingDraft, setEditingDraft] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const t = (s: string) => workspace.preferences.language === 'hi' ? hindi[s] || s : s
  useEffect(() => { setPrefs(workspace.preferences) }, [workspace.preferences])
  useEffect(() => {
    if (!supabase) return
    const client = supabase
    const update = () => { void client.auth.getSession().then(({ data }) => {
      setAdmin(data.session?.user.app_metadata?.role === 'admin')
    }) }
    update()
    const { data } = client.auth.onAuthStateChange(update)
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!ready) return
    let active = true
    const refresh = async () => {
      const incoming = await collectNotices(userId)
      if (!active) return
      const prior = new Map(workspace.notices.map(n => [n.id, n]))
      for (const n of incoming) if (!prior.has(n.id)) prior.set(n.id, n)
      const notices = [...prior.values()].sort((a,b) => b.at.localeCompare(a.at)).slice(0,100)
      if (JSON.stringify(notices) !== JSON.stringify(workspace.notices)) {
        await save({ ...workspace, notices })
      }
    }
    void refresh()
    const timer = window.setInterval(() => void refresh(), 60000)
    return () => { active = false; clearInterval(timer) }
  }, [ready, userId, workspace, save])
  useEffect(() => {
    if (!supabase || !userId || (tab !== 'Feedback' && tab !== 'Moderation')) return
    let active = true
    const client = supabase
    let query = client.from('reviews').select('id,title,rating,body,status,created_at').order('created_at', { ascending: false }).limit(100)
    if (tab !== 'Moderation' || !admin) query = query.eq('user_id', userId)
    void query.then(({ data, error }) => {
      if (!active) return
      setReviewError(error ? 'Review service unavailable. Please try again later.' : '')
      setRemoteReviews((data || []).map(r => ({ ...r, at: r.created_at } as Review)))
    })
    return () => { active = false }
  }, [userId, tab, admin])
  const updateNotices = async (fn: (n: LibraryNotice) => LibraryNotice) => {
    await save({ ...workspace, notices: workspace.notices.map(fn) })
  }
  const savePrefs = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true)
    const ok = await save({ ...workspace, preferences: prefs })
    setMessage(ok ? 'Preferences saved.' : 'Saved on this device. Cloud sync failed.'); setBusy(false)
  }
  const submitReview = async (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !body.trim()) return
    const review: Review = { id: crypto.randomUUID(), title: title.trim(), body: body.trim(), rating, status: 'Pending', at: new Date().toISOString() }
    setBusy(true)
    if (userId && supabase) {
      const { error } = await supabase.from('reviews').insert({ id: review.id, user_id: userId, title: review.title, body: review.body, rating, status: 'Pending' })
      if (error) { setMessage('Review could not be submitted. The review service may be unavailable.'); setBusy(false); return }
      if (editingDraft) await save({ ...workspace, reviews: workspace.reviews.filter(r => r.id !== editingDraft) })
      setRemoteReviews(r => [review, ...r]); setMessage('Review submitted for moderation.')
    } else {
      await save({ ...workspace, reviews: [review, ...workspace.reviews.filter(r => r.id !== editingDraft)].slice(0,30) })
      setMessage('Draft saved on this device. Sign in to submit a review.')
    }
    setTitle(''); setBody(''); setRating(5); setEditingDraft(null); setBusy(false)
  }
  const saveDraft = async () => {
    if (!title.trim() || !body.trim()) { setMessage('Enter a book or service and a review first.'); return }
    const draft: Review = { id: editingDraft || crypto.randomUUID(), title: title.trim(), body: body.trim(), rating, status: 'Pending', at: new Date().toISOString() }
    const ok = await save({ ...workspace, reviews: [draft, ...workspace.reviews.filter(r => r.id !== draft.id)].slice(0,30) })
    setMessage(ok ? 'Private draft saved.' : 'Draft saved on this device. Cloud sync failed.')
    setTitle(''); setBody(''); setRating(5); setEditingDraft(null)
  }
  const moderate = async (id: string, status: Review['status']) => {
    if (!supabase || !admin) return
    const { data, error } = await supabase.from('reviews').update({ status }).eq('id', id).select('id,status')
    if (error || !data?.length) { setMessage('Review update was not saved.'); return }
    setRemoteReviews(rs => rs.map(r => r.id === id ? { ...r, status } : r)); setMessage('Review updated.')
  }
  const signIn = async (e: FormEvent) => {
    e.preventDefault()
    if (!supabase) { setMessage('Supabase is not configured.'); return }
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: location.origin + location.pathname } })
    setMessage(error ? 'Sign-in link could not be sent.' : 'Check your email for the sign-in link, then return to Settings.')
  }
  const notices = workspace.notices.filter(n => workspace.preferences.notifications[n.kind] &&
    (filter === 'All' || (filter === 'Read' ? n.read : !n.read)) && (kind === 'All' || n.kind === kind))
  const unread = workspace.notices.filter(n => !n.read && workspace.preferences.notifications[n.kind]).length
  const changeTab = (next: Tab) => { setTab(next); setMessage('') }
  return <div className="workspace-app">
    <div className="nav-wrap workspace-nav"><header className="nav container">
      <a className="brand" href="#discover"><img src="/assets/sce-seal.png" alt="" /><span><strong>SCE Digital Library</strong><small>Supaul College of Engineering</small></span></a>
      <a href="#discover" className="workspace-home">Library home <ChevronRight size={15} /></a>
    </header></div>
    <section className="workspace-hero"><div className="container"><div className="kicker"><span /> PERSONAL WORKSPACE</div>
      <h1>{t('Library workspace')}</h1><p>Manage updates, share feedback and personalize your library experience.</p>
    </div></section>
    <div className="container workspace-layout">
      <nav className="workspace-tabs" aria-label="Workspace sections">
        {(['Notifications','Feedback','Settings', ...(admin ? ['Moderation'] : [])] as Tab[]).map(item => {
          const Icon = icons[item]
          return <button key={item} aria-current={tab === item ? 'page' : undefined} onClick={() => changeTab(item)}>
            <Icon size={19} /> {t(item)} {item === 'Notifications' && unread > 0 && <b>{unread}</b>}
          </button>
        })}
        <small>{sync}</small>
      </nav>
      <main className="workspace-panel">
        {message && <div className="workspace-message" role="status">{message}<button aria-label="Dismiss message" onClick={() => setMessage('')}><X size={16} /></button></div>}
        {tab === 'Notifications' && <>
          <div className="workspace-heading"><div><div className="workspace-eyebrow">UPDATES</div><h2>{t('Notification centre')}</h2><p>{unread} unread updates</p></div>
            <button className="workspace-button" disabled={!unread} onClick={() => void updateNotices(n => ({ ...n, read: true }))}><CheckCheck size={17} /> {t('Mark all read')}</button></div>
          <div className="workspace-filters">{['All','Unread','Read'].map(f => <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{t(f)}</button>)}
            <select aria-label="Filter notification type" value={kind} onChange={e => setKind(e.target.value)}><option>All</option>{noticeKinds.map(k => <option key={k} value={k}>{kindLabels[k]}</option>)}</select></div>
          {notices.length ? <div className="notice-list">{notices.map(n => <article className={'notice-item ' + (!n.read ? 'unread' : '')} key={n.id}>
            <div className="notice-symbol"><Bell size={19} /></div><div><small>{kindLabels[n.kind]} · {new Date(n.at).toLocaleString()}</small><h3>{n.title}</h3><p>{n.body}</p>
              {n.href && <a href={n.href} onClick={() => void updateNotices(x => x.id === n.id ? { ...x, read: true } : x)}>View details <ChevronRight size={14} /></a>}</div>
            <button className="notice-read" aria-label={n.read ? 'Mark unread' : 'Mark read'} onClick={() => void updateNotices(x => x.id === n.id ? { ...x, read: !x.read } : x)}>{n.read ? 'Unread' : <><Check size={15} /> Read</>}</button>
          </article>)}</div> : <div className="workspace-empty"><Bell size={28} /><h3>No notifications here</h3><p>Library updates and study reminders will appear when available.</p></div>}
        </>}
        {tab === 'Settings' && <>
          <div className="workspace-heading"><div><div className="workspace-eyebrow">PREFERENCES</div><h2>{t('General preferences')}</h2><p>Personalize your workspace.</p></div></div>
          <form className="workspace-form" onSubmit={savePrefs}>
            <fieldset><legend><UserRound size={18} /> {t('Profile & appearance')}</legend>
              <label>{t('Display name')}<input maxLength={80} value={prefs.name} onChange={e => setPrefs({ ...prefs, name: e.target.value })} /></label>
              <div className="workspace-filters">{(['light','dark'] as const).map(theme => <button type="button" key={theme} aria-pressed={prefs.theme === theme} onClick={() => setPrefs({ ...prefs, theme })}>{theme === 'light' ? <Sun size={16} /> : <Moon size={16} />} {t(theme)}</button>)}</div>
            </fieldset>
            <fieldset><legend><Bell size={18} /> {t('Notifications & email')}</legend>
              {noticeKinds.map(k => <label className="workspace-check" key={k}><input type="checkbox" checked={prefs.notifications[k]} onChange={e => setPrefs({ ...prefs, notifications: { ...prefs.notifications, [k]: e.target.checked } })} /> {t(kindLabels[k])}</label>)}
              <label className="workspace-check"><input type="checkbox" checked={prefs.email} onChange={e => setPrefs({ ...prefs, email: e.target.checked })} /> {t('Prefer email updates')}</label>
              <small>Email preference is saved. Delivery requires a configured email service.</small>
            </fieldset>
            <fieldset><legend><Globe size={18} /> {t('Language & calendar')}</legend>
              <label>{t('Workspace language')}<select value={prefs.language} onChange={e => setPrefs({ ...prefs, language: e.target.value as Preferences['language'] })}><option value="en">English</option><option value="hi">हिन्दी</option></select></label>
              <label>{t('Week starts on')}<select value={prefs.weekStarts} onChange={e => setPrefs({ ...prefs, weekStarts: e.target.value as Preferences['weekStarts'] })}><option value="monday">{t('Monday')}</option><option value="sunday">{t('Sunday')}</option></select></label>
            </fieldset>
            <fieldset><legend>{t('Study timer & accessibility')}</legend>
              <div className="workspace-fields"><label>{t('Focus minutes')}<input type="number" min={1} max={180} required value={prefs.focus} onChange={e => setPrefs({ ...prefs, focus: Number(e.target.value) })} /></label>
              <label>{t('Break minutes')}<input type="number" min={1} max={60} required value={prefs.breakMinutes} onChange={e => setPrefs({ ...prefs, breakMinutes: Number(e.target.value) })} /></label></div>
              <label className="workspace-check"><input type="checkbox" checked={prefs.reducedMotion} onChange={e => setPrefs({ ...prefs, reducedMotion: e.target.checked })} /> {t('Reduce motion')}</label>
              <label className="workspace-check"><input type="checkbox" checked={prefs.largeText} onChange={e => setPrefs({ ...prefs, largeText: e.target.checked })} /> {t('Larger text')}</label>
            </fieldset>
            <button className="workspace-primary" disabled={!ready || busy}>{t('Save preferences')}</button>
          </form>
          {supabase && <section className="workspace-account"><h3>Account sync</h3>{userId ? <button className="workspace-button" onClick={() => void supabase?.auth.signOut()}>Sign out</button> :
            <form className="workspace-fields" onSubmit={signIn}><label>Email for sign-in link<input type="email" required value={email} onChange={e => setEmail(e.target.value)} /></label><button className="workspace-button"><Mail size={16} /> Send link</button></form>}</section>}
        </>}
        {tab === 'Feedback' && <>
          <div className="workspace-heading"><div><div className="workspace-eyebrow">YOUR EXPERIENCE</div><h2>{t('Feedback')}</h2><p>Rate a book or library service and share your thoughts.</p></div></div>
          <form className="workspace-form" onSubmit={submitReview}><fieldset><legend>Write a review</legend>
            <div className="star-picker" role="group" aria-label="Rating">{[1,2,3,4,5].map(n => <button type="button" key={n} aria-label={n + ' stars'} aria-pressed={rating === n} onClick={() => setRating(n)}><Star size={27} fill={n <= rating ? 'currentColor' : 'none'} /></button>)}</div>
            <label>Book or service<input required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} /></label>
            <label>Review or suggestion<textarea required maxLength={2000} rows={5} value={body} onChange={e => setBody(e.target.value)} /></label>
            {userId ? <><button className="workspace-primary" disabled={busy || !ready}>{t('Submit review')}</button>
              <button type="button" className="workspace-button" disabled={busy || !ready} onClick={() => void saveDraft()}>{t('Save private draft')}</button></> :
              <button className="workspace-primary" disabled={busy || !ready}>{t('Save private draft')}</button>}
          </fieldset></form>
          <h3>Your {userId ? 'reviews' : 'local drafts'}</h3>
          {reviewError && userId && <p role="status">{reviewError}</p>}
          {(userId ? remoteReviews : workspace.reviews).map(r => <article className="review-row" key={r.id}><strong>{r.title} · {r.rating}/5</strong><small>{userId ? r.status : 'Private draft'}</small><p>{r.body}</p>
            {!userId && <button className="workspace-button" onClick={() => void save({ ...workspace, reviews: workspace.reviews.filter(x => x.id !== r.id) })}>Delete draft</button>}</article>)}
          {userId && workspace.reviews.length > 0 && <h3>Private drafts</h3>}
          {userId && workspace.reviews.map(r => <article className="review-row" key={r.id}><strong>{r.title} · {r.rating}/5</strong><p>{r.body}</p>
            <button className="workspace-button" onClick={() => { setEditingDraft(r.id); setTitle(r.title); setBody(r.body); setRating(r.rating) }}>Edit draft</button>{' '}
            <button className="workspace-button" onClick={() => void save({ ...workspace, reviews: workspace.reviews.filter(x => x.id !== r.id) })}>Delete draft</button></article>)}
        </>}
        {tab === 'Moderation' && admin && <><h2>Review management</h2>{reviewError && <p role="status">{reviewError}</p>}
          {remoteReviews.map(r => <article className="review-row" key={r.id}><strong>{r.title} · {r.rating}/5</strong><small>{r.status}</small><p>{r.body}</p>
            <div className="workspace-filters"><button onClick={() => void moderate(r.id, 'Published')}>Publish</button><button onClick={() => void moderate(r.id, 'Rejected')}>Reject</button></div></article>)}</>}
      </main>
    </div>
  </div>
}
