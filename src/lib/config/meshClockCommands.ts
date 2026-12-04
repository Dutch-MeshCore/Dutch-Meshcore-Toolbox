// Canonical model + command builders/parsers for DMC repeater mesh clock sync
// (`clock mesh`): a repeater without GPS, NTP or a backed-up clock sets its clock
// from the timestamps in signed adverts. Repeater only; firmware without it does
// not answer `clock mesh` with a status line, which hides the panel.

export const MESH_CLOCK_QUORUM = { min: 3, max: 16, def: 5 } as const
export const MESH_CLOCK_WINDOW = { min: 10, max: 3600, def: 300 } as const   // seconds
export const MESH_CLOCK_TIMEOUT = { min: 10, max: 1440, def: 360 } as const  // minutes

export interface MeshClockSettings {
  enabled: boolean
  quorum: number
  window: number
  timeout: number
  /**
   * The node only reports quorum/window/timeout while sync is on and not in standby.
   * False: the three values are the firmware defaults, not read from the node.
   */
  paramsKnown: boolean
}

export function defaultMeshClockSettings(): MeshClockSettings {
  return {
    enabled: false,
    quorum: MESH_CLOCK_QUORUM.def,
    window: MESH_CLOCK_WINDOW.def,
    timeout: MESH_CLOCK_TIMEOUT.def,
    paramsKnown: false,
  }
}

export function cloneMeshClockSettings(s: MeshClockSettings): MeshClockSettings {
  return { ...s }
}

export interface MeshClockStatus {
  enabled: boolean
  state: 'off' | 'waiting' | 'synced' | 'standby'
  /** Standby reason: `clock already set`, `set by admin`, `GPS` or `set elsewhere`. */
  reason: string | null
  sources: number | null
  quorum: number | null
  window: number | null
  timeout: number | null
  /** `14:00 4/12/2026`, or null for never / not shown. */
  last: string | null
  /** Step of the last sync, e.g. `+2y202d`. */
  step: string | null
  /** The node's clock, `14:02 4/12/2026` (UTC). */
  now: string | null
}

const strip = (s: string): string => s.replace(/^>\s*/, '').trim()

const NOW_RE = /,\s*now\s+(.+?)\s+UTC\s*$/i
const RUN_RE = /^on,\s*(waiting|synced),\s*src\s+(\d+)\/(\d+)\s+w(\d+)s\s+t(\d+)m,\s*last\s+(never|\d{1,2}:\d{2}\s+\d{1,2}\/\d{1,2}\/\d{4})(?:\s+([+-][^,\s]+))?/i
const STANDBY_RE = /^on,\s*standby\s*\(([^)]*)\)/i
const OFF_RE = /^off\b/i

/**
 * Parse the `clock mesh` status line:
 *   `> on, waiting, src 3/5 w300s t360m, last never, now 20:50 15/5/2024 UTC`
 *   `> on, synced, src 0/5 w300s t360m, last 14:00 4/12/2026 +2y202d, now 14:02 4/12/2026 UTC`
 *   `> on, standby (set by admin), now 14:02 4/12/2026 UTC`
 *   `> off, now 14:02 4/12/2026 UTC`
 * Null when the reply is not a mesh clock status (older firmware).
 */
export function parseMeshClockStatus(reply: string): MeshClockStatus | null {
  const s = strip(reply)
  const now = s.match(NOW_RE)?.[1] ?? null
  const run = s.match(RUN_RE)
  if (run) {
    return {
      enabled: true,
      state: run[1].toLowerCase() as 'waiting' | 'synced',
      reason: null,
      sources: parseInt(run[2], 10),
      quorum: parseInt(run[3], 10),
      window: parseInt(run[4], 10),
      timeout: parseInt(run[5], 10),
      last: run[6].toLowerCase() === 'never' ? null : run[6],
      step: run[7] ?? null,
      now,
    }
  }
  const standby = s.match(STANDBY_RE)
  if (standby) {
    return {
      enabled: true, state: 'standby', reason: standby[1].trim(),
      sources: null, quorum: null, window: null, timeout: null, last: null, step: null, now,
    }
  }
  if (OFF_RE.test(s) && now !== null) {
    return {
      enabled: false, state: 'off', reason: null,
      sources: null, quorum: null, window: null, timeout: null, last: null, step: null, now,
    }
  }
  return null
}

/** Settings from a status reply; quorum/window/timeout fall back to defaults when not shown. */
export function meshClockSettingsFromStatus(st: MeshClockStatus): MeshClockSettings {
  const d = defaultMeshClockSettings()
  const known = st.quorum !== null && st.window !== null && st.timeout !== null
  return {
    enabled: st.enabled,
    quorum: st.quorum ?? d.quorum,
    window: st.window ?? d.window,
    timeout: st.timeout ?? d.timeout,
    paramsKnown: known,
  }
}

export type MeshClockError = 'quorum' | 'window' | 'timeout'

const inRange = (v: number, r: { min: number; max: number }) => Number.isInteger(v) && v >= r.min && v <= r.max

export function validateMeshClock(s: MeshClockSettings): MeshClockError | null {
  if (!inRange(s.quorum, MESH_CLOCK_QUORUM)) return 'quorum'
  if (!inRange(s.window, MESH_CLOCK_WINDOW)) return 'window'
  if (!inRange(s.timeout, MESH_CLOCK_TIMEOUT)) return 'timeout'
  return null
}

/**
 * Commands turning `base` (the device snapshot) into `next`. Each parameter is sent
 * only when it changed and is in range; the switch goes last so sync starts with the
 * new parameters. When the node did not report its parameters (sync off or standby),
 * any change sends all three, so the node ends up with exactly what the panel shows.
 */
export function buildMeshClockCommands(next: MeshClockSettings, base: MeshClockSettings): string[] {
  const cmds: string[] = []
  const changed = next.quorum !== base.quorum || next.window !== base.window || next.timeout !== base.timeout
  const all = !base.paramsKnown && (changed || next.enabled !== base.enabled)
  const send = (a: number, b: number) => all || a !== b
  if (send(next.quorum, base.quorum) && inRange(next.quorum, MESH_CLOCK_QUORUM)) cmds.push(`clock mesh quorum ${next.quorum}`)
  if (send(next.window, base.window) && inRange(next.window, MESH_CLOCK_WINDOW)) cmds.push(`clock mesh window ${next.window}`)
  if (send(next.timeout, base.timeout) && inRange(next.timeout, MESH_CLOCK_TIMEOUT)) cmds.push(`clock mesh timeout ${next.timeout}`)
  if (next.enabled !== base.enabled) cmds.push(`clock mesh ${next.enabled ? 'on' : 'off'}`)
  return cmds
}

const clampInt = (v: unknown, r: { min: number; max: number }, fallback: number): number => {
  const n = typeof v === 'number' ? v : NaN
  if (!Number.isFinite(n)) return fallback
  return Math.min(r.max, Math.max(r.min, Math.round(n)))
}

/** The backup's mesh clock block, sanitised and clamped onto the live values. */
export function sanitizeImportedMeshClock(raw: unknown, live: MeshClockSettings): MeshClockSettings {
  if (!raw || typeof raw !== 'object') return cloneMeshClockSettings(live)
  const r = raw as Record<string, unknown>
  return {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : live.enabled,
    quorum: clampInt(r.quorum, MESH_CLOCK_QUORUM, live.quorum),
    window: clampInt(r.window, MESH_CLOCK_WINDOW, live.window),
    timeout: clampInt(r.timeout, MESH_CLOCK_TIMEOUT, live.timeout),
    paramsKnown: live.paramsKnown,
  }
}
