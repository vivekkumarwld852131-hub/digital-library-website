import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ArrowUpRight, ChevronDown, ChevronUp, RotateCcw, Sparkles, X } from 'lucide-react'
import './ai-pet.css'

type Point = { x: number; y: number }
const size = { width: 94, height: 94 }
const clamp = ({ x, y }: Point): Point => ({
  x: Math.max(6, Math.min(x, window.innerWidth - size.width - 6)),
  y: Math.max(6, Math.min(y, window.innerHeight - size.height - 6))
})
const initialPosition = () => clamp({ x: window.innerWidth - size.width - 18, y: window.innerHeight - size.height - 18 })

function PetIllustration() {
  const id = useId().replace(/:/g, '')
  return <svg className="pet-illustration" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id={id+'body'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#597fb2" /><stop offset=".48" stopColor="#254e83" /><stop offset="1" stopColor="#10294c" /></linearGradient>
      <linearGradient id={id+'gold'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff1bd" /><stop offset=".52" stopColor="#e6bb72" /><stop offset="1" stopColor="#a96d32" /></linearGradient>
      <linearGradient id={id+'screen'} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#203e60" /><stop offset="1" stopColor="#0c1b32" /></linearGradient>
    </defs>
    <ellipse cx="50" cy="91" rx="28" ry="5" fill="#0d2444" opacity=".19" />
    <g className="pet-body">
      <path d="M23 53 Q12 54 13 67 Q14 73 24 70 M77 53 Q88 54 87 67 Q86 73 76 70" fill="#426a9b" stroke="#193858" strokeWidth="2" />
      <path d="M35 78 Q31 86 38 88 L45 87 L45 79 M55 79 L55 87 L62 88 Q69 86 65 78" fill="#274a76" stroke="#142e50" strokeWidth="2" />
      <path d="M50 29 L53 18" stroke="#d9ab61" strokeWidth="3" strokeLinecap="round" />
      <circle cx="54" cy="15" r="4" fill={'url(#'+id+'gold)'} />
      <path d="M24 32 Q34 25 49 30 Q66 25 77 32 L79 75 Q64 82 50 79 Q35 82 21 75 Z" fill={'url(#'+id+'body)'} stroke="#152e50" strokeWidth="2.5" />
      <path d="M25 34 Q37 29 49 34 Q64 29 75 34" fill="none" stroke="#a2bddb" strokeWidth="2" opacity=".8" />
      <path d="M50 75 L50 80 Q35 81 22 76 L22 72 Q37 77 50 75" fill={'url(#'+id+'gold)'} />
      <rect x="28" y="39" width="44" height="30" rx="11" fill={'url(#'+id+'screen)'} stroke="#86a6c6" strokeWidth="1.4" />
      <g className="pet-eyes" fill="#a8e5ff"><ellipse cx="40" cy="51" rx="3.5" ry="5" /><ellipse cx="60" cy="51" rx="3.5" ry="5" /></g>
      <path d="M45 59 Q50 64 55 59" fill="none" stroke="#ebc68a" strokeWidth="2" strokeLinecap="round" />
      <path d="M31 57 L35 57 M65 57 L69 57" stroke="#e5b888" strokeWidth="2" strokeLinecap="round" opacity=".8" />
      <path d="M24 37 L24 68" stroke="#e6bc76" strokeWidth="2" strokeLinecap="round" />
    </g>
    <g className="pet-glint" fill="#e8b96e"><path d="M82 24 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" /><circle cx="17" cy="32" r="2" /></g>
  </svg>
}

export default function AIPet() {
  const [position, setPosition] = useState<Point>(initialPosition)
  const [expanded, setExpanded] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [dragging, setDragging] = useState(false)
  const drag = useRef<{ pointer: number; start: Point; origin: Point; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  useEffect(() => {
    const resize = () => setPosition(p => clamp(p))
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])
  const openHub = () => {
    setExpanded(false)
    if (window.location.hash === '#ai-tools') document.getElementById('ai-tools')?.scrollIntoView({ behavior: document.documentElement.dataset.motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
    else window.location.hash = 'ai-tools'
  }
  const down = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    drag.current = { pointer: e.pointerId, start: { x: e.clientX, y: e.clientY }, origin: position, moved: false }
    suppressClick.current = false
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e: PointerEvent<HTMLButtonElement>) => {
    const d = drag.current
    if (!d || d.pointer !== e.pointerId) return
    const dx = e.clientX - d.start.x, dy = e.clientY - d.start.y
    if (!d.moved && Math.hypot(dx, dy) < 6) return
    d.moved = true; suppressClick.current = true; setDragging(true); setExpanded(false)
    setPosition(clamp({ x: d.origin.x + dx, y: d.origin.y + dy }))
  }
  const end = () => { drag.current = null; setDragging(false) }
  const keyboardMove = (e: KeyboardEvent<HTMLButtonElement>) => {
    const directions: Record<string, Point> = { ArrowLeft: { x: -16, y: 0 }, ArrowRight: { x: 16, y: 0 }, ArrowUp: { x: 0, y: -16 }, ArrowDown: { x: 0, y: 16 } }
    const delta = directions[e.key]
    if (delta) { e.preventDefault(); setPosition(p => clamp({ x: p.x + delta.x, y: p.y + delta.y })); setExpanded(false) }
    if (e.key === 'Escape') setExpanded(false)
  }
  const panelLeft = Math.max(8, Math.min(position.x + size.width - 214, window.innerWidth - 222))
  const panelTop = position.y > 150 ? position.y - 139 : Math.min(position.y + size.height, window.innerHeight - 139)
  return <>
    {expanded && !hidden && <div className="pet-options" style={{ left: panelLeft, top: Math.max(8, panelTop) }}>
      <div className="pet-options-title"><Sparkles size={16} /> Library companion</div>
      <button onClick={openHub}><ArrowUpRight size={16} /> Open AI Tools Hub</button>
      <button onClick={() => { setPosition(initialPosition()); setExpanded(false) }}><RotateCcw size={15} /> Reset position</button>
      <button onClick={() => { setHidden(true); setExpanded(false) }}><X size={15} /> Hide companion</button>
    </div>}
    <div className={'pet-widget'+(dragging ? ' is-dragging' : '')} style={{ left: position.x, top: position.y }}>
      {hidden ? <button className="pet-restore" aria-label="Show AI companion" onClick={() => setHidden(false)}><Sparkles size={22} /></button> : <>
        <button className="pet-main" aria-label="AI library companion. Open AI Tools Hub. Use arrow keys to move." title="Open AI Tools Hub · Drag to move"
          onPointerDown={down} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end} onKeyDown={keyboardMove}
          onClick={() => { if (suppressClick.current) { suppressClick.current = false; return }; openHub() }}><PetIllustration /></button>
        <button className="pet-toggle" aria-label={expanded ? 'Collapse companion options' : 'Expand companion options'} aria-expanded={expanded} onClick={() => setExpanded(v => !v)}>{expanded ? <ChevronDown size={15} /> : <ChevronUp size={15} />}</button>
      </>}
    </div>
  </>
}
