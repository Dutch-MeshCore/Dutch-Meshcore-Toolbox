import { describe, it, expect } from 'vitest'
import {
  parseFleetStatus, parseFleetKeys, parseFleetStats, isValidFleetChannel, isValidFleetPubKey,
  normalizeFleetTags, fleetCmd, isFleetOk,
} from '../lib/config/fleetCommands'

describe('parseFleetStatus', () => {
  it('parses an enrolled node with a last job', () => {
    expect(parseFleetStatus('fleet on ch:set keys:2 tags:nl-ut,solar max:config last:A1B2C3D4:7 ok')).toEqual({
      enabled: true, channelSet: true, keys: 2, tags: ['nl-ut', 'solar'], maxLevel: 'config',
      last: { keyId: 'a1b2c3d4', counter: 7, status: 'ok' },
    })
  })

  it('parses a fresh node, with or without the reply arrow', () => {
    expect(parseFleetStatus('> fleet off ch:none keys:0 tags:- max:config')).toEqual({
      enabled: false, channelSet: false, keys: 0, tags: [], maxLevel: 'config', last: null,
    })
  })

  it('rejects firmware without fleet', () => {
    expect(parseFleetStatus('Unknown command')).toBeNull()
    expect(parseFleetStatus('Error: fleet [status|stats|on|off|channel|key|tags|maxlevel|ack.spread]')).toBeNull()
  })
})

describe('parseFleetKeys / parseFleetStats', () => {
  it('parses both key slots', () => {
    expect(parseFleetKeys('0:79b5562e admin 1:-')).toEqual([
      { slot: 0, keyId: '79b5562e', level: 'admin' },
      { slot: 1, keyId: null, level: null },
    ])
  })

  it('parses the counters', () => {
    const s = parseFleetStats('rx:3 bad:0 nt:1 dup:0 st:0 sig:0 dn:0 ex:0 rv:0 re:0 by:0 run:2 fail:1 ack:2 sup:0')!
    expect(s.rx).toBe(3)
    expect(s.run).toBe(2)
    expect(s.fail).toBe(1)
    expect(s.sup).toBe(0)
    expect(parseFleetStats('Unknown command')).toBeNull()
  })
})

describe('fleet enrolment input', () => {
  it('validates channel, key and tags as the node does', () => {
    expect(isValidFleetChannel('#my-fleet')).toBe(true)
    expect(isValidFleetChannel('#')).toBe(false)
    expect(isValidFleetChannel('8b3387e9c5cdea6ac9e5edbaa115cd72')).toBe(true)
    expect(isValidFleetChannel('8b3387')).toBe(false)
    expect(isValidFleetPubKey('79b5562e8fe654f94078b112e8a98ba7901f853ae695bed7e0e3910bad049664')).toBe(true)
    expect(isValidFleetPubKey('ebVWLo/mVPlAeLES6KmLp5AfhTrmlb7X4OORC60ElmQ')).toBe(true)
    expect(isValidFleetPubKey('ebVWLo/mVPlAeLES6KmLp5AfhTrmlb7X4OORC60ElmQ=')).toBe(true)
    expect(isValidFleetPubKey('abc')).toBe(false)
    expect(normalizeFleetTags(' nl-ut, solar ')).toBe('nl-ut,solar')
    expect(normalizeFleetTags('')).toBe('')
    expect(normalizeFleetTags('Upper')).toBeNull()
    expect(normalizeFleetTags('a,b,c,d,e,f,g,h,i')).toBeNull()
    expect(normalizeFleetTags('x'.repeat(49))).toBeNull()
  })

  it('builds the enrolment commands', () => {
    expect(fleetCmd.channel(' #my-fleet ')).toBe('fleet channel #my-fleet')
    expect(fleetCmd.keySet(1, 'abc', 'keys')).toBe('fleet key set 1 abc keys')
    expect(fleetCmd.tags('')).toBe('fleet tags -')
    expect(fleetCmd.enable(true)).toBe('fleet on')
    expect(isFleetOk('OK - fleet on')).toBe(true)
    expect(isFleetOk('Error: set fleet channel first')).toBe(false)
  })
})
