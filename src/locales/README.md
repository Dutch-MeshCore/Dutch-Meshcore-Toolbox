# Machine-translated languages

nl, en and de are written by hand, in `src/i18n.ts` and inline in the pages. The other thirteen languages of
meshcore-info.eu (fr, es, it, pl, pt, cs, sv, da, nb, fi, hu, ro, el; `MT_LANGS` in `src/i18n.ts`) are
machine-translated, one file per language: `src/locales/<lang>.json`. A file is loaded only when its language
is picked. Anything it leaves out is shown in English, and every page in these languages carries a short
"translated by machine" line.

The changelog stays in English in these languages: its entries are JSX and new ones are added at the top,
so a translation matched by position would slide onto the wrong entry.

## A locale file

```json
{
  "strings": { "copy_btn": "Copier" },
  "labels":  { "Owner email address.": "Adresse e-mail du propriétaire." },
  "blocks":  { "home": { "linksTitle": "..." } },
  "cli":     { "ver": "Affiche la version du firmware." }
}
```

| Section | Holds | Keyed by |
|---|---|---|
| `strings` | UI strings of `src/i18n.ts` | the string key |
| `labels` | inline `{ nl, en, de }` labels: menus, command tables, shell copy | the **English text** (or the label's `key`) |
| `blocks` | a page's `copy = defineCopy('<id>', { nl, en, de })` | the block id; the English block's shape, lists in the same order and length |
| `cli` | CLI command descriptions | the command token, as in `src/lib/cli/descriptions.nl.ts` |

Translate values only, never keys. Keep `{placeholders}`, code, command names, URLs, numbers with units and the
terms in meshcore-info-i18n `glossary/protected.txt` unchanged; use the terms of `glossary/<lang>.tsv`. No
em-dashes (U+2014): use an en-dash, a colon or two sentences.

## What is missing

```sh
LOCALES_STATUS=1  npx vitest run src/test/localesStatus.test.ts --reporter=verbose   # counts per language
LOCALES_STATUS=fr npx vitest run src/test/localesStatus.test.ts --reporter=verbose   # writes src/locales/.todo/fr.json
```

`.todo/<lang>.json` (gitignored) holds the English of everything that language is missing, in the shape of a
locale file: translate its values and merge them into `<lang>.json`. `src/test/locales.test.ts` checks every
file: known keys, the English shape, the same placeholders and no em-dashes. It does not require a file to
be complete: a new English string shows in English until someone translates it.

When English changes, the old translation stays until someone updates it; a new key shows in English.
