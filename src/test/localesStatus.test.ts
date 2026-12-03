// What each machine-translated language still shows in English. Skipped in a normal run.
//   LOCALES_STATUS=1  npx vitest run src/test/localesStatus.test.ts   counts per language
//   LOCALES_STATUS=fr npx vitest run src/test/localesStatus.test.ts   the counts for fr, and the English of
//     everything fr is missing written to src/locales/.todo/fr.json (gitignored) in the shape of a locale file
import { describe, it } from 'vitest'
import { MT_LANGS, STRINGS } from '../i18n'
import { copyBlocks, type LocaleBundle } from '../locales'
import { englishLabelTexts, missing } from '../locales/check'

import.meta.glob(['../pages/*.tsx', '../components/**/*.{ts,tsx}', '../data/*.ts'], { eager: true })
const bundles = import.meta.glob<{ default: LocaleBundle }>('../locales/[a-z][a-z].json', { eager: true })
import { CLI_DESC_NL } from '../lib/cli/descriptions.nl'
import { FIRMWARE_VARIANTS, descKeyOf } from '../lib/cli/firmwareRegistry'

function firmwareCommands(): Record<string, string> {
  const out: Record<string, string> = {}
  for (const v of Object.values(FIRMWARE_VARIANTS)) for (const c of v.commands) out[descKeyOf(c)] ??= c.desc
  return out
}

const want = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.LOCALES_STATUS

describe.skipIf(!want)('locale status', () => {
  it('reports', async () => {
    // Untyped on purpose: the app's tsconfig has no Node types (see helpers/nodeFiles.ts).
    const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as { mkdirSync(d: string, o: { recursive: true }): void; writeFileSync(f: string, s: string): void }
    const langs = want === '1' ? MT_LANGS : MT_LANGS.filter((l) => l === want)
    for (const lang of langs) {
      const m = missing(bundles[`../locales/${lang}.json`]?.default)
      console.log(`${lang}: ${Object.entries(m).map(([k, v]) => `${k} ${v.length}`).join(', ')}`)
      if (want === '1') continue
      const en = STRINGS.en as Record<string, string>
      const ids = new Set(m.blocks.map((p) => p.slice(0, p.indexOf('.', p.startsWith('panelHelp.') || p.startsWith('firmwareHelp.') ? p.indexOf('.') + 1 : 0))))
      const cliEn = firmwareCommands()
      const todo = {
        strings: Object.fromEntries(m.strings.map((k) => [k, en[k]])),
        labels: Object.fromEntries(m.labels.map((k) => [k, englishLabelTexts().get(k) ?? k])),
        blocks: Object.fromEntries([...ids].map((id) => [id, copyBlocks().get(id)?.en])),
        cli: Object.fromEntries(m.cli.filter((k) => k in CLI_DESC_NL).map((k) => [k, cliEn[k] ?? ''])),
      }
      fs.mkdirSync('src/locales/.todo', { recursive: true })
      fs.writeFileSync(`src/locales/.todo/${lang}.json`, JSON.stringify(todo, null, 2))
      console.log(`  wrote src/locales/.todo/${lang}.json`)
    }
  })
})
