import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { loadChannelFeed } from '../utils/channelFeed'
import { useChannelData } from '../hooks/useChannelData'
import { isAnalyzerResponse } from '../utils/analyzerChannels'

const channel = (name: string, last_seen: string | null) => ({ channel: name, channel_hash: 'ab', last_seen })
const SAMPLE = [channel('#old', '2026-08-01T10:00:00Z'), channel('#newest', '2026-08-09T14:22:08Z'), channel('#never', null)]

const json = (body: unknown, status = 200) => ({ ok: status < 400, status, json: async () => body })

function fetchStub(live: () => unknown) {
  return vi.fn(async (url: string) => (url === '/channels-data' ? live() : json(SAMPLE)) as Response)
}

afterEach(() => { vi.unstubAllGlobals() })

describe('loadChannelFeed', () => {
  it('marks the proxy answer as live', async () => {
    const feed = await loadChannelFeed(fetchStub(() => json([channel('#live', null)])))
    expect(feed).toMatchObject({ source: 'live', sampleDate: null })
    expect(feed.channels.map(c => c.channel)).toEqual(['#live'])
  })

  it.each([
    ['the proxy answers with an error status', () => json({ error: 'upstream HTTP 403' }, 502)],
    ['the request fails', () => { throw new Error('offline') }],
    ['the answer is not a list', () => json({ error: 'x' })],
    ['a static host answers with the app page', () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('<') } })],
  ])('falls back to the sample, with its date, when %s', async (_label, live) => {
    const feed = await loadChannelFeed(fetchStub(live))
    expect(feed.source).toBe('sample')
    expect(feed.sampleDate).toBe('2026-08-09T14:22:08Z')
    expect(feed.channels).toHaveLength(3)
  })

  it('throws when the sample cannot be read either', async () => {
    await expect(loadChannelFeed(async () => json({}, 404) as unknown as Response)).rejects.toThrow(/404/)
  })
})

describe('useChannelData', () => {
  it('tells sample data from live data', async () => {
    vi.stubGlobal('fetch', fetchStub(() => json({}, 502)))
    const { result } = renderHook(() => useChannelData(false, {}))
    expect(result.current.source).toBeNull()
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(result.current.source).toBe('sample')
    expect(result.current.sampleDate).toBe('2026-08-09T14:22:08Z')

    vi.stubGlobal('fetch', fetchStub(() => json([channel('#live', null)])))
    const live = renderHook(() => useChannelData(false, {}))
    await waitFor(() => expect(live.result.current.loading).toBe(false))
    expect(live.result.current).toMatchObject({ source: 'live', sampleDate: null })
  })
})

// A Pages Function must not turn an unexpected upstream answer into an empty "live" list.
describe('isAnalyzerResponse', () => {
  it('only accepts an object with a channel list', () => {
    expect(isAnalyzerResponse({ channels: [] })).toBe(true)
    for (const bad of [null, [], {}, { channels: 'x' }, { error: 'blocked' }]) expect(isAnalyzerResponse(bad)).toBe(false)
  })

  it('makes the Pages Function answer 502 instead of an empty list', async () => {
    const path = '../../functions/channels-data.js'
    const { onRequest } = await import(/* @vite-ignore */ path)
    vi.stubGlobal('fetch', vi.fn(async () => json({ message: 'nope' })))
    const res = await onRequest({ request: { method: 'GET' } })
    expect(res.status).toBe(502)

    vi.stubGlobal('fetch', vi.fn(async () => json({ channels: [{ name: '#a' }] })))
    const ok = await onRequest({ request: { method: 'GET' } })
    expect(ok.status).toBe(200)
    expect((await ok.json())[0].channel).toBe('#a')
  })
})
