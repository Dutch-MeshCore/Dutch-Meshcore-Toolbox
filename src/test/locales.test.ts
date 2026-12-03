// The machine-translated languages (src/locales/): the plumbing, and every locale file checked against
// English. A file may leave anything out (it shows in English); what it does say must fit.
import { describe, expect, it } from 'vitest'
import { BASE_LANGS, LANGS, MT_LANGS, STRINGS } from '../i18n'
import { bundleFor, copyBlocks, loadLocale, localeFiles, overlay, pickCopy, sayLabel, type LocaleBundle } from '../locales'
import { bundleErrors, englishLabels, leaves } from '../locales/check'
import { translate } from '../hooks/useLang'
import { localizedDesc } from '../lib/cli/firmwareRegistry'

// Every module that registers copy blocks or label sets, so the registry is complete.
import.meta.glob(['../pages/*.tsx', '../components/**/*.{ts,tsx}', '../data/*.ts'], { eager: true })

const bundles = import.meta.glob<{ default: LocaleBundle }>('../locales/[a-z][a-z].json', { eager: true })

describe('languages', () => {
  it('lists the hand-written three and the thirteen of meshcore-info.eu', () => {
    expect(BASE_LANGS).toEqual(['nl', 'en', 'de'])
    expect(MT_LANGS).toEqual(['fr', 'es', 'it', 'pl', 'pt', 'cs', 'sv', 'da', 'nb', 'fi', 'hu', 'ro', 'el'])
    expect(new Set(LANGS).size).toBe(16)
  })

  it('pins the same languages before first paint (src/lib/mtLangBoot.js)', () => {
    const src = Object.values(import.meta.glob('../lib/mtLangBoot.js', { query: '?raw', import: 'default', eager: true }))[0] as string
    const list = (name: string) => JSON.parse((new RegExp(`var ${name} = (\\[[^\\]]*\\])`).exec(src)?.[1] ?? '[]').replace(/'/g, '"'))
    expect(list('BASE')).toEqual([...BASE_LANGS])
    expect(list('MT')).toEqual([...MT_LANGS])
  })

  it('has a locale file only for a machine-translated language', () => {
    for (const lang of localeFiles()) expect(MT_LANGS as readonly string[], lang).toContain(lang)
  })
})

describe('falling back to English', () => {
  it('shows English for a string, a label and a copy block a language does not have', () => {
    expect(translate('copy_btn', 'fi')).toBe(STRINGS.en.copy_btn)
    expect(sayLabel({ nl: 'Taal', en: 'Language', de: 'Sprache' }, 'fi')).toBe('Language')
    const copy = { nl: { a: 'x' }, en: { a: 'English' }, de: { a: 'y' } }
    expect(pickCopy(copy, 'fi')).toEqual({ a: 'English' })
    expect(pickCopy(copy, 'nl')).toEqual({ a: 'x' })
  })

  it('lays a partial translation over English: objects by key, lists by position', () => {
    const en = { a: 'A', b: ['one', 'two'], c: { d: 'D', e: 'E' } }
    expect(overlay(en, { b: ['un'], c: { e: 'é' } })).toEqual({ a: 'A', b: ['un', 'two'], c: { d: 'D', e: 'é' } })
    expect(overlay(en, { a: 3 })).toEqual(en)
  })

  it('uses a loaded bundle for strings, labels, copy and CLI descriptions', async () => {
    const lang = localeFiles()[0]
    if (!lang) return
    await loadLocale(lang as (typeof MT_LANGS)[number])
    const b = bundleFor(lang as (typeof MT_LANGS)[number])
    expect(b).toBeDefined()
    const key = Object.keys(b?.strings ?? {})[0] as keyof typeof STRINGS.en | undefined
    if (key) expect(translate(key, lang as (typeof MT_LANGS)[number])).toBe(b?.strings?.[key])
    const cmd = Object.keys(b?.cli ?? {})[0]
    if (cmd) expect(localizedDesc({ cmd, desc: 'English' } as Parameters<typeof localizedDesc>[0], lang)).toBe(b?.cli?.[cmd])
  })
})

describe('what there is to translate', () => {
  it('registers the copy of every page that has one', () => {
    const ids = [...copyBlocks().keys()]
    for (const id of ['home', 'gettingStarted', 'filterGuide', 'filterCli', 'mqttCli', 'mctoMqtt', 'connectedProjects',
      'filterSettings', 'filterShare', 'regionShare', 'panelHelp.radio', 'firmwareHelp.dutchmeshcore_repeater']) {
      expect(ids, id).toContain(id)
    }
  })

  it('uses every block id in one place only', () => {
    const src = import.meta.glob(['../**/*.{ts,tsx}', '!../test/**'], { query: '?raw', import: 'default', eager: true }) as Record<string, string>
    const ids = Object.values(src).flatMap((s) => [...s.matchAll(/defineCopy\('([^']+)'/g)].map((m) => m[1]))
    expect(ids.length).toBeGreaterThan(5)
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([])
  })

  it('has copy blocks with the same shape in nl, en and de', () => {
    for (const [id, copy] of copyBlocks()) {
      const paths = (v: unknown) => leaves(v).map((l) => l.path).sort()
      expect(paths(copy.nl), `${id} nl`).toEqual(paths(copy.en))
      expect(paths(copy.de), `${id} de`).toEqual(paths(copy.en))
    }
  })

  it('finds the inline labels of the menus and the command tables', () => {
    const labels = englishLabels()
    expect(labels.has('Firmware')).toBe(true)
    expect(labels.has('Owner email address.')).toBe(true)
  })
})

// Completeness is not a test: a new English string shows in English until it is translated, so adding one
// never waits on thirteen translations. src/test/localesStatus.test.ts lists what each language lacks.
describe.each(Object.entries(bundles))('locale file %s', (_path, mod) => {
  it('fits English: known keys, the same shape and {placeholders}, no em-dashes', () => {
    expect(bundleErrors(mod.default)).toEqual([])
  })

})
