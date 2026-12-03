import { describe, it, expect } from 'vitest'
import {
  countryCode, capList, summaryScopes, localTier, groupScopesByCountry,
} from '../utils/channelReach'

describe('countryCode', () => {
  it('maps a country name back to its upper-case scope code', () => {
    expect(countryCode('Netherlands')).toBe('NL')
    expect(countryCode('United Kingdom')).toBe('GB')
  })
  it('falls back to the name for an unknown country', () => {
    expect(countryCode('Atlantis')).toBe('Atlantis')
  })
})

describe('capList', () => {
  it('keeps short lists whole', () => {
    expect(capList(['a', 'b'], 3)).toEqual({ shown: ['a', 'b'], more: 0 })
  })
  it('cuts long lists and counts the rest', () => {
    expect(capList(['a', 'b', 'c', 'd', 'e'], 3)).toEqual({ shown: ['a', 'b', 'c'], more: 2 })
  })
})

describe('summaryScopes', () => {
  it('puts Dutch scopes first and keeps the feed order otherwise', () => {
    const r = summaryScopes(['de', 'fr', 'nl-nh', 'be', 'nl'], 3)
    expect(r.shown).toEqual(['nl-nh', 'nl', 'de'])
    expect(r.more).toBe(2)
  })
})

describe('localTier', () => {
  it('ranks Dutch-only channels first', () => {
    expect(localTier(['nl', 'nl-nh', 'europe'])).toBe(0)
  })
  it('ranks mostly-Dutch channels second', () => {
    expect(localTier(['nl', 'nl-ut', 'de'])).toBe(1)
  })
  it('ranks channels with some Dutch scopes third', () => {
    expect(localTier(['nl', 'de', 'fr', 'be', 'pl'])).toBe(2)
  })
  it('ranks channels without Dutch scopes last', () => {
    expect(localTier(['de', 'fr'])).toBe(3)
    expect(localTier([])).toBe(3)
    expect(localTier(['europe'])).toBe(3)
  })
})

describe('groupScopesByCountry', () => {
  it('groups by country, NL first, then by size, other scopes last', () => {
    const groups = groupScopesByCountry(['de', 'de-by', 'europe', 'fr', 'nl', 'de-bw'])
    expect(groups.map(g => g.code)).toEqual(['nl', 'de', 'fr', ''])
    expect(groups[1].scopes).toEqual(['de', 'de-by', 'de-bw'])
    expect(groups[1].name).toBe('Germany')
    expect(groups[3].scopes).toEqual(['europe'])
  })
  it('returns nothing for no scopes', () => {
    expect(groupScopesByCountry(undefined)).toEqual([])
  })
})
