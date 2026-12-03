// The toolbox menu (nav.toolbox.json, in the schema of EU-Meshcore-Analyzer/Branding shell/nav.json) plus the
// small tables the React shell needs from the vendored navmodel.js, which does not export them.
// src/test/shellParity.test.tsx renders navmodel.js and the React shell side by side, so a copy here
// that falls behind the vendored file fails that test.
import navData from './nav.toolbox.json'
import type { BaseLang, Lang } from '../i18n'
import { sayLabel } from '../locales'

/** Written in nl, en and de; a machine-translated language looks it up in its locale file (src/locales/). */
export type Label = Record<BaseLang, string> & Partial<Record<Lang, string>> & { key?: string }

export interface NavItem {
  id: string
  label: Label
  /** Page id: the link is "current" when it equals the page being shown. */
  page?: string
  hash?: string
  /** "#/route" for a toolbox route, a full URL for another site. */
  href: string
  external?: boolean
}

export interface NavChild extends NavItem {
  icon?: string
  sub?: Label
}

export interface NavGroup {
  title: Label
  items: string[]
  all?: Label
}

export interface NavCard {
  eyebrow: Label
  title: Label
  body?: Label
  /** A child id (or an inline item) for the filled button. */
  primary?: string | NavItem
  primaryLabel?: Label
  /** An external link, shown with an arrow. */
  link?: { href: string; label: Label }
}

export interface NavPrimary {
  id: string
  label: Label
  page?: string
  href?: string
  external?: boolean
  children?: NavChild[]
  groups?: NavGroup[]
  card?: NavCard
}

export interface Nav {
  brand: { id: string; name: string; mark?: { prefix?: string; text: string; suffix?: string }; page?: string; href: string }
  disclaimer: { id: string; href: string; label: Label }
  umbrella?: { id: string; external?: boolean; href: string; name: string; label: Label }
  primary: NavPrimary[]
  apps: Record<string, never>
  footer: { title: Label; items: string[] }[]
  /** Pages that are in the footer but in no menu. */
  extra?: NavItem[]
  /** Lines under the footer mark; the first is a note, the rest fine print. */
  footerNote?: Label[]
}

export const NAV: Nav = navData

/** Every item a link can point at: the primary items, their children, and the footer-only pages. */
export function allItems(nav: Nav = NAV): (NavPrimary | NavChild)[] {
  return [...nav.primary.flatMap((p) => [p, ...(p.children ?? [])]), ...(nav.extra ?? [])]
}

export function findItem(id: string, nav: Nav = NAV): NavPrimary | NavChild {
  const hit = allItems(nav).find((i) => i.id === id)
  if (!hit) throw new Error(`nav: unknown item id "${id}"`)
  return hit
}

/**
 * The label in one language (navmodel.js `say` with ctx.lang): that language, then the locale file's
 * translation of it, then English, then Dutch.
 */
export function say(label: Label | undefined, lang: Lang): string {
  return sayLabel(label, lang)
}

/** A toolbox route ("/flasher?console=1") for an item whose href is a hash route, else null. */
export function routeOf(item: { href?: string }): string | null {
  return item.href?.startsWith('#/') ? item.href.slice(1) : null
}

export interface RouteInfo {
  /** The page id of the current route, '' when no menu item points at it (home, 404). */
  page: string
  /** The id of the primary item the page sits under, '' for none. */
  section: string
  /** The current menu item, for the page title. */
  item: NavPrimary | NavChild | null
}

/**
 * Which menu item the current location is. A route with a query string that has its own item
 * (the serial console, /flasher?console=1) wins over the plain route.
 */
export function routeInfo(pathname: string, search = '', nav: Nav = NAV): RouteInfo {
  const path = pathname.replace(/\/+$/, '') || '/'
  // A page that is both a primary link and a child (Start, Get started) is shown as the child: it has
  // the one-line sub and is the entry the home page card and the page head use.
  const items = [...allItems(nav).filter((i) => routeOf(i))].sort((a, b) => Number(!('sub' in a)) - Number(!('sub' in b)))
  const exact = search ? items.find((i) => routeOf(i) === path + search) : undefined
  const byQuery = !exact && search
    ? items.find((i) => {
        const [p, q] = (routeOf(i) as string).split('?')
        if (p !== path || !q) return false
        const have = new URLSearchParams(search)
        return [...new URLSearchParams(q)].every(([k, v]) => have.get(k) === v)
      })
    : undefined
  const item = exact ?? byQuery ?? items.find((i) => routeOf(i) === path) ?? null
  if (!item || !item.page) return { page: '', section: '', item: null }
  // A primary item that is the page itself (Start) is its own section; else the parent of the child.
  const own = nav.primary.find((p) => p.page === item.page)
  const parent = nav.primary.find((p) => (p.children ?? []).some((c) => c.page === item.page))
  return { page: item.page, section: (own ?? parent)?.id ?? '', item }
}

// ── Copies of navmodel.js tables (guarded by the parity test) ───────────────────────────────────

export const LANGS: [Lang, string, string][] = [
  ['nl', '\u{1F1F3}\u{1F1F1}', 'Nederlands'],
  ['en', '\u{1F1EC}\u{1F1E7}', 'English'],
  ['de', '\u{1F1E9}\u{1F1EA}', 'Deutsch'],
]

/**
 * Toolbox-only (not in navmodel.js): the machine-translated languages, under a separator in the language
 * menu. Their elements carry data-toolbox, which src/test/shellParity.test.tsx leaves out of the comparison.
 */
export const MT_LANG_MENU: [Lang, string, string][] = [
  ['fr', '\u{1F1EB}\u{1F1F7}', 'Français'],
  ['es', '\u{1F1EA}\u{1F1F8}', 'Español'],
  ['it', '\u{1F1EE}\u{1F1F9}', 'Italiano'],
  ['pl', '\u{1F1F5}\u{1F1F1}', 'Polski'],
  ['pt', '\u{1F1F5}\u{1F1F9}', 'Português'],
  ['cs', '\u{1F1E8}\u{1F1FF}', 'Čeština'],
  ['sv', '\u{1F1F8}\u{1F1EA}', 'Svenska'],
  ['da', '\u{1F1E9}\u{1F1F0}', 'Dansk'],
  ['nb', '\u{1F1F3}\u{1F1F4}', 'Norsk bokmål'],
  ['fi', '\u{1F1EB}\u{1F1EE}', 'Suomi'],
  ['hu', '\u{1F1ED}\u{1F1FA}', 'Magyar'],
  ['ro', '\u{1F1F7}\u{1F1F4}', 'Română'],
  ['el', '\u{1F1EC}\u{1F1F7}', 'Ελληνικά'],
]

export const MODES: ['system' | 'dark' | 'light', Label][] = [
  ['system', { key: 'shell_system', nl: 'Systeem volgen', en: 'Follow system', de: 'System folgen' }],
  ['dark', { key: 'shell_dark', nl: 'Donker', en: 'Dark', de: 'Dunkel' }],
  ['light', { key: 'shell_light', nl: 'Licht', en: 'Light', de: 'Hell' }],
]

export const UI = {
  theme: { key: 'shell_theme', nl: 'Thema', en: 'Theme', de: 'Design' },
  language: { key: 'shell_language', nl: 'Taal', en: 'Language', de: 'Sprache' },
  menu: { key: 'shell_menu', nl: 'Menu', en: 'Menu', de: 'Menü' },
} satisfies Record<string, Label>

/** Inline SVG strokes for the mega-menu rows (24px grid, stroke 1.8). */
export const ICONS: Record<string, string> = {
  chip: '<rect x="7" y="7" width="10" height="10" rx="1"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  antenna: '<path d="M4 20l16-16M8 20v-4H4"/><circle cx="17" cy="7" r="3"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  hash: '<path d="M4 9h16M4 15h16M10 3L8 21M16 3l-2 18"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9l3 3-3 3M13 15h4"/>',
  filter: '<path d="M3 4h18l-7 9v6l-4 2v-8z"/>',
  file: '<path d="M14 3H6a1 1 0 00-1 1v16a1 1 0 001 1h12a1 1 0 001-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
  play: '<circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z"/>',
  sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  device: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01M9 6h6"/>',
  book: '<path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z"/><path d="M4 19V5"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  server: '<rect x="3" y="4" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/><path d="M7 7h.01M7 17h.01"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 7.8-8 9-4.6-1.2-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0112 0M16 4a3 3 0 010 6M21 20a6 6 0 00-4-5.6"/>',
  chat: '<path d="M4 5h16v11H8l-4 4z"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 4l-4 16"/>',
  plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 01-12 0zM12 17v4"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M8 3v4M16 3v4M4 10h16"/>',
}

export const MODE_ICONS: Record<'system' | 'dark' | 'light', string> = {
  system: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  dark: '<path d="M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z"/>',
  light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
}
