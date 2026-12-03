// Font sizes in the toolbox's own stylesheets are in rem (2026-12-03), so the text size setting on the
// Accessibility page and the browser's own font size both scale them. A px font size would stay put.
// The vendored shell (src/shell/) is hash-locked and sized in px; src/styles/a11y.css restates it in rem.
import { describe, it, expect, beforeAll } from 'vitest'
import { listRepoFiles, readRepoFile } from './helpers/nodeFiles'

const sheets: Record<string, string> = {}

beforeAll(async () => {
  for (const file of await listRepoFiles('src', '.css')) {
    if (!file.startsWith('src/shell/')) sheets[file] = await readRepoFile(file)
  }
})

describe('font sizes', () => {
  it('finds the toolbox stylesheets', () => {
    expect(Object.keys(sheets)).toContain('src/styles/globals.css')
  })

  it('uses no px font size outside the vendored shell', () => {
    const found: string[] = []
    for (const [file, css] of Object.entries(sheets)) {
      const bare = css.replace(/\/\*[\s\S]*?\*\//g, '')
      for (const m of bare.matchAll(/font-size\s*:\s*[^;{}]*?\d+(?:\.\d+)?px/g)) found.push(`${file}: ${m[0]}`)
    }
    expect(found, 'use rem (px / 16) instead').toEqual([])
  })
})
