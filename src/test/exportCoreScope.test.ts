import { describe, it, expect } from 'vitest'
import { coreScopeConfig } from '../utils/export'
import type { Channel } from '../types'

const make = (channel: string, hash: string): Channel => ({ channel, channel_hash: hash, _key: hash, _hasMeta: true, _localEdit: false })

describe('coreScopeConfig', () => {
  // The key comes from the exact name, and CoreScope derives it from the name in hashChannels. In lowercase
  // #Test and #test became one entry, with the key of whichever came last.
  it('keeps channels that differ only in capitals apart, each with its own key', () => {
    const config = coreScopeConfig([make('#test', '9CD8'), make('#Test', 'AB12')])
    expect(config.channelKeys).toEqual({ '#test': '9cd8', '#Test': 'ab12' })
    expect(config.hashChannels).toEqual(['#Test', '#test'])
  })

  it('leaves out a channel without a key', () => {
    expect(coreScopeConfig([make('#x', '')])).toEqual({ channelKeys: {}, hashChannels: [] })
  })
})
