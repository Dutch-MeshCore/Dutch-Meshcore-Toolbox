import { describe, it, expect } from 'vitest'
import {
  validateFilterTemplate, parseFilterTemplate, planTemplate, templateKeys, serializeFilterTemplate,
  COMPANION_TEMPLATE_DIR, companionTemplateErrors, validateTemplateIndex, loadPrefabTemplates, templateIdFrom, templateText,
  REQUIRED_TEMPLATE_FIELDS, SETTINGS_FIELDS, TEMPLATE_TYPE,
} from '../lib/config/filterTemplates'
import {
  ALL_FILTER_FEATURES, FILTER_FORGED_RUN_DEFAULT, FILTER_SENDER_LEN, FILTER_TEXT_LEN, FORGED_HOPS_NL, defaultFilterSettings, cloneFilterSettings,
} from '../lib/config/filterCommands'
import { TEMPLATE_EXAMPLE } from '../pages/FilterTemplatesGuidePage'

// Every file in public/filter-templates, by file name.
const FILES = Object.fromEntries(
  Object.entries(import.meta.glob('../../public/filter-templates/*.json', { query: '?raw', import: 'default', eager: true }))
    .map(([path, text]) => [path.split('/').pop()!, text as string]),
)
const TEMPLATE_FILES = Object.keys(FILES).filter(f => f !== 'index.json' && f !== 'schema.json')

/**
 * The smallest current DMC repeater: an STM32 lite build on dmc-dev (26f5c08e), which leaves
 * out the rules below. Prefab templates must work on it too, except those in NOT_FOR_LITE.
 */
const DMC_DEV = {
  ...ALL_FILTER_FEATURES, lite: true, flow: false, guard: false, air: false, forged: false, whitelist: false, whitelistLimit: false,
  unscoped: false, watch: false, allow: false, pathFirst: false, key: false,
}

/**
 * Templates about a rule the STM32 lite builds leave out, and the commands those boards skip.
 * Such a template must name the STM32 boards in its name and description.
 */
const NOT_FOR_LITE: Record<string, RegExp> = {
  'spam-made-up-hops.json': /^filter forged add /,
}

/** The patterns of a template file, before loading leaves out the ones that are too long. */
const rawPatterns = (file: string, kind: 'senders' | 'texts'): string[] =>
  (JSON.parse(file).settings[kind] ?? []).map((r: { pattern: string }) => r.pattern)
const longest = (patterns: string[]) => Math.max(0, ...patterns.map(p => new TextEncoder().encode(p).length))

const KEY = '8b3387e9c5cdea6ac9e5edbaa115cd72'

function minimal(over: Record<string, unknown> = {}) {
  return {
    type: TEMPLATE_TYPE, version: 1, id: 'test', name: 'Test', description: 'A test.', author: 'me',
    minFirmware: 'v1.19.0.1-dev', tags: ['test'], settings: { enabled: true }, ...over,
  }
}

describe('prefab templates in public/filter-templates', () => {
  it('has an index that lists every template file, and only those', () => {
    const index = JSON.parse(FILES['index.json'])
    expect(validateTemplateIndex(index)).toEqual([])
    expect([...index.templates].sort()).toEqual([...TEMPLATE_FILES].sort())
    expect(TEMPLATE_FILES.length).toBeGreaterThanOrEqual(1)
  })

  it.each(TEMPLATE_FILES)('%s passes the check, and its id is its file name', file => {
    const { template, errors } = parseFilterTemplate(FILES[file])
    expect(errors).toEqual([])
    expect(template!.id).toBe(file.replace(/\.json$/, ''))
  })

  it.each(TEMPLATE_FILES)('%s carries no channel keys and has an English name and description', file => {
    const raw = JSON.parse(FILES[file])
    expect(raw.settings.watchKeys ?? {}).toEqual({})
    const { template } = parseFilterTemplate(FILES[file])
    expect(templateKeys(template!)).toEqual([])
    expect(templateText(template!.name, 'en').length).toBeGreaterThan(0)
    expect(templateText(template!.description, 'en').length).toBeGreaterThan(0)
  })

  it.each(TEMPLATE_FILES.filter(f => !(f in NOT_FOR_LITE)))('%s sends commands and needs nothing an STM32 lite board lacks', file => {
    const { template } = parseFilterTemplate(FILES[file])
    const plan = planTemplate(template!, defaultFilterSettings(), DMC_DEV)
    expect(plan.send.length).toBeGreaterThan(0)
    expect(plan.skipped).toEqual([])
  })

  it.each(TEMPLATE_FILES)('%s has patterns that fit on an STM32 board', file => {
    expect(longest(rawPatterns(FILES[file], 'senders'))).toBeLessThanOrEqual(FILTER_SENDER_LEN)
    expect(longest(rawPatterns(FILES[file], 'texts'))).toBeLessThanOrEqual(FILTER_TEXT_LEN)
  })

  it.each(Object.keys(NOT_FOR_LITE))('%s says it is not for STM32, which skips only the rule it is about', file => {
    const { template } = parseFilterTemplate(FILES[file])
    for (const lang of ['en', 'nl', 'de'] as const) {
      expect(templateText(template!.name, lang)).toContain('STM32')
      expect(templateText(template!.description, lang)).toContain('STM32')
    }
    const lite = planTemplate(template!, defaultFilterSettings(), DMC_DEV)
    expect(lite.skipped.length).toBeGreaterThan(0)
    for (const cmd of lite.skipped) expect(cmd).toMatch(NOT_FOR_LITE[file])
    expect(planTemplate(template!, defaultFilterSettings()).skipped).toEqual([])
  })

  it('has the made-up hops list the filter panel offers', () => {
    const { template } = parseFilterTemplate(FILES['spam-made-up-hops.json'])
    expect([...template!.settings.forgedHops].sort()).toEqual([...FORGED_HOPS_NL].sort())
    expect(template!.settings.forgedRun).toBe(FILTER_FORGED_RUN_DEFAULT)
  })

  it('drops the photos of MeshWave, and not a Welsh call sign or ordinary text', () => {
    const { template } = parseFilterTemplate(FILES['meshwave-photos.json'])
    const patterns = template!.settings.texts.map(r => r.pattern)
    // The filter's syntax for these two is the same as that of a RegExp.
    const dropped = (text: string) => patterns.some(p => new RegExp(p).test(text))
    for (const text of ['[MESHSNAP:192x192:1a2c939c824]', 'MW1RvkBvAEkyDnJ', 'MW1Mh0jQQ', 'MW1-EUSCQAAAAEAAAAAADwACQAAAAEAAAAEAEEACQ']) {
      expect(dropped(text), text).toBe(true)
    }
    for (const text of ['MW1ABC/P on 2 m', 'MW1ABC goedemorgen', 'MW1ABC, 73', 'test from MeshWave', '[MT|abc] hello']) {
      expect(dropped(text), text).toBe(false)
    }
    // No '$' after a count: the firmware gives up
    // on a long message then, and lets it through (tried with v1.19.0.1: 36 of 176 real messages matched).
    for (const p of patterns) expect(p).not.toMatch(/\}\$$/)
  })

  it('shows a valid example in the contributor guide', () => {
    expect(parseFilterTemplate(TEMPLATE_EXAMPLE).errors).toEqual([])
  })

  it('contains no em-dash', () => {
    for (const [file, text] of Object.entries(FILES)) expect(text, file).not.toContain(String.fromCharCode(0x2014))
  })

  it('keeps schema.json in step with the checker', () => {
    const schema = JSON.parse(FILES['schema.json'])
    expect([...schema.required].sort()).toEqual([...REQUIRED_TEMPLATE_FIELDS].sort())
    expect(Object.keys(schema.properties.settings.properties).sort()).toEqual([...SETTINGS_FIELDS].sort())
  })

  it('loads through the same path the page uses', async () => {
    const { templates, errors } = await loadPrefabTemplates(async p => {
      const text = FILES[p.split('/').pop()!]
      if (text === undefined) throw new Error(`${p}: 404`)
      return text
    })
    expect(errors).toEqual([])
    expect(templates.map(t => t.id)).toEqual(JSON.parse(FILES['index.json']).templates.map((f: string) => f.replace('.json', '')))
  })
})

describe('companion templates in public/filter-templates/companion', () => {
  const COMPANION = Object.fromEntries(
    Object.entries(import.meta.glob('../../public/filter-templates/companion/*.json', { query: '?raw', import: 'default', eager: true }))
      .map(([path, text]) => [path.split('/').pop()!, text as string]),
  )
  const names = Object.keys(COMPANION).filter(f => f !== 'index.json')

  it('load through the same path the page uses, all of them', async () => {
    const { templates, errors } = await loadPrefabTemplates(async p => {
      expect(p.startsWith(`${COMPANION_TEMPLATE_DIR}/`)).toBe(true)
      return COMPANION[p.split('/').pop()!]
    }, COMPANION_TEMPLATE_DIR)
    expect(errors).toEqual([])
    expect(templates.map(t => `${t.id}.json`).sort()).toEqual([...names].sort())
    expect(names.length).toBeGreaterThanOrEqual(1)
  })

  it.each(names)('%s only has what a companion can do, in three languages', file => {
    expect(COMPANION[file]).not.toContain(String.fromCharCode(0x2014))
    const raw = JSON.parse(COMPANION[file])
    expect(companionTemplateErrors(raw)).toEqual([])
    for (const text of [raw.name, raw.description]) expect(Object.keys(text)).toEqual(['en', 'nl', 'de'])
    const { template } = parseFilterTemplate(COMPANION[file])
    const { send } = planTemplate(template!)
    expect(send.length).toBeGreaterThan(1)
    // Loading leaves out a pattern that is too long for every firmware.
    for (const kind of ['senders', 'texts'] as const) {
      expect(template!.settings[kind].map(r => r.pattern)).toEqual(rawPatterns(COMPANION[file], kind))
    }
    if (longest(rawPatterns(COMPANION[file], 'senders')) > FILTER_SENDER_LEN || longest(rawPatterns(COMPANION[file], 'texts')) > FILTER_TEXT_LEN) {
      for (const lang of ['en', 'nl', 'de'] as const) expect(templateText(template!.description, lang)).toContain('STM32')
    }
    // The companion refuses a longer command.
    for (const line of send) expect(line.length).toBeLessThan(158)
  })

  it('has the measured list of made-up hops', () => {
    expect(JSON.parse(COMPANION['spam-dutch-channels.json']).settings.forgedHops).toEqual([...FORGED_HOPS_NL])
  })

  it('adds newer made-up hops to that list, without the two that real routes use', () => {
    const hops: string[] = JSON.parse(COMPANION['spam-dutch-channels-long.json']).settings.forgedHops
    expect(hops).toEqual(expect.arrayContaining([...FORGED_HOPS_NL]))
    expect(new Set(hops).size).toBe(hops.length)
    expect(hops).not.toContain('6ED2')
    expect(hops).not.toContain('9DF4')
    expect(parseFilterTemplate(COMPANION['spam-dutch-channels-long.json']).template!.settings.forgedHops).toEqual(hops)
  })

  it('hides Dutch spam by its text too: spaces added at the end, and texts without ordinary characters', () => {
    const { settings, description } = JSON.parse(COMPANION['spam-dutch-channels.json'])
    // Two spaces, not one: one in seven ordinary messages ends in a single space.
    // The filter counts bytes, so nine of them leaves one or two emoji alone.
    expect(settings.texts).toEqual([{ pattern: '\\s\\s$' }, { pattern: '^[^!-~]{9,64}$' }])
    expect(description.en).toContain('spaces')
    expect(description.en).toContain('Cyrillic')
    expect(description.en).toContain('emoji')
  })

  it('names what a companion does not have', () => {
    const errors = companionTemplateErrors({ settings: {
      enabled: true, loopCheck: true, allows: [{ sender: 'Bob', channel: '#test' }], paths: Array.from({ length: 9 }, (_, i) => `A${i}`),
    } })
    expect(errors).toEqual(['settings.loopCheck: not on a companion', 'settings.paths: a companion has 8 places',
      'settings.allows: a companion has no exception for one channel'])
  })
})

describe('validateFilterTemplate', () => {
  it('accepts a minimal template and fills the defaults', () => {
    const { template, errors } = validateFilterTemplate(minimal())
    expect(errors).toEqual([])
    expect(template!.settings).toEqual({ ...defaultFilterSettings(), enabled: true })
  })

  it('reports missing and unknown fields, and bad values', () => {
    const { template, errors } = validateFilterTemplate({
      ...minimal({ id: 'Bad Id', tags: ['OK?'], minFirmware: '1.19', extra: 1 }),
      name: undefined,
    })
    expect(template).toBeNull()
    expect(errors).toEqual(expect.arrayContaining([
      'extra: unknown field',
      expect.stringContaining('id:'),
      expect.stringContaining('tags:'),
      expect.stringContaining('minFirmware:'),
    ]))
  })

  it('refuses unknown settings, a missing enabled flag and bad keys', () => {
    expect(validateFilterTemplate(minimal({ settings: { enabled: true, loopcheck: true } })).errors)
      .toContain('settings.loopcheck: unknown setting')
    expect(validateFilterTemplate(minimal({ settings: { malformed: true } })).errors)
      .toContain('settings.enabled: required, true or false')
    expect(validateFilterTemplate(minimal({ settings: { enabled: true, watch: ['ops'], watchKeys: { ops: 'abc' } } })).errors)
      .toContain('settings.watchKeys.ops: 32 or 64 hex digits')
  })

  it('takes translated names and refuses unknown languages', () => {
    expect(validateFilterTemplate(minimal({ name: { en: 'A', nl: 'B' } })).errors).toEqual([])
    expect(validateFilterTemplate(minimal({ name: { nl: 'B' } })).errors).toContain('name.en: required, 1-400 characters')
    expect(validateFilterTemplate(minimal({ name: { en: 'A', fr: 'C' } })).errors).toContain('name: unknown language "fr"')
    expect(templateText({ en: 'A', nl: 'B' }, 'de')).toBe('A')
  })

  it('reports text that is not JSON', () => {
    expect(parseFilterTemplate('{').errors).toEqual(['not valid JSON'])
  })
})

describe('planTemplate', () => {
  const template = validateFilterTemplate(minimal({
    settings: { enabled: true, malformed: true, loopCheck: true, flow: { enabled: true } },
  })).template!

  it('lists what the firmware lacks as skipped, and never sends it', () => {
    const plan = planTemplate(template, defaultFilterSettings(), DMC_DEV)
    expect(plan.send).toEqual(['filter malformed on', 'filter loop on', 'filter on'])
    expect(plan.skipped).toEqual(['filter flow on'])
  })

  it('puts dry-run first and keeps it on', () => {
    const plan = planTemplate(template, defaultFilterSettings(), DMC_DEV, true)
    expect(plan.send[0]).toBe('filter dryrun on')
    expect(plan.send.filter(c => c.startsWith('filter dryrun'))).toEqual(['filter dryrun on'])
  })

  it('does not add dry-run for firmware without it', () => {
    const plan = planTemplate(template, defaultFilterSettings(), { ...DMC_DEV, dryrun: false }, true)
    expect(plan.send).not.toContain('filter dryrun on')
  })

  it('replaces what the radio has: settings the template leaves out go to the default', () => {
    const radio = cloneFilterSettings(defaultFilterSettings())
    radio.channels = ['#bots']
    expect(planTemplate(template, radio, DMC_DEV).send).toContain('filter channel remove #bots')
  })
})

describe('keys and export', () => {
  it('lists private channel keys so they can be shown first', () => {
    const t = validateFilterTemplate(minimal({ settings: { enabled: true, watch: ['ops'], watchKeys: { ops: KEY } } })).template!
    expect(templateKeys(t)).toEqual([{ name: 'ops', key: KEY }])
  })

  it('exports a template that passes the check, without keys unless asked', () => {
    const s = defaultFilterSettings()
    s.enabled = true
    s.watch = ['ops']
    s.watchKeys = { ops: KEY }
    const meta = { id: 'my-radio', name: 'My radio', description: 'Exported.', author: 'me', minFirmware: 'v1.19.0.1-dev', tags: [] }
    const plain = parseFilterTemplate(serializeFilterTemplate(meta, s))
    expect(plain.errors).toEqual([])
    expect(plain.template!.settings.watch).toEqual([])
    const keyed = parseFilterTemplate(serializeFilterTemplate(meta, s, true))
    expect(templateKeys(keyed.template!)).toEqual([{ name: 'ops', key: KEY }])
  })

  it('makes a file-name-safe id', () => {
    expect(templateIdFrom('My Rooftop Repeater!')).toBe('my-rooftop-repeater')
    expect(templateIdFrom('???')).toBe('my-filter')
  })
})
