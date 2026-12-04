// Canonical model + command builders/parsers for the DMC repeater battery gate
// (`bat.gate`). Below the cut-off voltage the repeater stops relaying other nodes'
// traffic but stays reachable; it resumes at or above the (higher) resume voltage.
// Repeater only: firmware without the feature (and room servers) do not answer
// `get bat.gate` with on/off, which hides the panel.

export const BAT_GATE_MIN_CUT_MV = 2000
export const BAT_GATE_MAX_RESUME_MV = 30000

export interface BatteryGateSettings {
  enabled: boolean
  cutMv: number     // >= 2000, < resumeMv
  resumeMv: number  // > cutMv, <= 30000
}

export function defaultBatteryGateSettings(): BatteryGateSettings {
  return { enabled: false, cutMv: 3400, resumeMv: 3600 }
}

export function cloneBatteryGateSettings(s: BatteryGateSettings): BatteryGateSettings {
  return { ...s }
}

const strip = (s: string): string => s.replace(/^>\s*/, '').trim()

/**
 * True only when `get bat.gate` answers a plain on/off. Older firmware answers with an
 * unknown-config marker instead, and the panel stays hidden.
 */
export function isBatteryGateSupportedReply(reply: string): boolean {
  const v = strip(reply).toLowerCase()
  return v === 'on' || v === 'off'
}

export interface BatteryGateReplies { enabled: string; cut: string; resume: string }

/** Build settings from the three `get bat.gate*` replies, overlaying the firmware defaults. */
export function parseBatteryGate(r: BatteryGateReplies): BatteryGateSettings {
  const d = defaultBatteryGateSettings()
  const int = (s: string, fallback: number) => {
    const m = strip(s).match(/^(\d+)$/)
    return m ? parseInt(m[1], 10) : fallback
  }
  return {
    enabled: strip(r.enabled).toLowerCase() === 'on',
    cutMv: int(r.cut, d.cutMv),
    resumeMv: int(r.resume, d.resumeMv),
  }
}

export type BatteryGateError = 'cut_range' | 'resume_range' | 'order'

/** The first rule the thresholds break, or null when the firmware will accept the pair. */
export function validateBatteryGate(s: BatteryGateSettings): BatteryGateError | null {
  if (!Number.isInteger(s.cutMv) || s.cutMv < BAT_GATE_MIN_CUT_MV) return 'cut_range'
  if (!Number.isInteger(s.resumeMv) || s.resumeMv > BAT_GATE_MAX_RESUME_MV) return 'resume_range'
  if (s.resumeMv <= s.cutMv) return 'order'
  return null
}

/**
 * Ordered commands turning `base` (the device snapshot) into `next`.
 *
 * The firmware checks every `set` against the value it holds for the other threshold,
 * so when both change the intermediate pair must be valid too: lowering the cut-off
 * sets cut first (new cut < old cut < old resume), otherwise resume goes first
 * (new resume > new cut >= old cut). Invalid thresholds are not sent at all (the
 * panel shows why). The on/off switch goes last, so the gate starts with the new pair.
 */
export function buildBatteryGateCommands(next: BatteryGateSettings, base: BatteryGateSettings): string[] {
  const cmds: string[] = []
  const cutChanged = next.cutMv !== base.cutMv
  const resumeChanged = next.resumeMv !== base.resumeMv
  if ((cutChanged || resumeChanged) && validateBatteryGate(next) === null) {
    const cut = `set bat.gate.cut ${next.cutMv}`
    const resume = `set bat.gate.resume ${next.resumeMv}`
    if (cutChanged && resumeChanged) {
      if (next.cutMv < base.cutMv) cmds.push(cut, resume)
      else cmds.push(resume, cut)
    } else {
      cmds.push(cutChanged ? cut : resume)
    }
  }
  if (next.enabled !== base.enabled) cmds.push(`set bat.gate ${next.enabled ? 'on' : 'off'}`)
  return cmds
}

export interface BatteryGateStatus {
  enabled: boolean
  state: 'forwarding' | 'suspended' | null  // null while the gate is off
  mv: number | null                         // null: the board has no battery reading
  cutMv: number
  resumeMv: number
  seconds: number | null                    // time in the current state (gate on only)
  suspendCount: number | null
  held: number | null                       // packets held back while suspended
}

const ON_RE = /^on,\s*(forwarding|suspended),\s*(?:(\d+)\s*mV|no battery reading),\s*cut\s+(\d+)\s*\/\s*resume\s+(\d+)\s*mV,\s*for\s+(\d+)\s*s,\s*suspended\s+(\d+)\s*x,\s*held\s+(\d+)$/i
const OFF_RE = /^off,\s*(?:(\d+)\s*mV|no battery reading),\s*cut\s+(\d+)\s*\/\s*resume\s+(\d+)\s*mV$/i

/**
 * Parse `get bat.gate.status`:
 *   on:  `> on, forwarding, 3712 mV, cut 3400/resume 3600 mV, for 1260s, suspended 1x, held 412`
 *   off: `> off, 3712 mV, cut 3400/resume 3600 mV`
 * The mV part may be `no battery reading`. Returns null when the reply does not match.
 */
export function parseBatteryGateStatus(reply: string): BatteryGateStatus | null {
  const s = strip(reply)
  const on = s.match(ON_RE)
  if (on) {
    return {
      enabled: true,
      state: on[1].toLowerCase() as 'forwarding' | 'suspended',
      mv: on[2] !== undefined ? parseInt(on[2], 10) : null,
      cutMv: parseInt(on[3], 10),
      resumeMv: parseInt(on[4], 10),
      seconds: parseInt(on[5], 10),
      suspendCount: parseInt(on[6], 10),
      held: parseInt(on[7], 10),
    }
  }
  const off = s.match(OFF_RE)
  if (off) {
    return {
      enabled: false,
      state: null,
      mv: off[1] !== undefined ? parseInt(off[1], 10) : null,
      cutMv: parseInt(off[2], 10),
      resumeMv: parseInt(off[3], 10),
      seconds: null,
      suspendCount: null,
      held: null,
    }
  }
  return null
}

/** Compact duration for the status line: 45s, 21m 0s, 3h 5m, 2d 4h. */
export function formatGateDuration(totalSecs: number): string {
  const s = Math.max(0, Math.floor(totalSecs))
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (d > 0) return `${d}d ${h}h`
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s % 60}s`
  return `${s}s`
}

const clampInt = (v: unknown, min: number, max: number, fallback: number): number => {
  const n = typeof v === 'number' ? v : NaN
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

/**
 * Battery-gate block of a backup, sanitised. A pair the firmware would refuse is
 * replaced by the live device's thresholds; the switch is still restored.
 */
export function sanitizeImportedBatteryGate(raw: unknown, live: BatteryGateSettings): BatteryGateSettings {
  if (!raw || typeof raw !== 'object') return cloneBatteryGateSettings(live)
  const r = raw as Record<string, unknown>
  const out: BatteryGateSettings = {
    enabled: typeof r.enabled === 'boolean' ? r.enabled : live.enabled,
    cutMv: clampInt(r.cutMv, 0, 65535, live.cutMv),
    resumeMv: clampInt(r.resumeMv, 0, 65535, live.resumeMv),
  }
  if (validateBatteryGate(out) !== null) {
    out.cutMv = live.cutMv
    out.resumeMv = live.resumeMv
  }
  return out
}
