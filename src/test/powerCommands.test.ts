import { describe, it, expect } from 'vitest'
import {
  parseRxps, parseCpuFreq, assemblePowerSettings, buildPowerCommands, hasAnyPower, sanitizeImportedPower,
} from '../lib/config/powerCommands'

describe('parseRxps', () => {
  it('parses off, a duty-cycling level and an inactive level', () => {
    expect(parseRxps('> off')).toEqual({ level: 'off', listenPct: null, rxMs: null, sleepMs: null, inactive: false })
    expect(parseRxps('> 2, listen 12.5% (rx 4 ms, sleep 28 ms)')).toEqual({
      level: 2, listenPct: 12.5, rxMs: 4, sleepMs: 28, inactive: false,
    })
    expect(parseRxps('> 3, inactive: preamble too short at these radio settings')).toMatchObject({ level: 3, inactive: true })
  })

  it('treats unsupported and unknown replies as absent', () => {
    expect(parseRxps('> unsupported')).toBeNull()
    expect(parseRxps('??: radio.rxps')).toBeNull()
    expect(parseRxps('> 4')).toBeNull()
  })
})

describe('parseCpuFreq', () => {
  it('parses the default and a set clock', () => {
    expect(parseCpuFreq('> 240 MHz (default)')).toEqual({ setting: 'default', mhz: 240 })
    expect(parseCpuFreq('> 80 MHz')).toEqual({ setting: 80, mhz: 80 })
  })

  it('treats unsupported as absent', () => {
    expect(parseCpuFreq('Error: unsupported')).toBeNull()
    expect(parseCpuFreq('> unsupported')).toBeNull()
  })
})

describe('power settings', () => {
  it('keeps only what the node supports', () => {
    const s = assemblePowerSettings({ rxps: '> unsupported', cpuFreq: '> 160 MHz' })
    expect(s).toEqual({ rxps: null, cpuFreq: 160 })
    expect(hasAnyPower(s)).toBe(true)
    expect(hasAnyPower({ rxps: null, cpuFreq: null })).toBe(false)
  })

  it('sends changes only for supported settings', () => {
    expect(buildPowerCommands({ rxps: 2, cpuFreq: 'default' }, { rxps: 'off', cpuFreq: 160 }))
      .toEqual(['set radio.rxps 2', 'set cpu.freq default'])
    expect(buildPowerCommands({ rxps: 'off', cpuFreq: 80 }, { rxps: 1, cpuFreq: null }))
      .toEqual(['set radio.rxps off'])
    expect(buildPowerCommands({ rxps: 1, cpuFreq: 80 }, { rxps: 1, cpuFreq: 80 })).toEqual([])
  })

  it('restores a backup only where the node supports it', () => {
    expect(sanitizeImportedPower({ rxps: 3, cpuFreq: 240 }, { rxps: 'off', cpuFreq: null })).toEqual({ rxps: 3, cpuFreq: null })
    expect(sanitizeImportedPower({ rxps: 7, cpuFreq: 'fast' }, { rxps: 1, cpuFreq: 80 })).toEqual({ rxps: 1, cpuFreq: 80 })
  })
})
