// Canonical model + command builders/parsers for the repeater packet filter.
// Mirrors MeshCore/examples/simple_repeater/Filter.{h,cpp} (dmc-dev), including the
// soft cutoff, dry-run, per-origin advert window, message age limit, blocked path
// prefixes, sender/text rules, the rule watch list, the loop check, the channel
// whitelist, and (dev builds after 18 December 2026) the un-scoped hop limits, the
// multipart check, the advert time check, the per-flow limits, the whitelist's daily
// limit, first-hops path matching, full-key rules and the login sweep / dead-target
// checks, the airtime gate per neighbour and the made-up hops list. Older DMC builds (v1.17.1) lack some of these, and the STM32 "lite" builds
// (DMC_FILTER_LITE) leave several out; see FilterFeatures.

export interface PayloadType {
  index: number
  name: string
}

export const PAYLOAD_TYPES: readonly PayloadType[] = [
  { index: 0, name: 'REQ' },
  { index: 1, name: 'RESPONSE' },
  { index: 2, name: 'TXT_MSG' },
  { index: 3, name: 'ACK' },
  { index: 4, name: 'ADVERT' },
  { index: 5, name: 'GRP_TXT' },
  { index: 6, name: 'GRP_DATA' },
  { index: 7, name: 'ANON_REQ' },
  { index: 8, name: 'PATH' },
  { index: 9, name: 'TRACE' },
  { index: 10, name: 'MULTIPART' },
  { index: 11, name: 'CONTROL' },
] as const

export const PAYLOAD_TYPE_COUNT = PAYLOAD_TYPES.length

// Firmware limits (Filter.h, FilterStats.h, PathBlock.h, SenderRules.h, MessageAge.h).
export const FILTER_CHANNEL_MAX = 16
export const FILTER_CHANNEL_LEN = 31 // bytes, including the '#'
/** Path prefixes on the companion and on repeaters before MeshCore PR #138. */
export const FILTER_PATH_MAX = 8
/** Path prefixes on a repeater since MeshCore PR #138 (STM32 lite builds included). */
export const FILTER_PATH_MAX_LONG = 16
/** `filter path first <1-3>`. */
export const FILTER_PATH_FIRST_MAX = 3
export const FILTER_RULE_MAX = 8
export const FILTER_WATCH_MAX = 4
export const FILTER_SENDER_LEN = 15
export const FILTER_TEXT_LEN = 23
/** Firmware of 31 December 2026 and later, except on STM32. In bytes. */
export const FILTER_SENDER_LEN_LONG = 48
export const FILTER_TEXT_LEN_LONG = 64
export const FILTER_ADVERT_MAX_HOURS = 720
export const FILTER_AGE_MAX_MINS = 10080
/** `filter echo <1-1440>`, companion only. */
export const FILTER_ECHO_MAX_MINS = 1440
export const FILTER_ALLOW_MAX = 8
export const FILTER_SNR_MIN = -30
export const FILTER_SNR_MAX = 20
export const FILTER_WHITELIST_MAX = 16
export const FILTER_ADVERT_SKEW_MAX = 10080
export const FILTER_FLOW_BURST_MAX = 255
export const FILTER_FLOW_SECS_MAX = 3600
export const FILTER_FLOW_ACL_MAX = 16
/** `filter whitelist limit <1-9999>`: group packets a day per unlisted channel. */
export const FILTER_WHITELIST_LIMIT_MAX = 9999
/** `filter key`: rules, and the prefix length in hex digits (whole bytes). */
export const FILTER_KEY_MAX = 16
export const FILTER_KEY_MIN_DIGITS = 8
export const FILTER_KEY_MAX_DIGITS = 16
/** `filter flow sweep <targets 1-8> <minutes 1-1440>` and `filter flow dead <requests 1-50> <minutes 1-1440>`. */
export const FILTER_SWEEP_TARGETS_MAX = 8
export const FILTER_DEAD_REQUESTS_MAX = 50
export const FILTER_GUARD_MINS_MAX = 1440
/** `filter air limit <1-100|auto>`, in percent of an hour. */
export const FILTER_AIR_LIMIT_MAX = 100
/** `filter forged`: hashes on the list, and how many hops from the start must be on it. */
export const FILTER_FORGED_MAX = 128
export const FILTER_FORGED_RUN_MIN = 2
export const FILTER_FORGED_RUN_MAX = 8
export const FILTER_FORGED_RUN_DEFAULT = 3
/** Hashes per `filter forged add`: 18 of 3 bytes still fit the firmware's 160-byte command buffer. */
const FORGED_PER_CMD = 18

/**
 * The made-up hops of the spam generator on the Dutch channels, from the firmware's
 * docs/packet_filter_reference.md (measured 2026-12-25). 6ED2 and 9DF4 are left out on
 * purpose: real 2-byte routes in Noord-Holland start with them.
 */
export const FORGED_HOPS_NL: readonly string[] = [
  '011E', '01C8', '0490', '055F', '0990', '0C1E', '1113', '133E', '238F', '2519', '3131', '38C9', '4747',
  '47DD', '54B7', '5531', '57BA', '5A1C', '64D4', '66C2', '6767', '6A61', '7167', '77A8', '79E9', '7D01',
  '7E57', '8364', '8888', '89E4', '8B47', '94F0', '9633', '985D', '9A31', 'A299', 'A303', 'AD3F', 'B133',
  'B464', 'B4F5', 'BF0C', 'CCE5', 'D2AF', 'D2DE', 'DED4', 'E280', 'F0CB', 'F1E4', 'F4CD', 'F6C1', 'FB74',
]

/** The per-flow limiter classes, in the firmware's order. */
export const FLOW_CLASSES = ['req', 'conv', 'group', 'anon'] as const
export type FlowClass = (typeof FLOW_CLASSES)[number]

/** One flow class's token bucket: `burst` packets back to back (0 = class off), refilled in `secs`. */
export interface FlowBucket {
  burst: number
  secs: number
}

/** `filter flow`: per-conversation token buckets, ahead of the per-type rate limits. */
export interface FlowSettings {
  enabled: boolean
  /** `filter flow direct on`: direct-routed packets also go through the flow check. */
  direct: boolean
  /** `filter flow acl <1-16>`: bucket and refill multiplier for ACL contacts. */
  acl: number
  classes: Record<FlowClass, FlowBucket>
  /** `filter flow sweep`: one key may log in to this many nodes per window (0 = off). */
  sweepTargets: number
  sweepMins: number
  /** `filter flow dead`: requests without a reply before a flow is held (0 = off). */
  deadRequests: number
  deadMins: number
}

/** `filter key add <hex> [secs]`: a public key prefix (8-16 upper-case hex digits); secs 0 = block. */
export interface KeyRule {
  prefix: string
  secs: number
}

export interface PerTypePrefs {
  hops: number
  rateLimit: number
  rateSecs: number
  /** Soft cutoff: below `rateLimit`, drops probabilistically from here up. 0 = off. */
  soft: number
  /**
   * The node's `filter rate` reply had no room for this type: the three rate values are
   * not what the node has. The hop limit is not affected.
   */
  rateUnread?: boolean
}

/** The lists a node sends in a reply of at most 160 bytes, or in pages. */
export const FILTER_LIST_KINDS = [
  'channels', 'whitelist', 'paths', 'watch', 'senders', 'texts', 'allows', 'keys', 'forged',
] as const
export type FilterListKind = (typeof FILTER_LIST_KINDS)[number]

/** A sender or text rule. secs 0 = block, 1-65535 = throttle; prob 1-100 = dosing. */
export interface FilterRule {
  pattern: string
  secs: number
  prob: number
}

export interface FilterSettings {
  enabled: boolean
  perType: PerTypePrefs[] // length 12, indexed by payload type
  channels: string[]
  /**
   * The entries of `channels` that match on the hash byte alone (`filter channel add
   * hash`), so they also block every other channel that shares it. The rest match by key.
   */
  hashOnly: string[]
  minHashBytes: number
  malformed: boolean
  dryrun: boolean
  advertHours: number
  ageMins: number
  /**
   * `filter echo`, companion only: minutes in which a channel message with a sender and
   * text that were already shown is hidden; 0 = off.
   */
  echoMins: number
  /** Blocked path prefixes, upper-case hex (2-8 digits). */
  paths: string[]
  senders: FilterRule[]
  texts: FilterRule[]
  /**
   * Extra channels the sender/text rules and age limit may read (Public is implicit):
   * `#name` channels, and private channels by the name they were added under (no `#`).
   */
  watch: string[]
  /**
   * Keys (32/64 hex) for private watch channels added in this session. The node never
   * shows a key again, so a private channel read from a node has no entry here; one
   * without a key can be removed but not added.
   */
  watchKeys: Record<string, string>
  /** Allow exceptions: senders that skip the sender/text rules, per channel ('' = any). */
  allows: FilterAllow[]
  /** Minimum SNR (dB, quarter-dB steps) for relaying a flood; null = off. */
  snrMin: number | null
  /** `filter loop`: drop floods whose 2-/3-byte path holds the same repeater twice. */
  loopCheck: boolean
  /** `filter whitelist on|off`: relay group text/data only on the listed channels. */
  whitelistEnabled: boolean
  /** Whitelisted channels: Public, `#name`s and hash bytes (upper-case hex, e.g. `5A`). */
  whitelist: string[]
  /** Entries of `whitelist` that match on the hash byte alone (hash bytes always do). */
  whitelistHashOnly: string[]
  /** `filter hops unscoped`: a second hop limit per type for un-scoped floods; null = off. */
  unscopedHops: (number | null)[]
  /** `filter multipart`: MULTIPART must also meet its carried type's hop limits. */
  multipart: boolean
  /** `filter advert time`: drop replayed or future-stamped adverts. */
  advertTime: boolean
  /** `filter advert time <minutes>`: how far ahead an advert may be stamped (1-10080). */
  advertSkewMins: number
  flow: FlowSettings
  /** `filter whitelist limit`: group packets a day an unlisted channel may send; 0 = off. */
  whitelistLimit: number
  /**
   * `filter whitelist limit hour`: UTC hour of the daily check. Null when read from a node
   * that does not show it (the limit is off, or its clock is not set).
   */
  whitelistLimitHour: number | null
  /** `filter path first <1-3>`: match the path prefixes against the first hops only; 0 = any hop. */
  pathFirst: number
  /** `filter key`: full public key rules for adverts and logins. */
  keyRules: KeyRule[]
  /** `filter air gate`: stop relaying channel traffic and adverts from a neighbour at the limit. */
  airGate: boolean
  /** `filter air limit <1-100|auto>`: percent of an hour; 0 = auto, the legal limit. */
  airLimit: number
  /** `filter forged`: made-up hops, upper-case hex of 2 or 3 bytes; the order means nothing. */
  forgedHops: string[]
  /** `filter forged run <2-8>`: how many hops from the start must all be listed. */
  forgedRun: number
  /**
   * Lists the node could not send whole: they hold only the entries that were read. No
   * command may come from them (see keepClippedLists). Absent when every list is whole.
   */
  clipped?: FilterListKind[]
}

/** `filter allow add <sender> [channel]`; channel '' means every channel the rules read. */
export interface FilterAllow {
  sender: string
  channel: string
}

/**
 * Which optional filter features the connected firmware answers. Older DMC builds
 * only know the v1.17 base (hops, rate, channel, hash, malformed). Pass undefined
 * where every feature is available (the CLI generator targets current firmware).
 */
export interface FilterFeatures {
  soft: boolean
  /** `filter channel add hash`. Without it that command blocks a channel named "hash". */
  channelHash: boolean
  dryrun: boolean
  advert: boolean
  age: boolean
  /** `filter echo`: hide a repeated channel message (DMC companion since MeshCore PR #227). */
  echo: boolean
  path: boolean
  rules: boolean
  /** Allow exceptions and private (keyed) watch channels. */
  allow: boolean
  /** `filter snr` minimum SNR. */
  snr: boolean
  /** `filter loop` loop check. */
  loop: boolean
  /** `filter whitelist` channel whitelist. */
  whitelist: boolean
  /** `filter hops unscoped`, `filter multipart` and `filter advert time` (they came together). */
  unscoped: boolean
  /** `filter flow` per-flow limits. */
  flow: boolean
  /** `filter watch`: extra channels for the sender/text rules (STM32 lite builds lack it). */
  watch: boolean
  /** `filter whitelist limit`: a daily limit for unlisted channels. */
  whitelistLimit: boolean
  /** `filter path first`: match the path list against the first hops only. */
  pathFirst: boolean
  /** A path list of 16 prefixes instead of 8 (since MeshCore PR #138). */
  longPathList: boolean
  /** `filter key`: full-key rules. */
  key: boolean
  /** `filter flow sweep` and `filter flow dead`. */
  guard: boolean
  /** `filter air`: airtime per neighbour, with an optional gate. */
  air: boolean
  /** `filter forged`: channel floods that start with made-up hops. */
  forged: boolean
  /**
   * A small-flash build (STM32, DMC_FILTER_LITE): it answers some commands with
   * `<name> not supported on this board`. Those features are false here.
   */
  lite: boolean
  /**
   * The companion receive filter (meshcomod, `Filter on: Hidden [...]`): it hides
   * messages from the app instead of dropping traffic, and has no hops, rate,
   * channel, hash or watch list (it reads every channel the companion holds).
   */
  companion: boolean
}

export const ALL_FILTER_FEATURES: FilterFeatures = {
  soft: true, channelHash: true, dryrun: true, advert: true, age: true, path: true, rules: true,
  allow: true, snr: true, loop: true, whitelist: true, unscoped: true, flow: true, watch: true,
  whitelistLimit: true, pathFirst: true, longPathList: true, key: true, guard: true, air: true, forged: true, lite: false, companion: false,
  echo: false, // companion only
}

/** What the companion receive filter supports (meshcomod companion-v1.18.0.1-pre2). */
export const COMPANION_FILTER_FEATURES: FilterFeatures = {
  soft: false, channelHash: false, dryrun: false, advert: false, age: true, path: true, rules: true,
  allow: false, snr: false, loop: false, whitelist: false, unscoped: false, flow: false, watch: false,
  whitelistLimit: false, pathFirst: false, longPathList: false, key: false, guard: false, air: false, forged: false, lite: false, companion: true,
  echo: true,
}

/** How many path prefixes the firmware holds. */
export function filterPathMax(features: FilterFeatures | null | undefined): number {
  return features?.longPathList && !features.companion ? FILTER_PATH_MAX_LONG : FILTER_PATH_MAX
}

const DEFAULT_HOPS = 8
const DEFAULT_RATE_LIMIT = 5
const DEFAULT_RATE_SECS = 60

/**
 * The longest rate window the firmware stores: its CLI numbers are 32-bit longs,
 * and a longer one is cut down to this. 0 is accepted too (it never limits).
 */
export const FILTER_RATE_SECS_MAX = 2147483647

export const DEFAULT_ADVERT_SKEW_MINS = 60

export function defaultFlowSettings(): FlowSettings {
  return {
    enabled: false,
    direct: false,
    acl: 4,
    classes: {
      req: { burst: 3, secs: 60 },
      conv: { burst: 6, secs: 20 },
      group: { burst: 10, secs: 12 },
      anon: { burst: 4, secs: 150 },
    },
    sweepTargets: 0,
    sweepMins: 60,
    deadRequests: 0,
    deadMins: 10,
  }
}

function cloneFlow(f: FlowSettings | undefined): FlowSettings {
  const d = defaultFlowSettings()
  if (!f) return d
  return {
    enabled: f.enabled ?? d.enabled,
    direct: f.direct ?? d.direct,
    acl: f.acl ?? d.acl,
    classes: Object.fromEntries(FLOW_CLASSES.map(k => [k, { ...(f.classes?.[k] ?? d.classes[k]) }])) as FlowSettings['classes'],
    sweepTargets: f.sweepTargets ?? d.sweepTargets,
    sweepMins: f.sweepMins ?? d.sweepMins,
    deadRequests: f.deadRequests ?? d.deadRequests,
    deadMins: f.deadMins ?? d.deadMins,
  }
}

function defaultPerType(): PerTypePrefs[] {
  const perType: PerTypePrefs[] = PAYLOAD_TYPES.map(() => ({
    hops: DEFAULT_HOPS,
    rateLimit: DEFAULT_RATE_LIMIT,
    rateSecs: DEFAULT_RATE_SECS,
    soft: 0,
  }))
  perType[5].hops = 32       // GRP_TXT
  perType[2].rateLimit = 20  // TXT_MSG
  perType[4].rateLimit = 10  // ADVERT
  perType[5].rateLimit = 20  // GRP_TXT
  return perType
}

export function defaultFilterSettings(): FilterSettings {
  return {
    enabled: false,
    perType: defaultPerType(),
    channels: [],
    hashOnly: [],
    minHashBytes: 1,
    malformed: false,
    dryrun: false,
    advertHours: 0,
    ageMins: 0,
    echoMins: 0,
    paths: [],
    senders: [],
    texts: [],
    watch: [],
    watchKeys: {},
    allows: [],
    snrMin: null,
    loopCheck: false,
    whitelistEnabled: false,
    whitelist: [],
    whitelistHashOnly: [],
    unscopedHops: PAYLOAD_TYPES.map(() => null),
    multipart: false,
    advertTime: false,
    advertSkewMins: DEFAULT_ADVERT_SKEW_MINS,
    flow: defaultFlowSettings(),
    whitelistLimit: 0,
    whitelistLimitHour: 0,
    pathFirst: 0,
    keyRules: [],
    airGate: false,
    airLimit: 0,
    forgedHops: [],
    forgedRun: FILTER_FORGED_RUN_DEFAULT,
  }
}

export function cloneFilterSettings(s: FilterSettings): FilterSettings {
  return {
    enabled: s.enabled,
    perType: s.perType.map(p => ({ ...p })),
    channels: [...s.channels],
    hashOnly: [...(s.hashOnly ?? [])], // absent in settings saved before it existed
    minHashBytes: s.minHashBytes,
    malformed: s.malformed,
    dryrun: s.dryrun,
    advertHours: s.advertHours,
    ageMins: s.ageMins,
    echoMins: s.echoMins ?? 0, // absent in settings saved before it existed
    paths: [...s.paths],
    senders: s.senders.map(r => ({ ...r })),
    texts: s.texts.map(r => ({ ...r })),
    watch: [...s.watch],
    watchKeys: { ...(s.watchKeys ?? {}) },
    allows: (s.allows ?? []).map(a => ({ ...a })),
    snrMin: s.snrMin ?? null,
    // absent in settings saved before the loop check and the whitelist existed
    loopCheck: s.loopCheck ?? false,
    whitelistEnabled: s.whitelistEnabled ?? false,
    whitelist: [...(s.whitelist ?? [])],
    whitelistHashOnly: [...(s.whitelistHashOnly ?? [])],
    unscopedHops: PAYLOAD_TYPES.map((_, i) => s.unscopedHops?.[i] ?? null),
    multipart: s.multipart ?? false,
    advertTime: s.advertTime ?? false,
    advertSkewMins: s.advertSkewMins ?? DEFAULT_ADVERT_SKEW_MINS,
    flow: cloneFlow(s.flow),
    // absent in settings saved before #137, #138 and #141
    whitelistLimit: s.whitelistLimit ?? 0,
    whitelistLimitHour: s.whitelistLimitHour === undefined ? 0 : s.whitelistLimitHour,
    pathFirst: s.pathFirst ?? 0,
    keyRules: (s.keyRules ?? []).map(r => ({ ...r })),
    // absent in settings saved before #169 and #163
    airGate: s.airGate ?? false,
    airLimit: s.airLimit ?? 0,
    forgedHops: [...(s.forgedHops ?? [])],
    forgedRun: s.forgedRun ?? FILTER_FORGED_RUN_DEFAULT,
    ...(s.clipped?.length ? { clipped: [...s.clipped] } : {}),
  }
}

/** The settings each list kind is made of. */
const LIST_FIELDS: Record<FilterListKind, (keyof FilterSettings)[]> = {
  channels: ['channels', 'hashOnly'],
  whitelist: ['whitelist', 'whitelistHashOnly'],
  paths: ['paths'],
  watch: ['watch', 'watchKeys'],
  senders: ['senders'],
  texts: ['texts'],
  allows: ['allows'],
  keys: ['keyRules'],
  forged: ['forgedHops'],
}

/** What keepClippedLists left as it was. */
export interface SkippedLists {
  lists: FilterListKind[]
  /** Payload types whose rate limit was not read. */
  rates: number[]
  /** Other settings that `next` wanted to change, but that decide what a skipped list does. */
  kept: (keyof FilterSettings)[]
}

/**
 * Lists that only make sense together: the firmware tests the allow exceptions before the
 * sender and text rules, and reads only the watched channels. A rule without its exceptions,
 * or on another channel, drops more than was meant.
 */
const RULE_LISTS: readonly FilterListKind[] = ['watch', 'senders', 'texts', 'allows']

/**
 * For every setting: could an import that changes it make a skipped list drop more? Then
 * the node keeps its own value. The types and a test require a decision for a new setting.
 * - `free`: no, it works the same whatever is on the lists.
 * - `start`: only switching it on can (or switching dry-run off), see startsOldLists.
 * - `rates`: decided per payload type, by `rateUnread`.
 * - `mark`: not a setting of the node.
 * - `rules`: yes, when one of RULE_LISTS was skipped.
 * - the name of a list: yes, when that list was skipped.
 */
export const SETTING_DEPENDS_ON: Record<
  keyof FilterSettings,
  'free' | 'start' | 'rates' | 'mark' | 'rules' | 'channels' | 'whitelist' | 'paths' | 'keys' | 'forged'
> = {
  enabled: 'start',
  dryrun: 'start',
  whitelistEnabled: 'start',
  whitelist: 'whitelist',
  whitelistHashOnly: 'whitelist',
  // How much a channel that is not on the whitelist may still send.
  whitelistLimit: 'whitelist',
  whitelistLimitHour: 'whitelist',
  // The gate lets channels on an active whitelist through.
  airGate: 'whitelist',
  airLimit: 'whitelist',
  channels: 'channels',
  hashOnly: 'channels',
  paths: 'paths',
  // How many hops of the path are compared with the prefixes.
  pathFirst: 'paths',
  forgedHops: 'forged',
  forgedRun: 'forged',
  keyRules: 'keys',
  // Counts on the watched channels, so only when the node watches any.
  ageMins: 'rules',
  watch: 'rules',
  watchKeys: 'rules',
  senders: 'rules',
  texts: 'rules',
  allows: 'rules',
  perType: 'rates',
  unscopedHops: 'free',
  multipart: 'free',
  minHashBytes: 'free',
  // Public only.
  malformed: 'free',
  advertHours: 'free',
  echoMins: 'free',
  advertTime: 'free',
  advertSkewMins: 'free',
  snrMin: 'free',
  loopCheck: 'free',
  flow: 'free',
  clipped: 'mark',
}

/**
 * `next` with every list that was cut short, in `base` (what the node has) or in `next`
 * itself, put back to what `base` holds: nobody knows the rest of such a list, so nothing
 * may be added to it or removed from it. `skipped` names what `next` wanted there; a list
 * `next` took over from the node unchanged is not in it.
 *
 * Skipping a list never makes it drop more than it did: the settings that decide what it
 * does keep their value too, see SETTING_DEPENDS_ON.
 *
 * Set `imported` when `next` comes from a file: a list the file has only in part is then
 * always skipped, since the same entries here say nothing about the ones that are missing.
 */
export function keepClippedLists(
  next: FilterSettings,
  base: FilterSettings,
  imported = false,
): { settings: FilterSettings; skipped: SkippedLists } {
  const settings = cloneFilterSettings(next)
  const from = cloneFilterSettings(base)
  const skipped: SkippedLists = { lists: [], rates: [], kept: [] }
  const same = (f: keyof FilterSettings) => JSON.stringify(settings[f]) === JSON.stringify(from[f])
  const keep = (f: keyof FilterSettings) => Object.assign(settings, { [f]: from[f] })
  delete settings.clipped
  if (from.clipped) settings.clipped = from.clipped
  for (const kind of FILTER_LIST_KINDS) {
    const inNext = next.clipped?.includes(kind) ?? false
    const inBase = base.clipped?.includes(kind) ?? false
    if (!inNext && !inBase) continue
    if (imported || !(inNext && inBase && LIST_FIELDS[kind].every(same))) skipped.lists.push(kind)
    LIST_FIELDS[kind].forEach(keep)
  }
  settings.perType.forEach((n, i) => {
    const b = from.perType[i]
    if (!n.rateUnread && !b.rateUnread) return
    const sameRate = n.rateLimit === b.rateLimit && n.rateSecs === b.rateSecs && n.soft === b.soft
    if (imported || !(n.rateUnread && b.rateUnread && sameRate)) skipped.rates.push(i)
    settings.perType[i] = { ...b, hops: n.hops }
  })
  if (skipped.lists.length === 0 && skipped.rates.length === 0) return { settings, skipped }

  const onList = (kind: FilterListKind) =>
    (from.clipped?.includes(kind) ?? false) || LIST_FIELDS[kind].some(f => Object.keys(from[f] as object).length > 0)
  const rulesSkipped = skipped.lists.some(k => RULE_LISTS.includes(k))
  for (const f of Object.keys(SETTING_DEPENDS_ON) as (keyof FilterSettings)[]) {
    const on = SETTING_DEPENDS_ON[f]
    const held = on === 'rules' ? rulesSkipped && (f !== 'ageMins' || onList('watch'))
      : f === 'whitelistEnabled' ? skipped.lists.includes('whitelist') && !from.whitelistEnabled
        : (skipped.lists as string[]).includes(on)
    if (!held || same(f)) continue
    keep(f)
    // An hour the node did not show is not a difference to report.
    if (f !== 'whitelistLimitHour' || from.whitelistLimitHour !== null) skipped.kept.push(f)
  }

  // With the filter off, or in a dry run, the old lists of the node drop nothing. An import
  // does not start them; a rate limit counts when it is unknown or not the firmware default.
  const live = (s: FilterSettings) => s.enabled && !s.dryrun
  const firmware = defaultPerType()
  const startsOldLists = skipped.lists.some(k => !RULE_LISTS.includes(k) && onList(k) && (k !== 'whitelist' || settings.whitelistEnabled))
    || (rulesSkipped && (onList('senders') || onList('texts')))
    || skipped.rates.some(i => {
      const b = from.perType[i]
      const d = firmware[i]
      return b.rateUnread || b.rateLimit !== d.rateLimit || b.rateSecs !== d.rateSecs || b.soft !== d.soft
    })
  if (live(settings) && !live(from) && startsOldLists) {
    const start = (['enabled', 'dryrun'] as const).filter(f => !same(f))
    start.forEach(keep)
    skipped.kept.unshift(...start)
  }
  return { settings, skipped }
}

/** A private watch channel: listed by its own name, not a `#name`. */
export function isPrivateWatch(name: string): boolean {
  return !name.startsWith('#')
}

/** 32 or 64 hex digits, as `filter watch add <name> <key>` takes it. */
export function isValidWatchKey(key: string): boolean {
  return /^(?:[0-9a-fA-F]{32}|[0-9a-fA-F]{64})$/.test(key)
}

/** A name for a private watch channel: no spaces or commas, not `#...`, not Public. */
export function isValidPrivateWatchName(name: string): boolean {
  return isValidChannelName(name) && !name.includes(',') && !name.startsWith('#') && name.toLowerCase() !== 'public'
}

/** Snap a minimum SNR to the radio's quarter-dB steps within -30..20; null if not a number. */
export function normalizeSnr(v: number): number | null {
  if (!Number.isFinite(v)) return null
  return Math.min(FILTER_SNR_MAX, Math.max(FILTER_SNR_MIN, Math.round(v * 4) / 4))
}

/** A whitelist hash byte: two hex digits, optionally `0x`-prefixed. */
const HASH_BYTE = /^(?:0[xX])?([0-9a-fA-F]{2})$/

/** True for a whitelist entry that is a bare hash byte (`5A` or `0x5a`). */
export function isWhitelistHashByte(name: string): boolean {
  return HASH_BYTE.test(name)
}

/**
 * The form `filter whitelist list` shows an entry in: a hash byte as two upper-case
 * hex digits (the firmware stores it that way, and `remove` needs that name), a
 * `#name` or Public unchanged. Null for anything the firmware refuses.
 */
export function normalizeWhitelistEntry(raw: string): string | null {
  const m = HASH_BYTE.exec(raw)
  if (m) return m[1].toUpperCase()
  return isValidBlockedChannel(raw) ? raw : null
}

/** The `<sender> [channel]` arguments of an allow exception. */
function allowArgs(a: FilterAllow): string {
  return a.channel ? `${a.sender} ${a.channel}` : a.sender
}

const allowKey = (a: FilterAllow) => `${a.sender}@${a.channel || 'any'}`

/** The `[secs] [prob]` tail of a rule, omitting trailing defaults. */
function ruleArgs(r: FilterRule): string {
  if (r.prob !== 100) return ` ${r.secs} ${r.prob}`
  if (r.secs !== 0) return ` ${r.secs}`
  return ''
}

/**
 * The rules to remove and then add to turn `base` into `next`. A changed rule is both,
 * because `add` refuses a pattern that is already there. The firmware evaluates the rules
 * in order and puts a new one in the first free slot, so the list is rebuilt whole when
 * only that gives the order of `next`.
 */
function ruleChanges(next: FilterRule[], base: FilterRule[]): { remove: FilterRule[]; add: FilterRule[] } {
  const has = (list: FilterRule[], r: FilterRule) =>
    list.some(x => x.pattern === r.pattern && x.secs === r.secs && x.prob === r.prob)
  const remove = base.filter(r => !has(next, r))
  const add = next.filter(r => !has(base, r))
  const slots: (FilterRule | null)[] = base.map(r => (remove.includes(r) ? null : r))
  for (const r of add) {
    const free = slots.indexOf(null)
    if (free < 0) slots.push(r)
    else slots[free] = r
  }
  const inOrder = slots.filter(r => r !== null).every((r, i) => r.pattern === next[i].pattern)
  return inOrder ? { remove, add } : { remove: base, add: next }
}

/**
 * Minimal ordered list of `filter ...` commands to turn `base` into `next`.
 * For the generator, pass base = defaultFilterSettings(); for the live block,
 * pass base = the snapshot read from the device plus its features, so nothing
 * the firmware does not understand is sent. Nothing is sent for a list that was cut
 * short (keepClippedLists). Enable/disable is emitted last so
 * the configuration is in place before the filter is switched on.
 */
export function buildFilterCommands(
  target: FilterSettings,
  base: FilterSettings,
  features: FilterFeatures = ALL_FILTER_FEATURES,
): string[] {
  const cmds: string[] = []
  const next = keepClippedLists(target, base).settings
  // hops, rate, channel, hash and watch only exist in the repeater packet filter.
  const repeater = !features.companion

  if (repeater && next.minHashBytes !== base.minHashBytes) {
    cmds.push(`filter hash ${next.minHashBytes}`)
  }
  if (next.malformed !== base.malformed) {
    cmds.push(`filter malformed ${next.malformed ? 'on' : 'off'}`)
  }
  for (let i = 0; repeater && i < PAYLOAD_TYPE_COUNT; i++) {
    if (next.perType[i].hops !== base.perType[i].hops) {
      cmds.push(`filter hops ${i} ${next.perType[i].hops}`)
    }
  }
  for (let i = 0; repeater && features.unscoped && i < PAYLOAD_TYPE_COUNT; i++) {
    const n = next.unscopedHops?.[i] ?? null
    if (n !== (base.unscopedHops?.[i] ?? null)) cmds.push(`filter hops unscoped ${i} ${n === null ? 'off' : n}`)
  }
  if (repeater && features.unscoped && (next.multipart ?? false) !== (base.multipart ?? false)) {
    cmds.push(`filter multipart ${next.multipart ? 'on' : 'off'}`)
  }
  for (let i = 0; repeater && i < PAYLOAD_TYPE_COUNT; i++) {
    const n = next.perType[i]
    const b = base.perType[i]
    const soft = features.soft ? n.soft : 0
    if (n.rateLimit !== b.rateLimit || n.rateSecs !== b.rateSecs || (features.soft && n.soft !== b.soft)) {
      // An omitted soft argument means "off", so only send it when set.
      cmds.push(`filter rate ${i} ${n.rateLimit} ${n.rateSecs}${soft > 0 ? ` ${soft}` : ''}`)
    }
  }
  // Adding a listed channel again switches its mode.
  const hashOnly = (s: FilterSettings, ch: string) => features.channelHash && (s.hashOnly ?? []).includes(ch)
  for (const ch of repeater ? next.channels : []) {
    const want = hashOnly(next, ch)
    if (!base.channels.includes(ch) || want !== hashOnly(base, ch)) {
      cmds.push(`filter channel add ${want ? 'hash ' : ''}${ch}`)
    }
  }
  for (const ch of repeater ? base.channels : []) {
    if (!next.channels.includes(ch)) cmds.push(`filter channel remove ${ch}`)
  }
  if (features.whitelist && repeater) {
    // A hash byte always matches on the byte alone, so it never takes `hash`.
    const wlHash = (s: FilterSettings, ch: string) =>
      !isWhitelistHashByte(ch) && (s.whitelistHashOnly ?? []).includes(ch)
    const nextWl = next.whitelist ?? []
    const baseWl = base.whitelist ?? []
    for (const ch of baseWl) {
      if (!nextWl.includes(ch)) cmds.push(`filter whitelist remove ${ch}`)
    }
    for (const ch of nextWl) {
      const want = wlHash(next, ch)
      if (!baseWl.includes(ch) || want !== wlHash(base, ch)) {
        cmds.push(`filter whitelist add ${want ? 'hash ' : ''}${ch}`)
      }
    }
    if (features.whitelistLimit) {
      // The check hour first, so a new limit starts counting towards the right hour.
      // A node that does not show its hour (limit off, or no clock) gets it with a new limit
      // or a new hour, not when both are as they were read.
      const limit = next.whitelistLimit ?? 0
      const hour = next.whitelistLimitHour ?? 0
      const baseHour = base.whitelistLimitHour === undefined ? 0 : base.whitelistLimitHour
      const untouched = next.whitelistLimitHour === null && limit === (base.whitelistLimit ?? 0)
      if (baseHour === null ? limit > 0 && !untouched : hour !== baseHour) cmds.push(`filter whitelist limit hour ${hour}`)
      if (limit !== (base.whitelistLimit ?? 0)) cmds.push(`filter whitelist limit ${limit > 0 ? limit : 'off'}`)
    }
    // After the entries, so the whitelist never comes on half-filled.
    if ((next.whitelistEnabled ?? false) !== (base.whitelistEnabled ?? false)) {
      cmds.push(`filter whitelist ${next.whitelistEnabled ? 'on' : 'off'}`)
    }
  }
  if (features.advert && next.advertHours !== base.advertHours) {
    cmds.push(`filter advert ${next.advertHours}`)
  }
  if (repeater && features.unscoped) {
    // The skew first, so the check never runs with the old one.
    const skew = next.advertSkewMins ?? DEFAULT_ADVERT_SKEW_MINS
    if (skew !== (base.advertSkewMins ?? DEFAULT_ADVERT_SKEW_MINS)) cmds.push(`filter advert time ${skew}`)
    if ((next.advertTime ?? false) !== (base.advertTime ?? false)) {
      cmds.push(`filter advert time ${next.advertTime ? 'on' : 'off'}`)
    }
  }
  if (features.path) {
    for (const p of base.paths) {
      if (!next.paths.includes(p)) cmds.push(`filter path remove ${p}`)
    }
    for (const p of next.paths) {
      if (!base.paths.includes(p)) cmds.push(`filter path add ${p}`)
    }
    if (repeater && features.pathFirst && (next.pathFirst ?? 0) !== (base.pathFirst ?? 0)) {
      cmds.push(`filter path first ${next.pathFirst > 0 ? next.pathFirst : 'off'}`)
    }
  }
  if (features.rules) {
    // Watch first, so the rules can read the channel the moment they exist.
    for (const w of repeater && features.watch ? base.watch : []) {
      if (!next.watch.includes(w)) cmds.push(`filter watch remove ${w}`)
    }
    for (const w of repeater && features.watch ? next.watch : []) {
      if (base.watch.includes(w)) continue
      if (!isPrivateWatch(w)) {
        cmds.push(`filter watch add ${w}`)
      } else {
        // A private channel needs its key; one without (e.g. from a backup) is skipped.
        const key = next.watchKeys?.[w]
        if (features.allow && key && isValidWatchKey(key)) cmds.push(`filter watch add ${w} ${key}`)
      }
    }
    for (const kind of ['sender', 'text'] as const) {
      const n = kind === 'sender' ? next.senders : next.texts
      const b = kind === 'sender' ? base.senders : base.texts
      const { remove, add } = ruleChanges(n, b)
      for (const r of remove) cmds.push(`filter ${kind} remove ${r.pattern}`)
      for (const r of add) cmds.push(`filter ${kind} add ${r.pattern}${ruleArgs(r)}`)
    }
  }
  if (features.allow && repeater) {
    const nextKeys = new Set((next.allows ?? []).map(allowKey))
    const baseKeys = new Set((base.allows ?? []).map(allowKey))
    for (const a of base.allows ?? []) {
      if (!nextKeys.has(allowKey(a))) cmds.push(`filter allow remove ${allowArgs(a)}`)
    }
    for (const a of next.allows ?? []) {
      if (!baseKeys.has(allowKey(a))) cmds.push(`filter allow add ${allowArgs(a)}`)
    }
  }
  if (features.snr && repeater && (next.snrMin ?? null) !== (base.snrMin ?? null)) {
    const v = next.snrMin === null ? null : normalizeSnr(next.snrMin)
    cmds.push(`filter snr ${v === null ? 'off' : v}`)
  }
  if (features.loop && repeater && (next.loopCheck ?? false) !== (base.loopCheck ?? false)) {
    cmds.push(`filter loop ${next.loopCheck ? 'on' : 'off'}`)
  }
  if (features.flow && repeater) {
    const n = cloneFlow(next.flow)
    const b = cloneFlow(base.flow)
    for (const k of FLOW_CLASSES) {
      if (n.classes[k].burst !== b.classes[k].burst || n.classes[k].secs !== b.classes[k].secs) {
        cmds.push(`filter flow ${k} ${n.classes[k].burst} ${n.classes[k].secs}`)
      }
    }
    if (n.direct !== b.direct) cmds.push(`filter flow direct ${n.direct ? 'on' : 'off'}`)
    if (n.acl !== b.acl) cmds.push(`filter flow acl ${n.acl}`)
    if (features.guard) {
      if (n.sweepTargets !== b.sweepTargets || (n.sweepTargets > 0 && n.sweepMins !== b.sweepMins)) {
        cmds.push(n.sweepTargets > 0 ? `filter flow sweep ${n.sweepTargets} ${n.sweepMins}` : 'filter flow sweep off')
      }
      if (n.deadRequests !== b.deadRequests || (n.deadRequests > 0 && n.deadMins !== b.deadMins)) {
        cmds.push(n.deadRequests > 0 ? `filter flow dead ${n.deadRequests} ${n.deadMins}` : 'filter flow dead off')
      }
    }
    // Last, so the buckets are set before the limiter comes on.
    if (n.enabled !== b.enabled) cmds.push(`filter flow ${n.enabled ? 'on' : 'off'}`)
  }
  if (features.forged && repeater) {
    const run = next.forgedRun ?? FILTER_FORGED_RUN_DEFAULT
    if (run !== (base.forgedRun ?? FILTER_FORGED_RUN_DEFAULT)) cmds.push(`filter forged run ${run}`)
    const nextHops = next.forgedHops ?? []
    const baseHops = base.forgedHops ?? []
    const batches = (verb: string, hops: string[]) => {
      for (let i = 0; i < hops.length; i += FORGED_PER_CMD) {
        cmds.push(`filter forged ${verb} ${hops.slice(i, i + FORGED_PER_CMD).join(',')}`)
      }
    }
    // Removals first, so the list never runs full.
    if (nextHops.length === 0 && baseHops.length > 0) cmds.push('filter forged clear')
    else batches('remove', baseHops.filter(h => !nextHops.includes(h)))
    batches('add', nextHops.filter(h => !baseHops.includes(h)))
  }
  if (features.key && repeater) {
    // Removals first, so the list never runs full; adding a listed prefix changes its secs.
    const nextKeys = next.keyRules ?? []
    const baseKeys = base.keyRules ?? []
    for (const r of baseKeys) {
      if (!nextKeys.some(k => k.prefix === r.prefix)) cmds.push(`filter key remove ${r.prefix}`)
    }
    for (const r of nextKeys) {
      const old = baseKeys.find(k => k.prefix === r.prefix)
      if (!old || old.secs !== r.secs) cmds.push(`filter key add ${r.prefix}${r.secs > 0 ? ` ${r.secs}` : ''}`)
    }
  }
  if (features.air && repeater) {
    // The limit first, so the gate never works with the old one.
    const limit = next.airLimit ?? 0
    if (limit !== (base.airLimit ?? 0)) cmds.push(`filter air limit ${limit > 0 ? limit : 'auto'}`)
    if ((next.airGate ?? false) !== (base.airGate ?? false)) cmds.push(`filter air gate ${next.airGate ? 'on' : 'off'}`)
  }
  if (features.age && next.ageMins !== base.ageMins) {
    cmds.push(`filter age ${next.ageMins > 0 ? next.ageMins : 'off'}`)
  }
  if (features.echo && (next.echoMins ?? 0) !== (base.echoMins ?? 0)) {
    cmds.push(`filter echo ${next.echoMins > 0 ? next.echoMins : 'off'}`)
  }
  if (features.dryrun && next.dryrun !== base.dryrun) {
    cmds.push(`filter dryrun ${next.dryrun ? 'on' : 'off'}`)
  }
  if (next.enabled !== base.enabled) {
    cmds.push(`filter ${next.enabled ? 'on' : 'off'}`)
  }
  return cmds
}

export function parseFilterEnabled(reply: string): boolean {
  const m = reply.match(/Filter:?\s+(on|off)\b/i)
  return m ? m[1].toLowerCase() === 'on' : false
}

export function parseFilterHops(reply: string): number[] {
  const out: number[] = []
  for (const line of reply.split('\n')) {
    const m = line.match(/^\s*(\d{1,2})\s*:\s*(\d+)\s*$/)
    if (m) out[parseInt(m[1], 10)] = parseInt(m[2], 10)
  }
  return out
}

/**
 * Parse `filter rate`. Current firmware prints `NN: limit,secs,soft` under a
 * `[TYPE: LIMIT,SECS,SOFT]` header; v1.17.1 printed `NN: limit,secs`. When the
 * header announces SOFT, two-value lines are ignored: the reply is capped at 160
 * bytes, so a truncated last line would otherwise parse as a wrong value. A reply that
 * ends in `..` misses the types that did not fit (isClipped).
 */
export function parseFilterRate(reply: string): { limit: number; secs: number; soft: number }[] {
  const out: { limit: number; secs: number; soft: number }[] = []
  const hasSoft = /LIMIT,SECS,SOFT/i.test(reply)
  const text = reply.trim()
  const lines = text.replace(/\.\.$/, '').split('\n')
  if (isClipped(text) && isFull(text)) lines.pop()
  for (const line of lines) {
    const m = line.match(/^\s*(\d{1,2})\s*:\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+)\s*)?$/)
    if (!m || (hasSoft && m[4] === undefined)) continue
    out[parseInt(m[1], 10)] = {
      limit: parseInt(m[2], 10),
      secs: parseInt(m[3], 10),
      soft: m[4] === undefined ? 0 : parseInt(m[4], 10),
    }
  }
  return out
}

/** The longest reply the firmware sends, in bytes: a 160-byte buffer with its terminator. */
const FILTER_REPLY_MAX = 159

/** True when a text ends in the marker of a reply that was cut short. */
const isClipped = (text: string) => text.endsWith('..')

/** True for a reply as long as they get: the `..` may have replaced the end of the last entry. */
const isFull = (text: string) => new TextEncoder().encode(text).length >= FILTER_REPLY_MAX

/**
 * How a list prints its entries, which decides what a `..` at the end means:
 * - `names`: `#nl (23)`, `#bot (23 hash)`. A whole list ends in `)`.
 * - `allows`: `Bob@#nl`. A whole list can end in a channel name with dots, so only a `..`
 *   after a comma, or at the end of a full reply, counts.
 * - `plain`: hex only.
 *
 * Sender and text rules can have a comma in their pattern: see readRules.
 */
type ListFormat = 'names' | 'allows' | 'plain'

/**
 * Split a comma-separated list reply (`None` = empty). Entries that do not fit the
 * reply are left out by the firmware, which then ends it with `..`; an entry that may be
 * damaged by that is dropped. Firmware before v1.18 cuts a reply without a mark.
 */
function readList(reply: string, format: ListFormat): { items: string[]; clipped: boolean } {
  const body = reply.replace(/^>\s*/, '').trim()
  if (!body || /^none$/i.test(body)) return { items: [], clipped: false }
  let clipped = isClipped(body)
  let damaged = isFull(body)
  if (format === 'names') {
    // `#nl (23).` / `#nl (2..` / `#nl (23 has..`: the marker replaced one or two characters.
    damaged = /\((?:[0-9a-f]{1,2}|[0-9a-f]{2} (?:hash?|key?))\.\.$/i.test(body)
    clipped = damaged || body.endsWith(')..')
  } else if (format === 'allows') {
    clipped = body.endsWith(',..') || (clipped && damaged)
  }
  const parts = (clipped ? body.slice(0, -2) : body).split(',')
  const items = (format === 'names' ? joinNames(parts) : parts).map(s => s.trim())
  if (clipped && damaged) items.pop()
  return { items: items.filter(Boolean), clipped }
}

/** What ends an entry of a `names` list: ` (23)`, ` (23 hash)` or ` (5F key)`, maybe with a count. */
const NAME_END = /\S\s+\([0-9a-f]{1,2}(?: hash| key)?\)(?:\s*:\s*\d+.*)?\s*$/i

/**
 * Put channel names that hold a comma back together: `#a,b (5F)` is one entry. A name holds
 * no space, so only a comma behind a suffix ends an entry. A list without any suffix is
 * left as it was split.
 */
function joinNames(parts: string[]): string[] {
  if (!parts.some(p => NAME_END.test(p))) return parts
  const items: string[] = []
  let open = false
  for (const part of parts) {
    if (open) items[items.length - 1] += `,${part}`
    else items.push(part)
    open = !NAME_END.test(items[items.length - 1])
  }
  return items
}

/**
 * Read a rule list from left to right: `x{2,4} block,Bob throttle 60s 50%`. A pattern can
 * hold a comma but never a space, so there is one way to read it. What does not fit that
 * grammar leaves the list `clipped`, like a list that was cut short. The firmware adds the
 * comma and the percentage on their own, so the last rule before a `..` only counts with a
 * comma behind it: without one its percentage may be missing.
 */
function readRules(reply: string): { rules: FilterRule[]; clipped: boolean } {
  const body = reply.trim().replace(/^>\s+/, '')
  if (!body || /^none$/i.test(body)) return { rules: [], clipped: false }
  const cut = isClipped(body)
  const text = cut ? body.slice(0, -2) : body
  const rules: FilterRule[] = []
  const entry = /\s*(\S+)\s+(?:throttle\s+(\d+)s|block)(?:\s+(\d+)%)?(,|$)/iy
  let comma = true
  while (comma) {
    const m = entry.exec(text)
    if (!m) return { rules, clipped: true }
    comma = m[4] === ','
    if (cut && !comma) break
    rules.push({
      pattern: m[1],
      secs: m[2] === undefined ? 0 : parseInt(m[2], 10),
      prob: m[3] === undefined ? 100 : parseInt(m[3], 10),
    })
  }
  return { rules, clipped: cut }
}

/**
 * Read an allow list: `Alice@any,Bot*@#nl`. A sender can hold a comma, and then the text
 * does not tell where its entry starts: the list stops there and counts as `clipped`.
 * The channel is after the last `@`; `any` (every channel) becomes ''.
 */
function readAllows(reply: string): { allows: FilterAllow[]; clipped: boolean } {
  const { items, clipped } = readList(reply, 'allows')
  const allows: FilterAllow[] = []
  for (const item of items) {
    const s = item.replace(/\s*:\s*\d+.*$/, '')
    const at = s.lastIndexOf('@')
    if (at <= 0) return { allows, clipped: true }
    const channel = s.slice(at + 1)
    allows.push({ sender: s.slice(0, at), channel: channel.toLowerCase() === 'any' ? '' : channel })
  }
  return { allows, clipped }
}

/** The name of an entry, without its `(hex)` / `(hex hash)` / `(hex key)` / `: count` suffix. */
function entryName(item: string): string {
  return item.replace(/\s*:\s*\d+.*$/, '').replace(/\s*\([0-9a-fA-F]{1,2}(?: hash| key)?\)$/, '').trim()
}

/** The names in a list reply. */
function parseNameList(reply: string): string[] {
  return readList(reply, 'names').items.map(entryName).filter(Boolean)
}

export function parseFilterChannels(reply: string): string[] {
  return parseNameList(reply)
}

/** The channels `filter channel list` marks as hash only: `#nl (23),#bot (23 hash)`. */
export function parseFilterHashOnly(reply: string): string[] {
  return readList(reply, 'names').items.filter(s => /\([0-9a-fA-F]{1,2} hash\)$/.test(s)).map(entryName)
}

export function parseFilterHash(reply: string): number | null {
  const m = reply.match(/minimal\s+(\d+)\s+bytes/i)
  return m ? parseInt(m[1], 10) : null
}

export function parseFilterMalformed(reply: string): boolean {
  const m = reply.match(/scan\s+(on|off)\b/i)
  return m ? m[1].toLowerCase() === 'on' : false
}

/** `> Filter: dry-run on|off`; null when the firmware does not know dry-run. */
export function parseFilterDryrun(reply: string): boolean | null {
  const m = reply.match(/dry-run\s+(on|off)\b/i)
  return m ? m[1].toLowerCase() === 'on' : null
}

/** `> Filter: advert origin window 48h (cache 87/2048)`; null when unsupported. */
export function parseFilterAdvert(reply: string): number | null {
  const m = reply.match(/advert origin window\s+(\d+)h/i)
  return m ? parseInt(m[1], 10) : null
}

export interface AdvertCache {
  used: number
  /** Origins per window the cache is sized for (256 on early builds, 2048 now). */
  capacity: number
}

/** The `(cache N/M)` part of `filter advert`; null when absent. */
export function parseFilterAdvertCache(reply: string): AdvertCache | null {
  const m = reply.match(/cache\s+(\d+)\s*\/\s*(\d+)/i)
  return m ? { used: parseInt(m[1], 10), capacity: parseInt(m[2], 10) } : null
}

/**
 * `filter snr`: `> Filter: min SNR off` (null) or `> Min SNR: -7.5dB, dropped 204`.
 * Returns undefined when the firmware has no minimum SNR.
 */
export function parseFilterSnr(reply: string): number | null | undefined {
  if (/min SNR off/i.test(reply)) return null
  const m = reply.match(/Min SNR:\s*(-?\d+(?:\.\d+)?)\s*dB/i)
  return m ? parseFloat(m[1]) : undefined
}

/**
 * `filter loop`: `> Filter: loop check on|off`. Null when the firmware has no loop
 * check (it answers with the `filter` help line instead).
 */
export function parseFilterLoop(reply: string): boolean | null {
  const m = reply.match(/loop check\s+(on|off)\b/i)
  return m ? m[1].toLowerCase() === 'on' : null
}

/**
 * `filter hops unscoped`: `> Unscoped max hops: 00:2,07:1` or `> Filter: no unscoped
 * hop limits`. Null when the firmware has none. A list cut off at the 160-byte reply
 * ends in `..`; the entries before it still count.
 */
export function parseFilterUnscoped(reply: string): (number | null)[] | null {
  const out: (number | null)[] = PAYLOAD_TYPES.map(() => null)
  if (/no unscoped hop limits/i.test(reply)) return out
  const m = reply.match(/Unscoped max hops:\s*(.*)$/im)
  if (!m) return null
  for (const item of m[1].split(',')) {
    const e = item.trim().match(/^(\d{1,2}):(\d{1,2})$/)
    if (!e) continue
    const i = parseInt(e[1], 10)
    if (i < PAYLOAD_TYPE_COUNT) out[i] = parseInt(e[2], 10)
  }
  return out
}

/** `filter multipart`: `> Filter: multipart check on|off`; null when unsupported. */
export function parseFilterMultipart(reply: string): boolean | null {
  const m = reply.match(/multipart check\s+(on|off)\b/i)
  return m ? m[1].toLowerCase() === 'on' : null
}

/** `filter advert time`: `> Filter: advert time on, skew 30m (cache 87/256)`; null when unsupported. */
export function parseFilterAdvertTime(reply: string): { enabled: boolean; skewMins: number } | null {
  const m = reply.match(/advert time\s+(on|off),\s*skew\s+(\d+)m/i)
  return m ? { enabled: m[1].toLowerCase() === 'on', skewMins: parseInt(m[2], 10) } : null
}

/**
 * `filter flow`: `> Filter: flow on, direct off, acl x4, req 3/60s, conv 6/20s, group off,
 * anon 4/150s`. A class shown as `off` has burst 0 (its period is not shown, so the
 * default stays). Null when unsupported.
 */
export function parseFilterFlow(reply: string): FlowSettings | null {
  const m = reply.match(/Filter:\s*flow\s+(on|off),\s*direct\s+(on|off),\s*acl\s+x(\d+)/i)
  if (!m) return null
  const f = defaultFlowSettings()
  f.enabled = m[1].toLowerCase() === 'on'
  f.direct = m[2].toLowerCase() === 'on'
  f.acl = parseInt(m[3], 10)
  for (const k of FLOW_CLASSES) {
    const c = reply.match(new RegExp(`\\b${k}\\s+(?:(\\d+)/(\\d+)s|(off))`, 'i'))
    if (!c) continue
    if (c[3]) f.classes[k].burst = 0
    else f.classes[k] = { burst: parseInt(c[1], 10), secs: parseInt(c[2], 10) }
  }
  // `, sweep 4/60m, dead off` (MeshCore PR #142); a period shown as `off` keeps the default.
  const sweep = reply.match(/\bsweep\s+(?:(\d+)\/(\d+)m|off)/i)
  if (sweep?.[1]) { f.sweepTargets = parseInt(sweep[1], 10); f.sweepMins = parseInt(sweep[2], 10) }
  const dead = reply.match(/\bdead\s+(?:(\d+)\/(\d+)m|off)/i)
  if (dead?.[1]) { f.deadRequests = parseInt(dead[1], 10); f.deadMins = parseInt(dead[2], 10) }
  return f
}

/** True when `filter flow` shows the login sweep and dead-target checks (MeshCore PR #142). */
export function hasFlowGuard(reply: string): boolean {
  return /\bsweep\s+(?:\d+\/\d+m|off)/i.test(reply) && /\bdead\s+(?:\d+\/\d+m|off)/i.test(reply)
}

/**
 * True for the reply a small-flash build (DMC_FILTER_LITE) gives to a command or stats
 * topic it left out: `> Filter: whitelist not supported on this board`.
 */
export function isAbsentReply(reply: string): boolean {
  return /not supported on this board/i.test(reply)
}

/** The command or topic names a set of replies says this board left out, in order. */
export function absentNames(replies: Iterable<string | undefined>): string[] {
  const out: string[] = []
  for (const r of replies) {
    const m = (r ?? '').match(/Filter:\s*(.+?)\s+not supported on this board/i)
    if (m && !out.includes(m[1])) out.push(m[1])
  }
  return out
}

/**
 * `filter whitelist limit`: `> Filter: whitelist limit off` or `> Filter: whitelist limit
 * 20/day, check 04 UTC in 5h12m, blocked 2` (`check by uptime` without a clock, so no
 * hour). Null when the firmware has no daily limit (it answers with the whitelist help).
 */
export function parseFilterWhitelistLimit(reply: string): { limit: number; hour: number | null } | null {
  if (/whitelist limit off\b/i.test(reply)) return { limit: 0, hour: null }
  const m = reply.match(/whitelist limit (\d+)\/day,\s*check (?:(\d{1,2}) UTC|by uptime)/i)
  return m ? { limit: parseInt(m[1], 10), hour: m[2] === undefined ? null : parseInt(m[2], 10) } : null
}

/** `filter path first`: `> Filter: path match any hop` (0) or `... first 2 hops`; null when unsupported. */
export function parseFilterPathFirst(reply: string): number | null {
  if (/path match any hop/i.test(reply)) return 0
  const m = reply.match(/path match first (\d) hops?/i)
  return m ? parseInt(m[1], 10) : null
}

/** A `filter key` prefix: 8-16 hex digits, whole bytes. */
export function isValidKeyPrefix(p: string): boolean {
  return /^(?:[0-9a-fA-F]{2}){4,8}$/.test(p)
}

/**
 * `filter key list [from]`: `A1B2C3D4 block, 1122334455667788 600s, more: 7` or `None`.
 * A `more: <n>` item (the rest did not fit) is skipped; `filterKeyListMore` reads it.
 * Null when unsupported.
 */
export function parseFilterKeys(reply: string): KeyRule[] | null {
  if (!isListReply(reply)) return null
  const out: KeyRule[] = []
  for (const item of readList(reply, 'plain').items) {
    const m = item.match(/^([0-9a-fA-F]{8,16})\s+(?:block|(\d+)s)(?:\s*:\s*\d+)?$/i)
    if (m && isValidKeyPrefix(m[1])) out.push({ prefix: m[1].toUpperCase(), secs: m[2] === undefined ? 0 : parseInt(m[2], 10) })
  }
  return out
}

/** The rule a paged `filter key list` goes on from, or null when it ended. */
export function filterKeyListMore(reply: string): number | null {
  const m = reply.match(/more:\s*(\d+)/i)
  return m ? parseInt(m[1], 10) : null
}

/** A made-up hop hash: 2 or 3 bytes of hex. */
export function isValidForgedHop(h: string): boolean {
  return /^(?:[0-9a-fA-F]{2}){2,3}$/.test(h)
}

/** Hashes as people paste them, split on commas and white space; `bad` holds what is not one. */
export function splitForgedHops(text: string): { hops: string[]; bad: string[] } {
  const words = text.split(/[\s,]+/).filter(Boolean)
  return {
    hops: [...new Set(words.filter(isValidForgedHop).map(h => h.toUpperCase()))],
    bad: words.filter(h => !isValidForgedHop(h)),
  }
}

/**
 * One page of `filter forged list [from]`: `011E,01C8,more: 30` or `None`. The `more: <n>`
 * item is skipped; `filterKeyListMore` reads it. Null for anything else.
 */
export function parseFilterForged(reply: string): string[] | null {
  const body = reply.replace(/^\s*>\s*/, '').trim()
  if (/^none$/i.test(body)) return []
  const items = body.split(',').map(i => i.trim()).filter(i => !/^more:\s*\d+$/i.test(i))
  return items.length > 0 && items.every(isValidForgedHop) ? items.map(h => h.toUpperCase()) : null
}

/** `filter forged run`: `> Filter: forged run 3`; null when unsupported. */
export function parseFilterForgedRun(reply: string): number | null {
  const m = reply.match(/Filter:\s*forged run (\d+)/i)
  return m ? parseInt(m[1], 10) : null
}

/** `filter air limit`: `> Filter: air limit auto (10%)` (0) or `... air limit 25%`; null when unsupported. */
export function parseFilterAirLimit(reply: string): number | null {
  if (/Filter:\s*air limit auto\b/i.test(reply)) return 0
  const m = reply.match(/Filter:\s*air limit (\d+)%/i)
  return m ? parseInt(m[1], 10) : null
}

/** One neighbour of `filter air`: the first 2 bytes of its hash and its share of the past hour. */
export interface AirNeighbour {
  id: string
  percent: number
  over: boolean
}

/** What `filter air` shows: the gate, the limit in force (null = none) and the busiest neighbours. */
export interface AirMeter {
  gate: boolean
  limit: string | null
  neighbours: AirNeighbour[]
}

/**
 * `filter air`: `> Air: limit 10%, gate off`, then `A1B2 11.4% over, C3D4 4.1%` or
 * `no neighbours heard`. Null when unsupported.
 */
export function parseFilterAir(reply: string): AirMeter | null {
  const head = reply.match(/Air:\s*limit (none|[\d.]+%),\s*gate (on|off)\b/i)
  if (!head) return null
  const rest = reply.slice(head.index! + head[0].length)
  const neighbours = [...rest.matchAll(/\b([0-9A-F]{4}) (\d+\.\d)%( over)?/gi)]
    .map(m => ({ id: m[1].toUpperCase(), percent: parseFloat(m[2]), over: m[3] !== undefined }))
  return { gate: head[2].toLowerCase() === 'on', limit: head[1].toLowerCase() === 'none' ? null : head[1], neighbours }
}

/** The words of every `[a|b|c]` list on the reply's lines that start with `head` (`> ` optional). */
export function bracketWords(reply: string, head: string): string[] {
  const out: string[] = []
  for (const line of reply.split(/\r?\n/)) {
    const t = line.trim().replace(/^>\s*/, '')
    if (!t.toLowerCase().startsWith(head.toLowerCase())) continue
    const rest = t.slice(head.length).trim()
    if (!rest.startsWith('[')) continue
    // A reply cut off at 160 bytes may lack the closing bracket; its last word may be cut too.
    const body = rest.slice(1).split(']')[0]
    for (const w of body.split('|')) {
      const word = w.trim().toLowerCase()
      if (/^[a-z][a-z0-9-]*$/.test(word)) out.push(word)
    }
  }
  return out
}

/** The capabilities a set of listed rule and topic names shows. */
function topicsFrom(names: Iterable<string>): { unscoped: boolean; flow: boolean } {
  const words = new Set(names)
  return { unscoped: words.has('unscoped') || words.has('multipart'), flow: words.has('flow') }
}

/**
 * The newer topics a flat `filter stats` list names (firmware before MeshCore PR #135:
 * `> filter stats [ hops | ... | whitelist | unscoped | multipart ]`). Only firmware
 * that lists them is asked for them: before `filter advert time` existed, some builds
 * read `filter advert time` as `filter advert 0` and switched the advert window off.
 */
export function filterTopics(reply: string): { unscoped: boolean; flow: boolean } {
  return topicsFrom(bracketWords(reply, 'filter stats'))
}

/**
 * True when the firmware groups its help (MeshCore PR #135): bare `filter stats` ends in
 * `> topics: filter help [limits|...]`, or `filter help` lists `> filter help [...]`.
 */
export function isGroupedFilterHelp(reply: string): boolean {
  return /topics:\s*filter help\s*\[/i.test(reply) || /^\s*>?\s*filter help\s*\[/im.test(reply)
}

/** The help groups a grouped `filter help` (or `filter stats`) reply names, in its order. */
export function filterHelpGroups(reply: string): string[] {
  const fromHelp = bracketWords(reply, 'filter help')
  const fromStats = bracketWords(reply, 'topics: filter help')
  return [...new Set([...fromHelp, ...fromStats])].slice(0, 16)
}

/**
 * Every rule command and stats topic the firmware lists. Old firmware lists the topics
 * flat under `filter stats`. Grouped firmware (#135) names its groups under `filter help`
 * and lists, per `filter help <group>`, the rule commands (`> filter [...]`) and the stats
 * topics (`> filter stats [...]`); the groups are read from the reply, not assumed.
 */
export async function readFilterNames(send: (cmd: string) => Promise<string>): Promise<Set<string>> {
  const stats = await send('filter stats')
  const names = new Set<string>()
  let help = ''
  if (!isGroupedFilterHelp(stats)) {
    const flat = bracketWords(stats, 'filter stats')
    // A flat list names topics beyond `top` and `air`; anything else may be grouped.
    // Its `air` is the airtime the filter saved, not the `filter air` rule (#169).
    if (flat.some(w => w !== 'top' && w !== 'air')) return new Set(flat.filter(w => w !== 'air'))
    help = await send('filter help')
    if (!isGroupedFilterHelp(help)) return new Set(flat.filter(w => w !== 'air'))
  } else {
    help = await send('filter help')
  }
  for (const w of bracketWords(help, 'filter')) names.add(w)
  for (const g of filterHelpGroups(help + '\n' + stats)) {
    const reply = await send(`filter help ${g}`)
    for (const w of bracketWords(reply, 'filter')) names.add(w)
    for (const w of bracketWords(reply, 'filter stats')) names.add(w)
  }
  return names
}

/**
 * Whether the whitelist is switched on, from `filter stats whitelist`:
 * `> Filter: whitelist off` or `> Whitelist: on, 3 channels, dropped 2210`.
 * Null when the firmware has no whitelist (it answers with the stats help line).
 */
export function parseFilterWhitelistEnabled(reply: string): boolean | null {
  if (/Filter:\s*whitelist off/i.test(reply)) return false
  if (/Whitelist:\s*on\b/i.test(reply)) return true
  return null
}

/**
 * `filter whitelist list`: `Public (11),#regio-noord (5F),5A (5A hash)` or `None`;
 * null when unsupported.
 */
export function parseFilterWhitelist(reply: string): { channels: string[]; hashOnly: string[] } | null {
  if (!isListReply(reply)) return null
  return { channels: parseNameList(reply), hashOnly: parseFilterHashOnly(reply) }
}

/**
 * `filter allow list`: `PA1XYZ@Public,Bot*@any` or `None`; null when unsupported.
 */
export function parseFilterAllows(reply: string): FilterAllow[] | null {
  return isListReply(reply) ? readAllows(reply).allows : null
}

/**
 * `filter age`: `> Message age: max 60m, dropped 0[ (clock not set, inactive)]`,
 * or `> Filter: message age limit off`. Returns minutes (0 = off), null when unsupported.
 */
export function parseFilterAge(reply: string): number | null {
  if (/message age limit off/i.test(reply)) return 0
  const m = reply.match(/Message age:\s*max\s+(\d+)m/i)
  return m ? parseInt(m[1], 10) : null
}

/** `filter echo`: `> Echo: max 60m, hidden 12`, or `> Filter: echo off`. Minutes (0 = off), null when unsupported. */
export function parseFilterEcho(reply: string): number | null {
  if (/^(?:>\s*)?Filter: echo off/i.test(reply)) return 0
  const m = reply.match(/^(?:>\s*)?Echo:\s*max\s+(\d+)m/i)
  return m ? parseInt(m[1], 10) : null
}

/**
 * The replies without a list: an error, or the usage line of a command. Matched from the
 * start and with the words that follow, because a list can hold the same words: `#unknown`,
 * or a rule for the sender `Error:` or the text `filter`.
 */
const NO_LIST_REPLY = new RegExp('^(?:>\\s*)?(?:' + [
  'Filter:\\s+(?:command error|syntax error|error\\s|.+ not supported on this board)',
  '(?:Error:\\s+)?unknown (?:command|config)\\b',
  'Error:\\s+unsupported',
  'Failed$',
  'filter\\s+(?!block\\b|throttle\\b)',
].join('|') + ')', 'i')

/** True if a list reply came from firmware that knows the subcommand. */
function isListReply(reply: string): boolean {
  const body = reply.trim()
  return body.length > 0 && !NO_LIST_REPLY.test(body)
}

/** `filter path list`: `A1B2,C3` or `None`; null when unsupported. */
export function parseFilterPaths(reply: string): string[] | null {
  if (!isListReply(reply)) return null
  return readList(reply, 'plain').items.map(p => p.toUpperCase()).filter(p => /^(?:[0-9A-F]{2}){1,4}$/.test(p))
}

/** `filter sender list` / `filter text list`: `Bob throttle 60s,Bot* block 50%` or `None`. */
export function parseFilterRules(reply: string): FilterRule[] | null {
  return isListReply(reply) ? readRules(reply).rules : null
}

/** `filter watch list`: `Public (11),#bots (a3),ops (5f key)`; Public is implicit and dropped. */
export function parseFilterWatch(reply: string): string[] | null {
  if (!isListReply(reply)) return null
  return parseNameList(reply).filter(n => n !== 'Public')
}

export interface FilterReplies {
  status: string
  hops: string
  rate: string
  channels: string
  /** Reply to a bare `filter channel`: the usage line, which names `add [hash]` if supported. */
  channelUsage?: string
  hash: string
  malformed: string
  dryrun?: string
  advert?: string
  age?: string
  echo?: string
  paths?: string
  senders?: string
  texts?: string
  watch?: string
  allows?: string
  snr?: string
  loop?: string
  /** `filter whitelist list`. */
  whitelist?: string
  /** `filter stats whitelist`, which tells whether the whitelist is on. */
  whitelistStats?: string
  unscoped?: string
  multipart?: string
  advertTime?: string
  flow?: string
  /** `filter whitelist limit`. */
  whitelistLimit?: string
  /** `filter path first`. */
  pathFirst?: string
  /** Every page of `filter key list`, joined with `, `. */
  keys?: string
  /** `filter air`: the gate and the meter. */
  air?: string
  /** `filter air limit`. */
  airLimit?: string
  /** Every page of `filter forged list`. */
  forged?: string[]
  /** `filter forged run`. */
  forgedRun?: string
}

/** The whole made-up hops list from its pages; null when unsupported or a page is missing. */
function forgedFromPages(pages: string[] | undefined): string[] | null {
  if (!pages || pages.length === 0) return null
  const parsed = pages.map(parseFilterForged)
  if (parsed.some(p => p === null)) return null
  return [...new Set((parsed as string[][]).flat())]
}

/** The lists that the replies do not hold whole, or that could not be read to the end. */
function clippedLists(replies: FilterReplies): FilterListKind[] {
  const list = (reply: string | undefined) => (reply !== undefined && isListReply(reply) ? reply : '')
  const cut = (reply: string | undefined, format: ListFormat) => readList(list(reply), format).clipped
  // A paged list is whole when its last page does not point to a next one.
  const more = (reply: string | undefined) => /more:\s*\d+\s*$/i.test(reply ?? '')
  const clipped: Record<FilterListKind, boolean> = {
    channels: cut(replies.channels, 'names'),
    whitelist: cut(replies.whitelist, 'names'),
    paths: cut(replies.paths, 'plain'),
    watch: cut(replies.watch, 'names'),
    senders: readRules(list(replies.senders)).clipped,
    texts: readRules(list(replies.texts)).clipped,
    allows: readAllows(list(replies.allows)).clipped,
    keys: more(replies.keys),
    forged: more(replies.forged?.[replies.forged.length - 1]),
  }
  return FILTER_LIST_KINDS.filter(k => clipped[k])
}

/** Build a full FilterSettings from raw device replies, overlaying onto defaults. */
export function assembleFilterSettings(replies: FilterReplies): FilterSettings {
  const s = defaultFilterSettings()
  s.enabled = parseFilterEnabled(replies.status)
  const hops = parseFilterHops(replies.hops)
  const rate = parseFilterRate(replies.rate)
  for (let i = 0; i < PAYLOAD_TYPE_COUNT; i++) {
    if (typeof hops[i] === 'number') s.perType[i].hops = hops[i]
    if (rate[i]) {
      s.perType[i].rateLimit = rate[i].limit
      s.perType[i].rateSecs = rate[i].secs
      s.perType[i].soft = rate[i].soft
    } else if (isClipped(replies.rate.trim())) {
      s.perType[i].rateUnread = true
    }
  }
  if (isListReply(replies.channels)) {
    s.channels = parseFilterChannels(replies.channels)
    s.hashOnly = parseFilterHashOnly(replies.channels)
  }
  const hash = parseFilterHash(replies.hash)
  if (hash !== null) s.minHashBytes = hash
  s.malformed = parseFilterMalformed(replies.malformed)
  s.dryrun = parseFilterDryrun(replies.dryrun ?? '') ?? false
  s.advertHours = parseFilterAdvert(replies.advert ?? '') ?? 0
  s.ageMins = parseFilterAge(replies.age ?? '') ?? 0
  s.echoMins = parseFilterEcho(replies.echo ?? '') ?? 0
  s.paths = parseFilterPaths(replies.paths ?? '') ?? []
  s.senders = parseFilterRules(replies.senders ?? '') ?? []
  s.texts = parseFilterRules(replies.texts ?? '') ?? []
  s.watch = parseFilterWatch(replies.watch ?? '') ?? []
  s.allows = parseFilterAllows(replies.allows ?? '') ?? []
  s.snrMin = parseFilterSnr(replies.snr ?? '') ?? null
  s.loopCheck = parseFilterLoop(replies.loop ?? '') ?? false
  s.whitelistEnabled = parseFilterWhitelistEnabled(replies.whitelistStats ?? '') ?? false
  const wl = parseFilterWhitelist(replies.whitelist ?? '')
  s.whitelist = wl?.channels ?? []
  s.whitelistHashOnly = (wl?.hashOnly ?? []).filter(n => !isWhitelistHashByte(n))
  s.unscopedHops = parseFilterUnscoped(replies.unscoped ?? '') ?? s.unscopedHops
  s.multipart = parseFilterMultipart(replies.multipart ?? '') ?? false
  const at = parseFilterAdvertTime(replies.advertTime ?? '')
  if (at) { s.advertTime = at.enabled; s.advertSkewMins = at.skewMins }
  s.flow = parseFilterFlow(replies.flow ?? '') ?? s.flow
  const wlLimit = parseFilterWhitelistLimit(replies.whitelistLimit ?? '')
  if (wlLimit) { s.whitelistLimit = wlLimit.limit; s.whitelistLimitHour = wlLimit.hour }
  s.pathFirst = parseFilterPathFirst(replies.pathFirst ?? '') ?? 0
  s.keyRules = parseFilterKeys(replies.keys ?? '') ?? []
  s.airGate = parseFilterAir(replies.air ?? '')?.gate ?? false
  s.airLimit = parseFilterAirLimit(replies.airLimit ?? '') ?? 0
  s.forgedHops = forgedFromPages(replies.forged) ?? []
  s.forgedRun = parseFilterForgedRun(replies.forgedRun ?? '') ?? FILTER_FORGED_RUN_DEFAULT
  const clipped = clippedLists(replies)
  if (clipped.length > 0) s.clipped = clipped
  return s
}

/** Which optional features the replies show the firmware supports. */
export function detectFilterFeatures(replies: FilterReplies): FilterFeatures {
  return {
    soft: /LIMIT,SECS,SOFT/i.test(replies.rate),
    channelHash: /add \[hash\]/i.test(replies.channelUsage ?? ''),
    dryrun: parseFilterDryrun(replies.dryrun ?? '') !== null,
    advert: parseFilterAdvert(replies.advert ?? '') !== null,
    age: parseFilterAge(replies.age ?? '') !== null,
    echo: parseFilterEcho(replies.echo ?? '') !== null,
    path: parseFilterPaths(replies.paths ?? '') !== null,
    rules: parseFilterRules(replies.senders ?? '') !== null,
    allow: parseFilterAllows(replies.allows ?? '') !== null,
    snr: parseFilterSnr(replies.snr ?? '') !== undefined,
    loop: parseFilterLoop(replies.loop ?? '') !== null,
    whitelist: parseFilterWhitelistEnabled(replies.whitelistStats ?? '') !== null &&
      parseFilterWhitelist(replies.whitelist ?? '') !== null,
    unscoped: parseFilterUnscoped(replies.unscoped ?? '') !== null &&
      parseFilterMultipart(replies.multipart ?? '') !== null &&
      parseFilterAdvertTime(replies.advertTime ?? '') !== null,
    flow: parseFilterFlow(replies.flow ?? '') !== null,
    watch: parseFilterWatch(replies.watch ?? '') !== null,
    whitelistLimit: parseFilterWhitelistLimit(replies.whitelistLimit ?? '') !== null,
    pathFirst: parseFilterPathFirst(replies.pathFirst ?? '') !== null,
    // A lite build without `path first` still has the 16-prefix list of #138.
    longPathList: parseFilterPathFirst(replies.pathFirst ?? '') !== null || isAbsentReply(replies.pathFirst ?? ''),
    key: parseFilterKeys(replies.keys ?? '') !== null,
    guard: hasFlowGuard(replies.flow ?? ''),
    air: parseFilterAir(replies.air ?? '') !== null && parseFilterAirLimit(replies.airLimit ?? '') !== null,
    forged: forgedFromPages(replies.forged) !== null && parseFilterForgedRun(replies.forgedRun ?? '') !== null,
    lite: absentNames(Object.values(replies).flat()).length > 0,
    companion: isCompanionFilterReply(replies.status),
  }
}

/** Every page of a list that does not fit one reply: each but the last ends in `more: <n>`. */
async function readListPages(send: (cmd: string) => Promise<string>, cmd: string): Promise<string[]> {
  const pages = [await send(cmd)]
  for (let more = filterKeyListMore(pages[0]); more !== null && pages.length <= FILTER_KEY_MAX; ) {
    const page = await send(`${cmd} ${more}`)
    pages.push(page)
    const next = filterKeyListMore(page)
    more = next !== null && next > more ? next : null
  }
  return pages
}

/**
 * Read the whole filter configuration from a device. Returns null when the
 * firmware has no packet filter (stock firmware answers `filter` with
 * "Unknown command"). Subcommands older builds lack simply fail detection.
 */
export async function readFilterFromDevice(
  send: (cmd: string) => Promise<string>,
): Promise<{ settings: FilterSettings; features: FilterFeatures; advertCache: AdvertCache | null; airMeter: AirMeter | null } | null> {
  const status = await send('filter')
  if (!isFilterStatusReply(status)) return null
  if (isCompanionFilterReply(status)) {
    // Skip the repeater-only subcommands; the companion answers them with an error.
    const replies: FilterReplies = {
      status, hops: '', rate: '', channels: '', hash: '',
      malformed: await send('filter malformed'),
      age: await send('filter age'),
      echo: await send('filter echo'),
      paths: await send('filter path list'),
      senders: await send('filter sender list'),
      texts: await send('filter text list'),
    }
    return { settings: assembleFilterSettings(replies), features: detectFilterFeatures(replies), advertCache: null, airMeter: null }
  }
  const replies: FilterReplies = {
    status,
    hops: await send('filter hops'),
    rate: await send('filter rate'),
    channels: await send('filter channel list'),
    channelUsage: await send('filter channel'),
    hash: await send('filter hash'),
    malformed: await send('filter malformed'),
    dryrun: await send('filter dryrun'),
    advert: await send('filter advert'),
    age: await send('filter age'),
    paths: await send('filter path list'),
    senders: await send('filter sender list'),
    texts: await send('filter text list'),
    watch: await send('filter watch list'),
    allows: await send('filter allow list'),
    snr: await send('filter snr'),
    loop: await send('filter loop'),
    whitelist: await send('filter whitelist list'),
    whitelistStats: await send('filter stats whitelist'),
  }
  // Subcommands: firmware without them answers with its help line and changes nothing.
  replies.pathFirst = await send('filter path first')
  if (parseFilterWhitelist(replies.whitelist ?? '') !== null) replies.whitelistLimit = await send('filter whitelist limit')
  // Asked only of firmware that lists them, in `filter stats` or its help groups.
  const names = await readFilterNames(send)
  const topics = topicsFrom(names)
  if (topics.unscoped) {
    replies.unscoped = await send('filter hops unscoped')
    replies.multipart = await send('filter multipart')
    replies.advertTime = await send('filter advert time')
  }
  if (topics.flow) replies.flow = await send('filter flow')
  if (names.has('air')) {
    replies.air = await send('filter air')
    replies.airLimit = await send('filter air limit')
  }
  if (names.has('key')) {
    const pages = await readListPages(send, 'filter key list')
    replies.keys = pages.map(p => p.replace(/^>\s*/, '').trim()).filter(p => p && !/^none$/i.test(p)).join(', ') || pages[0]
  }
  if (names.has('forged')) {
    replies.forged = await readListPages(send, 'filter forged list')
    replies.forgedRun = await send('filter forged run')
  }
  return {
    settings: assembleFilterSettings(replies),
    features: detectFilterFeatures(replies),
    advertCache: parseFilterAdvertCache(replies.advert ?? ''),
    airMeter: parseFilterAir(replies.air ?? ''),
  }
}

const SHARE_TYPE = 'dmc-filter'
const SHARE_VERSION = 1

/**
 * Serialize filter settings into a shareable, tagged JSON string. Private watch keys
 * are left out: a shared file must not hand out a channel key. Lists the node could not
 * send whole keep their mark, so an import never takes them for the whole list.
 */
export function serializeFilterSettings(s: FilterSettings): string {
  const { watchKeys: _keys, ...shared } = s
  void _keys
  return JSON.stringify({ type: SHARE_TYPE, version: SHARE_VERSION, settings: { ...shared, watchKeys: {} } }, null, 2)
}

function clampInt(v: unknown, min: number, max: number): number | null {
  const n = typeof v === 'number' ? v : NaN
  if (!Number.isFinite(n)) return null
  return Math.min(max, Math.max(min, Math.round(n)))
}

/** Unique, non-empty, whitespace-free strings, capped at `max`. */
function cleanNames(v: unknown, max: number, valid: (s: string) => boolean = () => true): string[] {
  if (!Array.isArray(v)) return []
  const seen = new Set<string>()
  return v
    .filter((c): c is string => typeof c === 'string' && c.trim().length > 0 && !/\s/.test(c) && valid(c))
    .filter(c => (seen.has(c) ? false : (seen.add(c), true)))
    .slice(0, max)
}

function cleanRules(v: unknown, maxBytes: number): FilterRule[] {
  if (!Array.isArray(v)) return []
  const seen = new Set<string>()
  const out: FilterRule[] = []
  for (const r of v) {
    if (!r || typeof r !== 'object') continue
    const rr = r as Record<string, unknown>
    const pattern = typeof rr.pattern === 'string' ? rr.pattern : ''
    if (!pattern || /\s/.test(pattern) || new TextEncoder().encode(pattern).length > maxBytes || seen.has(pattern)) continue
    seen.add(pattern)
    out.push({
      pattern,
      secs: clampInt(rr.secs, 0, 65535) ?? 0,
      prob: clampInt(rr.prob, 1, 100) ?? 100,
    })
    if (out.length >= FILTER_RULE_MAX) break
  }
  return out
}

function cleanFlow(v: unknown): FlowSettings {
  const f = defaultFlowSettings()
  if (!v || typeof v !== 'object') return f
  const r = v as Record<string, unknown>
  if (typeof r.enabled === 'boolean') f.enabled = r.enabled
  if (typeof r.direct === 'boolean') f.direct = r.direct
  f.acl = clampInt(r.acl, 1, FILTER_FLOW_ACL_MAX) ?? f.acl
  f.sweepTargets = clampInt(r.sweepTargets, 0, FILTER_SWEEP_TARGETS_MAX) ?? f.sweepTargets
  f.sweepMins = clampInt(r.sweepMins, 1, FILTER_GUARD_MINS_MAX) ?? f.sweepMins
  f.deadRequests = clampInt(r.deadRequests, 0, FILTER_DEAD_REQUESTS_MAX) ?? f.deadRequests
  f.deadMins = clampInt(r.deadMins, 1, FILTER_GUARD_MINS_MAX) ?? f.deadMins
  const classes = (r.classes && typeof r.classes === 'object' ? r.classes : {}) as Record<string, unknown>
  for (const k of FLOW_CLASSES) {
    const c = (classes[k] && typeof classes[k] === 'object' ? classes[k] : {}) as Record<string, unknown>
    f.classes[k] = {
      burst: clampInt(c.burst, 0, FILTER_FLOW_BURST_MAX) ?? f.classes[k].burst,
      secs: clampInt(c.secs, 1, FILTER_FLOW_SECS_MAX) ?? f.classes[k].secs,
    }
  }
  return f
}

function cleanKeyRules(v: unknown): KeyRule[] {
  if (!Array.isArray(v)) return []
  const out: KeyRule[] = []
  for (const r of v) {
    if (!r || typeof r !== 'object') continue
    const rr = r as Record<string, unknown>
    const prefix = typeof rr.prefix === 'string' && isValidKeyPrefix(rr.prefix) ? rr.prefix.toUpperCase() : ''
    if (!prefix || out.some(k => k.prefix === prefix)) continue
    out.push({ prefix, secs: clampInt(rr.secs, 0, 65535) ?? 0 })
    if (out.length >= FILTER_KEY_MAX) break
  }
  return out
}

function cleanAllows(v: unknown): FilterAllow[] {
  if (!Array.isArray(v)) return []
  const out: FilterAllow[] = []
  const seen = new Set<string>()
  for (const a of v) {
    if (!a || typeof a !== 'object') continue
    const r = a as Record<string, unknown>
    const sender = typeof r.sender === 'string' ? r.sender : ''
    const channel = typeof r.channel === 'string' ? r.channel : ''
    if (!isValidAllowSender(sender) || (channel && !isValidAllowChannel(channel))) continue
    const k = allowKey({ sender, channel })
    if (seen.has(k)) continue
    seen.add(k)
    out.push({ sender, channel })
    if (out.length >= FILTER_ALLOW_MAX) break
  }
  return out
}

/** An allow exception sender: a sender pattern, no spaces or commas, at most 15 chars. */
export function isValidAllowSender(s: string): boolean {
  return s.length > 0 && s.length <= FILTER_SENDER_LEN && !/[\s,]/.test(s)
}

/** An allow exception channel: Public, a `#name` or a private watch name ('' = any). */
export function isValidAllowChannel(c: string): boolean {
  return c === '' || c === 'Public' || (isValidChannelName(c) && !c.includes(',') && c.toLowerCase() !== 'any')
}

/**
 * A channel `filter channel add` accepts: Public, or a `#name`. The key of a #name
 * channel is derived from the whole name, `#` included, so any other name would
 * block a channel no app uses; current firmware refuses it.
 */
export function isValidBlockedChannel(name: string): boolean {
  return name === 'Public' || (name.length > 1 && name.startsWith('#') && isValidChannelName(name))
}

/** True for a channel name the firmware stores whole: no spaces, at most 31 bytes. */
export function isValidChannelName(name: string): boolean {
  return name.length > 0 && !/\s/.test(name) && new TextEncoder().encode(name).length <= FILTER_CHANNEL_LEN
}

/** True for a path prefix the firmware accepts: 2-8 hex digits, whole bytes. */
export function isValidPathPrefix(p: string): boolean {
  return /^(?:[0-9a-fA-F]{2}){1,4}$/.test(p)
}

/**
 * Parse and sanitize a shared filter-settings string. Accepts either the tagged
 * wrapper produced by serializeFilterSettings or a bare FilterSettings object.
 * Unknown or out-of-range fields are clamped/dropped by overlaying onto the
 * firmware defaults, so the result is always a safe FilterSettings. Files from
 * before the soft cutoff / dry-run / rules existed load with those at defaults.
 * Returns null for non-JSON input or JSON that does not look like filter settings.
 */
export function parseSharedFilterSettings(text: string): FilterSettings | null {
  let data: unknown
  try { data = JSON.parse(text) } catch { return null }
  if (!data || typeof data !== 'object') return null

  const tagged = data as { type?: unknown; settings?: unknown }
  const raw = (tagged.type === SHARE_TYPE ? tagged.settings : data) as Record<string, unknown> | undefined
  if (!raw || typeof raw !== 'object') return null

  const looksLikeFilter =
    typeof raw.enabled === 'boolean' ||
    typeof raw.malformed === 'boolean' ||
    typeof raw.minHashBytes === 'number' ||
    Array.isArray(raw.channels) ||
    Array.isArray(raw.perType)
  if (!looksLikeFilter) return null

  const s = defaultFilterSettings()
  if (typeof raw.enabled === 'boolean') s.enabled = raw.enabled
  if (typeof raw.malformed === 'boolean') s.malformed = raw.malformed
  if (typeof raw.dryrun === 'boolean') s.dryrun = raw.dryrun

  const hash = clampInt(raw.minHashBytes, 1, 3)
  if (hash !== null) s.minHashBytes = hash
  const advert = clampInt(raw.advertHours, 0, FILTER_ADVERT_MAX_HOURS)
  if (advert !== null) s.advertHours = advert
  const age = clampInt(raw.ageMins, 0, FILTER_AGE_MAX_MINS)
  if (age !== null) s.ageMins = age
  const echo = clampInt(raw.echoMins, 0, FILTER_ECHO_MAX_MINS)
  if (echo !== null) s.echoMins = echo

  // Before the toolbox knew hash-only entries it read `#bot (23 hash)` as the name.
  const marker = /^(\S+) \([0-9a-fA-F]{1,2} hash\)$/
  const names = Array.isArray(raw.channels) ? raw.channels : []
  const marked = names.flatMap(n => (typeof n === 'string' && marker.exec(n)?.[1]) || [])
  s.channels = cleanNames(
    names.map(n => (typeof n === 'string' ? n.replace(marker, '$1') : n)), FILTER_CHANNEL_MAX, isValidBlockedChannel)
  s.hashOnly = cleanNames(
    [...(Array.isArray(raw.hashOnly) ? raw.hashOnly : []), ...marked], FILTER_CHANNEL_MAX, n => s.channels.includes(n))
  s.paths = cleanNames(raw.paths, FILTER_PATH_MAX_LONG, isValidPathPrefix).map(p => p.toUpperCase())
  // A private channel only comes along when the file carries its key.
  const rawKeys = (raw.watchKeys && typeof raw.watchKeys === 'object' ? raw.watchKeys : {}) as Record<string, unknown>
  const keyOf = (w: string) => (typeof rawKeys[w] === 'string' && isValidWatchKey(rawKeys[w] as string) ? rawKeys[w] as string : null)
  s.watch = cleanNames(raw.watch, FILTER_WATCH_MAX,
    w => (w.startsWith('#') ? w.length > 1 && isValidChannelName(w) : isValidPrivateWatchName(w) && keyOf(w) !== null))
  for (const w of s.watch) if (isPrivateWatch(w)) s.watchKeys[w] = keyOf(w)!
  s.allows = cleanAllows(raw.allows)
  const snr = typeof raw.snrMin === 'number' ? normalizeSnr(raw.snrMin) : null
  s.snrMin = snr
  if (typeof raw.loopCheck === 'boolean') s.loopCheck = raw.loopCheck
  if (typeof raw.whitelistEnabled === 'boolean') s.whitelistEnabled = raw.whitelistEnabled
  s.whitelist = cleanNames(
    (Array.isArray(raw.whitelist) ? raw.whitelist : []).map(n => (typeof n === 'string' ? normalizeWhitelistEntry(n) ?? '' : n)),
    FILTER_WHITELIST_MAX)
  s.whitelistHashOnly = cleanNames(raw.whitelistHashOnly, FILTER_WHITELIST_MAX,
    n => s.whitelist.includes(n) && !isWhitelistHashByte(n))
  if (Array.isArray(raw.unscopedHops)) {
    s.unscopedHops = PAYLOAD_TYPES.map((_, i) => clampInt((raw.unscopedHops as unknown[])[i], 0, 64))
  }
  if (typeof raw.multipart === 'boolean') s.multipart = raw.multipart
  if (typeof raw.advertTime === 'boolean') s.advertTime = raw.advertTime
  s.advertSkewMins = clampInt(raw.advertSkewMins, 1, FILTER_ADVERT_SKEW_MAX) ?? DEFAULT_ADVERT_SKEW_MINS
  s.flow = cleanFlow(raw.flow)
  s.whitelistLimit = clampInt(raw.whitelistLimit, 0, FILTER_WHITELIST_LIMIT_MAX) ?? 0
  s.whitelistLimitHour = clampInt(raw.whitelistLimitHour, 0, 23) ?? 0
  s.pathFirst = clampInt(raw.pathFirst, 0, FILTER_PATH_FIRST_MAX) ?? 0
  s.keyRules = cleanKeyRules(raw.keyRules)
  if (typeof raw.airGate === 'boolean') s.airGate = raw.airGate
  s.airLimit = clampInt(raw.airLimit, 0, FILTER_AIR_LIMIT_MAX) ?? 0
  s.forgedHops = cleanNames(
    (Array.isArray(raw.forgedHops) ? raw.forgedHops : []).map(h => (typeof h === 'string' ? h.toUpperCase() : h)),
    FILTER_FORGED_MAX, isValidForgedHop)
  s.forgedRun = clampInt(raw.forgedRun, FILTER_FORGED_RUN_MIN, FILTER_FORGED_RUN_MAX) ?? FILTER_FORGED_RUN_DEFAULT
  s.senders = cleanRules(raw.senders, FILTER_SENDER_LEN_LONG)
  s.texts = cleanRules(raw.texts, FILTER_TEXT_LEN_LONG)

  if (Array.isArray(raw.perType)) {
    for (let i = 0; i < PAYLOAD_TYPE_COUNT; i++) {
      const p = raw.perType[i]
      if (!p || typeof p !== 'object') continue
      const pt = p as Record<string, unknown>
      const hops = clampInt(pt.hops, 0, 64)
      const rateLimit = clampInt(pt.rateLimit, 0, 65535)
      const rateSecs = clampInt(pt.rateSecs, 0, FILTER_RATE_SECS_MAX)
      const soft = clampInt(pt.soft, 0, 65535)
      if (hops !== null) s.perType[i].hops = hops
      if (rateLimit !== null) s.perType[i].rateLimit = rateLimit
      if (rateSecs !== null) s.perType[i].rateSecs = rateSecs
      // The firmware rejects a soft cutoff at or above the limit.
      if (soft !== null) s.perType[i].soft = soft < s.perType[i].rateLimit ? soft : 0
      if (pt.rateUnread === true) s.perType[i].rateUnread = true
    }
  }
  const clipped = FILTER_LIST_KINDS.filter(k => Array.isArray(raw.clipped) && raw.clipped.includes(k))
  if (clipped.length > 0) s.clipped = clipped

  return s
}

export interface FilterBlockedCounts {
  hops: number
  rate: number
  channel: number
  hash: number
  malformed: number
}

/**
 * Parse the blocked breakdown from the `filter` status line, e.g.
 * `Filter on: Blocked [ Hops: 3 | Rate: 12 | Channel: 1 | Hash: 0 | Malformed: 2 ]`.
 * Returns null when the reply is not a DMC filter status line.
 */
export function parseFilterBlockedCounts(reply: string): FilterBlockedCounts | null {
  if (!isFilterStatusReply(reply) || isCompanionFilterReply(reply)) return null
  const num = (label: string): number => {
    const m = reply.match(new RegExp(label + '\\s*:\\s*(\\d+)', 'i'))
    return m ? parseInt(m[1], 10) : 0
  }
  return {
    hops: num('Hops'),
    rate: num('Rate'),
    channel: num('Channel'),
    hash: num('Hash'),
    malformed: num('Malformed'),
  }
}

/**
 * Parse `filter count` output. Each line is `<type>: <hopsBlocked>,<rateBlocked>`,
 * e.g. `05: 2,10`. Returns a map keyed by payload-type index.
 */
export function parseFilterCount(reply: string): Record<number, { hops: number; rate: number }> {
  const out: Record<number, { hops: number; rate: number }> = {}
  for (const line of reply.split('\n')) {
    const m = line.match(/^\s*>?\s*(\d{1,2})\s*:\s*(\d+)\s*,\s*(\d+)\s*$/)
    if (m) out[parseInt(m[1], 10)] = { hops: parseInt(m[2], 10), rate: parseInt(m[3], 10) }
  }
  return out
}

/**
 * True if a bare `filter` reply is a filter status line: the DMC packet filter
 * (`> Filter on|off: Blocked [...]`, with a trailing `(dry-run)` while dry-run
 * is on) or the companion receive filter (`> Filter on|off: Hidden [...]`).
 * Used to detect filter support by capability rather than firmware name –
 * stock firmware answers an unknown `filter` command with `> Unknown command`,
 * which does not match.
 */
export function isFilterStatusReply(reply: string): boolean {
  return /Filter\s+(?:on|off):\s*(?:Blocked|Hidden)/i.test(reply)
}

/** True if a bare `filter` reply comes from the companion receive filter (meshcomod). */
export function isCompanionFilterReply(reply: string): boolean {
  return /Filter\s+(?:on|off):\s*Hidden/i.test(reply)
}
