import { describe, expect, it } from 'vitest'
import { FIRMWARE_VARIANTS, FW_DEVICE_TYPES, getCommandsForContext, localizedDesc } from '../lib/cli/firmwareRegistry'

// Facts read from the released source on 2026-12-01: repeater-v1.18.0 (official),
// dmc-repeater-v1.18.0.1 and dmc-repeater-mqtt-v1.18.0.1.
const has = (variant: string, cmd: string) => FIRMWARE_VARIANTS[variant].commands.some(c => c.cmd === cmd)
const find = (variant: string, cmd: string) => FIRMWARE_VARIANTS[variant].commands.find(c => c.cmd === cmd)!
const on = (variant: string, device: keyof typeof FW_DEVICE_TYPES, cmd: string) =>
  getCommandsForContext(variant, FW_DEVICE_TYPES[device].id).some(c => c.cmd === cmd)

describe('CLI registry against the released firmware', () => {
  it('lists a command only for firmware that has it', () => {
    expect(has('meshcore', 'get dc.gate')).toBe(false)
    expect(has('dmc-repeater', 'get dc.gate')).toBe(true)
    expect(on('dmc-mqtt', 'roomserver', 'get dc.gate')).toBe(false)

    expect(has('meshcore', 'start ota ap')).toBe(false)
    expect(has('dmc-repeater', 'start ota ap')).toBe(false)
    expect(has('dmc-mqtt', 'start ota ap')).toBe(true)

    expect(has('dmc-repeater', 'set radio.watchdog ')).toBe(false)
    expect(has('dmc-mqtt', 'set radio.watchdog ')).toBe(true)

    for (const v of Object.keys(FIRMWARE_VARIANTS)) expect(has(v, 'region list'), v).toBe(false)
  })

  // examples/simple_room_server has no filter command or Filter include: checked 2026-12-01 at
  // the v1.17.0, v1.17.1 and v1.18.0.1 DMC tags and on dmc-dev and dmc-observer-dev.
  it('lists the RF packet filter for repeaters only, the per-broker filter for both', () => {
    const rf = ['filter', 'filter on', 'filter hops ', 'filter channel add ', 'filter stats ', 'filter dryrun on', 'filter age ', 'filter watch add ']
    for (const v of ['dmc-repeater', 'dmc-mqtt']) {
      for (const cmd of rf) {
        expect(on(v, 'repeater', cmd), cmd).toBe(true)
        expect(on(v, 'roomserver', cmd), cmd).toBe(false)
      }
    }
    expect(on('dmc-mqtt', 'roomserver', 'set mqtt1.filter ')).toBe(true)
  })

  it('offers only device types that have a released build', () => {
    expect(FIRMWARE_VARIANTS['dmc-repeater'].deviceTypes).toEqual(['repeater'])
    expect(FIRMWARE_VARIANTS['dmc-mqtt'].deviceTypes).toEqual(['repeater', 'roomserver'])
  })

  // examples/companion_radio/MyMesh.cpp at companion-v1.18.0.1-pre8, all 75 entries read 2026-12-02.
  it('lists what Meshcomod answers, and not what it calls unsupported', () => {
    for (const cmd of ['get cad', 'set cad ', 'get mac', 'get wifi.mac', 'get ble.mac']) expect(has('meshcomod', cmd), cmd).toBe(true)
    for (const cmd of ['get int.thresh', 'set txdelay ', 'get direct.txdelay', 'get agc.reset.interval', 'set tz.offset ']) expect(has('meshcomod', cmd), cmd).toBe(false)
  })

  // MessageAge::outsideLimit (DMC v1.18.0.1) counts both ways, MessageAge::tooOld (Meshcomod pre8) only back.
  it('says which companions also drop messages from the future', () => {
    const future = { en: 'future', nl: 'toekomst', de: 'Zukunft' }
    for (const [lang, word] of Object.entries(future)) {
      for (const v of ['dmc-companion', 'dmc-comp-obs']) expect(localizedDesc(find(v, 'filter age '), lang), v).toContain(word)
      expect(localizedDesc(find('meshcomod', 'filter age '), lang)).not.toContain(word)
    }
  })

  it('lists neighbours where a neighbour table exists', () => {
    expect(on('meshcore', 'repeater', 'neighbors')).toBe(true)
    expect(on('meshcore', 'roomserver', 'neighbors')).toBe(false)
    expect(on('meshcore', 'sensor', 'neighbors')).toBe(false)
    expect(on('dmc-mqtt', 'roomserver', 'neighbors')).toBe(true)
  })

  // Filter.cpp: `add [hash]` is in v1.19.0 and not in v1.18.0.1, which would block a channel named "hash".
  it('marks hash-only channel blocking as v1.19.0, on repeaters', () => {
    for (const v of ['dmc-repeater', 'dmc-mqtt']) {
      expect(find(v, 'filter channel add hash ').sinceVersion).toBe('v1.19.0')
      expect(on(v, 'roomserver', 'filter channel add hash ')).toBe(false)
    }
  })

  it('calls nothing a dev feature that shipped in v1.18.0.1', () => {
    const all = Object.values(FIRMWARE_VARIANTS).flatMap(v => v.commands)
    expect(all.filter(c => c.sinceVersion === 'v1.18-dev').map(c => c.cmd)).toEqual([])
  })

  // Read from the tags dmc-repeater-v1.19.0 (none of these) and dmc-repeater-v1.19.0.1 (all of them).
  it('marks what the stable v1.19.0.1 has as v1.19.0.1, and the rules after it as dev', () => {
    for (const v of ['dmc-repeater', 'dmc-mqtt']) {
      for (const c of FIRMWARE_VARIANTS[v].commands) {
        if (/^(clock mesh|radio2|fleet|[gs]et (radio\.rxps|cpu\.freq|bat\.gate)|filter (allow|snr))/.test(c.cmd)) {
          expect(c.sinceVersion, c.cmd).toBe('v1.19.0.1')
        }
        if (/^filter (loop|whitelist|flow|key|forged|air gate)/.test(c.cmd)) expect(c.sinceVersion, c.cmd).toBe('v1.19.0.1-dev')
      }
      expect(has(v, 'set ro.password ')).toBe(true)
    }
  })

  // Filter.cpp and Fleet.cpp on dmc-dev; `fleet status` is in v1.19.0.1 too.
  it('lists the rule-list and direct-message commands of the dev builds', () => {
    for (const cmd of ['filter rules', 'filter sender clear', 'filter text clear', 'filter forged dm on', 'filter forged dm off']) {
      expect(find('dmc-repeater', cmd)?.sinceVersion, cmd).toBe('v1.19.0.1-dev')
      for (const lang of ['nl', 'de']) expect(localizedDesc(find('dmc-repeater', cmd), lang)).not.toBe(find('dmc-repeater', cmd).desc)
    }
  })

  it('warns where a command does something else than it seems', () => {
    for (const lang of ['en', 'nl', 'de']) {
      const d = (cmd: string) => localizedDesc(find('dmc-mqtt', cmd), lang)
      expect(d('set bridge.source ')).toMatch(/\brx\b.*\btx\b/)
      expect(d('set timezone.offset ')).toContain('-12')
      expect(d('ota branch ')).toContain('poll')
      expect(d('get radio.fem.rxgain')).not.toContain('Wio Tracker')
      expect(d('set mqtt.config on')).toMatch(/repeater/i)
      expect(d('filter channel add ')).not.toContain('2026-12-01')
    }
  })

  it('gives examples and defaults the firmware accepts, in every language', () => {
    for (const lang of ['en', 'nl', 'de']) {
      expect(localizedDesc(find('meshcore', 'tempradio '), lang)).toContain('tempradio 869.618,62.5,8,8,10')
      expect(localizedDesc(find('meshcore', 'set fan.lo '), lang)).toMatch(/(Default|Standaard|Standard) 30\./)
      expect(localizedDesc(find('meshcore', 'set fan.hi '), lang)).toMatch(/(Default|Standaard|Standard) 36\./)
      expect(localizedDesc(find('dmc-mqtt', 'set mqtt1.token '), lang)).not.toMatch(/JWT/)
      expect(localizedDesc(find('dmc-comp-obs', 'set tz.offset '), lang)).toContain('5.5')
      // Stock MeshCore truncated it to whole hours until v1.19.0 (7a0fde291, tz_offset as float).
      expect(localizedDesc(find('meshcore', 'set tz.offset '), lang)).toContain('v1.19.0')
    }
  })

  it('describes the same command differently where the firmware differs', () => {
    expect(localizedDesc(find('meshcore', 'get wifi.pwd'), 'en')).not.toContain('********')
    expect(localizedDesc(find('dmc-comp-obs', 'get wifi.pwd'), 'nl')).toContain('********')
  })

  it('lists released commands the registry used to miss', () => {
    expect(on('meshcore', 'roomserver', 'room.post ')).toBe(true)
    expect(has('dmc-repeater', 'set advert.loc ')).toBe(true)
    expect(has('dmc-mqtt', 'start webconfig')).toBe(true)
    expect(has('dmc-mqtt', 'set mqtt6.extras ')).toBe(true)
    expect(has('dmc-comp-obs', 'start webconfig')).toBe(false)
  })
})

// repeater-, room-server- and companion-v1.19.0 (2026-12-03): CommonCLI.cpp, CommonGpsPrefs.cpp,
// simple_repeater and simple_sensor login code, companion_radio/MyMesh.cpp.
describe('official v1.19.0', () => {
  it('lists the commands the DMC builds brought upstream, as v1.19.0', () => {
    for (const cmd of ['set advert.loc ', 'gps fix', 'gps once', 'gps period ', 'gps firstfix ', 'gps fix_stats']) {
      for (const device of ['repeater', 'roomserver', 'sensor'] as const) expect(on('meshcore', device, cmd), `${cmd} ${device}`).toBe(true)
      expect(find('meshcore', cmd).sinceVersion, cmd).toBe('v1.19.0')
    }
  })

  // The DMC tags have the GPS guard code, but no DMC build sets the GPS_GUARD flag.
  it('leaves the GPS guard out of the DMC builds, and the read-only password in from v1.19.0', () => {
    for (const v of ['dmc-repeater', 'dmc-mqtt']) {
      expect(find(v, 'gps fix').sinceVersion).toBe('v1.18.0.1')
      expect(find(v, 'set ro.password ').sinceVersion).toBe('v1.19.0')
      for (const cmd of ['gps guard', 'gps fence ']) expect(has(v, cmd), `${v} ${cmd}`).toBe(false)
    }
    for (const v of ['dmc-companion', 'dmc-comp-obs', 'meshcomod']) {
      expect(FIRMWARE_VARIANTS[v].commands.some(c => c.sinceVersion === 'v1.19.0'), v).toBe(false)
    }
  })

  it('offers the read-only password where a login accepts it', () => {
    for (const cmd of ['get ro.password', 'set ro.password ']) {
      expect(on('meshcore', 'repeater', cmd)).toBe(true)
      expect(on('meshcore', 'sensor', cmd)).toBe(true)
      expect(on('meshcore', 'roomserver', cmd)).toBe(false)
      expect(on('meshcore', 'companion', cmd)).toBe(false)
    }
  })

  it('lists the GPS guard on every role, as build-dependent', () => {
    for (const cmd of ['gps guard', 'gps guard on', 'gps guard off', 'gps guard accept', 'gps fence', 'gps fence ', 'gps ref']) {
      const c = find('meshcore', cmd)
      expect(c.deviceTypes, cmd).toBe('all')
      expect(c.note, cmd).toBe('build-dependent')
    }
  })
})

// examples/companion_radio at dmc-companion-v1.18.0.1 and dmc-companion-observer-v1.18.0.1.
describe('DMC companion firmware', () => {
  const both = ['dmc-companion', 'dmc-comp-obs']

  it.each(both)('%s lists what both DMC companions handle', v => {
    for (const cmd of ['set ble.name ', 'get ble.name', 'get buzzer', 'set adc.multiplier ', 'get mac', 'get wifi.mac', 'gps fix', 'gps period ', 'set dutycycle auto', 'set ui.show_clock ', 'get ui.gps_action', 'get wifi.ip', 'filter on']) {
      expect(on(v, 'companion', cmd), cmd).toBe(true)
    }
    for (const cmd of ['gps advert', 'gps setloc', 'filter hops ', 'region put ', 'set repeat on']) expect(has(v, cmd), cmd).toBe(false)
    expect(localizedDesc(find(v, 'set tz.offset '), 'nl')).toContain('5.5')
  })

  it('keeps OTA and SNMP to the Companion Filter build', () => {
    for (const cmd of ['ota check', 'ota status', 'ota branch ', 'set snmp on', 'get snmp.community']) {
      expect(has('dmc-companion', cmd), cmd).toBe(true)
      expect(has('dmc-comp-obs', cmd), cmd).toBe(false)
    }
  })

  it('keeps MQTT to the Companion Observer, with the per-broker filter', () => {
    expect(has('dmc-companion', 'set mqtt1.preset ')).toBe(false)
    expect(has('dmc-comp-obs', 'set mqtt6.filter ')).toBe(true)
  })
})

describe('CLI descriptions', () => {
  const all = [...new Map(Object.values(FIRMWARE_VARIANTS).flatMap(v => v.commands).map(c => [c.descKey ?? c.cmd, c])).values()]

  it('are text in the right language, not a source reference or another column', () => {
    const dutch = /^(Toon|Stel|Schakel|Plaats|Verwijder|Wis|Test of)\b.* (de|het|een|van|uit|aan|in|op)\b/
    for (const c of all) {
      for (const lang of ['en', 'nl', 'de']) {
        expect(localizedDesc(c, lang), `${c.cmd} (${lang})`).not.toMatch(/^\d|\.(cpp|h|ini):|^(all|none)$/)
      }
      expect(c.desc, c.cmd).not.toMatch(dutch)
      expect(localizedDesc(c, 'de'), `${c.cmd} (de)`).not.toMatch(dutch)
    }
  })
})
