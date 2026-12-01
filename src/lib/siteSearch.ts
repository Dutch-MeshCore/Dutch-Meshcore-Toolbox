// Search over the toolbox: pages and their sections (menu label, one-line sub, section headings) and
// the CLI commands of the registry. Pure functions: the command palette builds the index once per
// language and calls `search` on every keystroke. Texts are in the current language; where a text
// is missing the English one is used, and English also matches in every language.
import { NAV, routeOf, say, type NavChild } from '../shell/nav'
import { FIRMWARE_VARIANTS, localizedDesc, type CliCommand } from './cli/firmwareRegistry'
import type { Lang } from '../i18n'

export type ResultKind = 'page' | 'section' | 'command'

export interface SearchResult {
  kind: ResultKind
  id: string
  title: string
  /** The line under the title: the page's sub, the page a section is on, a command's description. */
  sub: string
  /** A toolbox route with its query and hash ("/filter-guide#dry-run"). Absent for another site. */
  to?: string
  /** Another site (opens in a new tab). */
  href?: string
}

interface IndexEntry extends SearchResult {
  /** Lower-case, accent-free text the query is matched against (current language, then English). */
  hay: string
  /** The part of the text that ranks highest. */
  head: string
}

export interface PageSection {
  id: string
  title: string
}

/** Where the sections of a route come from: its headings, per language. */
export type SectionSource = (route: string, lang: Lang) => PageSection[]

export const norm = (s: string): string =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** The variants in the order the CLI wiki shows them: the first firmware that has a command wins a duplicate. */
export const COMMAND_VARIANT_ORDER = ['meshcore', 'dmc-repeater', 'dmc-mqtt', 'dmc-companion', 'dmc-comp-obs', 'meshcomod']

function commandEntries(lang: Lang): IndexEntry[] {
  const seen = new Set<string>()
  const out: IndexEntry[] = []
  for (const variantId of COMMAND_VARIANT_ORDER) {
    const variant = FIRMWARE_VARIANTS[variantId]
    if (!variant) continue
    for (const c of variant.commands as CliCommand[]) {
      const cmd = c.cmd.trim()
      if (seen.has(cmd)) continue
      seen.add(cmd)
      const desc = localizedDesc(c, lang)
      out.push({
        kind: 'command',
        id: `cmd:${cmd}`,
        title: cmd,
        sub: desc,
        to: `/cli-wiki?variant=${encodeURIComponent(variantId)}&q=${encodeURIComponent(cmd)}`,
        head: norm(cmd),
        hay: norm(`${cmd} ${desc} ${c.desc}`),
      })
    }
  }
  return out
}

export function buildSearchIndex(lang: Lang, sectionsOf: SectionSource = () => []): IndexEntry[] {
  const entries: IndexEntry[] = []
  const done = new Set<string>()
  for (const primary of NAV.primary) {
    for (const item of (primary.children ?? []) as NavChild[]) {
      const route = routeOf(item)
      const title = say(item.label, lang)
      const sub = item.sub ? say(item.sub, lang) : ''
      if (!route && !item.external) continue
      const base = route ?? item.href
      if (done.has(base)) continue
      done.add(base)
      entries.push({
        kind: 'page', id: `page:${item.id}`, title, sub,
        ...(route ? { to: route } : { href: item.href }),
        head: norm(title),
        hay: norm(`${title} ${item.label.en} ${sub} ${item.sub?.en ?? ''} ${say(primary.label, lang)}`),
      })
      if (!route) continue
      const path = route.split('?')[0]
      const english = new Map(sectionsOf(path, 'en').map((s) => [s.id, s.title]))
      for (const s of sectionsOf(path, lang)) {
        entries.push({
          kind: 'section', id: `section:${path}#${s.id}`, title: s.title, sub: title,
          to: `${path}#${s.id}`,
          head: norm(s.title),
          hay: norm(`${s.title} ${english.get(s.id) ?? ''} ${title}`),
        })
      }
    }
  }
  return [...entries, ...commandEntries(lang)]
}

const LIMITS: Record<ResultKind, number> = { page: 6, section: 6, command: 8 }

/** Entries whose text contains every word of the query, best first: pages, sections, then commands. */
export function search(index: readonly IndexEntry[], query: string): SearchResult[] {
  const words = norm(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const scored: { e: IndexEntry; score: number }[] = []
  for (const e of index) {
    if (!words.every((w) => e.hay.includes(w))) continue
    const first = words[0]
    const score = e.head === words.join(' ') ? 0 : e.head.startsWith(first) ? 1 : e.head.includes(first) ? 2 : 3
    scored.push({ e, score })
  }
  const kinds: ResultKind[] = ['page', 'section', 'command']
  const out: SearchResult[] = []
  for (const kind of kinds) {
    const part = scored.filter((s) => s.e.kind === kind).sort((a, b) => a.score - b.score)
    for (const { e } of part.slice(0, LIMITS[kind])) {
      const { hay: _h, head: _hd, ...result } = e
      out.push(result)
    }
  }
  return out
}
