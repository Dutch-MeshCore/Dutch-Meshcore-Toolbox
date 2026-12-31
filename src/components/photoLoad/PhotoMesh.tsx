// A mesh of 30 repeaters that passes on one message or a whole photo. The ring around a repeater is its
// transmit time for one hour: blue is ordinary traffic, red is photos.
import { useCallback, useEffect, useRef, useState } from 'react'
import { LIMIT_S, LINKS, NODES, PHOTO_MESSAGES, hopsFrom, ordinaryS, type RadioLoad } from '../../lib/photoLoad'
import { calm, prepare, useInView, useRepaint } from './canvas'

interface Sent { at: number; node: number; photo: boolean; air: number }
interface Totals { sent: number; air: number; limit: number }

export interface PhotoMeshCopy {
  mesh_label: string; send_photo: string; send_message: string; send_eight: string; reset: string
  t_sent: string; t_air: string; t_limit: string; minutes: string
}

/** The repeater next to the sender. */
const FIRST = 2
const PULSE_MS = 620

/** Another radio setting is another mesh: give it a new key. */
export default function PhotoMesh({ c, lang, radio }: { c: PhotoMeshCopy; lang: string; radio: RadioLoad }) {
  const ordinary = ordinaryS(radio) / LIMIT_S
  const ref = useRef<HTMLCanvasElement>(null)
  const [totals, setTotals] = useState<Totals>({ sent: 0, air: 0, limit: ordinary })
  const sim = useRef({ todo: [] as Sent[], pulses: [] as Sent[], photoAir: NODES.map(() => 0), sent: 0, air: 0, frame: 0, shown: false })

  const paint = useCallback(() => {
    const p = ref.current && prepare(ref.current)
    if (!p) return
    const { g, w, h, colour } = p
    const now = performance.now()
    const s = sim.current
    const small = w < 520
    const r = small ? 9 : 13
    const at = NODES.map(([x, y]) => [r + 5 + x * (w - 2 * r - 10), r + 3 + y * (h - 2 * r - 6)])
    const [blue, red, line, track, ground] = ['--chart-1', '--chart-4', '--border', '--border-strong', '--surface'].map(colour)
    const arc = (n: number, radius: number, from: number, to: number, stroke: string, width: number) => {
      g.strokeStyle = stroke
      g.lineWidth = width
      g.beginPath()
      g.arc(at[n][0], at[n][1], radius, from, to)
      g.stroke()
    }
    g.strokeStyle = line
    g.lineWidth = 1
    g.beginPath()
    for (const [a, b] of LINKS) { g.moveTo(at[a][0], at[a][1]); g.lineTo(at[b][0], at[b][1]) }
    g.stroke()
    s.pulses = s.pulses.filter(e => now - e.at < PULSE_MS)
    for (const e of s.pulses) {
      const k = Math.max(0, (now - e.at) / PULSE_MS)
      g.globalAlpha = (1 - k) * .55
      arc(e.node, r + k * (small ? 26 : 46), 0, 7, e.photo ? red : blue, 2)
    }
    g.globalAlpha = 1
    const top = -Math.PI / 2
    const turn = Math.PI * 2
    NODES.forEach((_, n) => {
      const photos = Math.min(1 - ordinary, s.photoAir[n] / LIMIT_S)
      const full = ordinary + photos >= 1
      const width = small ? 4 : 5
      g.fillStyle = full ? red : ground
      g.beginPath()
      g.arc(at[n][0], at[n][1], r, 0, 7)
      g.fill()
      arc(n, r, 0, 7, track, width)
      arc(n, r, top, top + turn * ordinary, blue, width)
      if (photos > 0) arc(n, r, top + turn * ordinary, top + turn * (ordinary + photos), red, width)
      if (full) {
        g.strokeStyle = ground
        g.lineWidth = 2.5
        g.beginPath()
        g.moveTo(at[n][0] - r * .45, at[n][1])
        g.lineTo(at[n][0] + r * .45, at[n][1])
        g.stroke()
      }
    })
  }, [ordinary])

  const advance = useCallback((until: number) => {
    const s = sim.current
    let i = 0
    for (; i < s.todo.length && s.todo[i].at <= until; i++) {
      const e = s.todo[i]
      s.sent++
      s.air += e.air
      if (e.photo) s.photoAir[e.node] += e.air
      if (s.pulses.length < 420) s.pulses.push(e)
    }
    if (!i) return
    s.todo.splice(0, i)
    setTotals({ sent: s.sent, air: s.air, limit: ordinary + Math.max(...s.photoAir) / LIMIT_S })
  }, [ordinary])

  const send = useCallback((photos: number) => {
    const s = sim.current
    const start = performance.now()
    const photo = photos > 0
    const gap = photos > 1 ? 22 : 140
    const hops = hopsFrom(FIRST)
    for (let i = 0; i < (photo ? PHOTO_MESSAGES * photos : 1); i++) {
      hops.forEach((h, node) => s.todo.push({
        at: start + i * gap + h * 95 + Math.random() * 80, node, photo, air: photo ? radio.photoAir / PHOTO_MESSAGES : radio.messageAir,
      }))
    }
    s.todo.sort((a, b) => a.at - b.at)
    if (calm()) {
      advance(Infinity)
      s.pulses = []
      paint()
      return
    }
    if (s.frame) return
    const step = () => {
      advance(performance.now())
      paint()
      s.frame = s.todo.length || s.pulses.length ? requestAnimationFrame(step) : 0
    }
    s.frame = requestAnimationFrame(step)
  }, [advance, paint, radio])

  const reset = () => {
    Object.assign(sim.current, { todo: [], pulses: [], photoAir: NODES.map(() => 0), sent: 0, air: 0 })
    setTotals({ sent: 0, air: 0, limit: ordinary })
    paint()
  }

  // The first photo goes out by itself when the mesh comes into view.
  const onView = useCallback((visible: boolean) => {
    if (!visible || sim.current.shown) return
    sim.current.shown = true
    if (!calm()) send(1)
  }, [send])

  useRepaint(ref, paint)
  useInView(ref, onView)
  useEffect(() => {
    const s = sim.current
    return () => { cancelAnimationFrame(s.frame); s.frame = 0 }
  }, [])

  const seconds = totals.air < 100
    ? `${Math.round(totals.air)} s`
    : `${(totals.air / 60).toLocaleString(lang, { maximumFractionDigits: totals.air < 600 ? 1 : 0 })} ${c.minutes}`
  return (
    <>
      <canvas ref={ref} className="pl-mesh" role="img" aria-label={c.mesh_label} />
      <div className="gs-links">
        <button type="button" className="btn btn-primary" onClick={() => send(1)}>{c.send_photo}</button>
        <button type="button" className="btn" onClick={() => send(0)}>{c.send_message}</button>
        <button type="button" className="btn" onClick={() => send(8)}>{c.send_eight}</button>
        <button type="button" className="btn btn-quiet" onClick={reset}>{c.reset}</button>
      </div>
      <dl className="pl-totals">
        <div><dt>{c.t_sent}</dt><dd>{totals.sent.toLocaleString(lang)}</dd></div>
        <div><dt>{c.t_air}</dt><dd>{seconds}</dd></div>
        <div><dt>{c.t_limit}</dt><dd>{Math.round(totals.limit * 100)}%</dd></div>
      </dl>
    </>
  )
}
