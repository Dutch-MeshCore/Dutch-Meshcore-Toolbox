import { describe, it, expect } from 'vitest'
import { STRINGS } from '../i18n'

describe('i18n – no orphaned editor/howto keys', () => {
  it('does not contain nav_editor key', () => {
    expect('nav_editor' in STRINGS.en).toBe(false)
    expect('nav_editor' in STRINGS.nl).toBe(false)
  })

  it('does not contain nav_howto key', () => {
    expect('nav_howto' in STRINGS.en).toBe(false)
    expect('nav_howto' in STRINGS.nl).toBe(false)
  })

  it('does not contain howto_ keys', () => {
    const enKeys = Object.keys(STRINGS.en)
    const nlKeys = Object.keys(STRINGS.nl)
    const enHowto = enKeys.filter(k => k.startsWith('howto_'))
    const nlHowto = nlKeys.filter(k => k.startsWith('howto_'))
    expect(enHowto).toHaveLength(0)
    expect(nlHowto).toHaveLength(0)
  })

  it('does not contain editor_ keys', () => {
    const enKeys = Object.keys(STRINGS.en)
    const nlKeys = Object.keys(STRINGS.nl)
    const enEditor = enKeys.filter(k => k.startsWith('editor_'))
    const nlEditor = nlKeys.filter(k => k.startsWith('editor_'))
    expect(enEditor).toHaveLength(0)
    expect(nlEditor).toHaveLength(0)
  })

  it('does not contain local_edit_s, local_edits_p, export_link', () => {
    const orphaned = ['local_edit_s', 'local_edits_p', 'export_link']
    for (const key of orphaned) {
      expect(key in STRINGS.en).toBe(false)
      expect(key in STRINGS.nl).toBe(false)
    }
  })

  it('does not contain th_source', () => {
    expect('th_source' in STRINGS.en).toBe(false)
    expect('th_source' in STRINGS.nl).toBe(false)
  })
})

// ── Unused and missing keys ─────────────────────────────────────────────────────────────────────
// A key nobody reads is dead text that still gets translated and reviewed. Every key must be used
// somewhere in the app: a quoted literal of the key in any source file except the texts themselves
// and the tests. (Keys built from a template string are not found; there are none.)
const sources = import.meta.glob(['../**/*.ts', '../**/*.tsx', '!../test/**', '!../i18n.ts'], {
  query: '?raw', import: 'default', eager: true,
}) as Record<string, string>
const allSource = Object.values(sources).join('\n')

describe('i18n: keys and their use', () => {
  it('reads the source files (guards the glob)', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50)
    expect(allSource).toContain('useLang')
  })

  it('has no key that no source file uses', () => {
    const unused = Object.keys(STRINGS.en).filter(
      (k) => !new RegExp(`['"\`]${k}['"\`]`).test(allSource),
    )
    expect(unused).toEqual([])
  })

  it('no longer has the keys of the old navbar, the old themes and the old footer', () => {
    const old = ['nav_home', 'nav_browser', 'nav_config', 'nav_mqtt', 'nav_toml', 'nav_keygen', 'nav_filter',
      'nav_filter_guide', 'nav_connected', 'nav_changelog', 'nav_getstarted', 'nav_cli_wiki', 'nav_tools', 'nav_info',
      'nav_theme', 'nav_language', 'nav_triangulator', 'nav_flasher', 'nav_usbconfig',
      'theme_dark', 'theme_light', 'theme_win95', 'theme_minimal', 'footer']
    for (const lang of ['nl', 'en', 'de'] as const) {
      for (const key of old) expect(key in STRINGS[lang], `${lang}.${key}`).toBe(false)
    }
  })

  it('has the same keys in nl, en and de', () => {
    const en = Object.keys(STRINGS.en).sort()
    expect(Object.keys(STRINGS.nl).sort()).toEqual(en)
    expect(Object.keys(STRINGS.de).sort()).toEqual(en)
  })

  it('keeps the same {placeholders} in every language', () => {
    const holes = (s: string) => (s.match(/\{[a-z]+\}/g) ?? []).sort().join(' ')
    const en = STRINGS.en as Record<string, string>
    for (const lang of ['nl', 'de'] as const) {
      const other = STRINGS[lang] as Record<string, string>
      for (const key of Object.keys(en)) expect(holes(other[key]), `${lang}.${key}`).toBe(holes(en[key]))
    }
  })
})
