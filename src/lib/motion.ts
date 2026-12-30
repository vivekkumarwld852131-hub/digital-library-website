import gsap from 'gsap'

/** Animate an element and return a cleanup function for React effects. */
export function revealElement(element: HTMLElement) {
  const context = gsap.context(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.fromTo(element, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.35 })
    }
  })
  return () => context.revert()
}

