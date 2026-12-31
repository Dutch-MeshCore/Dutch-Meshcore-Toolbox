// The page about photos over the mesh: its numbers, and that what it says follows from them.
import { describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LangProvider } from '../hooks/useLang'
import PhotoLoadPage, { COMMANDS } from '../pages/PhotoLoadPage'
import {
  LIMIT_PCT, LIMIT_S, MESSAGE_AIR_S, NODES, ORDINARY_S, PHOTOS_THAT_FIT, PHOTO_AIR_S, PHOTO_MESSAGES, PHOTO_PARTS, PUBLIC_HOUR_AIR_S,
  busyPct, cleanPct, hopsFrom, ownPct, photosPerHour,
} from '../lib/photoLoad'
import { readRepoFile } from './helpers/nodeFiles'

const show = () => render(<LangProvider><MemoryRouter initialEntries={['/mesh-photos']}><PhotoLoadPage /></MemoryRouter></LangProvider>)

describe('the numbers', () => {
  it('back every claim on the page', () => {
    expect(Math.round(PHOTO_AIR_S / MESSAGE_AIR_S)).toBe(96)
    expect(PHOTO_AIR_S / PUBLIC_HOUR_AIR_S).toBeGreaterThan(2)
    expect(busyPct(3) / busyPct(0)).toBeGreaterThan(1.9)
    expect(ownPct(3) / ownPct(0)).toBeGreaterThan(2)
    // The 10% section.
    expect(Math.round(ORDINARY_S)).toBe(82)
    expect(PHOTOS_THAT_FIT).toBe(8)
    expect(Math.round(LIMIT_S - ORDINARY_S - 8 * PHOTO_AIR_S)).toBe(11)
    expect(Math.round(PHOTO_AIR_S / LIMIT_S * 100)).toBe(9)
    expect(Math.round(busyPct(8))).toBe(40)
    expect(cleanPct(8)).toBeLessThan(50)
    expect(ownPct(8)).toBeLessThan(LIMIT_PCT)
    expect(ownPct(9)).toBeGreaterThan(LIMIT_PCT)
  })

  it('split the photo in 52 messages, 74% of its bytes hidden data', () => {
    expect(PHOTO_PARTS).toHaveLength(PHOTO_MESSAGES)
    const count = (kind: string) => PHOTO_PARTS.filter(p => p === kind).length
    expect([count('announcement'), count('hidden'), count('picture')]).toEqual([1, 37, 14])
    expect(Math.round((3597 - 20) / 4806 * 100)).toBe(74)
  })

  it('reach every repeater of the drawn mesh', () => {
    expect(hopsFrom(2)).toHaveLength(NODES.length)
    expect(Math.min(...hopsFrom(2))).toBe(0)
    expect(hopsFrom(2).filter(h => h === 0)).toHaveLength(1)
  })

  it('spread half of the photos of a day over four hours', () => {
    expect(photosPerHour(80, 1, 100)).toBe(10)
    expect(photosPerHour(80, 1, 50)).toBe(5)
  })
})

describe('the page', () => {
  it('says so when the repeater goes over the 10%', () => {
    show()
    const people = screen.getAllByRole('slider')[0]
    const said = () => document.querySelector('.pl-say')?.textContent ?? ''
    expect(said()).toContain('6')
    fireEvent.change(people, { target: { value: '0' } })
    const none = said()
    fireEvent.change(people, { target: { value: '200' } })
    expect(said()).not.toBe(none)
    expect(said()).toMatch(/25.*25%.*10%/)
    expect(said()).not.toMatch(/[{}]/)
  })

  it('shows the same rules as the filter template', async () => {
    const template = JSON.parse(await readRepoFile('public/filter-templates/meshwave-photos.json'))
    const rules = COMMANDS.split('\n').filter(l => l.startsWith('filter text add ')).map(l => l.slice('filter text add '.length))
    expect(rules).toEqual(template.settings.texts.map((r: { pattern: string }) => r.pattern))
  })
})
