import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ChannelRow from '../components/channels/ChannelRow'
import type { Channel } from '../types'

vi.mock('../utils/channelHash', () => ({
  computeChannelHash: vi.fn().mockResolvedValue('abcd1234'),
}))

const mockChannel: Channel = {
  channel: '#test',
  _key: 'aabbccddeeff0011',
  _hasMeta: true,
  _localEdit: false,
}

function renderRow() {
  return render(
    <MemoryRouter>
      <table>
        <tbody>
          <ChannelRow
            channel={mockChannel}
            selected={false}
            onToggleSelect={vi.fn()}
            onCopy={vi.fn()}
            onEdit={vi.fn()}
            onInfo={vi.fn()}
          />
        </tbody>
      </table>
    </MemoryRouter>
  )
}

describe('ChannelRow', () => {
  it('does not render the source column cell', () => {
    const { container } = renderRow()
    expect(container.querySelector('.lt-source')).toBeNull()
  })
})

describe('ChannelRow scope cell', () => {
  it('shows the scope count, not the scope list', () => {
    const scopes = Array.from({ length: 1457 }, (_, i) => `de-x${i}`)
    const { container } = render(
      <MemoryRouter>
        <table>
          <tbody>
            <ChannelRow
              channel={{ ...mockChannel, scopes, countries: ['Germany', 'Netherlands', 'France', 'Belgium', 'Poland'] }}
              selected={false}
              onToggleSelect={vi.fn()}
              onCopy={vi.fn()}
              onEdit={vi.fn()}
              onInfo={vi.fn()}
            />
          </tbody>
        </table>
      </MemoryRouter>
    )
    expect(container.querySelector('.lt-scope-count')?.textContent).toBe((1457).toLocaleString())
    expect(container.querySelector('.lt-country')?.textContent).toBe('DE NL FR BE +1')
  })
})
