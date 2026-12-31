// The page about photos over the mesh: its numbers, and that what it says follows from them.
import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRoutes } from '../App'
import { LangProvider } from '../hooks/useLang'
import PhotoLoadPage, { COMMANDS } from '../pages/PhotoLoadPage'
import {
  LIMIT_PCT, LIMIT_S, NODES, MINUTES, PHOTO_MESSAGES, PHOTO_PARTS, PHOTOS, RADIO, busyPct, cleanPct, hopsFrom, ordinaryS, ownPct, photosPerHour, photosThatFit,
} from '../lib/photoLoad'
import { readRepoFile } from './helpers/nodeFiles'

const show = (query = '') =>
  render(<LangProvider><MemoryRouter initialEntries={[`/mesh-photos${query}`]}><PhotoLoadPage /></MemoryRouter></LangProvider>)

describe('the numbers', () => {
  it('back every claim on the page at SF7', () => {
    const r = RADIO[7]
    expect(Math.round(r.photoAir / r.messageAir)).toBe(96)
    expect(r.photoAir / r.publicHourAir).toBeGreaterThan(2)
    expect(busyPct(r, 3) / busyPct(r, 0)).toBeGreaterThan(1.9)
    expect(ownPct(r, 3) / ownPct(r, 0)).toBeGreaterThan(2)
    expect(photosThatFit(r)).toBe(8)
    expect(Math.round(busyPct(r, 8))).toBe(40)
    expect(cleanPct(r, 8)).toBeLessThan(50)
    expect(ownPct(r, 8)).toBeLessThan(LIMIT_PCT)
    expect(ownPct(r, 9)).toBeGreaterThan(LIMIT_PCT)
    const middle = { ...r, photoAir: r.middleAir }
    expect(Math.round(r.middleAir / r.messageAir)).toBe(54)
    expect(r.middleAir / r.publicHourAir).toBeGreaterThan(1)
    expect(photosThatFit(middle)).toBe(14)
    expect(busyPct(middle, 6) / busyPct(middle, 0)).toBeGreaterThanOrEqual(2)
  })

  it('back every claim on the page at SF8', () => {
    const r = RADIO[8]
    expect(Math.round(r.photoAir / r.messageAir)).toBe(100)
    expect(r.photoAir / r.publicHourAir).toBeGreaterThan(2)
    expect(busyPct(r, 1) / busyPct(r, 0)).toBeGreaterThanOrEqual(2)
    expect(ownPct(r, 1) / ownPct(r, 0)).toBeGreaterThan(2)
    expect(photosThatFit(r)).toBe(3)
    expect(Math.round(busyPct(r, 3))).toBe(31)
    expect(100 - cleanPct(r, 3)).toBeGreaterThan(45)
    expect(cleanPct(r, 3)).toBeGreaterThan(50)
    expect(ownPct(r, 3)).toBeLessThan(LIMIT_PCT)
    expect(ownPct(r, 4)).toBeGreaterThan(LIMIT_PCT)
    const middle = { ...r, photoAir: r.middleAir }
    expect(Math.round(r.middleAir / r.messageAir)).toBe(56)
    expect(r.middleAir / r.publicHourAir).toBeGreaterThan(1)
    expect(photosThatFit(middle)).toBe(5)
    expect(busyPct(middle, 2) / busyPct(middle, 0)).toBeGreaterThanOrEqual(2)
  })

  it('come from the LoRa formula', () => {
    // MeshCore: 13 bytes of header, 4 hops and MAC, then blocks of 16 with 5 bytes, "name: " (14) and the text.
    const air = (text: number, sf: number, cr: number, name = 12) => {
      const bytes = 13 + 16 * Math.ceil((5 + name + 2 + text) / 16)
      return 2 ** sf / 62500 * (32 + 4.25 + 8 + Math.ceil((8 * bytes - 4 * sf + 44) / (4 * sf)) * cr)
    }
    for (const { sf, cr, photoAir, middleAir } of Object.values(RADIO)) {
      const photo = 25 * (air(142, sf, cr) + air(146, sf, cr)) + air(15, sf, cr) + air(31, sf, cr)
      expect(photo, `SF${sf}`).toBeCloseTo(photoAir, 0)

      // The ten photos: bytes, bytes of a block (192 + 13) that fit in one message, and the length of the sender's name.
      const heard = [
        [1563, 105, 9], [1913, 105, 12], [1913, 105, 12], [2173, 105, 5], [2337, 95, 24],
        [2458, 105, 9], [3309, 105, 4], [3977, 105, 10], [4133, 95, 12], [4806, 105, 10],
      ]
      const all = heard.map(([bytes, room, name]) => {
        const texts = [30, 15]
        for (let at = 0; at < bytes; at += 192) {
          for (let rest = 13 + Math.min(192, bytes - at); rest > 0; rest -= room) texts.push(3 + Math.ceil((3 + Math.min(room, rest)) * 4 / 3))
        }
        return { bytes, messages: texts.length, air: texts.reduce((sum, text) => sum + air(text, sf, cr, name), 0) }
      })
      expect(PHOTOS.map(p => p.bytes)).toEqual(all.map(p => p.bytes))
      // Of the largest one, 52 were counted; the last piece may have been part of another message.
      PHOTOS.forEach((p, i) => expect(Math.abs(p.messages - all[i].messages)).toBeLessThanOrEqual(i === 9 ? 1 : 0))
      const sorted = all.map(p => p.air).sort((a, b) => a - b)
      expect((sorted[4] + sorted[5]) / 2, `SF${sf}`).toBeCloseTo(middleAir, 0)
    }
  })

  it('divide the hour without rest', () => {
    for (const r of Object.values(RADIO)) {
      const left = LIMIT_S - ordinaryS(r) - photosThatFit(r) * r.photoAir
      expect(left).toBeGreaterThan(0)
      expect(left).toBeLessThan(r.photoAir)
    }
  })

  it('split the photo in 52 messages, 74% of its bytes hidden data', () => {
    expect(PHOTO_PARTS).toHaveLength(PHOTO_MESSAGES)
    const count = (kind: string) => PHOTO_PARTS.filter(p => p === kind).length
    expect([count('announcement'), count('hidden'), count('picture')]).toEqual([1, 37, 14])
    expect(Math.round((3597 - 20) / 4806 * 100)).toBe(74)
  })

  it('show one minute over 10% on the real repeater', () => {
    // The label and the text: 32 minutes, 0 to 4% in 31 of them, and 15% in one.
    expect(MINUTES).toHaveLength(32)
    expect(MINUTES.filter(pct => pct > LIMIT_PCT)).toEqual([15])
    expect(Math.max(...MINUTES.filter(pct => pct < LIMIT_PCT))).toBe(4)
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

  it('switches every number between SF7 and SF8', () => {
    show()
    const said = () => document.querySelector('.pl-say')?.textContent ?? ''
    const blocks = () => document.querySelectorAll('.pl-hour .pl-photo').length
    expect(blocks()).toBe(8)
    expect(document.querySelector('.lead')?.textContent).toContain('96')
    fireEvent.click(screen.getAllByRole('button', { name: /SF8/ })[0])
    expect(blocks()).toBe(3)
    expect(document.querySelector('.lead')?.textContent).toContain('100')
    expect(said()).toMatch(/56%.*17%.*10%/)
    expect(document.querySelector('.photo-load')?.textContent).not.toMatch(/\{\w+\}/)
    for (const b of screen.getAllByRole('button', { name: /SF8/ })) expect(b.getAttribute('aria-pressed')).toBe('true')
  })

  it('calculates with the large photo, or with a middle-sized one', () => {
    show()
    const said = () => document.querySelector('.pl-say')?.textContent ?? ''
    expect(said()).toContain('34%')
    fireEvent.click(screen.getByRole('button', { name: /2[.,]4 kB/ }))
    expect(said()).toMatch(/24%.*5[.,]5%/)
    // The rest of the page keeps the large one.
    expect(document.querySelectorAll('.pl-hour .pl-photo')).toHaveLength(8)
    // Just over the limit: not "10% needed, 10% allowed".
    fireEvent.click(screen.getAllByRole('button', { name: /SF8/ })[0])
    expect(said()).toMatch(/10[.,]4%.*10%/)
    expect(document.querySelectorAll('.pl-sizes:not(.pl-minutes) .pl-photo')).toHaveLength(PHOTOS.length)
  })

  it('shows the measurement on a real repeater', () => {
    show()
    expect(document.querySelectorAll('.pl-minutes i')).toHaveLength(MINUTES.length)
    expect(document.querySelectorAll('.pl-minutes .pl-photo')).toHaveLength(1)
  })

  it('stays where the visitor is when they switch', () => {
    Element.prototype.scrollIntoView = vi.fn()
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    render(<LangProvider><MemoryRouter initialEntries={['/mesh-photos']}><AppRoutes /></MemoryRouter></LangProvider>)
    scrollTo.mockClear()
    fireEvent.click(screen.getAllByRole('button', { name: /SF8/ })[2])
    expect(document.querySelectorAll('.pl-hour .pl-photo')).toHaveLength(3)
    expect(scrollTo).not.toHaveBeenCalled()
    scrollTo.mockRestore()
  })

  it('opens at SF8 from a link', () => {
    show('?sf=8')
    expect(document.querySelectorAll('.pl-hour .pl-photo')).toHaveLength(3)
  })

  it('shows the same rules as the filter template', async () => {
    const template = JSON.parse(await readRepoFile('public/filter-templates/meshwave-photos.json'))
    const rules = COMMANDS.split('\n').filter(l => l.startsWith('filter text add ')).map(l => l.slice('filter text add '.length))
    expect(rules).toEqual(template.settings.texts.map((r: { pattern: string }) => r.pattern))
  })
})
