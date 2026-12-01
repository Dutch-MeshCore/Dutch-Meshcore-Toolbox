// Search over pages, their sections and the CLI commands, in the current language with English as the fallback.
import { describe, it, expect } from 'vitest'
import { buildSearchIndex, search } from '../lib/siteSearch'
import { sectionsOf } from '../components/search/pageSections'
import { FIRMWARE_VARIANTS } from '../lib/cli/firmwareRegistry'

const index = (lang: 'nl' | 'en' | 'de') => buildSearchIndex(lang, sectionsOf)

describe('site search', () => {
  it('finds a page by its menu label, in the current language', () => {
    const r = search(index('nl'), 'flashen')
    expect(r[0]).toMatchObject({ kind: 'page', title: 'Flashen', to: '/flasher' })
  })

  it('finds a page by its one-line sub', () => {
    const r = search(index('en'), 'over USB')
    expect(r.some(x => x.kind === 'page' && x.to === '/flasher')).toBe(true)
  })

  it('matches English in every language', () => {
    const r = search(index('nl'), 'serial console')
    expect(r.some(x => x.kind === 'page' && x.to === '/flasher?console=1')).toBe(true)
  })

  it('ignores accents and case', () => {
    expect(search(index('nl'), 'SERIELE').some(x => x.title === 'Seriële console')).toBe(true)
  })

  it('finds a section by its heading and links to it', () => {
    const r = search(index('en'), 'dry-run')
    const hit = r.find(x => x.kind === 'section')
    expect(hit).toMatchObject({ to: '/filter-guide#dry-run', sub: 'Packet filter' })
  })

  it('finds a section by its Dutch heading', () => {
    const r = search(index('nl'), 'Wat het filter doet')
    expect(r.find(x => x.kind === 'section')?.to).toBe('/filter-guide#what')
  })

  it('finds a CLI command and links to the wiki with that command searched', () => {
    const r = search(index('en'), 'set wifi.ssid')
    const hit = r.find(x => x.kind === 'command')
    expect(hit?.title).toMatch(/^set wifi\.ssid/)
    expect(hit?.to).toMatch(/^\/cli-wiki\?variant=[\w-]+&q=/)
  })

  it('lists each command once, from the first firmware that has it', () => {
    const titles = index('en').filter(e => e.kind === 'command').map(e => e.title)
    expect(new Set(titles).size).toBe(titles.length)
    const all = Object.values(FIRMWARE_VARIANTS).flatMap(v => v.commands.map(c => c.cmd.trim()))
    expect(titles.length).toBe(new Set(all).size)
  })

  it('needs every word of the query', () => {
    expect(search(index('en'), 'flash zzzzqqq')).toEqual([])
    expect(search(index('en'), '   ')).toEqual([])
  })

  it('groups pages first, then sections, then commands, with a limit per group', () => {
    const r = search(index('en'), 'a')
    const kinds = r.map(x => x.kind)
    expect(kinds).toEqual([...kinds].sort((a, b) => ['page', 'section', 'command'].indexOf(a) - ['page', 'section', 'command'].indexOf(b)))
    expect(r.filter(x => x.kind === 'command').length).toBeLessThanOrEqual(8)
  })

  it('links external menu entries as external', () => {
    const r = search(index('en'), 'triangulator')
    expect(r[0]).toMatchObject({ kind: 'page', href: 'https://triangulator.dutchmeshcore.nl/' })
    expect(r[0].to).toBeUndefined()
  })
})
