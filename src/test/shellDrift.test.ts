// The shared shell in src/shell/ is a vendored copy of EU-Meshcore-Analyzer/Branding shell/ (the source
// meshcore-info.eu uses; DutchMeshCore-Branding stopped on 2026-10-08), locked by hash in
// src/shell/shell.lock.json. A change to it is made in Branding first, then copied here and the lock
// rewritten; an edit made here fails this test. `npm run check:shell` runs the same check.
import { describe, it, expect } from 'vitest'
import { readRepoFile, runRepoScript } from './helpers/nodeFiles'

describe('vendored shell', () => {
  it('matches its lock (check-shell-drift.mjs --self)', async () => {
    const out = await runRepoScript('src/shell/check-shell-drift.mjs', ['--self', 'src/shell'])
    expect(out).toMatch(/: ok \(lock from [0-9a-f]{7}/)
  })

  it('locks every vendored stylesheet and script', async () => {
    const lock = JSON.parse(await readRepoFile('src/shell/shell.lock.json')) as { source: string; commit: string; files: Record<string, string> }
    expect(lock.source).toBe('EU-Meshcore-Analyzer/Branding/shell')
    expect(lock.commit).toMatch(/^[0-9a-f]{40}$/)
    expect(Object.keys(lock.files).sort()).toEqual(['base.css', 'navmodel.js', 'prefs.js', 'shell.css', 'shell.js', 'tokens.css'])
  })

  it('serves the fonts from this site', async () => {
    const css = await readRepoFile('src/shell/fonts.css')
    const urls = [...css.matchAll(/url\('([^']+)'\)/g)].map((m) => m[1])
    expect(urls.length).toBeGreaterThan(0)
    for (const u of urls) expect(u).toMatch(/^\/fonts\/[\w.-]+\.woff2$/)
  })

  it('loads nothing from a font or avatar host', async () => {
    for (const file of ['index.html', 'src/shell/fonts.css']) {
      expect(await readRepoFile(file), file).not.toMatch(/fonts\.googleapis\.com|fonts\.gstatic\.com|avatars\.githubusercontent\.com/)
    }
  })
})
