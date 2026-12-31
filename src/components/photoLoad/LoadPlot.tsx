// Channel load and own transmit time against photos per hour, with a marker at the chosen number.
import { useEffect, useRef, useState } from 'react'
import { LIMIT_PCT, busyPct, ownPct, type RadioLoad } from '../../lib/photoLoad'

const MAX = 20
const H = 300
const [L, R, T, B] = [44, 14, 16, 46]

export interface LoadPlotCopy { plot_label: string; p_axis: string; busy: string; own: string; p_limit: string }

export default function LoadPlot({ radio, photos, c }: { radio: RadioLoad; photos: number; c: LoadPlotCopy }) {
  const ref = useRef<SVGSVGElement>(null)
  const [w, setW] = useState(560)
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))))
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [])
  const x = (n: number) => L + n / MAX * (w - L - R)
  const y = (pct: number) => H - B - pct / 100 * (H - T - B)
  const busy = (n: number) => busyPct(radio, n)
  const own = (n: number) => ownPct(radio, n)
  /** Photos per hour at which the channel is this busy. */
  const photosAt = (pct: number) => (pct - busy(0)) / (busy(1) - busy(0))
  const line = (f: (n: number) => number, to: number) => `M${x(0)} ${y(f(0))}L${x(to)} ${y(f(to))}`
  const n = Math.min(MAX, photos)
  return (
    <svg ref={ref} className="pl-plot" height={H} role="img" aria-label={c.plot_label}>
      {[0, 25, 50, 75, 100].map(v => (
        <g key={v}>
          <path className="pl-grid" d={`M${L} ${y(v)}H${w - R}`} />
          <text x={L - 6} y={y(v) + 5} textAnchor="end">{v}%</text>
        </g>
      ))}
      {[0, 5, 10, 15, 20].map(v => <text key={v} x={x(v)} y={H - B + 20} textAnchor="middle">{v}</text>)}
      <text x={(L + w - R) / 2} y={H - 4} textAnchor="middle">{c.p_axis}</text>
      <path className="pl-limit" d={`M${L} ${y(LIMIT_PCT)}H${w - R}`} />
      <path className="pl-line pl-photo" d={line(busy, Math.min(MAX, photosAt(100)))} />
      <path className="pl-line pl-ordinary" d={line(own, MAX)} />
      <path className="pl-now" d={`M${x(n)} ${T}V${H - B}`} />
      <text className="pl-name" x={x(9) + 12} y={y(busy(9)) + 18}>{c.busy}</text>
      <text className="pl-name" x={w - R} y={y(own(17)) - 14} textAnchor="end">{c.own}</text>
      <text x={w - R} y={y(LIMIT_PCT) + 18} textAnchor="end">{c.p_limit}</text>
      <circle className="pl-dot pl-photo" cx={x(n)} cy={y(Math.min(100, busy(n)))} r={6} />
      <circle className="pl-dot pl-ordinary" cx={x(n)} cy={y(own(n))} r={6} />
    </svg>
  )
}
