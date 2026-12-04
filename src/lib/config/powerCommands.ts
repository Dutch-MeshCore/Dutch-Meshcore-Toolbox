// Canonical model + command builders/parsers for the DMC power settings:
// `radio.rxps` (receive duty cycle, SX1262/SX1268/LLCC68 only) and `cpu.freq`
// (ESP32 only). Each is null when the node replies `unsupported` or does not know
// the setting, and the panel hides it; with both null the panel is not shown.

export type RxpsLevel = 'off' | 1 | 2 | 3
export type CpuFreq = 'default' | 80 | 160 | 240

export const RXPS_LEVELS: readonly RxpsLevel[] = ['off', 1, 2, 3]
export const CPU_FREQS: readonly CpuFreq[] = ['default', 80, 160, 240]

export interface PowerSettings {
  rxps: RxpsLevel | null
  cpuFreq: CpuFreq | null
}

export function clonePowerSettings(s: PowerSettings): PowerSettings {
  return { ...s }
}

export function hasAnyPower(s: PowerSettings): boolean {
  return s.rxps !== null || s.cpuFreq !== null
}

const strip = (s: string): string => s.replace(/^>\s*/, '').trim()

export interface RxpsReading {
  level: RxpsLevel
  /** Listen share in percent, when the node is duty cycling. */
  listenPct: number | null
  rxMs: number | null
  sleepMs: number | null
  /** True when the level is set but the preamble is too short to sleep at these radio settings. */
  inactive: boolean
}

/**
 * Parse `get radio.rxps`: `> off`, `> 2, listen 12.5% (rx 4 ms, sleep 28 ms)` or
 * `> 3, inactive: preamble too short at these radio settings`. Null for `> unsupported`
 * or a reply from firmware without the setting.
 */
export function parseRxps(reply: string): RxpsReading | null {
  const s = strip(reply)
  if (/^off$/i.test(s)) return { level: 'off', listenPct: null, rxMs: null, sleepMs: null, inactive: false }
  const m = s.match(/^([1-3])\s*(?:,|$)/)
  if (!m) return null
  const level = parseInt(m[1], 10) as 1 | 2 | 3
  const t = s.match(/listen\s+([\d.]+)%\s*\(rx\s+(\d+)\s*ms,\s*sleep\s+(\d+)\s*ms\)/i)
  return {
    level,
    listenPct: t ? parseFloat(t[1]) : null,
    rxMs: t ? parseInt(t[2], 10) : null,
    sleepMs: t ? parseInt(t[3], 10) : null,
    inactive: /inactive/i.test(s),
  }
}

export interface CpuFreqReading {
  setting: CpuFreq
  /** The clock the CPU runs at now. */
  mhz: number
}

/**
 * Parse `get cpu.freq`: `> 240 MHz (default)` or `> 160 MHz`. Null for
 * `Error: unsupported` or firmware without the setting.
 */
export function parseCpuFreq(reply: string): CpuFreqReading | null {
  const m = strip(reply).match(/^(\d+)\s*MHz(\s*\(default\))?$/i)
  if (!m) return null
  const mhz = parseInt(m[1], 10)
  if (m[2]) return { setting: 'default', mhz }
  const setting = (CPU_FREQS as readonly (CpuFreq)[]).includes(mhz as CpuFreq) ? (mhz as CpuFreq) : 'default'
  return { setting, mhz }
}

export function assemblePowerSettings(r: { rxps: string; cpuFreq: string }): PowerSettings {
  return {
    rxps: parseRxps(r.rxps)?.level ?? null,
    cpuFreq: parseCpuFreq(r.cpuFreq)?.setting ?? null,
  }
}

/** Commands turning `base` into `next`; a setting the node lacks (null) is never sent. */
export function buildPowerCommands(next: PowerSettings, base: PowerSettings): string[] {
  const cmds: string[] = []
  if (base.rxps !== null && next.rxps !== null && next.rxps !== base.rxps) cmds.push(`set radio.rxps ${next.rxps}`)
  if (base.cpuFreq !== null && next.cpuFreq !== null && next.cpuFreq !== base.cpuFreq) cmds.push(`set cpu.freq ${next.cpuFreq}`)
  return cmds
}

/** The backup's power block, restored only for what the live node supports. */
export function sanitizeImportedPower(raw: unknown, live: PowerSettings): PowerSettings {
  const out = clonePowerSettings(live)
  if (!raw || typeof raw !== 'object') return out
  const r = raw as Record<string, unknown>
  if (live.rxps !== null && (RXPS_LEVELS as readonly unknown[]).includes(r.rxps)) out.rxps = r.rxps as RxpsLevel
  if (live.cpuFreq !== null && (CPU_FREQS as readonly unknown[]).includes(r.cpuFreq)) out.cpuFreq = r.cpuFreq as CpuFreq
  return out
}
