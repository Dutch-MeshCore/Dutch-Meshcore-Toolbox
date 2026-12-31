import type { Channel } from '../types'

export function dl(text: string, filename: string, mime = 'application/json') {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text], { type: mime }))
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

export function stripInternal({ _key: _k, _hasMeta: _h, _localEdit: _l, ...rest }: Channel) {
  return rest
}

export function exportRtfm(channels: Channel[], filename = 'remote-terminal-export.txt') {
  const date = new Date().toISOString().slice(0, 10)
  const header = `# MeshCore Channel Export - ${date}\n# Format: #channel-name - 32-char-hex-key\n# Import this file in Remote Terminal for MeshCore via Channels → Import\n\n`
  dl(header + channels.map(c => `${c.channel} - ${c._key}`).join('\n'), filename, 'text/plain')
}

export function exportTxt(channels: Channel[], filename = 'channels.txt') {
  dl(channels.map(c => c.channel).join('\n'), filename, 'text/plain')
}

export function exportJson(channels: Channel[], filename = 'channels.json') {
  dl(JSON.stringify(channels.map(stripInternal), null, 2), filename)
}

/**
 * The channelKeys and hashChannels of a CoreScope config. Names stay as they are: the key of a hashtag
 * channel comes from its exact name, so #Test and #test are two channels.
 */
export function coreScopeConfig(channels: Channel[]) {
  const channelKeys: Record<string, string> = {}
  const hashChannelsSet = new Set<string>()

  channels.forEach(c => {
    const hash = (c.channel_hash || '').toLowerCase()
    if (hash) {
      channelKeys[c.channel] = hash
      hashChannelsSet.add(c.channel)
    }
  })

  // Sort hashChannels alphabetically
  const hashChannels = Array.from(hashChannelsSet).sort()

  return { channelKeys, hashChannels }
}

export function exportCoreScope(channels: Channel[]) {
  const configData = coreScopeConfig(channels)
  dl(JSON.stringify(configData, null, 2), 'CoreScopeConfig.json')

  // Export CoreScope-channel-rainbow.json (simple mapping)
  dl(JSON.stringify(configData.channelKeys, null, 2), 'CoreScope-channel-rainbow.json')
}
