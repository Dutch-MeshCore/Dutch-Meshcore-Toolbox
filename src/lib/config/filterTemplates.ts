// Filter templates: shareable, named filter settings. A template wraps the same
// FilterSettings model the USB-config filter panel saves and loads, plus a little
// metadata. Commands come from the same builder (buildFilterCommands), so a template
// can never send anything the panel could not. The JSON Schema for editors is
// public/filter-templates/schema.json; validateFilterTemplate is the check the app
// and the tests run.

import {
  ALL_FILTER_FEATURES, buildFilterCommands, defaultFilterSettings,
  isValidWatchKey, keepClippedLists, parseSharedFilterSettings, serializeFilterSettings,
  type FilterFeatures, type FilterSettings, type SkippedLists,
} from './filterCommands'
import type { Lang } from '../../i18n'

export const TEMPLATE_TYPE = 'dmc-filter-template'
export const TEMPLATE_VERSION = 1
/** Where the prefab templates are served from (public/filter-templates). */
export const TEMPLATE_DIR = 'filter-templates'
/**
 * Templates for the receive filter of a DMC companion. The web page on the companion fetches
 * this folder by itself, so keep its address and format as they are.
 */
export const COMPANION_TEMPLATE_DIR = `${TEMPLATE_DIR}/companion`

/** A text in English, optionally also in Dutch and German. A plain string is English. */
export type TemplateText = string | { en: string; nl?: string; de?: string }

export interface FilterTemplate {
  /** Lower-case kebab-case; for a prefab template, the file name without `.json`. */
  id: string
  name: TemplateText
  description: TemplateText
  author: string
  /** The oldest firmware the template is meant for, e.g. `v1.19.0.1-dev`. */
  minFirmware: string
  tags: string[]
  settings: FilterSettings
}

/** The top-level fields of a template file. */
export const TEMPLATE_FIELDS = ['$schema', 'type', 'version', 'id', 'name', 'description', 'author', 'minFirmware', 'tags', 'settings'] as const
export const REQUIRED_TEMPLATE_FIELDS = ['type', 'version', 'id', 'name', 'description', 'author', 'minFirmware', 'tags', 'settings'] as const

/**
 * The keys a template's `settings` may use: those of FilterSettings (`clipped` has no default).
 * Not echoMins: it can hide real messages, so everyone switches it on for themselves.
 */
export const SETTINGS_FIELDS = [...Object.keys(defaultFilterSettings()).filter(k => k !== 'echoMins'), 'clipped'] as (keyof FilterSettings)[]

/** The settings a companion has. The rest of FilterSettings is for repeaters. */
export const COMPANION_SETTINGS_FIELDS: readonly (keyof FilterSettings)[] = [
  'enabled', 'malformed', 'ageMins', 'paths', 'pathFirst', 'senders', 'texts', 'allows', 'keyRules', 'forgedHops', 'forgedRun',
]
/** Places a companion has for each kind of rule. */
const COMPANION_RULES_MAX = 8

/** What in this template file a companion cannot do. Checks a file that validateFilterTemplate accepts. */
export function companionTemplateErrors(data: { settings: Partial<FilterSettings> }): string[] {
  const errors: string[] = []
  for (const k of Object.keys(data.settings)) {
    if (!(COMPANION_SETTINGS_FIELDS as string[]).includes(k)) errors.push(`settings.${k}: not on a companion`)
  }
  for (const k of ['paths', 'senders', 'texts', 'allows', 'keyRules'] as const) {
    if ((data.settings[k]?.length ?? 0) > COMPANION_RULES_MAX) errors.push(`settings.${k}: a companion has ${COMPANION_RULES_MAX} places`)
  }
  if (data.settings.allows?.some(a => a.channel)) errors.push('settings.allows: a companion has no exception for one channel')
  return errors
}

const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const TAG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const FIRMWARE = /^v\d+\.\d+(?:\.\d+){0,2}(?:-[a-z0-9.]+)?$/
const MAX_TEXT = 400

export function templateText(t: TemplateText, lang: Lang): string {
  if (typeof t === 'string') return t
  return t[lang as 'en' | 'nl' | 'de'] ?? t.en
}

function checkText(v: unknown, field: string, errors: string[]): v is TemplateText {
  const ok = (s: unknown) => typeof s === 'string' && s.trim().length > 0 && s.length <= MAX_TEXT
  if (typeof v === 'string') {
    if (!ok(v)) errors.push(`${field}: 1-${MAX_TEXT} characters`)
    return ok(v)
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) {
    errors.push(`${field}: a string or { en, nl?, de? }`)
    return false
  }
  const o = v as Record<string, unknown>
  const before = errors.length
  if (!ok(o.en)) errors.push(`${field}.en: required, 1-${MAX_TEXT} characters`)
  for (const k of Object.keys(o)) {
    if (!['en', 'nl', 'de'].includes(k)) errors.push(`${field}: unknown language "${k}"`)
    else if (!ok(o[k])) errors.push(`${field}.${k}: 1-${MAX_TEXT} characters`)
  }
  return errors.length === before
}

/**
 * Check a parsed template file. Returns the template (settings sanitized onto the
 * firmware defaults, as a shared filter file is) and every problem found; the
 * template is null when there is any.
 */
export function validateFilterTemplate(data: unknown): { template: FilterTemplate | null; errors: string[] } {
  const errors: string[] = []
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { template: null, errors: ['not a JSON object'] }
  const d = data as Record<string, unknown>

  for (const f of REQUIRED_TEMPLATE_FIELDS) if (!(f in d)) errors.push(`${f}: required`)
  for (const k of Object.keys(d)) {
    if (!(TEMPLATE_FIELDS as readonly string[]).includes(k)) errors.push(`${k}: unknown field`)
  }
  if ('type' in d && d.type !== TEMPLATE_TYPE) errors.push(`type: must be "${TEMPLATE_TYPE}"`)
  if ('version' in d && d.version !== TEMPLATE_VERSION) errors.push(`version: must be ${TEMPLATE_VERSION}`)
  if ('id' in d && (typeof d.id !== 'string' || !ID.test(d.id) || d.id.length > 48)) {
    errors.push('id: lower-case letters, digits and single dashes, at most 48 characters')
  }
  if ('name' in d) checkText(d.name, 'name', errors)
  if ('description' in d) checkText(d.description, 'description', errors)
  if ('author' in d && (typeof d.author !== 'string' || !d.author.trim() || d.author.length > 80)) {
    errors.push('author: 1-80 characters')
  }
  if ('minFirmware' in d && (typeof d.minFirmware !== 'string' || !FIRMWARE.test(d.minFirmware))) {
    errors.push('minFirmware: a version such as v1.19.0.1-dev')
  }
  if ('tags' in d) {
    const tags = d.tags
    if (!Array.isArray(tags) || tags.length > 8 || !tags.every(t => typeof t === 'string' && TAG.test(t) && t.length <= 24)) {
      errors.push('tags: up to 8 lower-case words (letters, digits, dashes)')
    }
  }

  let settings: FilterSettings | null = null
  if ('settings' in d) {
    const s = d.settings
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      errors.push('settings: an object')
    } else {
      for (const k of Object.keys(s)) {
        if (!(SETTINGS_FIELDS as string[]).includes(k)) errors.push(`settings.${k}: unknown setting`)
      }
      // `enabled` makes a settings object recognisable as filter settings.
      if (typeof (s as Record<string, unknown>).enabled !== 'boolean') errors.push('settings.enabled: required, true or false')
      const keys = (s as Record<string, unknown>).watchKeys
      if (keys && typeof keys === 'object') {
        for (const [name, key] of Object.entries(keys)) {
          if (typeof key !== 'string' || !isValidWatchKey(key)) errors.push(`settings.watchKeys.${name}: 32 or 64 hex digits`)
        }
      }
      settings = parseSharedFilterSettings(JSON.stringify(s))
      if (!settings) errors.push('settings: not filter settings')
    }
  }

  if (errors.length > 0 || !settings) return { template: null, errors }
  return {
    template: {
      id: d.id as string,
      name: d.name as TemplateText,
      description: d.description as TemplateText,
      author: (d.author as string).trim(),
      minFirmware: d.minFirmware as string,
      tags: [...(d.tags as string[])],
      settings,
    },
    errors,
  }
}

/** Parse and check the text of a template file. */
export function parseFilterTemplate(text: string): { template: FilterTemplate | null; errors: string[] } {
  let data: unknown
  try { data = JSON.parse(text) } catch { return { template: null, errors: ['not valid JSON'] } }
  return validateFilterTemplate(data)
}

/** Private channel keys a template would send: shown to the user before anything is sent. */
export function templateKeys(t: FilterTemplate): { name: string; key: string }[] {
  return t.settings.watch
    .filter(w => t.settings.watchKeys?.[w])
    .map(w => ({ name: w, key: t.settings.watchKeys[w] }))
}

/**
 * A template file for these settings. Channel keys are left out unless `withKeys`:
 * the node never shows a key again, so an export from a radio has none anyway.
 */
export function serializeFilterTemplate(
  meta: Omit<FilterTemplate, 'settings'>,
  settings: FilterSettings,
  withKeys = false,
): string {
  const shared = JSON.parse(serializeFilterSettings(settings)).settings as Record<string, unknown>
  if (withKeys && Object.keys(settings.watchKeys ?? {}).length > 0) shared.watchKeys = { ...settings.watchKeys }
  else delete shared.watchKeys
  delete shared.echoMins
  return JSON.stringify({
    $schema: './schema.json',
    type: TEMPLATE_TYPE,
    version: TEMPLATE_VERSION,
    id: meta.id,
    name: meta.name,
    description: meta.description,
    author: meta.author,
    minFirmware: meta.minFirmware,
    tags: meta.tags,
    settings: shared,
  }, null, 2) + '\n'
}

/** A file-name-safe id from a free-text name. */
export function templateIdFrom(name: string): string {
  const id = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48)
  return id.replace(/-+$/, '') || 'my-filter'
}

export interface TemplatePlan {
  /** The commands to send, in order. */
  send: string[]
  /** Commands the template needs that this firmware does not have; never sent. */
  skipped: string[]
  /** Lists left as they are because the radio or the file does not have them whole. */
  clipped: SkippedLists
}

/**
 * The commands that turn `base` (what the radio has) into the template. A template
 * replaces the whole filter configuration: anything it does not set goes to the
 * firmware default. Commands for features `features` lacks are listed as skipped.
 * With `dryRunFirst`, `filter dryrun on` goes first and dry-run stays on.
 */
export function planTemplate(
  template: FilterTemplate,
  base: FilterSettings = defaultFilterSettings(),
  features: FilterFeatures = ALL_FILTER_FEATURES,
  dryRunFirst = false,
): TemplatePlan {
  return planSettings(template.settings, base, features, dryRunFirst)
}

/**
 * planTemplate for any target settings. `imported` is false for settings that were made
 * from those of the radio itself, as the geofence generator does.
 */
export function planSettings(
  target: FilterSettings,
  base: FilterSettings = defaultFilterSettings(),
  features: FilterFeatures = ALL_FILTER_FEATURES,
  dryRunFirst = false,
  imported = true,
): TemplatePlan {
  const dry = dryRunFirst && features.dryrun
  const { settings: next, skipped: clipped } = keepClippedLists(dry ? { ...target, dryrun: true } : target, base, imported)
  const all = buildFilterCommands(next, base, ALL_FILTER_FEATURES)
  const gated = buildFilterCommands(next, base, features)
  const skipped = all.filter(c => !gated.includes(c))
  if (!dry) return { send: gated, skipped, clipped }
  const rest = gated.filter(c => !c.startsWith('filter dryrun '))
  return { send: ['filter dryrun on', ...rest], skipped, clipped }
}

/** The index of the prefab templates: public/filter-templates/index.json. */
export interface TemplateIndex {
  templates: string[]
}

export function validateTemplateIndex(data: unknown): string[] {
  if (!data || typeof data !== 'object') return ['index: not a JSON object']
  const list = (data as Record<string, unknown>).templates
  if (!Array.isArray(list)) return ['index: "templates" must be a list of file names']
  const errors: string[] = []
  const seen = new Set<string>()
  for (const f of list) {
    if (typeof f !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*\.json$/.test(f)) errors.push(`index: bad file name ${JSON.stringify(f)}`)
    else if (seen.has(f)) errors.push(`index: ${f} listed twice`)
    else seen.add(f)
  }
  return errors
}

/** Load every prefab template the index lists; a file that fails the check is reported, not shown. */
export async function loadPrefabTemplates(
  fetchText: (path: string) => Promise<string> = async p => {
    const r = await fetch(p)
    if (!r.ok) throw new Error(`${p}: ${r.status}`)
    return r.text()
  },
  dir: string = TEMPLATE_DIR,
): Promise<{ templates: FilterTemplate[]; errors: string[] }> {
  const index = JSON.parse(await fetchText(`${dir}/index.json`)) as TemplateIndex
  const errors = validateTemplateIndex(index)
  const templates: FilterTemplate[] = []
  for (const file of Array.isArray(index.templates) ? index.templates : []) {
    try {
      const { template, errors: e } = parseFilterTemplate(await fetchText(`${dir}/${file}`))
      if (template) templates.push(template)
      else errors.push(...e.map(x => `${file}: ${x}`))
    } catch (err) {
      errors.push(`${file}: ${(err as Error).message}`)
    }
  }
  return { templates, errors }
}

/** Dev-only rules, newest first, with the date of the first dev build that has them. */
const DEV_RULES: readonly [day: string, uses: (s: FilterSettings) => boolean][] = [
  ['26', s => s.forgedHops.length > 0],
  ['18', s => s.loopCheck || s.whitelistEnabled || s.flow.enabled || s.pathFirst > 0 || s.keyRules.length > 0],
]

/**
 * The firmware a template needs, as shown to a visitor. A label such as `v1.19.0.1-dev` reads like the
 * stable v1.19.0.1, which lacks these rules, so name the date of the dev build instead.
 */
export function firmwareLabel(t: Pick<FilterTemplate, 'minFirmware' | 'settings'>, lang: string): string {
  const day = t.minFirmware.endsWith('-dev') ? DEV_RULES.find(([, uses]) => uses(t.settings))?.[0] : undefined
  if (!day) return t.minFirmware
  if (lang === 'nl') return `dev-build van ${day} december 2026`
  if (lang === 'de') return `Dev-Build vom ${day}. Dezember 2026`
  return `dev build of ${day} December 2026`
}
