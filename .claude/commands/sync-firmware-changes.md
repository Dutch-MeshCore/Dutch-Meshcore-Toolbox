---
description: Bring the Toolbox up to date with new DMC firmware CLI, MQTT and docs changes, then open a PR
argument-hint: "[since YYYY-MM-DD, optional]"
---

# Sync the Toolbox with DMC firmware changes

The DMC firmware lives in `Dutch-MeshCore/MeshCore`. This Toolbox (React, TypeScript, Vite) documents its CLI, builds
its commands and reads its replies, so every firmware change to a command, a reply string or the MQTT output has to
be followed here. Do the whole sync below, then open one PR. Do not merge it.

## 1. Find what changed

1. Work out the start date. If `$ARGUMENTS` holds a date, use it. Otherwise take the newest `date:` in the
   `firmware` and `toolbox` lists of `src/pages/ChangelogPage.tsx` (the `en` block).
2. For each firmware branch: `dmc-dev`, `dmc-dev-packetlog`, `dmc-observer-dev` and `dmc-observer-poll-dev`:
   - merged PRs: `gh pr list -R Dutch-MeshCore/MeshCore --base <branch> --state merged --search "merged:>=<date>" --json number,title,mergedAt,url`
   - open PRs: `gh pr list -R Dutch-MeshCore/MeshCore --base <branch> --state open --json number,title,url`
   - direct commits: `gh api "repos/Dutch-MeshCore/MeshCore/commits?sha=<branch>&since=<date>T00:00:00Z" --jq '.[].commit.message'`
3. Read each PR in full: `gh pr view <n> -R Dutch-MeshCore/MeshCore` and `gh pr diff <n> -R Dutch-MeshCore/MeshCore`.
   Ignore PRs that only sync one DMC branch into another; read the original PR instead.
4. Take exact syntax and reply strings from the firmware source, never from memory. The firmware docs are the
   reference: `gh api "repos/Dutch-MeshCore/MeshCore/contents/<path>?ref=<branch>" -H "Accept: application/vnd.github.raw"`
   for `docs/cli_commands.md`, `docs/packet_filter_reference.md`, `MQTT_IMPLEMENTATION.md` and the changed
   `examples/simple_repeater/*.cpp|*.h` files (`Filter.cpp`, `FilterStats.h` and the like hold the reply formats).
5. Write a short list for yourself: per PR, its state (merged or open), the new or changed commands, reply strings,
   help strings, MQTT topics or fields, and behaviour changes. That list becomes the PR description.

## 2. Update the Toolbox

Follow the existing patterns; look at how a recent filter rule (`snr`, `loop`, `whitelist`, `flow`) was added.

- `src/lib/config/filterCommands.ts`: the filter model, its parsers, `buildFilterCommands`, `readFilterFromDevice`,
  `detectFilterFeatures`, `FilterFeatures` and the shared-file cleaning (`parseSharedFilterSettings`). New settings
  default to the firmware defaults and to "off" in files saved before they existed.
- **Capability gating is required.** A new command is only sent to firmware that is shown to support it: detect it
  from a reply that only new firmware gives. Never send a probe that older firmware could read as a different
  command with a side effect (older builds read `filter advert time` as `filter advert 0`). When unsure, gate the
  probe on the rule and topic names the firmware lists (see `readFilterNames`): older builds list stats topics flat
  under bare `filter stats`; since MeshCore PR #135 `filter help` names groups (`> filter help [limits|route|...]`) and
  each `filter help <group>` lists that group's rule commands (`> filter [...]`) and stats topics
  (`> filter stats [...]`). Read the groups from the reply; never assume a fixed set. If a command cannot be gated, leave it out and
  say so in the PR.
- **STM32 lite builds** (`DMC_FILTER_LITE` in `examples/simple_repeater/FilterFeatures.h`) compile some rules out. Such a
  command or stats topic answers `> Filter: <name> not supported on this board` and is missing from `filter help <group>`.
  Check whether a new rule is in the lite list; its parser must not read that reply as a value or a list entry
  (`isAbsentReply`), its feature must come out false, and `features.lite` makes the panel say what the board leaves out.
  Subcommands (`filter path first`, `filter whitelist limit`) are not in the help groups: detect them from their own
  status reply, which older firmware answers with its help line.
- `src/components/config/FilterSettingsForm.tsx`: controls for new settings, shown only when their feature is detected.
- `src/lib/cli/firmwareRegistry.ts` (English) and `src/lib/cli/descriptions.nl.ts` / `descriptions.de.ts`: one entry
  per command, with the `sinceVersion` of the build that has it.
- `src/pages/FilterCliPage.tsx` (help rows) and `src/pages/FilterGuidePage.tsx` (sections, in nl, en and de).
- `src/data/mqttMessages.ts`: only for counters or fields the firmware really publishes over MQTT.
- `src/pages/ChangelogPage.tsx`: a firmware entry and a toolbox entry, in en, nl and de. Mark open PRs as in review.
- Changed English labels: the 13 machine-translated files in `src/locales/*.json` are keyed by English text, so
  rename the key there too (see `src/locales/README.md`), or `src/test/locales.test.ts` fails.
- Tests in `src/test/`: parsers for every new reply, command building, feature detection on old and new replies,
  and the shared-file round trip.
- Filter templates in `public/filter-templates/` use the same settings model; add new fields to
  `src/lib/config/filterTemplates.ts` only if templates need them.

Writing rules: no em-dashes (U+2014) anywhere, also not in commit messages; use an en-dash, a colon or two
sentences. Dutch terms follow the existing descriptions.

## 3. Check

- `npx tsc -b`
- `npm run test:run`
- `npm run build`. The build writes into the tracked `docs/` folder. Restore it afterwards with
  `git checkout -- docs && git clean -fd docs`. **Never commit `docs/`.**
- grep the changed files for the em-dash.

## 4. Open the PR

- Branch from an up-to-date `origin/main`: `enhancement/main-<topic>`, for example `enhancement/main-filter-flow`.
- One commit per coherent change. Never put the bracketed CI-skip token in a commit message: Cloudflare Pages
  would then skip the deploy. No `Co-Authored-By` trailer and no "Generated with" footer.
- Push only that branch, then `gh pr create --base main`. The description lists each firmware PR with its state,
  what changed in the Toolbox, which commands were left out and why, and, for open firmware PRs, the exact reply
  and help strings to recheck once they merge.
- **Never merge the PR.**
