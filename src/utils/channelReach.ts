/**
 * Compact views of a channel's reach for the channel browser.
 *
 * Global channels (#wardriving, public, #test) carry well over a thousand scope
 * tags. Listing them all made cards thousands of pixels tall, so cards and rows
 * show a capped summary and the details modal shows the full list, grouped by
 * country.
 */

import { SCOPE_COUNTRY } from './scopeMeta'

const NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(SCOPE_COUNTRY).map(([code, name]) => [name, code]),
)

/** Upper-case scope code for a country name (`Netherlands` -> `NL`). */
export function countryCode(name: string): string {
  const code = NAME_TO_CODE[name]
  return code ? code.toUpperCase() : name
}

/** The first `max` items and how many were left out. */
export function capList<T>(items: T[] | undefined, max: number): { shown: T[]; more: number } {
  const list = items ?? []
  return { shown: list.slice(0, max), more: Math.max(0, list.length - max) }
}

function isDutchScope(s: string): boolean {
  return s === 'nl' || s.startsWith('nl-')
}

/** Capped scope list for a card, Dutch scopes first (stable otherwise). */
export function summaryScopes(scopes: string[] | undefined, max: number) {
  const list = scopes ?? []
  const ordered = [...list.filter(isDutchScope), ...list.filter(s => !isDutchScope(s))]
  return capList(ordered, max)
}

/**
 * How local to the Netherlands a channel is, for "local first" ordering.
 * Only scopes with a known country code count; `europe`, `dach` etc. are neutral.
 *   0: every country scope is Dutch
 *   1: at least half of the country scopes are Dutch
 *   2: some Dutch scopes
 *   3: no Dutch scopes
 */
export function localTier(scopes: string[] | undefined): 0 | 1 | 2 | 3 {
  let dutch = 0, counted = 0
  for (const s of scopes ?? []) {
    const token = s.split('-', 1)[0]
    if (!(token in SCOPE_COUNTRY)) continue
    counted++
    if (token === 'nl') dutch++
  }
  if (dutch === 0) return 3
  if (dutch === counted) return 0
  if (dutch * 2 >= counted) return 1
  return 2
}

export interface ScopeGroup {
  /** Lower-case country code, or '' for scopes that are not tied to one country. */
  code: string
  /** Country name, or '' for the "other" group. */
  name: string
  scopes: string[]
}

/** Scopes grouped per country: NL first, then largest group first, other scopes last. */
export function groupScopesByCountry(scopes: string[] | undefined): ScopeGroup[] {
  const byCode = new Map<string, string[]>()
  for (const s of scopes ?? []) {
    const token = s.split('-', 1)[0]
    const code = token in SCOPE_COUNTRY ? token : ''
    const list = byCode.get(code)
    if (list) list.push(s)
    else byCode.set(code, [s])
  }
  const groups: ScopeGroup[] = [...byCode.entries()].map(([code, list]) => ({
    code,
    name: code ? SCOPE_COUNTRY[code] : '',
    scopes: list,
  }))
  const rank = (g: ScopeGroup) => (g.code === 'nl' ? 0 : g.code === '' ? 2 : 1)
  return groups.sort((a, b) =>
    rank(a) - rank(b) || b.scopes.length - a.scopes.length || a.name.localeCompare(b.name),
  )
}
