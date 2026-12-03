// The Accessibility page: its settings change the preferences on <html> straight away and reset them.
import { describe, it, expect, beforeEach } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import { setLang } from '../shell/preferences'
import { resetA11yPrefs } from '../lib/a11yPrefs'
import AccessibilityPage from '../pages/AccessibilityPage'

const html = document.documentElement

function renderPage() {
  return render(
    <LangProvider>
      <MemoryRouter initialEntries={['/accessibility']}><AccessibilityPage /></MemoryRouter>
    </LangProvider>,
  )
}

describe('Accessibility page', () => {
  beforeEach(() => { act(() => { setLang('en'); resetA11yPrefs() }) })

  it('has its heading from the menu data', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accessibility')
  })

  it('applies each setting at once', () => {
    renderPage()
    fireEvent.click(screen.getByRole('radio', { name: /Larger/ }))
    expect(html.getAttribute('data-text-size')).toBe('130')
    fireEvent.click(screen.getByRole('radio', { name: 'Reduce motion' }))
    expect(html.getAttribute('data-motion')).toBe('reduce')
    fireEvent.click(screen.getByRole('radio', { name: 'More contrast' }))
    expect(html.getAttribute('data-contrast')).toBe('more')
    fireEvent.click(screen.getByRole('radio', { name: 'OpenDyslexic' }))
    expect(html.getAttribute('data-font')).toBe('opendyslexic')
    fireEvent.click(screen.getByRole('radio', { name: 'Wider' }))
    expect(html.getAttribute('data-spacing')).toBe('wide')
    fireEvent.click(screen.getByRole('radio', { name: 'Always underline' }))
    expect(html.getAttribute('data-links')).toBe('underline')
    expect((screen.getByRole('radio', { name: /Larger/ }) as HTMLInputElement).checked).toBe(true)
  })

  it('resets everything', () => {
    renderPage()
    fireEvent.click(screen.getByRole('radio', { name: /Largest/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset all' }))
    expect(html.hasAttribute('data-text-size')).toBe(false)
    expect((screen.getByRole('radio', { name: /100%/ }) as HTMLInputElement).checked).toBe(true)
  })

  it('groups each setting under a named fieldset', () => {
    renderPage()
    for (const name of ['Text size', 'Font', 'Text spacing', 'Motion', 'Contrast', 'Links']) expect(screen.getByRole('group', { name })).toBeTruthy()
  })
})
