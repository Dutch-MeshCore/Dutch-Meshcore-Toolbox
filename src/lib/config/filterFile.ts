// Reading a filter file a user has: whichever of the toolbox's formats it is, and with a
// list of everything in it that could not be used. The ready-made templates go through the
// strict validateFilterTemplate instead; a file of your own should load and say what is wrong.

import {
  defaultFilterSettings,
  FILTER_ALLOW_MAX, FILTER_CHANNEL_LEN, FILTER_CHANNEL_MAX, FILTER_FORGED_MAX, FILTER_KEY_MAX, FILTER_PATH_MAX_LONG,
  FILTER_RULE_MAX, FILTER_SENDER_LEN, FILTER_SENDER_LEN_LONG, FILTER_TEXT_LEN_LONG, FILTER_WATCH_MAX, FILTER_WHITELIST_MAX,
  isValidForgedHop, isValidKeyPrefix, isValidPathPrefix, normalizeWhitelistEntry, parseSharedFilterSettings,
  type FilterSettings,
} from './filterCommands'
import { SETTINGS_FIELDS, TEMPLATE_VERSION, templateIdFrom, type FilterTemplate, type TemplateText } from './filterTemplates'

/**
 * Why an entry was left out:
 * - `space`: has a space, which the CLI cannot take
 * - `long`: more than `max` characters
 * - `full`: the list holds `max` entries
 * - `double`: the same pattern is there already
 * - `channel`: not a #name or Public
 * - `key`: a private channel without its key
 * - `hex`: not the hex digits this list takes
 * - `unknown`: a setting this toolbox does not know
 * - `value`: not a possible value; `used` is what it became, or it was left out
 */
export type DropReason = 'space' | 'long' | 'full' | 'double' | 'channel' | 'key' | 'hex' | 'unknown' | 'value'

export interface DroppedEntry {
  /** The setting, as the file names it. */
  field: string
  entry: string
  reason: DropReason
  max?: number
  used?: string
}

/** `json`: not JSON. `newer`: made by a newer toolbox. `empty`: no filter settings in it. */
export type FileError = 'json' | 'newer' | 'empty'

export interface FilterFile {
  template: FilterTemplate | null
  dropped: DroppedEntry[]
  error: FileError | null
}

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)
const bytes = (s: string) => new TextEncoder().encode(s).length
const show = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v) ?? '')

interface ListRule {
  max: number
  /** The entry as the settings would hold it, or why they cannot. */
  check: (v: unknown, raw: Obj) => { as: string } | { reason: DropReason; max?: number }
  label?: (v: unknown) => string
  /** Report an entry that is there twice: a second rule can have other arguments. */
  double?: boolean
}

const text = (v: unknown, max: number): { as: string } | { reason: DropReason; max?: number } =>
  typeof v !== 'string' || !v ? { reason: 'value' }
    : /\s/.test(v) ? { reason: 'space' }
      : bytes(v) > max ? { reason: 'long', max }
        : { as: v }

const channel = (v: unknown) => {
  // `#bot (23 hash)`: how the toolbox wrote a hash-only entry before it knew those.
  const t = text(typeof v === 'string' ? v.replace(/^(\S+) \([0-9a-fA-F]{1,2} hash\)$/, '$1') : v, FILTER_CHANNEL_LEN)
  return 'as' in t && t.as !== 'Public' && !/^#./.test(t.as) ? { reason: 'channel' as const } : t
}

const hex = (valid: (s: string) => boolean) => (v: unknown) =>
  typeof v === 'string' && valid(v) ? { as: v.toUpperCase() } : { reason: 'hex' as const }

const pattern = (max: number): ListRule => ({
  max: FILTER_RULE_MAX, double: true,
  check: v => text(isObj(v) ? v.pattern : v, max),
  label: v => show(isObj(v) ? v.pattern : v),
})

/** The lists of FilterSettings, in the order the page reports them. */
const LISTS: Partial<Record<keyof FilterSettings, ListRule>> = {
  channels: { max: FILTER_CHANNEL_MAX, check: channel },
  whitelist: {
    max: FILTER_WHITELIST_MAX,
    check: v => {
      const as = typeof v === 'string' ? normalizeWhitelistEntry(v) : null
      if (as !== null) return { as }
      const c = channel(v)
      return 'as' in c ? { reason: 'channel' } : c
    },
  },
  paths: { max: FILTER_PATH_MAX_LONG, check: hex(isValidPathPrefix) },
  senders: pattern(FILTER_SENDER_LEN_LONG),
  texts: pattern(FILTER_TEXT_LEN_LONG),
  watch: {
    max: FILTER_WATCH_MAX,
    check: v => text(v, FILTER_CHANNEL_LEN),
  },
  allows: {
    max: FILTER_ALLOW_MAX,
    check: v => {
      const s = text(isObj(v) ? v.sender : v, FILTER_SENDER_LEN)
      return 'as' in s ? { as: allowLabel(v) } : s
    },
    label: v => allowLabel(v),
  },
  keyRules: {
    max: FILTER_KEY_MAX, double: true,
    check: v => hex(isValidKeyPrefix)(isObj(v) ? v.prefix : v),
    label: v => show(isObj(v) ? v.prefix : v),
  },
  forgedHops: { max: FILTER_FORGED_MAX, check: hex(isValidForgedHop) },
}

function allowLabel(v: unknown): string {
  if (!isObj(v)) return show(v)
  return typeof v.channel === 'string' && v.channel ? `${show(v.sender)}@${v.channel}` : show(v.sender)
}

/** The entries of a list in the settings, in the form ListRule.check gives. */
function kept(field: keyof FilterSettings, s: FilterSettings): Set<string> {
  const list = s[field] as unknown[]
  return new Set(list.map(v => {
    if (!isObj(v)) return String(v)
    return field === 'allows' ? allowLabel(v) : String(v.pattern ?? v.prefix)
  }))
}

function droppedFromList(field: keyof FilterSettings, rule: ListRule, raw: Obj, s: FilterSettings): DroppedEntry[] {
  const list = raw[field]
  if (!Array.isArray(list)) return list === undefined || list === null ? [] : [{ field, entry: show(list), reason: 'value' }]
  const left = kept(field, s)
  const seen = new Set<string>()
  const out: DroppedEntry[] = []
  for (const v of list) {
    const entry = (rule.label ?? show)(v)
    const r = rule.check(v, raw)
    if (!('as' in r)) { out.push({ field, entry, ...r }); continue }
    if (seen.has(r.as)) {
      if (rule.double) out.push({ field, entry, reason: 'double' })
      continue
    }
    seen.add(r.as)
    if (left.has(r.as)) continue
    if (left.size >= rule.max) out.push({ field, entry, reason: 'full', max: rule.max })
    else out.push({ field, entry, reason: field === 'watch' && !r.as.startsWith('#') ? 'key' : 'value' })
  }
  return out
}

/** Values the settings hold differently from the file: out of range, or of the wrong kind. */
function changedValues(raw: unknown, used: unknown, field: string): DroppedEntry[] {
  // Left out, or null: the firmware default.
  if (raw === undefined || raw === null) return []
  if ((isObj(raw) && isObj(used)) || (Array.isArray(raw) && Array.isArray(used))) {
    const u = used as unknown as Obj
    return Object.entries(raw).flatMap(([k, v]) => changedValues(v, u[k], `${field}.${k}`))
  }
  if (raw === used || (used === undefined && raw === false)) return []
  return [{ field, entry: show(raw), reason: 'value', ...(used !== undefined && { used: show(used) }) }]
}

/** Every setting, also one that SETTINGS_FIELDS keeps out of templates (echoMins). */
const KNOWN_FIELDS = new Set<string>([...Object.keys(defaultFilterSettings()), ...SETTINGS_FIELDS])

/** Lists whose entries only say something about another list: what is wrong with them shows there. */
const PART_OF_LIST = ['hashOnly', 'whitelistHashOnly', 'watchKeys', 'clipped']

function droppedEntries(raw: Obj, s: FilterSettings): DroppedEntry[] {
  const out: DroppedEntry[] = []
  const lists = Object.keys(LISTS) as (keyof FilterSettings)[]
  for (const f of lists) out.push(...droppedFromList(f, LISTS[f]!, raw, s))
  for (const [k, v] of Object.entries(raw)) {
    if ((lists as string[]).includes(k) || PART_OF_LIST.includes(k)) continue
    if (!KNOWN_FIELDS.has(k)) out.push({ field: k, entry: show(v), reason: 'unknown' })
    else out.push(...changedValues(v, s[k as keyof FilterSettings], k))
  }
  return out
}

/** A name or description from a file, or null when it has none that can be shown. */
function textOf(v: unknown): TemplateText | null {
  if (typeof v === 'string') return v.trim() ? v : null
  if (!isObj(v) || typeof v.en !== 'string' || !v.en.trim()) return null
  const other = (l: 'nl' | 'de') => (typeof v[l] === 'string' && (v[l] as string).trim() ? { [l]: v[l] as string } : {})
  return { en: v.en, ...other('nl'), ...other('de') }
}

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/**
 * Read any filter file: a template, the file of "Share settings", bare settings, or a backup of
 * USB Setup. Metadata a template would need is filled in from the file name or left empty.
 */
export function readFilterFile(fileText: string, fileName = ''): FilterFile {
  const fail = (error: FileError): FilterFile => ({ template: null, dropped: [], error })
  let data: unknown
  try { data = JSON.parse(fileText) } catch { return fail('json') }
  if (!isObj(data)) return fail('empty')
  if (typeof data.version === 'number' && data.version > TEMPLATE_VERSION) return fail('newer')
  const raw = isObj(data.settings) ? data.settings : isObj(data.filter) ? data.filter : data
  const settings = parseSharedFilterSettings(JSON.stringify(raw))
  if (!settings) return fail('empty')

  const fromFile = fileName.replace(/\.[^.]*$/, '').trim()
  const meta = raw === data ? {} : data
  const name = textOf(meta.name) ?? (fromFile || 'My filter')
  const id = str(meta.id)
  return {
    template: {
      id: id && templateIdFrom(id) === id ? id : templateIdFrom(typeof name === 'string' ? name : name.en),
      name,
      description: textOf(meta.description) ?? '',
      author: str(meta.author),
      minFirmware: str(meta.minFirmware),
      tags: Array.isArray(meta.tags) ? meta.tags.filter((t): t is string => typeof t === 'string') : [],
      settings,
    },
    dropped: droppedEntries(raw, settings),
    error: null,
  }
}
