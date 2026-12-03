import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import ChannelCard from '../components/channels/ChannelCard'
import type { Channel } from '../types'

// Regression: global channels (#wardriving, public) carry over a thousand scopes.
// Rendering every one made cards thousands of pixels tall.

const manyScopes = [
  ...Array.from({ length: 300 }, (_, i) => `de-x${i}`),
  'nl', 'nl-nh',
  ...Array.from({ length: 100 }, (_, i) => `fr-y${i}`),
]

const globalChannel: Channel = {
  channel: '#wardriving',
  _key: 'aabbccddeeff00112233445566778899',
  _hasMeta: true,
  _localEdit: false,
  scopes: manyScopes,
  countries: ['Germany', 'Netherlands', 'France', 'Belgium', 'Poland', 'Italy', 'Spain'],
  regions: ['Noord-Holland', 'Utrecht', 'Zeeland'],
  message_amount: 392611,
  last_message: 'hello',
}

function renderCard(onInfo = vi.fn()) {
  const utils = render(
    <ChannelCard
      channel={globalChannel}
      selected={false}
      onToggleSelect={vi.fn()}
      onCopy={vi.fn()}
      onEdit={vi.fn()}
      onInfo={onInfo}
      readOnlyActions
    />,
  )
  return { ...utils, onInfo }
}

describe('ChannelCard', () => {
  it('shows at most six scopes, Dutch first, and a +N chip for the rest', () => {
    const { container } = renderCard()
    const tags = [...container.querySelectorAll('.scopes-row .scope-tag')].map(e => e.textContent)
    expect(tags).toHaveLength(7)
    expect(tags.slice(0, 2)).toEqual(['nl', 'nl-nh'])
    expect(tags[6]).toBe('+396')
  })

  it('opens the details from the +N chip', () => {
    const { container, onInfo } = renderCard()
    fireEvent.click(container.querySelector('.scope-more')!)
    expect(onInfo).toHaveBeenCalledWith(globalChannel)
  })

  it('caps countries as codes and regions', () => {
    const { container } = renderCard()
    const codes = [...container.querySelectorAll('.card-countries .cc')].map(e => e.textContent)
    expect(codes).toEqual(['DE', 'NL', 'FR', 'BE', 'PL', '+2'])
    expect(container.querySelector('.card-regions')?.textContent).toBe('Noord-Holland, Utrecht +1')
  })

  it('shows the reach and leaves out the hex key', () => {
    const { container } = renderCard()
    expect(container.querySelector('.cd-reach')?.textContent).toBe('7 countries · 402 scopes')
    expect(container.querySelector('.hex-key')).toBeNull()
    expect(container.textContent).not.toContain(globalChannel._key)
  })
})
