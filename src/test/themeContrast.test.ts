// The toolbox's DMC palette (src/styles/theme-dmc.css) against WCAG 2.x AA, in dark and in light.
// Modelled on the Branding repo's tests/contrast.test.mjs, which checks the shell's own tokens the same way;
// this one checks the pairs the toolbox actually paints: text on the ground and every surface, accent text,
// ink on the primary and accent fills, state colours on their tinted badges, the wordmark on the header and the
// focus ring against what it sits on. Text needs 4.5:1, the ring and other non-text marks 3:1.
// It also checks that the theme file replaces every colour token of the vendored tokens.css, so no colour of
// the industrial style can show through, and that brand red stays in the wordmark.
import { describe, it, expect, beforeAll } from 'vitest'
import { listRepoFiles, readRepoFile } from './helpers/nodeFiles'

const THEME = 'src/styles/theme-dmc.css'
const TOKENS = 'src/shell/tokens.css'

type Block = Record<string, string>
type Rgba = [number, number, number, number]

const SHARED = ':root'
const DARK = ':root, :root[data-theme="industrial"]'
const LIGHT = ':root[data-theme="industrial-light"]'

/** The custom properties of each top-level block, keyed by its selector. */
function blocks(css: string): Record<string, Block> {
  const out: Record<string, Block> = {}
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const m of bare.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selector = m[1].trim().replace(/\s+/g, ' ')
    const props: Block = {}
    for (const d of m[2].matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) props[d[1]] = d[2].trim().replace(/\s+/g, ' ')
    out[selector] = { ...out[selector], ...props }
  }
  return out
}

const RAW = /#[0-9a-f]{3,8}\b|rgba?\(/i

/** A colour value: #rrggbb or rgb()/rgba(). */
function parse(value: string): Rgba {
  const hex = /^#([0-9a-f]{6})$/i.exec(value)
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1) as Rgba
  const fn = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i.exec(value)
  if (fn) return [Number(fn[1]), Number(fn[2]), Number(fn[3]), fn[4] === undefined ? 1 : Number(fn[4])]
  throw new Error(`not a colour this test can read: ${value}`)
}

/** `top` with `alpha` (on top of its own alpha) over the opaque `under`. */
function over(top: Rgba, under: Rgba, alpha = 1): Rgba {
  const a = top[3] * alpha
  return [0, 1, 2].map((i) => top[i] * a + under[i] * (1 - a)).concat(1) as Rgba
}

function luminance(c: Rgba): number {
  const lin = (v: number) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2])
}

function ratio(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

let theme: Record<string, Block>
let tokens: Record<string, Block>

beforeAll(async () => {
  theme = blocks(await readRepoFile(THEME))
  tokens = blocks(await readRepoFile(TOKENS))
})

describe('theme-dmc.css replaces the industrial colours', () => {
  it('has the three blocks of tokens.css', () => {
    for (const selector of [SHARED, DARK, LIGHT]) {
      expect(Object.keys(tokens), `tokens.css: ${selector}`).toContain(selector)
      expect(Object.keys(theme), `theme-dmc.css: ${selector}`).toContain(selector)
    }
  })

  it('redefines, in the same block, every token that tokens.css gives a colour', () => {
    const missing: string[] = []
    for (const selector of [SHARED, DARK, LIGHT]) {
      for (const [name, value] of Object.entries(tokens[selector])) {
        if (RAW.test(value) && !(name in theme[selector])) missing.push(`${selector} --${name}`)
      }
    }
    expect(missing).toEqual([])
  })

  it('sets in light every colour token dark sets, so nothing from dark stays on in light', () => {
    // The dark block's plain :root also matches in light mode; only what the light block redefines changes.
    const names = (selector: string) => Object.keys(theme[selector]).filter((n) => RAW.test(theme[selector][n]) || n.startsWith('dmc-'))
    const light = new Set(names(LIGHT))
    expect(names(DARK).filter((n) => !light.has(n))).toEqual([])
  })

  it('is loaded right after tokens.css', async () => {
    const main = await readRepoFile('src/main.tsx')
    const imports = [...main.matchAll(/^import '(\.\/[^']+\.css)'/gm)].map((m) => m[1])
    expect(imports.indexOf('./styles/theme-dmc.css')).toBe(imports.indexOf('./shell/tokens.css') + 1)
  })
})

describe('brand red is identity, not state', () => {
  it('is used by the wordmark and nowhere else', async () => {
    const files = [...(await listRepoFiles('src', '.css')), ...(await listRepoFiles('src', '.tsx')), ...(await listRepoFiles('src', '.ts'))]
      .filter((f) => f !== THEME && !f.startsWith('src/test/'))
    const users: string[] = []
    for (const file of files) {
      const text = await readRepoFile(file)
      for (const m of text.matchAll(/^.*var\(--dmc-red\).*$/gm)) users.push(`${file}: ${m[0].trim()}`)
    }
    expect(users).toEqual(['src/styles/app.css: color: var(--dmc-red);'])
    const app = await readRepoFile('src/styles/app.css')
    expect(app).toMatch(/\.brand-mark \.bk \{\s*color: var\(--dmc-red\);\s*\}/)
  })

  it('makes a .warn note an amber caution, and red a separate .note.danger', async () => {
    // base.css tints .note.warn red; the toolbox keeps red for what can be lost or broken.
    const app = await readRepoFile('src/styles/app.css')
    /** The declarations of the first rule with exactly this selector. */
    const rule = (selector: string) => {
      const start = app.indexOf(`\n${selector} {`)
      return start < 0 ? '' : app.slice(start, app.indexOf('}', start))
    }
    expect(rule('.note.warn'), 'app.css has a .note.warn rule').not.toBe('')
    expect(rule('.note.warn')).toMatch(/var\(--warning\)/)
    expect(rule('.note.warn')).not.toMatch(/--danger|--red|--dmc-red/)
    expect(rule('.note.danger')).toMatch(/var\(--danger\)/)
  })
})

for (const [mode, selector] of [['dark', DARK], ['light', LIGHT]] as const) {
  describe(`${mode} mode`, () => {
    let t: Block
    const c = (name: string): Rgba => parse(t[name])

    beforeAll(() => {
      t = { ...theme[SHARED], ...theme[selector] }
    })

    /** Every ground text sits on, flattened to an opaque colour. */
    function grounds(): Record<string, Rgba> {
      const bg = c('bg')
      const g: Record<string, Rgba> = {
        bg,
        surface: c('surface'),
        'surface-2': c('surface-2'),
        'surface-hover': c('surface-hover'),
        'menu-bg': c('menu-bg'),
        'code-bg': c('code-bg'),
        'input-bg': c('input-bg'),
        // The menus are frosted glass over the page (shell.css): the panel colour over the ground.
        'menu glass': over(c('overlay-panel-bg'), bg),
        // The header bar is translucent over the ground.
        navbar: over(c('navbar-bg'), bg),
      }
      // The dark ground carries a red and a blue glow: check the text where each is strongest.
      if (t['dmc-glow-red'] !== 'transparent') {
        g['red glow'] = over(c('dmc-glow-red'), bg)
        g['blue glow'] = over(c('dmc-glow-blue'), bg)
      }
      return g
    }

    const TEXT = ['text', 'body-text', 'text-muted', 'text-faint', 'heading', 'link', 'accent-light', 'accent-strong', 'success', 'warning', 'danger-text']

    it('every text colour reaches 4.5:1 on every ground', () => {
      const fails: string[] = []
      for (const fg of TEXT) {
        for (const [name, ground] of Object.entries(grounds())) {
          const r = ratio(c(fg), ground)
          if (r < 4.5) fails.push(`--${fg} on ${name}: ${r.toFixed(2)}`)
        }
      }
      expect(fails).toEqual([])
    })

    it('ink on the primary and accent fills reaches 4.5:1', () => {
      expect(ratio(c('primary-ink'), c('primary'))).toBeGreaterThanOrEqual(4.5)
      expect(ratio(c('accent-ink'), c('accent'))).toBeGreaterThanOrEqual(4.5)
      // .btn-primary:hover is the same button at 90% opacity over the surface.
      expect(ratio(over(c('primary-ink'), c('surface'), 0.9), over(c('primary'), c('surface'), 0.9))).toBeGreaterThanOrEqual(4.5)
    })

    it('state colours read on their own tinted badges and notes', () => {
      const surface = c('surface')
      const pairs: [string, Rgba, Rgba][] = [
        // base.css: .badge.ok / .warn / .bad, a 16% tint of the state colour.
        ['success on its badge', c('success'), over(c('success'), surface, 0.16)],
        ['warning on its badge', c('warning'), over(c('warning'), surface, 0.16)],
        ['danger-text on its badge', c('danger-text'), over(c('danger'), surface, 0.16)],
        // app.css: .note.warn is an amber caution (8%), .note.danger a red one (6%); base.css: .btn-danger:hover (10%).
        ['body-text on a caution note', c('body-text'), over(c('warning'), surface, 0.08)],
        ['text on a caution note', c('text'), over(c('warning'), surface, 0.08)],
        ['warning on a caution note', c('warning'), over(c('warning'), surface, 0.08)],
        ['body-text on a danger note', c('body-text'), over(c('danger'), surface, 0.06)],
        ['danger-text on a danger button hover', c('danger-text'), over(c('danger'), surface, 0.1)],
      ]
      const fails = pairs.map(([name, fg, bg]) => [name, ratio(fg, bg)] as const).filter(([, r]) => r < 4.5)
      expect(fails).toEqual([])
    })

    it('accent text reads on the accent tints (scope tags, selected cards)', () => {
      const surface = c('surface')
      // globals.css: --scope-bg is a 12% accent tint, --card-selected-bg a 10% one; the chips in devices.css 15%.
      for (const share of [0.1, 0.12, 0.15, 0.18]) {
        expect(ratio(c('accent-light'), over(c('accent'), surface, share)), `accent-light on ${share * 100}% accent`).toBeGreaterThanOrEqual(4.5)
        expect(ratio(c('text'), over(c('accent'), surface, share)), `text on ${share * 100}% accent`).toBeGreaterThanOrEqual(4.5)
      }
    })

    it('the wordmark reads on the header: # in brand red, /toolbox in accent blue', () => {
      const bar = over(c('navbar-bg'), c('bg'))
      expect(ratio(c('dmc-red'), bar)).toBeGreaterThanOrEqual(4.5)
      expect(ratio(c('accent-light'), bar)).toBeGreaterThanOrEqual(4.5)
      expect(ratio(c('text'), bar)).toBeGreaterThanOrEqual(4.5)
    })

    it('the focus ring and the accent marks reach 3:1 against what they sit on', () => {
      const fails: string[] = []
      for (const ground of ['bg', 'surface', 'surface-2', 'surface-hover', 'menu-bg']) {
        // The ring is drawn as a 2px gap in --bg and a 2px ring (base.css :focus-visible).
        const r = ratio(c('ring'), c(ground))
        if (r < 3) fails.push(`--ring on --${ground}: ${r.toFixed(2)}`)
        // --accent on its own is a border, a tab underline, a check mark, a pagination fill.
        const a = ratio(c('accent'), c(ground))
        if (a < 3) fails.push(`--accent on --${ground}: ${a.toFixed(2)}`)
      }
      expect(fails).toEqual([])
    })
  })
}
