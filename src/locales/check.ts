// What there is to translate, and how a locale file compares with it. Used by src/test/locales.test.ts
// (errors) and src/test/localesStatus.test.ts (what is still missing). Not part of the site bundle.
import { STRINGS, type StringKey } from '../i18n'
import { CLI_DESC_NL } from '../lib/cli/descriptions.nl'
import { NAV, MODES, UI } from '../shell/nav'
import { SHELL_STRINGS } from '../shell/strings'
import { copyBlocks, labelData, type LocaleBundle } from '.'

const EM_DASH = String.fromCharCode(0x2014)

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v) && !('$$typeof' in v)

/** An inline { nl, en, de } label. */
function isLabel(v: unknown): v is { nl: string; en: string; de: string; key?: string } {
  return isObj(v) && typeof v.en === 'string' && typeof v.nl === 'string' && typeof v.de === 'string'
}

/** Every inline label (nav, shell copy and the registered label sets): its lookup key (the English text, or
 * the label's `key`) and its English text. */
export function englishLabelTexts(): Map<string, string> {
  const out = new Map<string, string>()
  const walk = (v: unknown) => {
    if (isLabel(v)) { out.set(v.key ?? v.en, v.en); return }
    if (Array.isArray(v)) v.forEach(walk)
    else if (isObj(v)) Object.values(v).forEach(walk)
  }
  ;[NAV, MODES, UI, SHELL_STRINGS, ...labelData()].forEach(walk)
  return out
}

/** The lookup keys of every inline label. */
export function englishLabels(): Set<string> {
  return new Set(englishLabelTexts().keys())
}

export type Leaf = { path: string; value: unknown }

/** Every translatable leaf of a value: strings, and functions or JSX where the copy has them. */
export function leaves(v: unknown, path = ''): Leaf[] {
  if (Array.isArray(v)) return v.flatMap((x, i) => leaves(x, `${path}[${i}]`))
  if (isObj(v)) return Object.entries(v).flatMap(([k, x]) => leaves(x, path ? `${path}.${k}` : k))
  return typeof v === 'string' || typeof v === 'function' || (typeof v === 'object' && v !== null) ? [{ path, value: v }] : []
}

const holes = (s: string) => (s.match(/\{[a-zA-Z]+\}/g) ?? []).sort().join(' ')

/** Mistakes in a locale file: unknown keys, a different shape than English, lost {placeholders}, em-dashes. */
export function bundleErrors(bundle: LocaleBundle): string[] {
  const errors: string[] = []
  const text = (where: string, value: string, en?: string) => {
    if (value.includes(EM_DASH)) errors.push(`${where}: em-dash (use an en-dash or other punctuation)`)
    if (en !== undefined && holes(value) !== holes(en)) errors.push(`${where}: placeholders "${holes(value)}", English has "${holes(en)}"`)
    if (!value.trim()) errors.push(`${where}: empty`)
  }

  const en = STRINGS.en as Record<string, string>
  for (const [k, v] of Object.entries(bundle.strings ?? {})) {
    if (!(k in en)) errors.push(`strings.${k}: no such key in src/i18n.ts`)
    else if (typeof v !== 'string') errors.push(`strings.${k}: not a string`)
    else text(`strings.${k}`, v, en[k])
  }

  const labels = englishLabels()
  for (const [k, v] of Object.entries(bundle.labels ?? {})) {
    if (!labels.has(k)) errors.push(`labels["${k}"]: no inline label has this English text (or key)`)
    else if (typeof v !== 'string') errors.push(`labels["${k}"]: not a string`)
    else text(`labels["${k}"]`, v, englishLabelTexts().get(k))
  }

  const blocks = copyBlocks()
  for (const [id, over] of Object.entries(bundle.blocks ?? {})) {
    const copy = blocks.get(id)
    if (!copy) { errors.push(`blocks.${id}: no copy block with this id`); continue }
    shapeErrors(copy.en, over, `blocks.${id}`, errors, text)
  }

  for (const [k, v] of Object.entries(bundle.cli ?? {})) {
    if (!(k in CLI_DESC_NL)) errors.push(`cli["${k}"]: no such command in src/lib/cli/descriptions.nl.ts`)
    else if (typeof v !== 'string') errors.push(`cli["${k}"]: not a string`)
    else text(`cli["${k}"]`, v)
  }
  return errors
}

function shapeErrors(en: unknown, over: unknown, where: string, errors: string[], text: (w: string, v: string, en?: string) => void) {
  if (over === undefined) return
  if (Array.isArray(en)) {
    if (!Array.isArray(over)) errors.push(`${where}: English has a list here`)
    else if (over.length !== en.length) errors.push(`${where}: ${over.length} items, English has ${en.length} (translate the whole list)`)
    else over.forEach((o, i) => shapeErrors(en[i], o, `${where}[${i}]`, errors, text))
    return
  }
  if (isObj(en)) {
    if (!isObj(over)) { errors.push(`${where}: English has an object here`); return }
    for (const k of Object.keys(over)) {
      if (!(k in en)) errors.push(`${where}.${k}: no such key in English`)
      else shapeErrors(en[k], over[k], `${where}.${k}`, errors, text)
    }
    return
  }
  if (typeof over !== typeof en) { errors.push(`${where}: a ${typeof over}, English has a ${typeof en}`); return }
  if (typeof over === 'string') text(where, over, en as string)
}

/** What a locale file does not translate yet, per section. */
export function missing(bundle: LocaleBundle | undefined): { strings: string[]; labels: string[]; blocks: string[]; cli: string[] } {
  const b = bundle ?? {}
  const strings = (Object.keys(STRINGS.en) as StringKey[]).filter((k) => b.strings?.[k] === undefined)
  const labels = [...englishLabels()].filter((k) => b.labels?.[k] === undefined)
  const blocks: string[] = []
  for (const [id, copy] of copyBlocks()) {
    const have = new Set(leaves(b.blocks?.[id]).map((l) => l.path))
    for (const l of leaves(copy.en)) if (!have.has(l.path)) blocks.push(`${id}.${l.path}`)
  }
  const cli = Object.keys(CLI_DESC_NL).filter((k) => b.cli?.[k] === undefined)
  return { strings, labels, blocks, cli }
}
