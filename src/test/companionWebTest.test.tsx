// The page for the testers of the companion with a web page, and the demo on it (public/companion-demo).
import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import CompanionWebTestPage, { BOARDS } from '../pages/CompanionWebTestPage'

function page() {
  return render(<LangProvider><MemoryRouter initialEntries={['/companion-web-test']}><CompanionWebTestPage /></MemoryRouter></LangProvider>)
}

describe('companion web test page', () => {
  it('lists every board once', () => {
    page()
    for (const { name } of BOARDS) expect(screen.getByRole('cell', { name })).toBeTruthy()
    expect(new Set(BOARDS.map(b => b.file)).size).toBe(BOARDS.length)
    expect(BOARDS.every(b => b.file.endsWith('_companion_radio_web'))).toBe(true)
  })

  it('loads the demo after a click, in a frame that cannot reach the toolbox', () => {
    const { container } = page()
    expect(container.querySelector('iframe')).toBeNull()
    fireEvent.click(container.querySelector('#try')!.closest('.panel')!.querySelector('button')!)
    const frame = container.querySelector('iframe')!
    expect(frame.getAttribute('src')).toMatch(/companion-demo\/index\.html\?lang=(nl|en|de)$/)
    expect(frame.getAttribute('sandbox')).toContain('allow-scripts')
    expect(frame.getAttribute('sandbox')).not.toContain('allow-same-origin')
  })
})

describe('companion demo files', () => {
  const html = Object.values(import.meta.glob('../../public/companion-demo/index.html', { query: '?raw', import: 'default', eager: true }))[0] as string

  it('starts the made-up radio before the page of the firmware', () => {
    const radio = html.indexOf('<script src="radio.js"></script>')
    expect(radio).toBeGreaterThan(0)
    expect(radio).toBe(html.indexOf('<script'))
  })

  it('does not ask for HTTP, and stays out of search engines', () => {
    expect(html).not.toContain('location.protocol')
    expect(html).toContain('<meta name="robots" content="noindex">')
  })
})
