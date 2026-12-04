import { describe, it, expect } from 'vitest'
import {
  defaultFilterSettings, cloneFilterSettings, buildFilterCommands, assembleFilterSettings,
  detectFilterFeatures, parseFilterWatch, parseFilterAllows, parseFilterSnr, parseFilterAdvertCache,
  parseSharedFilterSettings, serializeFilterSettings, normalizeSnr, isValidWatchKey,
  isValidPrivateWatchName, isValidAllowSender, isValidAllowChannel, readFilterFromDevice,
  ALL_FILTER_FEATURES, COMPANION_FILTER_FEATURES,
} from '../lib/config/filterCommands'

const KEY = '8b3387e9c5cdea6ac9e5edbaa115cd72'

describe('private watch channels', () => {
  it('parses the `(hh key)` suffix of a private channel', () => {
    expect(parseFilterWatch('Public (11),#bots (a3),ops (5f key)')).toEqual(['#bots', 'ops'])
  })

  it('adds a private channel with its key and removes it by name', () => {
    const base = defaultFilterSettings()
    const next = cloneFilterSettings(base)
    next.watch = ['#bots', 'ops']
    next.watchKeys = { ops: KEY }
    expect(buildFilterCommands(next, base)).toEqual(['filter watch add #bots', `filter watch add ops ${KEY}`])
    expect(buildFilterCommands(base, next)).toEqual(['filter watch remove #bots', 'filter watch remove ops'])
  })

  it('skips a private channel without a key and on firmware without keyed channels', () => {
    const base = defaultFilterSettings()
    const next = cloneFilterSettings(base)
    next.watch = ['ops']
    expect(buildFilterCommands(next, base)).toEqual([])
    next.watchKeys = { ops: KEY }
    expect(buildFilterCommands(next, base, { ...ALL_FILTER_FEATURES, allow: false })).toEqual([])
  })

  it('validates keys and names', () => {
    expect(isValidWatchKey(KEY)).toBe(true)
    expect(isValidWatchKey(KEY + KEY)).toBe(true)
    expect(isValidWatchKey(KEY.slice(2))).toBe(false)
    expect(isValidWatchKey('zz' + KEY.slice(2))).toBe(false)
    expect(isValidPrivateWatchName('ops')).toBe(true)
    expect(isValidPrivateWatchName('#ops')).toBe(false)
    expect(isValidPrivateWatchName('Public')).toBe(false)
    expect(isValidPrivateWatchName('a b')).toBe(false)
  })

  it('never puts a key in a shared file, and drops keyless private channels on import', () => {
    const s = defaultFilterSettings()
    s.watch = ['#bots', 'ops']
    s.watchKeys = { ops: KEY }
    const text = serializeFilterSettings(s)
    expect(text).not.toContain(KEY)
    expect(parseSharedFilterSettings(text)!.watch).toEqual(['#bots'])
  })

  it('keeps a private channel from a file that carries its key', () => {
    const raw = { enabled: true, watch: ['ops', 'bad'], watchKeys: { ops: KEY, bad: 'nothex' } }
    const s = parseSharedFilterSettings(JSON.stringify(raw))!
    expect(s.watch).toEqual(['ops'])
    expect(s.watchKeys).toEqual({ ops: KEY })
  })
})

describe('allow exceptions', () => {
  it('parses the list, with `any` as every channel', () => {
    expect(parseFilterAllows('PA1XYZ@Public,Bot*@any,a@b@#ops')).toEqual([
      { sender: 'PA1XYZ', channel: 'Public' },
      { sender: 'Bot*', channel: '' },
      { sender: 'a@b', channel: '#ops' },
    ])
    expect(parseFilterAllows('None')).toEqual([])
    expect(parseFilterAllows('> Filter: command error')).toBeNull()
  })

  it('removes and adds only what changed', () => {
    const base = defaultFilterSettings()
    base.allows = [{ sender: 'PA1XYZ', channel: 'Public' }, { sender: 'Bot*', channel: '' }]
    const next = cloneFilterSettings(base)
    next.allows = [{ sender: 'Bot*', channel: '' }, { sender: 'Club', channel: '#nl' }]
    expect(buildFilterCommands(next, base)).toEqual([
      'filter allow remove PA1XYZ Public',
      'filter allow add Club #nl',
    ])
  })

  it('validates senders and channels', () => {
    expect(isValidAllowSender('Bot[0-9]{2}')).toBe(true)
    expect(isValidAllowSender('x'.repeat(16))).toBe(false)
    expect(isValidAllowSender('a,b')).toBe(false)
    expect(isValidAllowChannel('')).toBe(true)
    expect(isValidAllowChannel('Public')).toBe(true)
    expect(isValidAllowChannel('#nl')).toBe(true)
    expect(isValidAllowChannel('any')).toBe(false)
  })

  it('round-trips through a shared file', () => {
    const s = defaultFilterSettings()
    s.allows = [{ sender: 'PA1XYZ', channel: 'Public' }]
    s.snrMin = -7.5
    expect(parseSharedFilterSettings(serializeFilterSettings(s))).toEqual(s)
  })
})

describe('minimum SNR', () => {
  it('parses the off and set replies', () => {
    expect(parseFilterSnr('> Filter: min SNR off')).toBeNull()
    expect(parseFilterSnr('> Min SNR: -7.5dB, dropped 204')).toBe(-7.5)
    expect(parseFilterSnr('> Min SNR: 3dB, dropped 0')).toBe(3)
    expect(parseFilterSnr('> Filter: command error')).toBeUndefined()
  })

  it('snaps to quarter-dB steps within -30..20', () => {
    expect(normalizeSnr(-7.3)).toBe(-7.25)
    expect(normalizeSnr(-7.4)).toBe(-7.5)
    expect(normalizeSnr(-40)).toBe(-30)
    expect(normalizeSnr(25)).toBe(20)
    expect(normalizeSnr(NaN)).toBeNull()
  })

  it('sends the value or off', () => {
    const base = defaultFilterSettings()
    const next = cloneFilterSettings(base)
    next.snrMin = -7.25
    expect(buildFilterCommands(next, base)).toEqual(['filter snr -7.25'])
    expect(buildFilterCommands(base, next)).toEqual(['filter snr off'])
    expect(buildFilterCommands(next, base, { ...ALL_FILTER_FEATURES, snr: false })).toEqual([])
  })
})

describe('advert cache', () => {
  it('reads N/M rather than assuming 256', () => {
    expect(parseFilterAdvertCache('> Filter: advert origin window 0h (cache 0/2048)')).toEqual({ used: 0, capacity: 2048 })
    expect(parseFilterAdvertCache('> Filter: advert origin window 48h (cache 87/256)')).toEqual({ used: 87, capacity: 256 })
    expect(parseFilterAdvertCache('> Filter: command error')).toBeNull()
  })
})

describe('feature detection for the 12-04 additions', () => {
  const replies = {
    status: '> Filter on: Blocked [ Hops: 0 ]', hops: '', rate: '', channels: 'None', hash: '', malformed: '',
    allows: 'Bot*@any', snr: '> Min SNR: -10dB, dropped 3',
  }

  it('detects allow and snr and reads their values', () => {
    const f = detectFilterFeatures(replies)
    expect(f.allow).toBe(true)
    expect(f.snr).toBe(true)
    const s = assembleFilterSettings(replies)
    expect(s.allows).toEqual([{ sender: 'Bot*', channel: '' }])
    expect(s.snrMin).toBe(-10)
  })

  it('leaves them off on older builds and on the companion filter', () => {
    const err = '> Filter: command error'
    const f = detectFilterFeatures({ ...replies, allows: err, snr: err })
    expect(f.allow).toBe(false)
    expect(f.snr).toBe(false)
    expect(COMPANION_FILTER_FEATURES.allow).toBe(false)
  })

  it('reads allow, snr and the advert cache from a device', async () => {
    const out = await readFilterFromDevice(async cmd => {
      if (cmd === 'filter') return '> Filter on: Blocked [ Hops: 0 ]'
      if (cmd === 'filter advert') return '> Filter: advert origin window 24h (cache 87/2048)'
      if (cmd === 'filter allow list') return 'PA1XYZ@Public'
      if (cmd === 'filter snr') return '> Filter: min SNR off'
      return '> Filter: command error'
    })
    expect(out!.advertCache).toEqual({ used: 87, capacity: 2048 })
    expect(out!.settings.allows).toEqual([{ sender: 'PA1XYZ', channel: 'Public' }])
    expect(out!.features.snr).toBe(true)
  })
})
