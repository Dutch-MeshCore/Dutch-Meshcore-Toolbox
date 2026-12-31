import { describe, it, expect, vi } from 'vitest'
import { render, fireEvent } from '@testing-library/react'
import ChannelCard from '../components/channels/ChannelCard'
import ChannelRow from '../components/channels/ChannelRow'
import ChannelInfoModal from '../components/channels/ChannelInfoModal'
import type { Channel } from '../types'

vi.mock('../utils/channelHash', () => ({ computeChannelHash: vi.fn().mockResolvedValue('d9') }))

const make = (channel: string): Channel => ({ channel, _key: 'aabbccddeeff00112233445566778899', _hasMeta: true, _localEdit: false })

const props = (channel: Channel, onInfo = vi.fn()) => ({
  channel, selected: false, onToggleSelect: vi.fn(), onCopy: vi.fn(), onEdit: vi.fn(), onInfo, readOnlyActions: true,
})
const row = (channel: Channel, onInfo = vi.fn()) => render(<table><tbody><ChannelRow {...props(channel, onInfo)} /></tbody></table>)

describe('a channel the MeshCore app cannot make', () => {
  it('has a label on its card that opens the details', () => {
    const onInfo = vi.fn()
    const ch = make('#Test')
    const { container } = render(<ChannelCard {...props(ch, onInfo)} />)
    const label = container.querySelector('.name-warn')!
    expect(label.textContent).toContain('Not in the MeshCore app')
    fireEvent.click(label)
    expect(onInfo).toHaveBeenCalledWith(ch)
  })

  it('has a named mark in the list that opens the details', () => {
    const onInfo = vi.fn()
    const ch = make('#Test')
    const { container } = row(ch, onInfo)
    const mark = container.querySelector('.name-warn')!
    expect(mark.getAttribute('aria-label')).toBe('Not in the MeshCore app')
    fireEvent.click(mark)
    expect(onInfo).toHaveBeenCalledWith(ch)
  })

  it('explains it in the details and names the lowercase channel', () => {
    const { container } = render(<ChannelInfoModal channel={make('#Test')} onClose={vi.fn()} />)
    const note = container.querySelector('.note.warn')!
    expect(note.textContent).toContain('cannot make #Test')
    expect(note.textContent).toContain('you end up in #test')
  })

  it('names no lowercase channel when there is none', () => {
    const { container } = render(<ChannelInfoModal channel={make('#Den Haag $&')} onClose={vi.fn()} />)
    const note = container.querySelector('.note.warn')!
    expect(note.textContent).toContain('cannot make #Den Haag $&:')
    expect(note.textContent).not.toContain('you end up in')
  })
})

describe('any other channel', () => {
  it('has no label and no note', () => {
    for (const name of ['#test', 'public']) {
      expect(render(<ChannelCard {...props(make(name))} />).container.querySelector('.name-warn'), name).toBeNull()
      expect(row(make(name)).container.querySelector('.name-warn'), name).toBeNull()
      expect(render(<ChannelInfoModal channel={make(name)} onClose={vi.fn()} />).container.querySelector('.note.warn'), name).toBeNull()
    }
  })
})
