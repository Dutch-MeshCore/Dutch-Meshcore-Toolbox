// The channel browser's filters live in the URL query, so a filtered view can be shared and survives a reload.
import { describe, it, expect } from 'vitest'
import { act, renderHook } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useChannelView } from '../hooks/useChannelView'
import type { Channel } from '../types'

const channels: Channel[] = [
  { channel: '#amsterdam', _key: 'a', _hasMeta: true, _localEdit: false, scopes: ['nl'], message_amount: 50 } as Channel,
  { channel: '#utrecht', _key: 'b', _hasMeta: true, _localEdit: false, message_amount: 2 } as Channel,
]

function setup(path: string) {
  const wrapper = ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
  return renderHook(() => ({ view: useChannelView(channels), loc: useLocation() }), { wrapper })
}

describe('channel browser filters in the URL', () => {
  it('reads the filters from the query', () => {
    const { result } = setup('/channel-browser?q=amster&scoped=1&min=10')
    expect(result.current.view.filters).toMatchObject({ search: 'amster', onlyScoped: true, minMessages: 10 })
    expect(result.current.view.filtered.map(c => c.channel)).toEqual(['#amsterdam'])
    expect(result.current.view.isFiltered).toBe(true)
  })

  it('writes a changed filter to the query and leaves a filter that is off out of it', () => {
    const { result } = setup('/channel-browser')
    act(() => result.current.view.setFilter('search', 'utr'))
    expect(result.current.loc.search).toBe('?q=utr')
    act(() => result.current.view.setFilter('onlyScoped', true))
    expect(result.current.loc.search).toBe('?q=utr&scoped=1')
    act(() => result.current.view.setFilter('onlyScoped', false))
    act(() => result.current.view.setFilter('minMessages', 0))
    expect(result.current.loc.search).toBe('?q=utr')
  })

  it('clearing the filters empties the query', () => {
    const { result } = setup('/channel-browser?q=utr&region=NH&scope=nl')
    act(() => result.current.view.clearFilters())
    expect(result.current.loc.search).toBe('')
    expect(result.current.view.isFiltered).toBe(false)
  })
})
