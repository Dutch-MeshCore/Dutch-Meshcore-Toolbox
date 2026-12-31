// A figure whose CSS animation waits until the visitor has scrolled to it.
import { useEffect, useRef, useState, type ReactNode } from 'react'

export default function WhenSeen({ className, label, children }: { className: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(typeof IntersectionObserver === 'undefined')
  useEffect(() => {
    if (seen || !ref.current) return
    const io = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) setSeen(true) }, { threshold: .5 })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [seen])
  return <div ref={ref} className={`${className}${seen ? '' : ' pl-waiting'}`} role="img" aria-label={label}>{children}</div>
}
