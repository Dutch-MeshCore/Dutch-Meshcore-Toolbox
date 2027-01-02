// Sending filter commands to a radio and finding out what came of it. One command without an
// answer does not end the upload, and the radio itself has the last word: after sending, its
// filter is compared with the settings that were meant.

import {
  FILTER_SENDER_LEN, FILTER_TEXT_LEN,
  type FilterFeatures, type FilterListKind, type FilterSettings,
} from './filterCommands'
import { planSettings, type TemplatePlan } from './filterTemplates'

/**
 * - `ok`: the radio answered without an error
 * - `refused`: it answered with an error
 * - `silent`: it did not answer in time; the command may still have worked
 * - `held`: not sent, because a command it relies on failed
 * - `unsent`: not sent, because the radio stopped answering
 */
export type SendStatus = 'ok' | 'refused' | 'silent' | 'held' | 'unsent'

export interface SendResult {
  cmd: string
  status: SendStatus
  reply: string
}

/** So many commands in a row without an answer means the radio is gone. */
const SILENT_MAX = 2

/** A reply that reports a failed filter command. */
export function isFailedReply(reply: string): boolean {
  return /\berror\b|^\s*>?\s*Failed|unknown command/i.test(reply)
}

/**
 * True for a command that would make the filter drop more than was meant after these failures:
 * the whitelist without one of its channels, or the rules without one of their exceptions.
 */
function mustWait(cmd: string, failed: string[]): boolean {
  if (cmd === 'filter whitelist on') return failed.some(c => c.startsWith('filter whitelist add '))
  if (cmd === 'filter on' || cmd === 'filter dryrun off') return failed.some(c => c.startsWith('filter allow add '))
  return false
}

/** Send commands in order. Never rejects: every command gets a result. */
export async function sendFilterCommands(
  send: (cmd: string) => Promise<string>,
  cmds: string[],
  onProgress?: (done: number) => void,
): Promise<SendResult[]> {
  const results: SendResult[] = []
  let silent = 0
  for (const cmd of cmds) {
    const failed = results.filter(r => r.status === 'refused' || r.status === 'silent').map(r => r.cmd)
    if (silent >= SILENT_MAX) results.push({ cmd, status: 'unsent', reply: '' })
    else if (mustWait(cmd, failed)) results.push({ cmd, status: 'held', reply: '' })
    else {
      try {
        const reply = (await send(cmd)).trim()
        silent = 0
        results.push({ cmd, status: isFailedReply(reply) ? 'refused' : 'ok', reply })
      } catch (err) {
        silent += 1
        results.push({ cmd, status: 'silent', reply: (err as Error).message })
      }
    }
    onProgress?.(results.length)
  }
  return results
}

/** The commands that change a list, to know whether an unreadable list was touched. */
const LIST_COMMANDS: Record<FilterListKind, RegExp> = {
  channels: /^filter channel /,
  whitelist: /^filter whitelist (?:add|remove) /,
  paths: /^filter path (?:add|remove) /,
  watch: /^filter watch /,
  senders: /^filter sender /,
  texts: /^filter text /,
  allows: /^filter allow /,
  keys: /^filter key /,
  forged: /^filter forged (?:add|remove) /,
}

export interface SendCheck {
  /** `unknown`: the radio did not answer afterwards, so only the answers themselves are known. */
  state: 'complete' | 'incomplete' | 'unknown'
  /** What the radio does not have, with what came of its command. */
  problems: SendResult[]
  /** Lists that were changed but are too long to read back. */
  unverified: FilterListKind[]
}

/**
 * True for a command that only puts a rule in its place: the radio evaluates rules in order, so the
 * plan takes out and adds again rules that are there already. Those are not missing.
 */
function onlyMoves(cmd: string, target: FilterSettings, now: FilterSettings): boolean {
  const m = /^filter (sender|text) (add|remove) (\S+)/.exec(cmd)
  if (!m) return false
  const list = m[1] === 'sender' ? 'senders' : 'texts'
  const wanted = target[list].find(r => r.pattern === m[3])
  if (m[2] === 'remove') return !!wanted
  return !!wanted && now[list].some(r => r.pattern === wanted.pattern && r.secs === wanted.secs && r.prob === wanted.prob)
}

/** Compare the radio, as read after sending, with the settings that were meant. */
export function checkSent({ target, dry, plan, results, after, imported = true }: {
  target: FilterSettings
  /** Sent as a dry run first. */
  dry: boolean
  plan: TemplatePlan
  results: SendResult[]
  after: { settings: FilterSettings; features: FilterFeatures } | null
  imported?: boolean
}): SendCheck {
  const failed = results.filter(r => r.status !== 'ok')
  if (!after) return { state: 'unknown', problems: failed, unverified: [] }

  const meant = dry && after.features.dryrun ? { ...target, dryrun: true } : target
  const unverified = (after.settings.clipped ?? []).filter(k =>
    !plan.clipped.lists.includes(k) && results.some(r => LIST_COMMANDS[k].test(r.cmd)))
  const problems = planSettings(meant, after.settings, after.features, false, imported).send
    .filter(cmd => !onlyMoves(cmd, meant, after.settings))
    .map(cmd => results.find(r => r.cmd === cmd) ?? { cmd, status: 'ok' as const, reply: '' })
  for (const r of failed) {
    if (unverified.some(k => LIST_COMMANDS[k].test(r.cmd)) && !problems.includes(r)) problems.push(r)
  }
  return { state: problems.length > 0 ? 'incomplete' : 'complete', problems, unverified }
}

/**
 * Patterns this firmware may not take as meant:
 * - `plain`: uses [ { | \ or $, which firmware before v1.19.0.1 reads as ordinary characters, so
 *   the rule never matches. That firmware has no allow exceptions either, which is how it shows.
 * - `long`: does not fit the 15 (sender) or 23 (text) characters of v1.19.0.1 and older.
 */
export function patternNotes(s: FilterSettings, features: FilterFeatures): { plain: string[]; long: string[] } {
  const size = (p: string) => new TextEncoder().encode(p).length
  const old = !features.allow && !features.lite && !features.companion
  return {
    plain: old ? [...s.senders, ...s.texts].map(r => r.pattern).filter(p => /[[{|\\$]/.test(p)) : [],
    long: [
      ...s.senders.filter(r => size(r.pattern) > FILTER_SENDER_LEN),
      ...s.texts.filter(r => size(r.pattern) > FILTER_TEXT_LEN),
    ].map(r => r.pattern),
  }
}
