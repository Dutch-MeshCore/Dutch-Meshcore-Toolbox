# Adding a filter template

The toolbox page **Filter templates** (`#/filter-templates`) lists ready-made settings for the DMC repeater packet
filter. Anyone can add one with a pull request. The same guide is in the app at `#/filter-templates-guide`.

## The file

One JSON file per template in `public/filter-templates/`, named after its `id` (`busy-city.json` has
`"id": "busy-city"`), plus one line in `public/filter-templates/index.json`. The rules are in
`public/filter-templates/schema.json` (point your editor at it) and are enforced by `validateFilterTemplate` in
`src/lib/config/filterTemplates.ts`.

```json
{
  "$schema": "./schema.json",
  "type": "dmc-filter-template",
  "version": 1,
  "id": "my-hilltop",
  "name": { "en": "Hilltop", "nl": "Heuveltop", "de": "Hügel" },
  "description": { "en": "For a high repeater that hears a whole region." },
  "author": "PA1XYZ",
  "minFirmware": "v1.19.0.1-dev",
  "tags": ["hilltop"],
  "settings": {
    "enabled": true,
    "malformed": true,
    "advertHours": 24,
    "loopCheck": true,
    "perType": [null, null, null, null, { "rateLimit": 6, "rateSecs": 60 }]
  }
}
```

Required fields:

| Field | Value |
| --- | --- |
| `type` | always `dmc-filter-template` |
| `version` | `1` |
| `id` | lower-case words joined by dashes, at most 48 characters; the file name without `.json` |
| `name`, `description` | English text, or `{ "en": ..., "nl": ..., "de": ... }` with `en` required |
| `author` | your name or call sign |
| `minFirmware` | the oldest firmware it is meant for, e.g. `v1.19.0.1-dev` |
| `tags` | up to 8 lower-case words |
| `settings` | filter settings; `enabled` is required, everything else optional |

`settings` uses the model of the USB Setup filter panel and its shared filter files
(`FilterSettings` in `src/lib/config/filterCommands.ts`). A setting you leave out takes the firmware default. When a
template is sent to a radio it sets the **whole** filter, so anything it leaves out goes back to the default there.
`perType` is indexed by payload type (0 REQ to 11 CONTROL); `null` keeps a type at its defaults.

A prefab template must not contain:

- private channel keys (`watchKeys`): the repository is public;
- commands that are not in merged DMC firmware, or that an STM32 repeater leaves out (the whitelist, per-flow
  limits, watch list, allow exceptions, key rules and the other rules of `DMC_FILTER_LITE`): the test checks
  every template against an STM32 lite build of `dmc-dev`;
- a sender pattern over 15 bytes or a text pattern over 23: an STM32 repeater refuses it;
- settings that only fit one radio, such as the path prefix of your own neighbour.

## Templates for a companion

Templates for the receive filter of a DMC companion are in `public/filter-templates/companion/`, with an
`index.json` of their own. The web page on a companion fetches that folder by itself (Settings, Filter
Templates), so its address and format must stay the same.

The format is that of a repeater template, with `"$schema": "../schema.json"`. `settings` can only have what a
companion does: `enabled`, `malformed`, `ageMins`, `paths`, `pathFirst`, `senders`, `texts`, `allows` (without a
channel), `keyRules`, `forgedHops` and `forgedRun`, with at most 8 of each kind of rule. The test checks this
(`companionTemplateErrors`).

Companion firmware of 31 December 2026 and later takes sender patterns of 48 bytes and text patterns of 64. Older
firmware and STM32 keep 15 and 23. A template with longer patterns must say so in its description. Give it a file of
its own: the web page of older firmware leaves out a template with a pattern that is too long.

On a companion a template is added to the rules the user already has, unless they choose to erase those first.
A companion has `filter dryrun` too, but a template cannot turn it on, so describe what goes missing. Name and description are in English, Dutch and German,
like the page.

## Making one from a radio

1. Set the filter on a repeater with USB Setup or the commands from **Set up the packet filter**, and run it in
   dry-run for a while.
2. Open **Filter templates**, connect the radio over USB and use **Save this radio's filter as a template**.
3. Open the downloaded file. Write a clear description (what kind of repeater, what it drops) and delete the
   settings that are at their default.

## Testing locally

```sh
npm install
npm run dev                      # open http://localhost:5199/#/filter-templates
npx vitest run src/test/filterTemplates.test.ts
npm run test:run
npm run build
```

`src/test/filterTemplates.test.ts` checks every file in `public/filter-templates/`: it passes the schema check, the
index lists it, its `id` matches its file name, it carries no keys, and a `dmc-dev` build supports every command it
sends.

`npm run build` writes into the tracked `docs/` folder. Do not commit it: restore it with
`git checkout -- docs && git clean -fd docs`.

## Opening the pull request

Fork the repository, add the file and its index line on a branch such as `enhancement/main-template-my-hilltop`,
and open a pull request into `main`. In the description, say which repeaters ran the template and for how long, and
paste a `filter stats` summary from dry-run if you have one.

Reviewers check that:

- the tests pass;
- the name and description say who it is for and what it drops, and match the settings;
- the limits suit a whole region and would not cut off a repeater that is the only link for some nodes;
- a template that drops a lot comes with dry-run on, or says to try it in dry-run first.

Dutch and German translations are welcome but not required.
