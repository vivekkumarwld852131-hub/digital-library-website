import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'framer-motion'
import App from './App'
import Explorer from './pages/Explorer'
import RequestsPage from './pages/Requests'
import StudySuite from './pages/StudySuite'
import AiHub from './pages/AiHub'
import LibrarySettings from './pages/LibrarySettings'
import AIPet from './components/AIPet'
import { initializePreferences } from './lib/library-preferences'
import './styles.css'
import './home-premium.css'

document.documentElement.dataset.theme = localStorage.getItem('sce-theme') || 'light'
initializePreferences()

function Root() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])
  useEffect(() => {
    if (hash.startsWith('#/')) { window.scrollTo(0, 0); return }
    if (hash.length > 1) {
      const frame = requestAnimationFrame(() => document.getElementById(hash.slice(1))?.scrollIntoView())
      return () => cancelAnimationFrame(frame)
    }
  }, [hash])
  return <><div className="route-enter" key={hash.startsWith('#/') ? hash : 'home'}><Page hash={hash} /></div><AIPet /></>
}

function Page({ hash }: { hash: string }) {
  if (hash === '#/contact' || hash === '#/requests') return <RequestsPage key={hash} admin={hash === '#/requests'} />
  if (hash === '#/management-demo') return <RequestsPage admin />
  if (hash === '#/study') return <StudySuite />
  if (hash === '#/ai-tools') return <AiHub />
  if (['#/notifications', '#/feedback', '#/settings'].includes(hash)) return <LibrarySettings key={hash} />
  return hash.startsWith('#/') ? <Explorer key={hash} route={hash.slice(1)} /> : <App />
}

function MotionRoot() {
  const [reduced, setReduced] = useState(document.documentElement.dataset.motion === 'reduced')
  useEffect(() => {
    const update = () => setReduced(document.documentElement.dataset.motion === 'reduced')
    window.addEventListener('sce-preferences-change', update)
    return () => window.removeEventListener('sce-preferences-change', update)
  }, [])
  return <MotionConfig reducedMotion={reduced ? 'always' : 'user'}><Root /></MotionConfig>
}
createRoot(document.getElementById('root')!).render(<StrictMode><MotionRoot /></StrictMode>)

