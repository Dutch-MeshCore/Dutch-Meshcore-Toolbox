// The toolbox menu data (src/shell/nav.toolbox.json): complete, translated and reachable.
import { describe, it, expect } from 'vitest'
import appSource from '../App.tsx?raw'
import '../shell/navmodel.js'
import { ICONS, NAV, allItems, routeInfo, routeOf, type Label, type NavChild } from '../shell/nav'

/** Every page route in App.tsx: not the redirect, not the catch-all. */
const ROUTES = [...appSource.matchAll(/<Route path="([^"*]+)" element={<(\w+)/g)]
  .filter(([, , element]) => element !== 'Navigate')
  .map(([, route]) => route)

const complete = (label: Label | undefined) => !!label && (['nl', 'en', 'de'] as const).every((l) => typeof label[l] === 'string' && label[l].length > 0)

describe('toolbox menu data', () => {
  it('finds the page routes in App.tsx', () => {
    expect(ROUTES).toContain('/flasher')
    expect(ROUTES.length).toBeGreaterThanOrEqual(13)
  })

  it('has a menu item for every route except home', () => {
    const linked = new Set(allItems().map((i) => routeOf(i)?.split('?')[0]))
    for (const route of ROUTES.filter((r) => r !== '/')) expect(linked, `no menu item for ${route}`).toContain(route)
  })

  it('links only to routes that exist', () => {
    for (const item of allItems()) {
      const route = routeOf(item)
      if (route) expect(ROUTES, `${item.id} links to ${route}`).toContain(route.split('?')[0])
    }
  })

  it('covers the serial console, the triangulator and Discord', () => {
    const hrefs = allItems().map((i) => i.href)
    expect(hrefs).toContain('#/flasher?console=1')
    expect(hrefs).toContain('https://triangulator.dutchmeshcore.nl/')
    expect(hrefs).toContain('https://discord.dutchmeshcore.nl/')
  })

  it('uses https for every link to another site', () => {
    const all = JSON.stringify(NAV)
    expect(all).not.toMatch(/http:\/\//)
    for (const item of allItems()) {
      if (item.href && !routeOf(item)) {
        expect(item.href, item.id).toMatch(/^https:\/\//)
        expect(item.external, `${item.id} opens in a new tab`).toBe(true)
      }
    }
  })

  it('has every label, sub line, group title and card text in nl, en and de', () => {
    for (const p of NAV.primary) {
      expect(complete(p.label), p.id).toBe(true)
      for (const c of p.children ?? []) {
        expect(complete(c.label), c.id).toBe(true)
        expect(complete(c.sub), `${c.id} sub`).toBe(true)
      }
      for (const g of p.groups ?? []) expect(complete(g.title), `${p.id} group`).toBe(true)
      if (p.card) {
        expect(complete(p.card.eyebrow) && complete(p.card.title), `${p.id} card`).toBe(true)
        if (p.card.body) expect(complete(p.card.body), `${p.id} card body`).toBe(true)
        if (p.card.primaryLabel) expect(complete(p.card.primaryLabel), `${p.id} card button`).toBe(true)
        if (p.card.link) expect(complete(p.card.link.label), `${p.id} card link`).toBe(true)
      }
    }
    for (const col of NAV.footer) expect(complete(col.title)).toBe(true)
    expect(complete(NAV.disclaimer.label)).toBe(true)
    expect(complete(NAV.umbrella?.label)).toBe(true)
  })

  it('gives every child an icon from the shell set and puts it in exactly one group', () => {
    for (const p of NAV.primary) {
      if (!p.children) continue
      const grouped = (p.groups ?? []).flatMap((g) => g.items)
      expect([...grouped].sort(), p.id).toEqual(p.children.map((c) => c.id).sort())
      for (const c of p.children as NavChild[]) expect(Object.keys(ICONS), `${c.id} icon`).toContain(c.icon)
    }
  })

  it('resolves every footer and card id (navmodel.js findItem)', () => {
    for (const col of NAV.footer) for (const id of col.items) expect(() => globalThis.DMCNav.findItem(NAV, id)).not.toThrow()
    for (const p of NAV.primary) {
      if (typeof p.card?.primary === 'string') expect(() => globalThis.DMCNav.findItem(NAV, p.card?.primary as string)).not.toThrow()
    }
  })

  it('contains no em-dash', () => {
    expect(JSON.stringify(NAV)).not.toContain(String.fromCharCode(0x2014))
  })
})

describe('routeInfo', () => {
  it('maps a route to its page and section', () => {
    expect(routeInfo('/flasher')).toMatchObject({ page: 'flasher', section: 'firmware' })
    expect(routeInfo('/usb-config')).toMatchObject({ page: 'usb-config', section: 'guides' })
    expect(routeInfo('/connected-projects')).toMatchObject({ page: 'connected-projects', section: 'connected' })
    expect(routeInfo('/getting-started')).toMatchObject({ page: 'getting-started', section: 'start' })
  })

  it('treats the serial console as its own page', () => {
    expect(routeInfo('/flasher', '?console=1')).toMatchObject({ page: 'flasher-console', section: 'firmware' })
    expect(routeInfo('/flasher', '?console=1&x=2')).toMatchObject({ page: 'flasher-console' })
    expect(routeInfo('/flasher', '?other=1')).toMatchObject({ page: 'flasher' })
  })

  it('keeps the page when a tool carries its own query string', () => {
    expect(routeInfo('/mqtt-cli', '?host=example')).toMatchObject({ page: 'mqtt-cli', section: 'guides' })
  })

  it('has no page or section for home and for unknown routes', () => {
    expect(routeInfo('/')).toEqual({ page: '', section: '', item: null })
    expect(routeInfo('/nope')).toEqual({ page: '', section: '', item: null })
  })

  it('gives every route in App.tsx except home a page id', () => {
    for (const route of ROUTES.filter((r) => r !== '/')) expect(routeInfo(route).page, route).not.toBe('')
  })
})
