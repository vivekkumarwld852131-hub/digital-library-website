import { ArrowUp, ArrowUpRight, Bell, BookOpen, CalendarDays, Compass, GraduationCap, Layers3, Mail, Settings2, Sparkles, Star, Timer } from 'lucide-react'

const groups = [
  { title: 'Explore library', links: [
    { label: 'Discover', href: '#discover', icon: Compass },
    { label: 'Book collections', href: '#collections', icon: BookOpen },
    { label: 'Digital resources', href: '#resources', icon: Layers3 },
    { label: 'Library services', href: '#services', icon: GraduationCap },
    { label: 'About the library', href: '#about', icon: Star },
  ] },
  { title: 'Student workspace', links: [
    { label: 'AI Tools Hub', href: '#/ai-tools', icon: Sparkles },
    { label: 'Study Suite', href: '#/study', icon: Timer },
    { label: 'Academic calendar', href: '#calendar', icon: CalendarDays },
    { label: 'Notifications', href: '#/notifications', icon: Bell },
    { label: 'General settings', href: '#/settings', icon: Settings2 },
  ] },
]

function BookIllustration() {
  return <svg className="footer-books" viewBox="0 0 220 110" fill="none" aria-hidden="true">
    <g className="footer-book-layer layer-bottom">
      <path d="M24 71 155 57 194 72 62 89Z" fill="#477398" stroke="#83a4bd" />
      <path d="M62 89 194 72 194 84 62 102Z" fill="#e2d2b6" />
      <path d="m24 71 38 18v13L24 84Z" fill="#254b6b" stroke="#83a4bd" />
      <path d="m67 95 122-17m-122 21 122-17" stroke="#b9a58a" strokeWidth="1" />
      <path d="m24 84 38 18 132-18" stroke="#83a4bd" strokeWidth="2" />
    </g>
    <g className="footer-book-layer layer-middle">
      <path d="m39 48 121-13 34 14-122 15Z" fill="#b59055" stroke="#e1bb7a" />
      <path d="m72 64 122-15v11L72 76Z" fill="#f0dfc0" />
      <path d="m39 48 33 16v12L39 60Z" fill="#88602d" stroke="#d5aa68" />
      <path d="m76 69 113-14m-113 18 113-14" stroke="#c7af8c" />
      <path d="m39 60 33 16 122-16" stroke="#e1bb7a" strokeWidth="2" />
    </g>
    <g className="footer-book-layer layer-top">
      <path d="m52 26 107-11 30 13-107 14Z" fill="#6389a8" stroke="#9cb9d1" />
      <path d="m82 42 107-14v11L82 53Z" fill="#e8d9be" />
      <path d="m52 26 30 16v11L52 38Z" fill="#345e80" stroke="#8cacc6" />
      <path d="m86 47 98-13m-98 16 98-13" stroke="#c4af90" />
      <path d="m52 38 30 15 107-14" stroke="#9cb9d1" strokeWidth="2" />
      <path d="m91 24 31-4 14 6-32 4Z" stroke="#e6c690" strokeWidth="1.5" />
    </g>
    <g className="footer-sparkles" stroke="#e5c48a" strokeWidth="1.5" strokeLinecap="round">
      <path d="M27 20v10m-5-5h10M201 13v8m-4-4h8" /><circle cx="39" cy="13" r="1.5" fill="#e5c48a" />
    </g>
  </svg>
}

export default function LibraryFooter() {
  return <footer className="footer library-footer">
    <div className="container library-footer-grid">
      <div className="footer-identity">
        <a className="brand" href="#discover"><img src="/assets/sce-seal.png" alt="" /><span><strong>SCE Digital Library</strong><small>Supaul College of Engineering</small></span></a>
        <p>Knowledge and research at Supaul College of Engineering, Bihar.</p>
        <BookIllustration />
      </div>
      {groups.map(group => <div className="footer-link-group" key={group.title}>
        <h2>{group.title}</h2>
        <div>{group.links.map(({ label,href,icon: Icon }) => <a key={href} href={href}><Icon size={16} aria-hidden="true" />{label}</a>)}</div>
      </div>)}
      <div className="footer-contact-block"><h2>Library contact</h2>
        <a className="footer-email" href="mailto:vivekartprofile@gmail.com"><Mail size={18} aria-hidden="true" /><span>vivekartprofile@gmail.com</span><ArrowUpRight size={15} aria-hidden="true" /></a>
        <a className="footer-back-top" href="#discover"><ArrowUp size={15} /> Back to top</a>
      </div>
    </div>
    <div className="container footer-bottom"><span>© {new Date().getFullYear()} SCE Digital Library · All Rights Reserved</span>
      <span>Designed &amp; Developed by <a href="mailto:vivekartprofile@gmail.com">VIVEK KUMAR</a></span></div>
  </footer>
}
