import { describe, it, expect } from 'vitest'
import {
  distanceKm, shortestUniquePrefix, repeatersInCircle, nearest, geofenceCommands, parseRepeaterList,
  supportsFirstHops, isValidLatLon, type Repeater,
} from '../lib/geofence'
import { ALL_FILTER_FEATURES, defaultFilterSettings } from '../lib/config/filterCommands'
import { parseFilterTemplate, planSettings, serializeFilterTemplate } from '../lib/config/filterTemplates'
import mapText from '../../public/repeater-map.json?raw'

const AMSTERDAM = { lat: 52.3676, lon: 4.9041 }
const UTRECHT = { lat: 52.0907, lon: 5.1214 }

describe('circle maths', () => {
  it('measures great-circle distance', () => {
    expect(distanceKm(AMSTERDAM, AMSTERDAM)).toBe(0)
    // Amsterdam to Utrecht is about 34 km as the crow flies.
    expect(distanceKm(AMSTERDAM, UTRECHT)).toBeGreaterThan(33)
    expect(distanceKm(AMSTERDAM, UTRECHT)).toBeLessThan(36)
    expect(distanceKm(AMSTERDAM, UTRECHT)).toBeCloseTo(distanceKm(UTRECHT, AMSTERDAM), 9)
    // One degree of latitude is about 111.2 km.
    expect(distanceKm({ lat: 52, lon: 5 }, { lat: 53, lon: 5 })).toBeCloseTo(111.2, 0)
  })

  it('checks coordinates', () => {
    expect(isValidLatLon(AMSTERDAM)).toBe(true)
    expect(isValidLatLon({ lat: 91, lon: 0 })).toBe(false)
    expect(isValidLatLon({ lat: NaN, lon: 0 })).toBe(false)
  })
})

describe('prefixes', () => {
  it('takes the shortest unique prefix, never under 4 digits', () => {
    expect(shortestUniquePrefix('A1B2C3D4', ['A1B2C3D4', 'FFFF0000'])).toEqual({ prefix: 'A1B2', unique: true })
    expect(shortestUniquePrefix('A1B2C3D4', ['A1B2C3D4', 'A1B29999'])).toEqual({ prefix: 'A1B2C3', unique: true })
    expect(shortestUniquePrefix('a1b2c3d4', ['A1B2C399'])).toEqual({ prefix: 'A1B2C3D4', unique: true })
    expect(shortestUniquePrefix('A1B2C3D4', ['A1B2C3D4', 'A1B2C3D4'.toLowerCase()])).toEqual({ prefix: 'A1B2', unique: true })
  })

  it('says so when even 8 digits are shared', () => {
    expect(shortestUniquePrefix('A1B2C3D4EE', ['A1B2C3D4FF'])).toEqual({ prefix: 'A1B2C3D4', unique: false })
  })
})

const REPS: Repeater[] = [
  { id: 'AAAA0001', name: 'centre', lat: 52.0, lon: 5.0 },
  { id: 'BBBB0001', name: 'near', lat: 52.05, lon: 5.0 },     // about 5.6 km
  { id: 'CCCC0001', name: 'edge', lat: 52.08, lon: 5.0 },     // about 8.9 km
  { id: 'AAAA0002', name: 'far twin', lat: 53.0, lon: 5.0 },  // outside, shares AAAA
  { id: 'BBBB0002', name: 'far twin 2', lat: 51.0, lon: 5.0 },
]

describe('repeaters in the circle', () => {
  const fenced = repeatersInCircle(REPS, { lat: 52.0, lon: 5.0 }, 10)

  it('lists those inside, nearest first, with their prefix', () => {
    expect(fenced.map(r => r.name)).toEqual(['centre', 'near', 'edge'])
    expect(fenced.map(r => r.prefix)).toEqual(['AAAA0001', 'BBBB0001', 'CCCC'])
    expect(fenced[1].distanceKm).toBeCloseTo(5.56, 1)
  })

  it('names the repeaters outside the circle a block would also hit on 2-byte traffic', () => {
    expect(fenced[0].alsoHits.twoByte.map(r => r.name)).toEqual(['far twin'])
    expect(fenced[0].alsoHits.threeByte.map(r => r.name)).toEqual(['far twin'])
    expect(fenced[2].alsoHits.twoByte).toEqual([])
  })

  it('keeps the N nearest when the circle holds more than the firmware list', () => {
    expect(nearest(fenced, 2)).toEqual(['AAAA0001', 'BBBB0001'])
  })

  it('makes filter path add lines without duplicates', () => {
    expect(geofenceCommands(fenced, ['CCCC0001', 'AAAA0001', 'CCCC0001', 'nope'])).toEqual([
      'filter path add CCCC',
      'filter path add AAAA0001',
    ])
  })
})

describe('uploaded lists', () => {
  it('reads CSV with a header, quotes and semicolons', () => {
    const csv = 'name;pubkey;lat;lon\n"Tower; north";a1b2c3d4e5f6;52,1;5\nbad;xyz;52;5\nOK;FFEE0011;52.1;5.2\n'
    const { repeaters, skipped } = parseRepeaterList(csv)
    // "52,1" is not a number with a ; separator, so that row is skipped.
    expect(repeaters).toEqual([{ id: 'FFEE0011', name: 'OK', lat: 52.1, lon: 5.2 }])
    expect(skipped).toBe(2)
    expect(parseRepeaterList('name,public_key,latitude,longitude\nT,a1b2c3d4,52.1,5.2').repeaters)
      .toEqual([{ id: 'A1B2C3D4', name: 'T', lat: 52.1, lon: 5.2 }])
  })

  it('reads JSON lists and the repeater-map format', () => {
    expect(parseRepeaterList('[{"name":"A","public_key":"a1b2c3d4ff","adv_lat":52,"adv_lon":5}]').repeaters)
      .toEqual([{ id: 'A1B2C3D4', name: 'A', lat: 52, lon: 5 }])
    expect(parseRepeaterList('{"repeaters":[{"id":"A1B2C3D4","name":"A","lat":0,"lon":0}]}')).toEqual({ repeaters: [], skipped: 1 })
    expect(parseRepeaterList('{not json')).toEqual({ repeaters: [], skipped: 0 })
  })

  it('reads the list the Action builds', () => {
    const { repeaters, skipped } = parseRepeaterList(mapText)
    expect(skipped).toBe(0)
    expect(repeaters.length).toBeGreaterThan(200)
    expect(repeaters.every(r => /^[0-9A-F]{8}$/.test(r.id))).toBe(true)
  })
})

describe('first hops mode', () => {
  it('follows the radio\'s path first support (MeshCore #138)', () => {
    expect(supportsFirstHops(ALL_FILTER_FEATURES)).toBe(true)
    expect(supportsFirstHops({ ...ALL_FILTER_FEATURES, pathFirst: false })).toBe(false)
    expect(supportsFirstHops({ ...ALL_FILTER_FEATURES, companion: true })).toBe(false)
    expect(supportsFirstHops(null)).toBe(false)
  })

  it('sends path first after the path list', () => {
    const base = defaultFilterSettings()
    const target = defaultFilterSettings()
    target.paths = ['AAAA0001']
    target.pathFirst = 1
    expect(planSettings(target, base, ALL_FILTER_FEATURES, false).send)
      .toEqual(['filter path add AAAA0001', 'filter path first 1'])
    expect(planSettings(target, base, { ...ALL_FILTER_FEATURES, pathFirst: false }, false).skipped)
      .toEqual(['filter path first 1'])
  })
})

describe('output', () => {
  it('makes a filter template that passes the check and sends the path lines', () => {
    const fenced = repeatersInCircle(REPS, { lat: 52.0, lon: 5.0 }, 10)
    const settings = defaultFilterSettings()
    settings.enabled = true
    settings.paths = ['AAAA0001', 'CCCC']
    void fenced
    const text = serializeFilterTemplate({
      id: 'geofence-52-0000-5-0000-10km', name: 'Geofence', description: 'Test.', author: 'DMC geofence generator',
      minFirmware: 'v1.18.0.1', tags: ['geofence'],
    }, settings)
    const { template, errors } = parseFilterTemplate(text)
    expect(errors).toEqual([])
    expect(planSettings(template!.settings).send).toEqual(['filter path add AAAA0001', 'filter path add CCCC', 'filter on'])
  })

  it('replaces the radio path list and keeps its other settings', () => {
    const radio = defaultFilterSettings()
    radio.enabled = true
    radio.loopCheck = true
    radio.paths = ['DEAD']
    const target = { ...radio, paths: ['AAAA0001'] }
    expect(planSettings(target, radio).send).toEqual(['filter path remove DEAD', 'filter path add AAAA0001'])
  })
})
