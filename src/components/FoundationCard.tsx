import type { LucideIcon } from 'lucide-react'
export function FoundationCard({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return <article className="foundation-card"><Icon size={22} aria-hidden="true" /><h3>{title}</h3><p>{children}</p></article>
}

