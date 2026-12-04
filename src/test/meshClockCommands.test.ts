import { describe, it, expect } from 'vitest'
import {
  parseMeshClockStatus, meshClockSettingsFromStatus, buildMeshClockCommands, validateMeshClock,
  defaultMeshClockSettings, sanitizeImportedMeshClock,
} from '../lib/config/meshClockCommands'

describe('parseMeshClockStatus', () => {
  it('parses waiting', () => {
    expect(parseMeshClockStatus('> on, waiting, src 3/5 w300s t360m, last never, now 20:50 15/5/2024 UTC')).toEqual({
      enabled: true, state: 'waiting', reason: null, sources: 3, quorum: 5, window: 300, timeout: 360,
      last: null, step: null, now: '20:50 15/5/2024',
    })
  })

  it('parses synced with the last sync and its step', () => {
    const s = parseMeshClockStatus('> on, synced, src 0/7 w120s t60m, last 14:00 4/12/2026 +2y202d, now 14:02 4/12/2026 UTC')!
    expect(s.state).toBe('synced')
    expect(s.quorum).toBe(7)
    expect(s.window).toBe(120)
    expect(s.timeout).toBe(60)
    expect(s.last).toBe('14:00 4/12/2026')
    expect(s.step).toBe('+2y202d')
    expect(s.now).toBe('14:02 4/12/2026')
  })

  it('parses standby with its reason, and off', () => {
    const sb = parseMeshClockStatus('> on, standby (clock already set), now 14:02 4/12/2026 UTC')!
    expect(sb.state).toBe('standby')
    expect(sb.reason).toBe('clock already set')
    expect(sb.quorum).toBeNull()
    const off = parseMeshClockStatus('> off, now 09:05 1/1/2026 UTC')!
    expect(off.enabled).toBe(false)
    expect(off.state).toBe('off')
    expect(off.now).toBe('09:05 1/1/2026')
  })

  it('rejects replies from firmware without mesh clock', () => {
    expect(parseMeshClockStatus('Unknown command')).toBeNull()
    expect(parseMeshClockStatus('> off')).toBeNull()
    expect(parseMeshClockStatus('Err - clock mesh [on|off|quorum N|window secs|timeout mins]')).toBeNull()
  })
})

describe('mesh clock settings', () => {
  it('knows the parameters only while running', () => {
    const run = meshClockSettingsFromStatus(parseMeshClockStatus('> on, waiting, src 1/4 w60s t30m, last never, now 0:00 1/1/2026 UTC')!)
    expect(run).toEqual({ enabled: true, quorum: 4, window: 60, timeout: 30, paramsKnown: true })
    const off = meshClockSettingsFromStatus(parseMeshClockStatus('> off, now 0:00 1/1/2026 UTC')!)
    expect(off).toEqual({ ...defaultMeshClockSettings(), paramsKnown: false })
  })

  it('sends only what changed, the switch last', () => {
    const base = { enabled: false, quorum: 5, window: 300, timeout: 360, paramsKnown: true }
    expect(buildMeshClockCommands({ ...base, enabled: true, quorum: 6 }, base)).toEqual(['clock mesh quorum 6', 'clock mesh on'])
    expect(buildMeshClockCommands(base, base)).toEqual([])
    expect(buildMeshClockCommands({ ...base, window: 5 }, base)).toEqual([])
  })

  it('sends every parameter when the node did not report them', () => {
    const base = defaultMeshClockSettings()
    expect(buildMeshClockCommands({ ...base, enabled: true }, base)).toEqual([
      'clock mesh quorum 5', 'clock mesh window 300', 'clock mesh timeout 360', 'clock mesh on',
    ])
    expect(buildMeshClockCommands(base, base)).toEqual([])
  })

  it('validates the ranges', () => {
    const ok = defaultMeshClockSettings()
    expect(validateMeshClock(ok)).toBeNull()
    expect(validateMeshClock({ ...ok, quorum: 2 })).toBe('quorum')
    expect(validateMeshClock({ ...ok, quorum: 17 })).toBe('quorum')
    expect(validateMeshClock({ ...ok, window: 3601 })).toBe('window')
    expect(validateMeshClock({ ...ok, timeout: 9 })).toBe('timeout')
  })

  it('sanitises a backup block', () => {
    const live = { enabled: false, quorum: 5, window: 300, timeout: 360, paramsKnown: true }
    expect(sanitizeImportedMeshClock({ enabled: true, quorum: 99, window: 'x', timeout: 60 }, live))
      .toEqual({ enabled: true, quorum: 16, window: 300, timeout: 60, paramsKnown: true })
    expect(sanitizeImportedMeshClock(null, live)).toEqual(live)
  })
})
