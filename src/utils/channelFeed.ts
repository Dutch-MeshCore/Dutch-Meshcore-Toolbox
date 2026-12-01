import type { ChannelMeta } from '../types'

/** Where the channel list came from: the live analyzer feed, or the committed snapshot. */
export type ChannelSource = 'live' | 'sample'

export interface ChannelFeed {
  channels: ChannelMeta[]
  source: ChannelSource
  /** Newest `last_seen` in the snapshot (ISO date), so a page can say how old it is. Null for live data. */
  sampleDate: string | null
}

type FetchLike = (url: string) => Promise<Response>

const LIVE_URL = '/channels-data'
const SAMPLE_URL = './data/channels-sample.json'

async function fetchList(url: string, fetchImpl: FetchLike): Promise<ChannelMeta[]> {
  const res = await fetchImpl(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  const list: unknown = await res.json()
  if (!Array.isArray(list)) throw new Error(`${url}: not a channel list`)
  return list as ChannelMeta[]
}

/**
 * Load the channel list. Primary: the same-origin proxy (Cloudflare Function in prod, Vite
 * middleware in dev). Fallback: the committed sample, so the page still renders offline or
 * when the analyzer is unreachable. The result says which of the two it is.
 */
export async function loadChannelFeed(fetchImpl: FetchLike = url => fetch(url)): Promise<ChannelFeed> {
  try {
    return { channels: await fetchList(LIVE_URL, fetchImpl), source: 'live', sampleDate: null }
  } catch {
    const channels = await fetchList(SAMPLE_URL, fetchImpl)
    const seen = channels.map(c => c.last_seen).filter((d): d is string => !!d).sort()
    return { channels, source: 'sample', sampleDate: seen[seen.length - 1] ?? null }
  }
}
