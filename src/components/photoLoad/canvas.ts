// The canvas parts that the two animations share: sharp pixels, the colours of the mode, and calm visitors.
import { useEffect, type RefObject } from 'react'

/** The visitor asked for less motion, in the system or in the accessibility settings of the site. */
export const calm = () =>
  document.documentElement.dataset.motion === 'reduce' ||
  (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)

/** The size and the context, at the pixels of this screen. Null where there is no canvas (tests). */
export function prepare(canvas: HTMLCanvasElement) {
  const ratio = window.devicePixelRatio || 1
  const w = canvas.clientWidth
  const h = canvas.clientHeight
  if (!w || !h) return null
  const g = canvas.getContext('2d')
  if (!g) return null
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) {
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
  }
  g.setTransform(ratio, 0, 0, ratio, 0, 0)
  g.clearRect(0, 0, w, h)
  const style = getComputedStyle(canvas)
  const colour = (token: string) => style.getPropertyValue(token).trim()
  return { g, w, h, colour }
}

/** Paint again when the canvas changes size or the visitor picks another mode. `paint` must be stable. */
export function useRepaint(ref: RefObject<HTMLCanvasElement>, paint: () => void) {
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || typeof ResizeObserver === 'undefined') return
    const size = new ResizeObserver(paint)
    size.observe(canvas)
    const mode = new MutationObserver(paint)
    mode.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-contrast'] })
    return () => { size.disconnect(); mode.disconnect() }
  }, [ref, paint])
}

/** Calls back when the canvas comes into view or leaves it. `onChange` must be stable. */
export function useInView(ref: RefObject<HTMLCanvasElement>, onChange: (visible: boolean) => void) {
  useEffect(() => {
    if (!ref.current || typeof IntersectionObserver === 'undefined') return
    const io = new IntersectionObserver(entries => onChange(entries[entries.length - 1].isIntersecting), { threshold: .3 })
    io.observe(ref.current)
    return () => { io.disconnect(); onChange(false) }
  }, [ref, onChange])
}
