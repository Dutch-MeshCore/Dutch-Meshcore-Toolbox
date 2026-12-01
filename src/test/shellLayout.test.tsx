// The layout route: one shell around every page, a title per route, a real 404, the skip link, scrolling.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { setLang, setMode } from '../shell/preferences'
import ShellLayout from '../components/layout/ShellLayout'
import NotFoundPage from '../components/layout/NotFoundPage'
import { AppRoutes } from '../App'

function Stub() {
  const navigate = useNavigate()
  return (
    <div>
      <button onClick={() => navigate('/keygen')}>go keygen</button>
      <button onClick={() => navigate('/filter-guide#presets')}>go section</button>
      <h2 id="presets">Presets</h2>
    </div>
  )
}

function renderLayout(path = '/') {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<ShellLayout />}>
            <Route path="/" element={<Stub />} />
            <Route path="/flasher" element={<Stub />} />
            <Route path="/keygen" element={<Stub />} />
            <Route path="/filter-guide" element={<Stub />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LangProvider>
  )
}

let scrollTo: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  Element.prototype.scrollIntoView = vi.fn()
  act(() => { setLang('en'); setMode('system') })
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('document title', () => {
  it('is the site name on the home page', () => {
    renderLayout('/')
    expect(document.title).toBe('DutchMeshCore Toolbox')
  })

  it('is "Page name | DutchMeshCore Toolbox" on a tool page, in the chosen language', () => {
    renderLayout('/flasher')
    expect(document.title).toBe('Flash | DutchMeshCore Toolbox')
    act(() => setLang('nl'))
    expect(document.title).toBe('Flashen | DutchMeshCore Toolbox')
    act(() => setLang('de'))
    expect(document.title).toBe('Flashen | DutchMeshCore Toolbox')
  })

  it('names the serial console', () => {
    renderLayout('/flasher?console=1')
    expect(document.title).toBe('Serial console | DutchMeshCore Toolbox')
  })

  it('says "Page not found" on an unknown route', () => {
    renderLayout('/does-not-exist')
    expect(document.title).toBe('Page not found | DutchMeshCore Toolbox')
  })
})

describe('landmarks and skip link', () => {
  it('renders header, main#main and footer once', () => {
    renderLayout('/')
    expect(screen.getAllByRole('banner')).toHaveLength(1)
    expect(screen.getAllByRole('main')).toHaveLength(1)
    expect(screen.getByRole('main')).toHaveAttribute('id', 'main')
    expect(screen.getAllByRole('contentinfo')).toHaveLength(1)
  })

  it('the skip link comes first and moves focus to main without changing the route', () => {
    renderLayout('/flasher')
    const skip = screen.getByRole('link', { name: 'Skip to content' })
    expect(document.body.querySelector('a')).toBe(skip)
    expect(skip).toHaveAttribute('href', '#main')
    const notPrevented = fireEvent.click(skip)
    expect(notPrevented).toBe(false)
    expect(screen.getByRole('main')).toHaveFocus()
    expect(document.title).toBe('Flash | DutchMeshCore Toolbox')
  })
})

describe('404', () => {
  it('keeps the shell and links back to the tools', () => {
    renderLayout('/does-not-exist')
    const main = within(screen.getByRole('main'))
    expect(main.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(main.getByText('/does-not-exist')).toBeInTheDocument()
    expect(main.getByRole('link', { name: /home page/i })).toHaveAttribute('href', '/')
    expect(main.getByRole('link', { name: 'Flash' })).toHaveAttribute('href', '/flasher')
    expect(main.getByRole('link', { name: 'Generate a key' })).toHaveAttribute('href', '/keygen')
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('is what the real route table shows for an unknown route', () => {
    render(<LangProvider><MemoryRouter initialEntries={['/no-such-tool']}><AppRoutes /></MemoryRouter></LangProvider>)
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument()
    expect(screen.getAllByRole('banner')).toHaveLength(1)
  })

  it('still redirects /connected-brokers to the connected projects', () => {
    render(<LangProvider><MemoryRouter initialEntries={['/connected-brokers']}><AppRoutes /></MemoryRouter></LangProvider>)
    expect(screen.queryByRole('heading', { level: 1, name: 'Page not found' })).toBeNull()
    expect(document.title).toBe('Connected projects | DutchMeshCore Toolbox')
  })
})

describe('scroll on navigation', () => {
  it('goes to the top on a new page', () => {
    renderLayout('/')
    scrollTo.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'go keygen' }))
    expect(scrollTo).toHaveBeenCalledWith(0, 0)
  })

  it('goes to the section when the URL carries a section hash', () => {
    renderLayout('/')
    scrollTo.mockClear()
    fireEvent.click(screen.getByRole('button', { name: 'go section' }))
    expect(scrollTo).not.toHaveBeenCalled()
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled()
  })

  it('leaves the position alone on first load (the browser restores it)', () => {
    renderLayout('/keygen')
    expect(scrollTo).not.toHaveBeenCalled()
  })
})
