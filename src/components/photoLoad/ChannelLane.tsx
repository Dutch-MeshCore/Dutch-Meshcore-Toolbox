// One minute on the channel, simulated: packets at random moments at the chosen load. Packets that
// overlap are drawn hollow. Blue is ordinary traffic, red is photos.
import { useCallback, useEffect, useRef } from 'react'
import { PHOTO_MESSAGES, RADIO, busyPct, type RadioLoad } from '../../lib/photoLoad'
import { calm, prepare, useInView, useRepaint } from './canvas'

interface Packet { start: number; end: number; photo: boolean; hit: boolean }
const WINDOW_S = 60
/** The clock runs three times as fast as a real one. */
const SPEED = 3
/** Airtime of an ordinary packet at SF7, all types together (not only messages). */
const ORDINARY_AIR_S = .44

export default function ChannelLane({ radio, photos, label }: { radio: RadioLoad; photos: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const sim = useRef({ packets: [] as Packet[], clock: 0, next: [0, 0], frame: 0, last: 0, photos: 0, radio })

  const fill = useCallback(() => {
    const s = sim.current
    const until = s.clock + WINDOW_S
    s.packets = s.packets.filter(p => p.end > s.clock)
    for (const kind of [0, 1]) {
      const length = kind ? s.radio.photoAir / PHOTO_MESSAGES : ORDINARY_AIR_S * s.radio.messageAir / RADIO[7].messageAir
      const share = kind ? Math.min(2, (busyPct(s.radio, s.photos) - s.radio.busy) / 100) : s.radio.busy / 100
      if (share <= 0) { s.next[kind] = until; continue }
      while (s.next[kind] < until) {
        const p: Packet = { start: s.next[kind], end: s.next[kind] + length, photo: kind === 1, hit: false }
        for (const o of s.packets) if (o.start < p.end && p.start < o.end) o.hit = p.hit = true
        s.packets.push(p)
        s.next[kind] -= Math.log(1 - Math.random()) * length / share
      }
    }
  }, [])

  const paint = useCallback(() => {
    const p = ref.current && prepare(ref.current)
    if (!p) return
    const { g, w, h, colour } = p
    const s = sim.current
    const span = w < 600 ? WINDOW_S / 2 : WINDOW_S
    const bar = (h - 36) / 2
    for (const { start, end, photo, hit } of s.packets) {
      const x = (start - s.clock) / span * w
      if (x > w) continue
      const width = Math.max(4, (end - start) / span * w - 1)
      const y = photo ? 24 + bar : 12
      g.strokeStyle = g.fillStyle = colour(photo ? '--chart-4' : '--chart-1')
      g.lineWidth = 2
      if (hit) g.strokeRect(x + 1, y + 1, Math.max(2, width - 2), bar - 2)
      else g.fillRect(x, y, width, bar)
    }
  }, [])

  const stop = useCallback(() => {
    cancelAnimationFrame(sim.current.frame)
    sim.current.frame = sim.current.last = 0
  }, [])
  const onView = useCallback((visible: boolean) => {
    stop()
    if (!visible || calm()) return
    const s = sim.current
    const step = (now: number) => {
      if (s.last) s.clock += Math.min(.1, (now - s.last) / 1000) * SPEED
      s.last = now
      fill()
      paint()
      s.frame = requestAnimationFrame(step)
    }
    s.frame = requestAnimationFrame(step)
  }, [fill, paint, stop])

  // Another load: throw away what is on screen and start again at that load.
  useEffect(() => {
    const s = sim.current
    s.photos = photos
    s.radio = radio
    s.packets = []
    s.next = [s.clock + Math.random() * 3, s.clock + Math.random() * 2]
    fill()
    paint()
  }, [radio, photos, fill, paint])
  useRepaint(ref, paint)
  useInView(ref, onView)

  return <canvas ref={ref} className="pl-lane" role="img" aria-label={label} />
}
