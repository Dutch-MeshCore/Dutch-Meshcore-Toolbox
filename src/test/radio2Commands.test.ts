import { describe, it, expect } from 'vitest'
import {
  isRadio2SupportedReply, parseRadio2, buildRadio2Commands, validateRadio2, defaultRadio2Settings,
  parseRadio2Status, parseRadio2Stats, sanitizeImportedRadio2,
} from '../lib/config/radio2Commands'

const FULL = '> on, params 869.618,62.5,8,8, period 60s, window 3000ms, wait 2000ms, ttl 120s, tx on, cross all, dir both'

describe('parseRadio2', () => {
  it('detects support from the settings line', () => {
    expect(isRadio2SupportedReply(FULL)).toBe(true)
    expect(isRadio2SupportedReply('> off, params 0,0,0,0, period 60s')).toBe(true)
    expect(isRadio2SupportedReply('Unknown command')).toBe(false)
  })

  it('parses every field', () => {
    expect(parseRadio2(FULL)).toEqual({
      enabled: true, freq: 869.618, bw: 62.5, sf: 8, cr: 8,
      period: 60, window: 3000, wait: 2000, ttl: 120, tx: true, cross: 'all', dir: 'both',
    })
    expect(parseRadio2('> off, params 433.5,125,10,5, period 3600s, window 60000ms, wait 30000ms, ttl 7200s, tx off, cross channels, dir in'))
      .toMatchObject({ enabled: false, freq: 433.5, bw: 125, sf: 10, cr: 5, period: 3600, tx: false, cross: 'channels', dir: 'in' })
  })

  it('keeps defaults for fields cut off by the 160-byte reply limit', () => {
    const cut = FULL.slice(0, FULL.indexOf(', tx on'))
    const s = parseRadio2(cut + ', cro')
    expect(s.ttl).toBe(120)
    expect(s.tx).toBe(true)
    expect(s.cross).toBe('all')
    expect(s.dir).toBe('both')
    // a params block cut mid-way is not trusted
    expect(parseRadio2('> off, params 869.618,62.5,8').freq).toBe(0)
  })
})

describe('buildRadio2Commands', () => {
  it('sets params first and switches on last', () => {
    const base = defaultRadio2Settings()
    const next = { ...base, enabled: true, freq: 869.618, bw: 62.5, sf: 8, cr: 8, period: 120, cross: 'adverts' as const }
    expect(buildRadio2Commands(next, base)).toEqual([
      'radio2 params 869.618,62.5,8,8', 'radio2 period 120', 'radio2 cross adverts', 'radio2 on',
    ])
  })

  it('switches off first', () => {
    const base = parseRadio2(FULL)
    expect(buildRadio2Commands({ ...base, enabled: false, tx: false }, base)).toEqual(['radio2 off', 'radio2 tx off'])
  })

  it('does not send out-of-range values or switch on without params', () => {
    const base = defaultRadio2Settings()
    expect(buildRadio2Commands({ ...base, enabled: true, window: 100 }, base)).toEqual([])
  })

  it('validates', () => {
    const ok = parseRadio2(FULL)
    expect(validateRadio2(ok)).toBeNull()
    expect(validateRadio2({ ...ok, sf: 13 })).toBe('params')
    expect(validateRadio2({ ...ok, period: 5 })).toBe('period')
    expect(validateRadio2({ ...ok, window: 70000 })).toBe('window')
    expect(validateRadio2({ ...ok, wait: -1 })).toBe('wait')
    expect(validateRadio2({ ...ok, ttl: 8000 })).toBe('ttl')
    expect(validateRadio2({ ...defaultRadio2Settings(), enabled: true })).toBe('no_params')
  })
})

describe('radio2 status and stats', () => {
  it('parses a full status with a warning', () => {
    expect(parseRadio2Status('> alt, next 12s, q 1/16, win 5/1/0 run/skip/cut, drop 0/2/0/1 full/exp/listen/pool, WARN window < 2x max pkt 1234ms')).toEqual({
      state: 'alt', nextSecs: 12, queue: 1, queueMax: 16, windowsRun: 5, windowsSkipped: 1, windowsCut: 0,
      dropFull: 0, dropExpired: 2, dropListen: 0, dropPool: 1, warnMaxPktMs: 1234,
    })
  })

  it('leaves a truncated tail null', () => {
    const s = parseRadio2Status('> waiting, next 3599s, q 16/16, win 4294967295/4294967295/42949')!
    expect(s.state).toBe('waiting')
    expect(s.queue).toBe(16)
    expect(s.windowsRun).toBe(4294967295)
    expect(s.windowsCut).toBe(42949)
    expect(s.dropFull).toBeNull()
    expect(parseRadio2Status('Err - radio2 [on|off]')).toBeNull()
  })

  it('parses stats', () => {
    expect(parseRadio2Stats('> rx 10/2, tx 5/1, air 30/2s home/alt, cross in 3 out 4')).toEqual({
      rxHome: 10, rxAlt: 2, txHome: 5, txAlt: 1, airHomeSecs: 30, airAltSecs: 2, crossIn: 3, crossOut: 4,
    })
    expect(parseRadio2Stats('OK')).toBeNull()
  })
})

describe('sanitizeImportedRadio2', () => {
  it('restores valid fields and keeps live params when the backup has none', () => {
    const live = parseRadio2(FULL)
    const out = sanitizeImportedRadio2({ enabled: false, freq: 0, bw: 0, sf: 0, cr: 0, period: 300, cross: 'bogus', tx: false }, live)
    expect(out).toMatchObject({ enabled: false, freq: 869.618, bw: 62.5, sf: 8, cr: 8, period: 300, cross: 'all', tx: false })
  })

  it('does not switch on without params', () => {
    const out = sanitizeImportedRadio2({ enabled: true }, defaultRadio2Settings())
    expect(out.enabled).toBe(false)
  })
})
