import { describe, it, expect } from 'vitest'
import { isAppChannelName, lowercaseChannel } from '../utils/channelName'

// The key of a hashtag channel comes from its exact name. RTFM-EV and others hash the name as typed; the
// MeshCore app makes only names of a-z, 0-9 and hyphens.
describe('isAppChannelName', () => {
  it('accepts the names the MeshCore app makes', () => {
    for (const name of ['#test', '#024-bot', '#73']) expect(isAppChannelName(name), name).toBe(true)
  })

  it('refuses capitals, spaces, symbols and accents', () => {
    for (const name of ['#Test', '#PING', '#Den Haag', '#drohnenstarter.de', '#a_b', '#café']) {
      expect(isAppChannelName(name), name).toBe(false)
    }
  })

  it('says nothing about a channel without a #: its name is a label, not its key', () => {
    for (const name of ['public', 'Public', 'Mijn Kanaal']) expect(isAppChannelName(name), name).toBe(true)
  })
})

describe('lowercaseChannel', () => {
  it('gives the other channel a name with capitals ends up in', () => {
    expect(lowercaseChannel('#Test')).toBe('#test')
  })

  it('gives nothing when there is no such channel', () => {
    for (const name of ['#test', '#Den Haag', '#drohnenstarter.de', 'Public']) expect(lowercaseChannel(name), name).toBe('')
  })
})
