import { describe, it, expect, vi, afterEach } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import FilterTemplatesPage from '../pages/FilterTemplatesPage'
import { LangProvider } from '../hooks/useLang'

const template = (id: string, settings: object) => JSON.stringify({
  type: 'dmc-filter-template', version: 1, id, name: `Name of ${id}`, description: 'About it', author: 'Tester',
  minFirmware: 'v1.19.0.1-dev', tags: [], settings: { enabled: true, ...settings },
})
const FILES: Record<string, string> = {
  'filter-templates/index.json': '{"templates":["for-repeaters.json"]}',
  'filter-templates/for-repeaters.json': template('for-repeaters', { loopCheck: true }),
  'filter-templates/companion/index.json': '{"templates":["for-companions.json"]}',
  'filter-templates/companion/for-companions.json': template('for-companions', { malformed: true, senders: [{ pattern: 'Bot*' }] }),
}
afterEach(() => vi.unstubAllGlobals())

function show(files: Record<string, string>) {
  localStorage.setItem('meshcore-lang', 'en')
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    const name = Object.keys(files).filter(f => String(url).endsWith(f))[0]
    return { ok: !!name, status: name ? 200 : 404, text: async () => files[name], json: async () => ({}) }
  }))
  return render(<MemoryRouter><LangProvider><FilterTemplatesPage /></LangProvider></MemoryRouter>)
}

describe('templates for companions', () => {
  it('has a section of its own: commands and a download, and nothing to send to a repeater', async () => {
    const { container } = show(FILES)
    await screen.findByText('For companions')
    await screen.findByText('Name of for-repeaters')
    const card = container.querySelector('[data-template="for-companions"]') as HTMLElement
    expect(container.querySelectorAll('[data-template]')).toHaveLength(2)
    expect(within(card).getAllByRole('button').map(b => b.textContent)).toEqual(['Show commands', 'Download'])
    fireEvent.click(within(card).getByText('Show commands'))
    const lines = [...card.querySelectorAll('.cmd-line code')].map(x => x.textContent)
    expect(lines).toContain('filter malformed on')
    expect(lines.some(x => x?.startsWith('filter sender add Bot*'))).toBe(true)
    expect(lines[lines.length - 1]).toBe('filter on')
  })

  it('leaves the repeater templates alone when the companion ones do not load', async () => {
    show(Object.fromEntries(Object.entries(FILES).filter(([name]) => !name.includes('companion'))))
    await screen.findByText('Name of for-repeaters')
    expect(screen.queryByText('For companions')).toBeNull()
  })
})
