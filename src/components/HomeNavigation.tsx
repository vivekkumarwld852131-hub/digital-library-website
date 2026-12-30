import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Menu, Moon, Search, Sun, X } from 'lucide-react'
import WorkspaceLinks from './WorkspaceLinks'

export const homeNavigation = [
  ['Discover','discover'], ['Collections','collections'], ['Services','services'],
  ['Resources','resources'], ['About','about'], ['Contact','contact']
] as const
const children: Record<string, [string,string][]> = {
  collections: [['Featured books','collections'],['Departments','departments'],['Book of the Week','book-of-week'],['New arrivals','new-arrivals']],
  resources: [['Digital resources','resources'],['Academic calendar','calendar'],['Announcements','announcements']]
}
function parentSection(id: string) {
  if (id === 'ai-tools' || id === 'study-suite') return 'resources'
  if (id === 'feedback') return 'about'
  return homeNavigation.find(([,key]) => key === id || children[key]?.some(([,child]) => child === id))?.[1] || 'discover'
}
export default function HomeNavigation({ theme, toggleTheme, search }: { theme: string; toggleTheme: () => void; search: () => void }) {
  const [active, setActive] = useState('discover')
  const [mobile, setMobile] = useState(false)
  const [dropdown, setDropdown] = useState<string | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const ids = ['discover','overview','collections','departments','book-of-week','new-arrivals','resources','ai-tools','study-suite','calendar','announcements','feedback','services','about','contact']
      let current = 'discover'
      for (const id of ids) {
        const el = document.getElementById(id)
        if (el && el.getBoundingClientRect().top <= 130) current = id
      }
      setActive(parentSection(current))
    }
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update) }
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) { setDropdown(null); setMobile(false) } }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDropdown(null); setMobile(false) } }
    update(); window.addEventListener('scroll', scroll, { passive: true }); window.addEventListener('resize', scroll)
    document.addEventListener('click', close); document.addEventListener('keydown', escape)
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', scroll); window.removeEventListener('resize', scroll); document.removeEventListener('click', close); document.removeEventListener('keydown', escape) }
  }, [])
  const close = () => { setMobile(false); setDropdown(null) }
  return <div className="nav-wrap home-nav" ref={ref}><header className="nav container">
    <a className="brand" href="#discover" onClick={close} aria-label="SCE Digital Library home"><img src="/assets/sce-seal.png" alt="" /><span><strong>SCE Digital Library</strong><small>Supaul College of Engineering</small></span></a>
    <nav id="home-navigation" className={'nav-links ' + (mobile ? 'expanded' : '')} aria-label="Main navigation">
      {homeNavigation.map(([label,id]) => <div className="home-nav-item" key={id}>
        <a href={'#'+id} aria-current={active === id ? 'location' : undefined} onClick={close}>{label}</a>
        {children[id] && <><button className="nav-dropdown-toggle" aria-label={label+' sections'} aria-expanded={dropdown === id}
          aria-controls={'nav-sub-'+id} onClick={() => setDropdown(dropdown === id ? null : id)}><ChevronDown size={14} /></button>
          {dropdown === id && <div id={'nav-sub-'+id} className="home-dropdown">{children[id].map(([name,anchor]) => <a key={anchor} href={'#'+anchor} onClick={close}>{name}</a>)}</div>}</>}
      </div>)}
      <div className="mobile-workspace-link"><a href="#/settings" onClick={close}>General settings</a></div>
    </nav>
    <div className="nav-actions"><WorkspaceLinks />
      <button className="icon-button" aria-label="Search library" onClick={search}><Search size={19} /></button>
      <button className="icon-button" aria-label={'Switch to '+(theme === 'light' ? 'dark' : 'light')+' theme'} onClick={toggleTheme}>{theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</button>
      <button className="icon-button menu-button" aria-label="Toggle navigation" aria-controls="home-navigation" aria-expanded={mobile} onClick={() => { setMobile(!mobile); setDropdown(null) }}>{mobile ? <X size={20} /> : <Menu size={20} />}</button>
    </div>
  </header></div>
}
