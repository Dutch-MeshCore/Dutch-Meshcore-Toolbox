import { describe, it, expect } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ChangelogPage from '../pages/ChangelogPage'
import { LangProvider } from '../hooks/useLang'

function renderPage() {
  return render(
    <LangProvider>
      <MemoryRouter>
        <ChangelogPage />
      </MemoryRouter>
    </LangProvider>
  )
}

const panels = (container: HTMLElement) =>
  [...container.querySelectorAll('.changelog-page .panel-legend')].map(el => el.textContent ?? '')

describe('ChangelogPage tabs', () => {
  it('shows only the selected tab, also after switching back and forth', () => {
    const { container } = renderPage()
    const [firmwareTab, toolboxTab] = screen.getAllByRole('tab')

    const firmware = panels(container)
    expect(firmware.length).toBeGreaterThan(1)
    // Each entry needs its own identity (date + version + title), or React mixes them up.
    expect(new Set(firmware).size).toBe(firmware.length)

    fireEvent.click(toolboxTab)
    const toolbox = panels(container)
    expect(toolbox.length).toBeGreaterThan(0)
    // No firmware entry may survive the switch (firmware versions start with "v").
    expect(toolbox.filter(l => /^v\d/.test(l))).toEqual([])

    fireEvent.click(firmwareTab)
    expect(panels(container)).toEqual(firmware)
  })
})

describe('ChangelogPage channel toggle', () => {
  const branchButtons = () => screen.getByRole('group', { name: 'Release channel' }).querySelectorAll('button')
  const ids = (container: HTMLElement) =>
    [...container.querySelectorAll('.changelog-page .panel-legend')].map(el => el.id)

  it('shows all firmware entries by default, or only the dev or stable ones', () => {
    const { container } = renderPage()
    const [all, stable, dev] = branchButtons()
    expect(all.getAttribute('aria-pressed')).toBe('true')
    const everything = panels(container)
    const everyId = ids(container)

    fireEvent.click(dev)
    expect(dev.getAttribute('aria-pressed')).toBe('true')
    const devOnly = panels(container)
    expect(devOnly.length).toBeGreaterThan(0)
    expect(devOnly.every(l => /\bdev\b/.test(l))).toBe(true)
    // An entry keeps its anchor id whichever branch is shown, so a shared link still lands.
    expect(ids(container).every(id => everyId.includes(id))).toBe(true)

    fireEvent.click(stable)
    const stableOnly = panels(container)
    expect(stableOnly.length).toBeGreaterThan(0)
    expect(stableOnly.some(l => /\bdev\b/.test(l))).toBe(false)
    expect(devOnly.length + stableOnly.length).toBe(everything.length)

    fireEvent.click(all)
    expect(panels(container)).toEqual(everything)
  })

  it('has no channel toggle on the toolbox tab', () => {
    renderPage()
    fireEvent.click(screen.getAllByRole('tab')[1])
    expect(screen.queryByRole('group', { name: 'Release channel' })).toBeNull()
  })
})

describe('ChangelogPage "On this page"', () => {
  const toc = (container: HTMLElement) => container.querySelector('details.on-this-page') as HTMLDetailsElement | null
  const setOpen = (details: HTMLDetailsElement, open: boolean) => {
    details.open = open
    fireEvent(details, new Event('toggle'))
  }
  const channelButton = (name: string) => screen.getByRole('button', { name })

  it('stays open across a channel switch and a tab switch, and closed once closed', () => {
    const { container } = renderPage()
    expect(toc(container)?.open).toBe(false)
    setOpen(toc(container)!, true)

    fireEvent.click(channelButton('Stable only'))
    // The stable list is short, but stays a fold-out list, still open.
    expect(toc(container)?.open).toBe(true)
    fireEvent.click(channelButton('Dev only'))
    expect(toc(container)?.open).toBe(true)
    fireEvent.click(screen.getAllByRole('tab')[1])
    expect(toc(container)?.open).toBe(true)
    fireEvent.click(screen.getAllByRole('tab')[0])
    expect(toc(container)?.open).toBe(true)

    setOpen(toc(container)!, false)
    fireEvent.click(channelButton('All'))
    expect(toc(container)?.open).toBe(false)
  })
})

describe('ChangelogPage stable 1.19.0', () => {
  it('lists the v1.19.0 stable release under Stable only', () => {
    const { container } = renderPage()
    fireEvent.click(screen.getByRole('button', { name: 'Stable only' }))
    expect(panels(container)[0]).toMatch(/^v1\.19\.0 · All DMC branches · 2026-12-04/)
  })
})
