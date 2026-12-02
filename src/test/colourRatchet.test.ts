// Colours live in the shell tokens (src/shell/tokens.css) and the toolbox's DMC theme over them
// (src/styles/theme-dmc.css), in dark and light. A raw hex or rgb()/hsl() literal anywhere else is a
// colour that does not follow the mode. This test counts them in every
// stylesheet under src/ and fails when the count rises. It is a ratchet: when you remove literals,
// lower the number; never raise it. Before the move to the shared shell (2026-12-01) the count was
// 555 (globals.css 488, devices.css 67).
import { describe, it, expect, beforeAll } from 'vitest'
import { listRepoFiles, readRepoFile } from './helpers/nodeFiles'

/** Every stylesheet under src/, by path from the repository root. */
const sheets: Record<string, string> = {}

beforeAll(async () => {
  for (const file of await listRepoFiles('src', '.css')) sheets[file] = await readRepoFile(file)
})

/** The vendored shell palette. */
const TOKENS = 'src/shell/tokens.css'

/** The toolbox's DMC palette, which redefines the shell's colour tokens (2026-12-02). */
const THEME = 'src/styles/theme-dmc.css'

/** The only files that may hold raw colours. */
const PALETTES = [TOKENS, THEME]

/** The most raw colour literals allowed outside tokens.css. Zero is the goal, and where it stands. */
const MAX_LITERALS = 0

const LITERAL = /#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|(?:rgba?|hsla?)\(\s*[\d.]/gi

/** Raw colour literals in declaration values (comments and selectors do not count). */
function literals(css: string): string[] {
  const found: string[] = []
  const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
  for (const decl of bare.matchAll(/([\w-]+)\s*:\s*([^;{}]+)/g)) {
    for (const hit of decl[2].matchAll(LITERAL)) found.push(`${decl[1]}: ${hit[0]}`)
  }
  return found
}

describe('colour literals', () => {
  it('finds the stylesheets', () => {
    expect(Object.keys(sheets)).toEqual(expect.arrayContaining([TOKENS, THEME, 'src/shell/base.css', 'src/shell/shell.css', 'src/styles/app.css', 'src/styles/globals.css', 'src/styles/devices.css']))
  })

  it('counts a literal when it sees one', () => {
    expect(literals('.a { color: #fff; background: rgba(0, 0, 0, .5) } /* #000 */ #abc { border: 1px solid hsl(10 20% 30%) }')).toHaveLength(3)
    expect(literals('.a { color: var(--text); background: color-mix(in srgb, var(--accent) 12%, transparent) }')).toHaveLength(0)
  })

  it('tokens.css and theme-dmc.css define the palettes', () => {
    expect(literals(sheets[TOKENS]).length).toBeGreaterThan(50)
    expect(literals(sheets[THEME]).length).toBeGreaterThan(50)
  })

  it(`stays at or below ${MAX_LITERALS} outside the two palette files`, () => {
    const perFile = Object.entries(sheets)
      .filter(([file]) => !PALETTES.includes(file))
      .map(([file, css]) => ({ file, hits: literals(css) }))
      .filter((f) => f.hits.length > 0)
    const total = perFile.reduce((n, f) => n + f.hits.length, 0)
    const report = perFile.map((f) => `${f.file}: ${f.hits.length} (${f.hits.slice(0, 5).join(', ')})`).join('\n')
    expect(total, `raw colour literals outside ${PALETTES.join(' and ')}:\n${report}`).toBeLessThanOrEqual(MAX_LITERALS)
  })

  it('has no win95 or minimalistic theme rule left', () => {
    for (const [file, css] of Object.entries(sheets)) {
      expect(css, file).not.toMatch(/data-theme="(win95|minimalistic|light)"/)
      expect(css, file).not.toMatch(/Tahoma|Georgia|MS Sans Serif/)
    }
  })
})
