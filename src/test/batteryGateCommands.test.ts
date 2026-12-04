import { describe, it, expect } from 'vitest'
import {
  defaultBatteryGateSettings, isBatteryGateSupportedReply, parseBatteryGate,
  validateBatteryGate, buildBatteryGateCommands, parseBatteryGateStatus,
  formatGateDuration, sanitizeImportedBatteryGate,
  type BatteryGateSettings,
} from '../lib/config/batteryGateCommands'

const gate = (cutMv: number, resumeMv: number, enabled = false): BatteryGateSettings => ({ enabled, cutMv, resumeMv })

describe('isBatteryGateSupportedReply', () => {
  it('accepts only a plain on/off answer', () => {
    expect(isBatteryGateSupportedReply('> on')).toBe(true)
    expect(isBatteryGateSupportedReply('> off')).toBe(true)
    expect(isBatteryGateSupportedReply('unknown config: bat.gate')).toBe(false)
    expect(isBatteryGateSupportedReply('??: bat.gate')).toBe(false)
    expect(isBatteryGateSupportedReply('')).toBe(false)
  })
})

describe('parseBatteryGate', () => {
  it('reads the three get replies', () => {
    expect(parseBatteryGate({ enabled: '> on', cut: '> 3300', resume: '> 3700' })).toEqual(gate(3300, 3700, true))
  })

  it('falls back to the defaults for replies it cannot read', () => {
    expect(parseBatteryGate({ enabled: '> off', cut: 'ERROR', resume: '' })).toEqual(defaultBatteryGateSettings())
  })
})

describe('validateBatteryGate', () => {
  it('accepts the defaults and the range edges', () => {
    expect(validateBatteryGate(defaultBatteryGateSettings())).toBeNull()
    expect(validateBatteryGate(gate(2000, 30000))).toBeNull()
  })

  it('rejects a cut-off below 2000 mV', () => {
    expect(validateBatteryGate(gate(1999, 3600))).toBe('cut_range')
  })

  it('rejects a resume above 30000 mV', () => {
    expect(validateBatteryGate(gate(3400, 30001))).toBe('resume_range')
  })

  it('rejects resume at or below the cut-off', () => {
    expect(validateBatteryGate(gate(3600, 3600))).toBe('order')
    expect(validateBatteryGate(gate(3700, 3600))).toBe('order')
  })

  it('rejects an empty or fractional input', () => {
    expect(validateBatteryGate(gate(NaN, 3600))).toBe('cut_range')
    expect(validateBatteryGate(gate(3400, 3600.5))).toBe('resume_range')
  })
})

describe('buildBatteryGateCommands', () => {
  it('is a no-op when nothing changed', () => {
    expect(buildBatteryGateCommands(gate(3400, 3600), gate(3400, 3600))).toEqual([])
  })

  it('sends a single changed threshold on its own', () => {
    expect(buildBatteryGateCommands(gate(3300, 3600), gate(3400, 3600))).toEqual(['set bat.gate.cut 3300'])
    expect(buildBatteryGateCommands(gate(3400, 3800), gate(3400, 3600))).toEqual(['set bat.gate.resume 3800'])
  })

  it('sets resume first when raising both', () => {
    // cut first would leave 3700/3600 in between, which the firmware refuses
    expect(buildBatteryGateCommands(gate(3700, 3900), gate(3400, 3600)))
      .toEqual(['set bat.gate.resume 3900', 'set bat.gate.cut 3700'])
  })

  it('sets cut first when lowering both', () => {
    // resume first would leave 3400/3200 in between, which the firmware refuses
    expect(buildBatteryGateCommands(gate(3000, 3200), gate(3400, 3600)))
      .toEqual(['set bat.gate.cut 3000', 'set bat.gate.resume 3200'])
  })

  it('keeps every intermediate pair valid for any valid move', () => {
    const values = [2000, 3000, 3400, 3500, 3600, 3700, 4200, 30000]
    for (const bc of values) for (const br of values) for (const nc of values) for (const nr of values) {
      const base = gate(bc, br)
      const next = gate(nc, nr)
      if (validateBatteryGate(base) !== null || validateBatteryGate(next) !== null) continue
      const cur = { ...base }
      for (const cmd of buildBatteryGateCommands(next, base)) {
        const [, key, v] = cmd.match(/^set bat\.gate\.(cut|resume) (\d+)$/) ?? []
        if (key === 'cut') cur.cutMv = Number(v)
        else cur.resumeMv = Number(v)
        expect(validateBatteryGate(cur), `${bc}/${br} -> ${nc}/${nr}: ${cmd}`).toBeNull()
      }
      expect(cur).toEqual(next)
    }
  })

  it('does not send thresholds the firmware would refuse', () => {
    expect(buildBatteryGateCommands(gate(3600, 3500), gate(3400, 3600))).toEqual([])
    expect(buildBatteryGateCommands(gate(1500, 3600, true), gate(3400, 3600))).toEqual(['set bat.gate on'])
  })

  it('switches the gate after the thresholds', () => {
    expect(buildBatteryGateCommands(gate(3500, 3700, true), gate(3400, 3600)))
      .toEqual(['set bat.gate.resume 3700', 'set bat.gate.cut 3500', 'set bat.gate on'])
    expect(buildBatteryGateCommands(gate(3400, 3600, false), gate(3400, 3600, true)))
      .toEqual(['set bat.gate off'])
  })
})

describe('parseBatteryGateStatus', () => {
  it('reads the gate on and forwarding', () => {
    expect(parseBatteryGateStatus('> on, forwarding, 3712 mV, cut 3400/resume 3600 mV, for 1260s, suspended 1x, held 412'))
      .toEqual({
        enabled: true, state: 'forwarding', mv: 3712, cutMv: 3400, resumeMv: 3600,
        seconds: 1260, suspendCount: 1, held: 412,
      })
  })

  it('reads the gate on and suspended', () => {
    const s = parseBatteryGateStatus('> on, suspended, 3311 mV, cut 3400/resume 3600 mV, for 95s, suspended 3x, held 0')
    expect(s?.state).toBe('suspended')
    expect(s?.mv).toBe(3311)
    expect(s?.suspendCount).toBe(3)
  })

  it('reads a board without a battery reading', () => {
    const s = parseBatteryGateStatus('> on, forwarding, no battery reading, cut 3400/resume 3600 mV, for 7s, suspended 0x, held 0')
    expect(s?.mv).toBeNull()
    expect(s?.state).toBe('forwarding')
    expect(s?.seconds).toBe(7)
  })

  it('reads the gate off, with and without a battery reading', () => {
    expect(parseBatteryGateStatus('> off, 3712 mV, cut 3400/resume 3600 mV')).toEqual({
      enabled: false, state: null, mv: 3712, cutMv: 3400, resumeMv: 3600,
      seconds: null, suspendCount: null, held: null,
    })
    const s = parseBatteryGateStatus('> off, no battery reading, cut 3300/resume 3500 mV')
    expect(s?.enabled).toBe(false)
    expect(s?.mv).toBeNull()
    expect(s?.cutMv).toBe(3300)
    expect(s?.resumeMv).toBe(3500)
  })

  it('returns null for anything else', () => {
    expect(parseBatteryGateStatus('unknown config: bat.gate.status')).toBeNull()
    expect(parseBatteryGateStatus('> on')).toBeNull()
    expect(parseBatteryGateStatus('')).toBeNull()
  })
})

describe('formatGateDuration', () => {
  it('picks the two largest units', () => {
    expect(formatGateDuration(45)).toBe('45s')
    expect(formatGateDuration(1260)).toBe('21m 0s')
    expect(formatGateDuration(3 * 3600 + 5 * 60 + 9)).toBe('3h 5m')
    expect(formatGateDuration(2 * 86400 + 4 * 3600)).toBe('2d 4h')
  })
})

describe('sanitizeImportedBatteryGate', () => {
  const live = gate(3400, 3600, false)

  it('restores a valid block', () => {
    expect(sanitizeImportedBatteryGate({ enabled: true, cutMv: 3300, resumeMv: 3500 }, live)).toEqual(gate(3300, 3500, true))
  })

  it('keeps the live thresholds when the pair is invalid', () => {
    expect(sanitizeImportedBatteryGate({ enabled: true, cutMv: 3600, resumeMv: 3500 }, live)).toEqual(gate(3400, 3600, true))
  })

  it('keeps the live settings for garbage', () => {
    expect(sanitizeImportedBatteryGate('nope', live)).toEqual(live)
    expect(sanitizeImportedBatteryGate({ enabled: 'yes', cutMv: 'x' }, live)).toEqual(live)
  })
})
