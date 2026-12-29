// The page for the testers of the 0x8A3 receive fix.
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import RxFixTestPage, { BOARDS } from '../pages/RxFixTestPage'

describe('receive fix test page', () => {
  it('lists every board of the test release once', () => {
    render(<LangProvider><MemoryRouter><RxFixTestPage /></MemoryRouter></LangProvider>)
    for (const { name } of BOARDS) expect(screen.getAllByRole('cell', { name }).length, name).toBeGreaterThan(0)
    expect(new Set(BOARDS.map(b => b.file)).size).toBe(BOARDS.length)
    // The three sets of the release button in Dutch-MeshCore/MeshCore.
    const count = (role: string) => BOARDS.filter(b => b.roles.some(r => r === role)).length
    expect([count('repeater'), count('observer'), count('companion')]).toEqual([51, 24, 13])
  })
})
