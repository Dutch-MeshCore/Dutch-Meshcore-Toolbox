// Accessibility: the header button between theme and language opens the display settings in a dialog; its
// settings change the preferences on <html> straight away and reset them. The Accessibility page opens the
// same dialog.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { setLang } from '../shell/preferences'
import { resetA11yPrefs } from '../lib/a11yPrefs'
import ShellLayout from '../components/layout/ShellLayout'
import AccessibilityPage from '../pages/AccessibilityPage'

const html = document.documentElement

function renderAt(path: string) {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route element={<ShellLayout />}>
            <Route path="/" element={<p>home</p>} />
            <Route path="/accessibility" element={<AccessibilityPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LangProvider>,
  )
}

const headerButton = () => within(document.querySelector('header.navbar') as HTMLElement).getByRole('button', { name: 'Accessibility' })

function openDialog() {
  fireEvent.click(headerButton())
  return screen.getByRole('dialog', { name: 'Accessibility' })
}

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  act(() => { setLang('en'); resetA11yPrefs() })
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('Accessibility button', () => {
  it('sits in the header between the theme and the language button', () => {
    renderAt('/')
    const controls = [...document.querySelectorAll('header.navbar .controls > *')]
    const at = (el: Element) => controls.findIndex((c) => c === el || c.contains(el))
    const theme = at(document.getElementById('dmc-dd-theme-trig') as Element)
    const a11y = at(headerButton())
    const lang = at(document.getElementById('dmc-dd-lang-trig') as Element)
    expect(theme).toBeGreaterThanOrEqual(0)
    expect(a11y).toBe(theme + 1)
    expect(lang).toBe(a11y + 1)
    expect(headerButton().getAttribute('aria-haspopup')).toBe('dialog')
  })

  it('opens a modal dialog with focus inside', () => {
    renderAt('/')
    expect(screen.queryByRole('dialog')).toBeNull()
    const dialog = openDialog()
    expect(dialog.getAttribute('aria-modal')).toBe('true')
    expect(dialog.contains(document.activeElement)).toBe(true)
  })
})

describe('Accessibility dialog', () => {
  it('applies each setting at once', () => {
    renderAt('/')
    const d = within(openDialog())
    fireEvent.click(d.getByRole('radio', { name: /Larger/ }))
    expect(html.getAttribute('data-text-size')).toBe('130')
    fireEvent.click(d.getByRole('radio', { name: 'Reduce motion' }))
    expect(html.getAttribute('data-motion')).toBe('reduce')
    fireEvent.click(d.getByRole('radio', { name: 'More contrast' }))
    expect(html.getAttribute('data-contrast')).toBe('more')
    fireEvent.click(d.getByRole('radio', { name: 'OpenDyslexic' }))
    expect(html.getAttribute('data-font')).toBe('opendyslexic')
    fireEvent.click(d.getByRole('radio', { name: 'Wider' }))
    expect(html.getAttribute('data-spacing')).toBe('wide')
    fireEvent.click(d.getByRole('radio', { name: 'Always underline' }))
    expect(html.getAttribute('data-links')).toBe('underline')
    expect((d.getByRole('radio', { name: /Larger/ }) as HTMLInputElement).checked).toBe(true)
  })

  it('resets everything', () => {
    renderAt('/')
    const d = within(openDialog())
    fireEvent.click(d.getByRole('radio', { name: /Largest/ }))
    fireEvent.click(d.getByRole('button', { name: 'Reset all' }))
    expect(html.hasAttribute('data-text-size')).toBe(false)
    expect((d.getByRole('radio', { name: /100%/ }) as HTMLInputElement).checked).toBe(true)
  })

  it('groups each setting under a named fieldset', () => {
    renderAt('/')
    const d = within(openDialog())
    for (const name of ['Text size', 'Font', 'Text spacing', 'Motion', 'Contrast', 'Links']) expect(d.getByRole('group', { name })).toBeTruthy()
  })

  it('closes on Escape and puts focus back on the header button', () => {
    renderAt('/')
    headerButton().focus()
    openDialog()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(headerButton())
  })

  it('closes with its close button', () => {
    renderAt('/')
    const d = within(openDialog())
    fireEvent.click(d.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('keeps Tab inside: past the last item it wraps to the first and back', () => {
    renderAt('/')
    const dialog = openDialog()
    const close = within(dialog).getByRole('button', { name: 'Close' })
    const more = within(dialog).getByRole('link', { name: /More about accessibility/ })
    more.focus()
    fireEvent.keyDown(more, { key: 'Tab' })
    expect(document.activeElement).toBe(close)
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(more)
  })

  it('links to the Accessibility page and closes on the way', () => {
    renderAt('/')
    fireEvent.click(within(openDialog()).getByRole('link', { name: /More about accessibility/ }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accessibility')
  })
})

describe('Accessibility page', () => {
  it('has its heading from the menu data', () => {
    renderAt('/accessibility')
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accessibility')
  })

  it('no longer holds the settings itself, but opens the dialog', () => {
    renderAt('/accessibility')
    expect(screen.queryByRole('radio')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Adjust display' }))
    expect(within(screen.getByRole('dialog', { name: 'Accessibility' })).getByRole('group', { name: 'Text size' })).toBeTruthy()
  })
})
