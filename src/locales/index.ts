// The machine-translated languages (MT_LANGS in src/i18n.ts). Each has one file here, <lang>.json, in the
// shape of LocaleBundle. A file is loaded only when its language is picked, so the other
// twelve never reach the visitor's browser. Whatever a file leaves out is shown in English.
// How to write one: src/locales/README.md. src/test/locales.test.ts checks every file against English.
import { isBaseLang, type BaseLang, type Lang, type StringKey } from '../i18n'

export interface LocaleBundle {
  /** The UI strings of src/i18n.ts, by key. Keep {placeholders} as they are. */
  strings?: Partial<Record<StringKey, string>>
  /**
   * Short labels written inline as { nl, en, de } objects (menus, table rows, shell copy), by their English
   * text, or by their `key` when the label has one.
   */
  labels?: Record<string, string>
  /**
   * Whole copy blocks (a page's `copy = { nl, en, de }`), by block id: the English block's shape, where any
   * part may be left out. Arrays are matched by position.
   */
  blocks?: Record<string, unknown>
  /** CLI command descriptions, by command token (as src/lib/cli/descriptions.nl.ts). */
  cli?: Record<string, string>
}

const loaders = import.meta.glob<{ default: LocaleBundle }>('./[a-z][a-z].json')
const cache = new Map<Lang, LocaleBundle>()
const listeners = new Set<() => void>()
let version = 0

/** The loaded bundle of a language, or undefined (a hand-written language, or not loaded yet). */
export function bundleFor(lang: Lang): LocaleBundle | undefined {
  return cache.get(lang)
}

/** Load a language's file once. Resolves when it is in (or when there is none). */
export async function loadLocale(lang: Lang): Promise<void> {
  if (isBaseLang(lang) || cache.has(lang)) return
  const load = loaders[`./${lang}.json`]
  if (!load) return
  const mod = await load()
  cache.set(lang, mod.default)
  version += 1
  listeners.forEach((cb) => cb())
}

/** Changes whenever another bundle has loaded (for useSyncExternalStore). */
export function localesVersion(): number {
  return version
}

export function onLocales(cb: () => void): () => void {
  listeners.add(cb)
  return () => listeners.delete(cb)
}

/** The languages that have a file here. */
export function localeFiles(): string[] {
  return Object.keys(loaders).map((p) => p.slice(2, -5)).sort()
}

// ── Resolving ─────────────────────────────────────────────────────────────────────────────────────

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype && !('$$typeof' in v)

/** The English value with a translation laid over it: objects key by key, arrays by position. */
export function overlay<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base
  if (Array.isArray(base) && Array.isArray(over)) return base.map((b, i) => overlay(b, over[i])) as T
  if (isPlainObject(base) && isPlainObject(over)) {
    const out: Record<string, unknown> = { ...base }
    for (const k of Object.keys(base)) out[k] = overlay(base[k], over[k])
    return out as T
  }
  return typeof over === typeof base ? (over as T) : base
}

// ── Registry: what there is to translate ─────────────────────────────────────────────────────────
// Copy blocks and label sets register themselves where they are written, so src/test/locales.test.ts
// can check every locale file against the English, and translators can list what is missing.

const blockRegistry = new Map<string, Record<BaseLang, unknown>>()
const blockIds = new WeakMap<object, string>()
const labelSets: unknown[] = []

/**
 * A page's copy `{ nl, en, de }` under a block id (the key of `blocks` in a locale file). A second call with
 * the same id replaces the first: that is a module run again by hot reload. src/test/locales.test.ts checks
 * that no two places in the source use one id.
 */
export function defineCopy<C extends Record<BaseLang, unknown>>(id: string, copy: C): C {
  blockRegistry.set(id, copy)
  blockIds.set(copy, id)
  return copy
}

/** Data with { nl, en, de } labels in it (table rows, comments): their English text keys `labels`. */
export function defineLabels<T>(data: T): T {
  labelSets.push(data)
  return data
}

export function copyBlocks(): ReadonlyMap<string, Record<BaseLang, unknown>> {
  return blockRegistry
}

export function labelData(): readonly unknown[] {
  return labelSets
}

/**
 * A page's copy in one language. `copy` (registered with defineCopy) holds the hand-written nl, en and de;
 * a machine-translated language takes the English copy with blocks[id] of its bundle laid over it.
 */
export function pickCopy<C extends Record<BaseLang, unknown>>(copy: C, lang: Lang): C[BaseLang] {
  if (isBaseLang(lang)) return copy[lang]
  const id = blockIds.get(copy)
  return overlay(copy.en, id === undefined ? undefined : bundleFor(lang)?.blocks?.[id])
}

/** A short label: its own language, else the bundle's labels (by key, then English text), else English. */
export function sayLabel(label: Partial<Record<Lang, string>> & { key?: string } | undefined, lang: Lang): string {
  if (!label) return ''
  const own = label[lang]
  if (own !== undefined) return own
  const en = label.en ?? label.nl ?? ''
  const labels = bundleFor(lang)?.labels
  return (label.key !== undefined ? labels?.[label.key] : undefined) ?? labels?.[en] ?? en
}
