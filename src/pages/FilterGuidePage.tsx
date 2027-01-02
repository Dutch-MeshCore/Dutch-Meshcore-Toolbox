import { defineCopy, pickCopy } from '../locales'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import OnThisPage, { type PageSection } from '../components/page/OnThisPage'
import type { Lang } from '../i18n'
import CodeBlock from '../components/page/CodeBlock'
import { useToast } from '../hooks/useToast'
import Toast from '../components/ui/Toast'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import { FilterEchoWarning } from '../components/config/FilterEcho'
import FilterShareControls from '../components/config/FilterShareControls'
import { useSerialDevice } from '../hooks/useSerialDevice'
import {
  PAYLOAD_TYPES,
  defaultFilterSettings,
  parseFilterBlockedCounts,
  parseFilterCount,
  type FilterBlockedCounts,
} from '../lib/config/filterCommands'

const copy = defineCopy('filterGuide', {
  en: {
    intro: 'The packet filter selectively blocks forwarded packets on a DutchMeshCore repeater, to keep the mesh clean. This page explains every setting and how to use it. It is available only in the custom DMC firmware.',
    bannerTitle: 'Custom DMC firmware',
    bannerSub: 'The packet filter is only available in the custom DutchMeshCore repeater firmware.',

    s_what_h: 'What the filter does',
    s_what: 'The filter can block forwarded packets based on hop count, per-type rate limits, minimum path-hash size, group-channel name, malformed group text, and packet type. DMC v1.18.0.1 added a per-origin advert window, blocked path prefixes, sender and text rules, a message age limit, and a dry-run mode.',
    rule1: 'The filter is disabled by default; you have to enable it.',
    rule2: 'Only forwarded packets are filtered.',
    rule3: 'Direct-routed packets bypass the filter (on dev builds the full-key rules and "filter flow direct on" do check them), and priority packets involving known ACL contacts are exempt too.',

    s_enable_h: 'Enabling and resetting',
    s_enable: 'Use "filter" to show the status, "filter on" / "filter off" to toggle it, and "filter reset" to restore every setting to its default.',

    s_types_h: 'Packet types',
    s_types: 'Hop limits and rate limits target a packet type by its two-digit ID. "filter types" lists them on the device:',

    s_hops_h: 'Hop-count filtering',
    s_hops: 'A packet that has already made the set number of hops for its type (or more) is dropped; 0 blocks that type. Set a limit with "filter hops <type> <max>", e.g. "filter hops 05 16". Show the current limits with "filter hops". Defaults:',

    s_rate_h: 'Rate limiting',
    s_rate: 'Caps how many packets of a type are forwarded within a time window. Configure with "filter rate <type> <limit> <seconds>": "filter rate 05 20 60" allows 20 Group Text packets every 60 seconds. A limit of 0 disables rate limiting for that type. Defaults:',
    s_rate_soft: 'Since v1.18.0.1 there is an optional soft cutoff as a fourth argument: "filter rate 05 20 60 15" forwards up to 15 packets per window normally and then drops a growing share between 15 and 20, instead of a hard stop at 20. 0 (or omitting it) turns it off; it must stay below the limit. On builds from v1.19.0, Group Text is counted last, after the channel block list, the malformed scan, the age limit and the sender/text rules, so traffic those already drop does not use up the budget.',

    s_channel_h: 'Channel blocking',
    s_channel: 'Stops a repeater from forwarding a noisy group channel: "filter channel add <name>", "filter channel remove <name>", "filter channel list". Up to 16 channels can be blocked. Group Text (GRP_TXT) packets are affected, and on dev builds from 18 December 2026 Group Data (GRP_DATA) on a blocked channel too; the repeater still receives them; it just does not forward them. A name is at most 31 characters, including the #. Builds from v1.19.0 match a blocked channel by its key: the channel hash is only one byte, so about 1 in 256 other channels share it, and older builds dropped those too. Entries saved by older firmware become key entries after the update. "filter channel add hash <name>" keeps the old hash-byte match; adding a listed channel again switches its mode, and "filter channel list" marks it as "#test (5c hash)".',
    s_whitelist_h: 'Channel whitelist (dev, 18 December 2026)',
    s_whitelist: 'The block list cannot keep up when new channels keep appearing. A repeater that should carry only a few channels lists those instead: "filter whitelist add <#name|Public>", "filter whitelist on", "filter whitelist list", "filter whitelist remove <name>". With the whitelist on and at least one entry, group text and group data are relayed only on a listed channel; an empty whitelist has no effect. Public and watched channels are not special: list them too. A plain entry matches by key, "add hash <#name|Public>" on the hash byte alone, and a private channel, which has no #name, by its hash byte, for example "add 5A" or "add 0x5a" (listed as "5A (5A hash)"). The block list is checked first, dry-run is honoured, and other packet types are never touched. Unlike "filter allow", which lets a sender past the rules, the whitelist decides which channels are relayed at all. Up to 16 channels; drops in "filter stats whitelist". So a new channel is not cut off at its first message, "filter whitelist limit <1-9999>" lets every unlisted channel send that many group packets a day; one that goes over stays blocked until the day after the next daily check ("filter whitelist limit hour <0-23>", UTC). Channels are counted by hash byte, so channels that share one share the budget (dev, 18 December 2026).',

    s_hash_h: 'Minimum path-hash size',
    s_hash: 'Discards packets whose path hash is smaller than the configured number of bytes: "filter hash <1|2|3>", default 1. Note that "filter hash 2" blocks (does not forward) all legacy packets that do not use multibyte paths.',

    s_malformed_h: 'Malformed group-message filtering',
    s_malformed: 'When on, messages on the Public channel are checked for a timestamp within ±1 week (only once the repeater\'s clock is set; older than v1.18.0.1 checks it always, so a repeater with a wrong clock blocks everything; a zero timestamp is always rejected), a valid message structure, non-empty text, and valid UTF-8: "filter malformed on" / "filter malformed off", default off. Builds from v1.19.0 leave packets alone that the Public key cannot open (a private channel that happens to share its hash byte); older builds dropped those.',

    s_dryrun_h: 'Dry-run (since v1.18.0.1)',
    s_dryrun: 'Not sure a limit is right? "filter dryrun on" evaluates every rule and counts every drop exactly as it would, but still forwards the packet. The status line then ends in "(dry-run)". Watch "filter stats <topic>" and "filter stats air" (the airtime the drops would have saved), then "filter dryrun off" to enforce. Dry-run is saved and survives a reboot.',

    s_advert_h: 'Per-origin advert window (since v1.18.0.1)',
    s_advert: 'The advert rate limit caps the total advert budget, so one node re-advertising every few minutes eats it for everyone. "filter advert <hours>" forwards each origin\'s flood advert at most once per window (0-720 h, 0 = off), so every node still gets through once. Builds from v1.19.0.1 keep origins in a fixed 4 KB cache sized for 2048 per window ("cache N/2048"): it never misses a repeat, and rarely holds back a node that did not pass yet (about 2 in 100 at 2048). Older builds held 256. "filter advert clear" forgets them. Drops show in "filter stats advert".',

    s_path_h: 'Blocked path prefixes (since v1.18.0.1)',
    s_path: 'When one upstream repeater keeps injecting junk, "filter path add <hex>" drops everything relayed through it (2-8 hex digits, up to 16 prefixes on dev builds from 18 December 2026, 8 before). From v1.19.0.1 a full repeater ID catches that repeater on 2- and 3-byte path hashes; on older builds enter exactly as many digits as the paths use (4 for 2-byte hashes). It is never cut down to one byte, which about 1 in 256 repeaters share, so to catch it on 1-byte traffic as well, also block its 2-digit prefix. Short prefixes also hit other repeaters starting the same way. Drops per prefix: "filter stats path". "filter path first <1-3>" (dev, 18 December 2026) compares the prefixes with the first hops of the path only, where a packet entered the mesh, so traffic from an area is dropped and traffic that only passes through it is not; "off" compares every hop again. The sender writes the start of the path, so this cuts down a nuisance; it proves nothing about origin.',

    s_rules_h: 'Sender and text rules (since v1.18.0.1)',
    s_rules: 'For one bot flooding a channel you want to keep: "filter sender add <name> [secs] [prob]" and "filter text add <pattern> [secs] [prob]". secs 0 blocks, 1-65535 lets one matching message through per that many seconds; prob 1-100 makes the rule decide only that share of matches. End a name with * for a prefix; start a text pattern with ^ to match only at the beginning. Rules are checked top to bottom and the first that decides drops the packet. Up to 8 of each, names up to 15 and texts up to 23 characters; dev builds from 31 December 2026 take up to 64 of each on most boards, 48 and 64 characters long. They only read Public plus up to 4 #channels on the watch list ("filter watch add #name"), match the name in the message (not a verified identity), and report in "filter stats sender" / "filter stats text". A private channel joins the watch list by its key: "filter watch add ops <32 or 64 hex>" (the key is never shown again; the list shows "ops (5f key)"). Since v1.19.0.1 a name or text pattern can also use [a-z] or [^0-9] (one character from a set), x{2,4} (a count), .{0,6} (any characters), a|b (either), $ at the end and \\c for a literal character; broken syntax is refused. Since v1.19.0.1 \\s matches a space, which the CLI cannot take in a pattern: "filter sender add .{0,64}\\s" blocks names ending in a space, a common way to impersonate someone.',

    s_allow_h: 'Allow exceptions (v1.19.0.1+)',
    s_allow: 'An exception lets a sender past every sender and text rule, for example a club station that must get through a catch-all: "filter allow add <sender> [channel]", "filter allow remove <sender> [channel]", "filter allow list". The sender takes the same patterns as a sender rule; the channel is Public, a watched channel or a #name, or leave it out for every channel the rules read. Rate limits, the age limit and channel blocking still apply. Up to 8; hits per exception in "filter stats allow".',

    s_snr_h: 'Minimum SNR (v1.19.0.1+)',
    s_snr: 'A flood heard very faintly usually comes from far away, where other repeaters are closer and relay it anyway. "filter snr <dB>" stops relaying floods heard below that SNR (-30 to 20 dB in quarter-dB steps, "off" to disable). Direct-routed packets and priority packets of ACL contacts are never affected. A repeater at the edge of the mesh may be the only one that hears a weak node, so try it in dry-run first. Drops: "filter stats snr".',
    s_loop_h: 'Loop check (dev, 18 December 2026)',
    s_loop: 'A flood that went round a loop of repeaters carries the same repeater in its path twice. "filter loop on" stops relaying such floods (off by default; "filter loop" shows the state). Only paths with 2- or 3-byte hashes are checked: with 1-byte hashes two different repeaters share a hash once in 256, so a repeat does not prove a loop. Direct-routed packets and priority packets of ACL contacts are never affected. The core setting "set loop.detect" only looks for this repeater\'s own ID; the loop check catches a loop between any repeaters on the way. It runs before the rate limits, so a looped flood never uses up a rate budget. Drops per packet type: "filter stats loop".',
    s_checks_h: 'Un-scoped hops, multipart and advert time (dev, 18 December 2026)',
    s_checks: 'Three small checks, all off by default, for firmware that lists "unscoped" and "multipart" under "filter stats" or, on newer builds, under "filter help limits". "filter hops unscoped <type> <0-64|off>" adds a second hop limit per type that only applies to un-scoped floods (a plain flood, or a transport flood with code 0): "filter hops unscoped 7 1" keeps un-scoped logins local while scoped ones travel further. "filter multipart on" makes a MULTIPART packet also pass the hop limits of the type it carries; today\'s routing does not relay multipart floods, so it has nothing to drop yet. "filter advert time on" drops a relayed advert that is not newer than the last one from the same origin (a replay) or is stamped more than the skew ahead of the repeater\'s clock ("filter advert time <minutes>", 1-10080, default 60; the future half needs a set clock). Drops: "filter stats unscoped", "filter stats multipart" and the second line of "filter stats advert".',
    s_flow_h: 'Per-flow limits (dev, 18 December 2026)',
    s_flow: 'The per-type rate limits are shared: one pair of nodes polling each other can use up the whole REQ budget. "filter flow on" gives every conversation its own token bucket, checked before the per-type limit. The classes are req (REQ/RESPONSE), conv (TXT_MSG/PATH), group (group text, per channel and first relay hop) and anon (logins); set one with "filter flow <class> <burst> <secs>" (burst 0-255, 0 = class off; refill in 1-3600 s). Defaults: req 3/60s, conv 6/20s, group 10/12s, anon 4/150s. "filter flow direct on" also limits direct-routed packets, and "filter flow acl <1-16>" widens the bucket for saved ACL contacts (default 4). A flow that keeps a machine-like cadence refills at half the rate. Drops per class: "filter stats flow".',
    s_key_h: 'Full-key rules (dev, 18 December 2026)',
    s_key: 'Every other rule sees a node only by the 1-byte hash in front of its packets, which it shares with about one node in 256. Adverts and logins carry the full public key, so "filter key add <hex> [secs]" can block (no secs, or 0) or throttle (one packet per secs) the adverts and logins of one node by the start of its key, 8-16 hex digits. When several rules match, the longest prefix decides, so a narrow rule can make an exception to a broad one. Up to 16 rules; "filter key list [from]" shows them in pages, "filter key remove <hex>" and "filter key clear" take them away. They are checked before every other rule, also for direct-routed logins, and only for packets this repeater relays. Drops per rule: "filter stats key".',
    s_guard_h: 'Login sweep and dead targets (dev, 18 December 2026)',
    s_guard: 'Two checks on top of the per-flow limits. "filter flow sweep <targets 1-8> <minutes 1-1440>" lets one key log in to at most that many different nodes per window; logging in again to a node it already used always passes, and keys on the access list are exempt. A key is free to make, so this stops a careless or scripted sweep, not someone who uses a new key per node. "filter flow dead <requests 1-50> <minutes 1-1440>" watches flooded request flows: after that many requests from A to B without a reply, it lets one through per period until B answers. "off" turns either off (the default). Drops: "filter stats sweep" and "filter stats dead".',
    s_forged_h: 'Made-up hops (dev, 26 December 2026)',
    s_forged: 'A sender writes the start of its own path, so spam can carry hops it never took. One generator behind most spam on the Dutch channels puts 3 to 6 made-up hops in front, all from one fixed list of real repeater hashes. One such hop says nothing; several in a row do. "filter forged add 011e,01c8,0490" fills a list of up to 128 hashes (4 or 6 hex digits, commas without spaces), and a channel message or channel data whose first 3 hops are all on it, in any order, is not relayed. "filter forged run <2-8>" changes that number, "filter forged list", "remove" and "clear" manage the list. It is empty, and the rule off, until you fill it. The filter panel and the CLI generator have a button for the list measured against the Dutch generator (52 hashes, 25 December 2026). These are real repeaters: a sender whose traffic really starts at three of them in a row is dropped too, so try it in dry-run and take out the hashes real routes near you start with. Do not put the list in "filter path": that drops everything passing through any one of them. Hashes only match hops of the same width, 1-byte hops never match, and other packet types are left alone. The generator can change its list at any time; then this one stops working. "filter allow" cannot make an exception. Drops: "filter stats forged".',
    s_air_h: 'Airtime per neighbour (dev, 26 December 2026)',
    s_air: 'The repeater adds up how long each neighbour has been transmitting over the past hour: the last hop of a flood is the repeater it was just heard from. "filter air" lists them, busiest first: "A1B2 11.4% over, C3D4 4.1%". The meter always runs. "filter air gate on" (off by default) also acts on it: a neighbour that reaches the limit gets its channel messages, channel data and adverts no longer relayed, until enough of its airtime is over an hour old. Direct messages, logins and their replies, direct-routed packets and channels on an active whitelist still pass. The limit is "filter air limit <1-100|auto>": auto is the legal duty cycle of the frequency, 10% on 869.4-869.65 MHz; outside 863-870 MHz there is none, and the gate does nothing until you set one. Look at the numbers for a few days before you turn the gate on, or use dry-run. A well-placed repeater mostly sends other people\'s traffic, a message dropped here is not relayed either when a copy arrives through another neighbour, and hops can be made up, so this is an indication and no proof of a violation. Neighbours are told apart by the first 2 bytes of their hash; floods with 1-byte hops are not counted. Drops: "filter stats air gate". "filter stats air" is still the airtime the whole filter saved.',
    s_lite_h: 'STM32 repeaters (dev, 18 December 2026)',
    s_lite: 'The STM32 repeaters (wio-e5, wio-e5-mini, RAK3x72, Tiny Relay, Nucleo WL55JC) have 256 KB of flash, too little for every rule. Their builds leave out the per-flow limits (with login sweep and dead targets), the channel whitelist, the advert time check, un-scoped hop limits, the multipart check, the watch list, allow exceptions, first-hops path matching, full-key rules, the made-up hops list and the airtime per neighbour. Such a command answers "<name> not supported on this board" and is missing from "filter help". Everything else stays, the message age limit and the 16-prefix path list included. The filter panel reads this from the radio and says which rules the board leaves out; settings of left-out rules in a template are not sent.',

    s_age_h: 'Message age limit (since v1.18.0.1)',
    s_age: '"filter age <minutes>" drops group texts on readable channels whose sender timestamp is further from the repeater\'s clock than the limit, in the past or the future (1-10080, "off" to disable), so late, replayed or future-stamped messages are not repeated. It needs a set clock on the repeater: until then "filter age" shows "(clock not set, inactive)". Phones with a wrong clock get dropped too, so start generous (e.g. 60) and try it in dry-run first.',


    s_stats_h: 'Statistics',
    s_stats: 'The "filter" status line reports blocked counts, e.g. "Filter on: Blocked [ Hops: 3 | Rate: 12 | Channel: 1 | Hash: 0 | Malformed: 2 ]". It counts only those five; drops by the other rules are in "filter stats <topic>". "filter count" reports per-type counts: "05: 2, 10" means packet type 05 (Group Text) had 2 blocked by the hop limit and 10 by rate limiting. "filter stats <topic>" shows detail for hops, rate, hash, channel, malformed and top, plus advert, path, air, sender, text and age since v1.18.0.1, allow and snr on builds from v1.19.0.1, and loop and whitelist on dev builds from 18 December 2026; unscoped, multipart, flow, sweep, dead and key on dev builds from 18 December 2026, and forged and air gate from 26 December 2026. Firmware from that date groups its help: "filter help <group>" lists the settings and stats topics of each group. Statistics reset together with the repeater statistics.',

    s_persist_h: 'Persistent configuration',
    s_persist: 'All filter settings are stored in /filter_prefs and survive reboots: the enabled state, hop limits, rate limits and soft cutoffs, blocked channels, minimum hash size, malformed filtering, and since v1.18.0.1 dry-run, the advert window, path prefixes, sender/text rules, the watch list and the age limit, and since v1.19.0.1 the allow exceptions, the minimum SNR and private channel keys, and on dev builds from 18 December 2026 the loop check, the channel whitelist and the other rules of that date and later. Files written by older firmware load the new settings at their defaults.',

    s_comp_h: 'Companion receive filter (DMC Companion, Meshcomod)',
    s_comp: 'The DMC Companion Filter and Companion Observer firmware (from v1.18.0.1) and Meshcomod (EV Fork) have their own filter, built on the same rule engine and list syntax. It keeps junk and unwanted channel messages away from the app, the web client and the touch screen instead of deciding what the mesh forwards. It is off by default.',
    comp_tbl_reason: 'Check', comp_tbl_verdict: 'Result', comp_tbl_shown: 'Shown in the app', comp_tbl_repeated: 'Repeated (repeat on)',
    comp_drop: 'dropped', comp_hide: 'hidden', comp_no: 'no', comp_yes: 'yes',
    comp_row_junk: 'malformed, age, path', comp_row_personal: 'sender, text, echo',
    s_echo_h: 'Repeated messages (echo)',
    s_echo: '"filter echo <minutes>" (1-1440, or "off") hides a channel message when the same sender and text were already shown on that channel in the last so many minutes. It is meant for recordings: somebody sends old messages again as new packets, which the normal duplicate check of the mesh does not recognise. Spaces at the ends do not count. The first message is always shown, and after the time has passed the next one too. It also applies to senders in "filter allow", because a recording carries their name. Direct messages are never checked, and your own messages go out as normal. "filter echo" shows how many were hidden. Off by default; in the dev builds of the DMC Companion (also the one with a web page) and the DMC Companion Observer from January 2027, and in Meshcomod (EV Fork) from pre13.',
    s_comp_notes: 'Commands: "filter", "filter on|off|reset", "filter malformed on|off", "filter age <minutes>|off", "filter path add|remove|list", "filter sender|text add|remove|list" and "filter stats <topic>", from the app\'s command line, USB serial or remote CLI. There are no hops, rate, channel, hash, dry-run, advert or watch settings: the content checks run on every channel the companion holds the key for. Dev builds of the DMC companions from 28 December 2026 add "filter allow", "filter key", "filter forged" and "filter path first"; "filter help" shows what yours has. The pattern signs such as [a-z] and x{2,4} are not in the stable v1.19.0: it accepts them, but such a rule never matches. Only flood traffic is checked, never direct messages. The raw RX log the radio sends to the app is not filtered. The status line reads "Filter on: Hidden [ Malformed | Age | Path | Sender | Text ]"; settings are saved in /cfilter.json. The Filter CLI generator has a companion target.',
    s_reco_h: 'Recommended configurations',
    s_reco_note: 'The busy example has "filter rate 02 5 60", which stopped the spammer of July 2026. All direct messages through the repeater share those 5 a minute, so when it is busy real ones are dropped too. Leave it out when nobody floods direct messages.',
    reco_typical_h: 'Typical public repeater',
    reco_busy_h: 'Busy or abused repeater',
    reco_busy_note: 'Note: "filter hash 2" stops every packet with 1-byte path hashes, also normal traffic from nodes that were never changed to 2 bytes. Leave that line out if such nodes depend on this repeater.',
    reco_noisy_h: 'Blocking a noisy channel',
    reco_noisy: 'Add the channel, then watch "filter" and "filter stats channel" to understand the effect. The repeater still receives the packets; it just stops forwarding them to other repeaters and companions.',

    tbl_id: 'ID', tbl_type: 'Type', tbl_maxhops: 'Max hops', tbl_limit: 'Limit', tbl_window: 'Window (s)',
    links_h: 'Related tools',
    go_used: 'Most used commands', go_cli: 'Filter CLI generator', go_tpl: 'Filter templates', go_usb: 'USB Setup', go_wiki: 'CLI Wiki',

    live_h: 'Manage your node live',
    live_intro: 'Connect a filter-capable node over USB and read, edit, and apply the filter directly.',
    live_connect: 'Connect', live_connecting: 'Connecting…',
    live_disconnect: 'Disconnect', live_apply: 'Apply to device', live_reread: 'Re-read from device',
    live_unsupported: 'Your browser does not support the Web Serial API. Please use Chrome or Edge on desktop.',
    live_nofilter: 'This device is connected but its firmware has no packet filter. Flash the custom DMC repeater firmware to use it.',
    live_applied: 'Filter applied to device.',
    live_stats_h: 'Live blocked counts', live_stats_refresh: 'Refresh stats',
    live_stats_auto: 'Auto-refresh on connect',
    live_stats_updated: 'updated {t}',
    live_stats_toast: 'Stats refreshed.', live_stats_error: 'Could not read stats from the device.',
    stat_hops: 'Hops', stat_rate: 'Rate', stat_channel: 'Channel', stat_hash: 'Hash', stat_malformed: 'Malformed',
  },
  nl: {
    intro: 'Het pakketfilter blokkeert selectief doorgestuurde pakketten op een DutchMeshCore-repeater, om het mesh schoon te houden. Deze pagina legt elke instelling uit en hoe je die gebruikt. Het is alleen beschikbaar in de aangepaste DMC-firmware.',
    bannerTitle: 'Aangepaste DMC-firmware',
    bannerSub: 'Het pakketfilter is alleen beschikbaar in de aangepaste DutchMeshCore-repeaterfirmware.',

    s_what_h: 'Wat het filter doet',
    s_what: 'Het filter kan doorgestuurde pakketten blokkeren op basis van hop-aantal, snelheidslimieten per type, minimale path-hash-grootte, groepskanaalnaam, ongeldige groepstekst en pakkettype. DMC v1.18.0.1 voegde een advertentievenster per afzender, geblokkeerde pad-prefixen, afzender- en tekstregels, een maximale berichtleeftijd en een dry-run-modus toe.',
    rule1: 'Het filter staat standaard uit; je moet het zelf inschakelen.',
    rule2: 'Alleen doorgestuurde pakketten worden gefilterd.',
    rule3: 'Direct gerouteerde pakketten omzeilen het filter (op dev-builds kijken de volledige-sleutelregels en "filter flow direct on" er wel naar), en prioriteitspakketten met bekende ACL-contacten zijn eveneens vrijgesteld.',

    s_enable_h: 'Inschakelen en resetten',
    s_enable: 'Gebruik "filter" om de status te tonen, "filter on" / "filter off" om te schakelen en "filter reset" om alle instellingen terug te zetten naar de standaardwaarden.',

    s_types_h: 'Pakkettypes',
    s_types: 'Hop- en snelheidslimieten richten zich op een pakkettype via het tweecijferige ID. "filter types" toont ze op het apparaat:',

    s_hops_h: 'Filteren op hop-aantal',
    s_hops: 'Een pakket dat het ingestelde aantal hops voor zijn type al heeft bereikt (of meer), wordt weggegooid; 0 blokkeert dat type. Stel een limiet in met "filter hops <type> <max>", bijv. "filter hops 05 16". Toon de huidige limieten met "filter hops". Standaardwaarden:',

    s_rate_h: 'Snelheidslimiet',
    s_rate: 'Begrenst hoeveel pakketten van een type binnen een tijdvenster worden doorgestuurd. Stel in met "filter rate <type> <limiet> <seconden>": "filter rate 05 20 60" staat 20 Group Text-pakketten per 60 seconden toe. Een limiet van 0 schakelt de snelheidslimiet voor dat type uit. Standaardwaarden:',
    s_rate_soft: 'Vanaf v1.18.0.1 is er een optionele zachte grens als vierde argument: "filter rate 05 20 60 15" stuurt tot 15 pakketten per venster gewoon door en laat daarna tussen 15 en 20 een groeiend deel vallen, in plaats van hard te stoppen bij 20. 0 (of weglaten) zet hem uit; hij moet onder de limiet blijven. Op builds vanaf v1.19.0 wordt Group Text als laatste geteld, na de geblokkeerde kanalen, de malformed-scan, de leeftijdsgrens en de afzender- en tekstregels, zodat verkeer dat daar al wegvalt het budget niet opmaakt.',

    s_channel_h: 'Kanalen blokkeren',
    s_channel: 'Voorkomt dat een repeater een druk groepskanaal doorstuurt: "filter channel add <naam>", "filter channel remove <naam>", "filter channel list". Je kunt maximaal 16 kanalen blokkeren. Group Text (GRP_TXT)-pakketten worden geraakt, en op dev-builds vanaf 18 december 2026 ook Group Data (GRP_DATA) op een geblokkeerd kanaal; de repeater ontvangt ze nog steeds; hij stuurt ze alleen niet door. Een naam is maximaal 31 tekens, inclusief de #. Builds vanaf v1.19.0 herkennen een geblokkeerd kanaal aan zijn sleutel: de kanaal-hash is maar één byte, dus ongeveer 1 op 256 andere kanalen heeft dezelfde, en oudere builds lieten die ook vallen. Kanalen die met oudere firmware zijn opgeslagen, worden na de update op sleutel herkend. "filter channel add hash <naam>" houdt de oude vergelijking op hash-byte; een kanaal opnieuw toevoegen wisselt de modus, en "filter channel list" toont het als "#test (5c hash)".',
    s_whitelist_h: 'Kanaal-whitelist (dev, 18 december 2026)',
    s_whitelist: 'De blokkeerlijst houdt het niet bij als er steeds nieuwe kanalen opduiken. Een repeater die maar een paar kanalen hoeft door te geven, zet die juist op een lijst: "filter whitelist add <#naam|Public>", "filter whitelist on", "filter whitelist list", "filter whitelist remove <naam>". Met de whitelist aan en minstens één kanaal erop worden groepstekst en groepsdata alleen op een vermeld kanaal doorgestuurd; een lege whitelist doet niets. Public en gevolgde kanalen zijn niet bijzonder: zet ze er ook op. Een gewone vermelding wordt herkend aan de sleutel, "add hash <#naam|Public>" alleen aan de hash-byte, en een privékanaal, dat geen #naam heeft, aan zijn hash-byte, bijvoorbeeld "add 5A" of "add 0x5a" (getoond als "5A (5A hash)"). De blokkeerlijst gaat voor, dry-run wordt gevolgd en andere pakkettypes worden nooit geraakt. Anders dan "filter allow", dat een afzender langs de regels laat, bepaalt de whitelist welke kanalen überhaupt worden doorgestuurd. Maximaal 16 kanalen; drops in "filter stats whitelist". Zodat een nieuw kanaal niet bij zijn eerste bericht wordt afgekapt, laat "filter whitelist limit <1-9999>" elk kanaal buiten de lijst zoveel groepspakketten per dag sturen; een kanaal dat erover gaat, blijft geblokkeerd tot de dag na de volgende dagelijkse controle ("filter whitelist limit hour <0-23>", UTC). Kanalen worden per hash-byte geteld, dus kanalen met dezelfde byte delen het budget (dev, 18 december 2026).',

    s_hash_h: 'Minimale path-hash-grootte',
    s_hash: 'Gooit pakketten weg waarvan de path-hash kleiner is dan het ingestelde aantal bytes: "filter hash <1|2|3>", standaard 1. Let op: "filter hash 2" blokkeert (stuurt niet door) alle legacy-pakketten die geen multibyte-paden gebruiken.',

    s_malformed_h: 'Filteren op ongeldige groepsberichten',
    s_malformed: 'Als dit aanstaat, worden berichten op het kanaal Public gecontroleerd op een tijdstempel binnen ±1 week (alleen als de klok van de repeater is ingesteld; ouder dan v1.18.0.1 controleert dit altijd, dus een repeater met een verkeerde klok blokkeert dan alles; tijdstempel 0 is altijd ongeldig), een geldige berichtstructuur, niet-lege tekst en geldige UTF-8: "filter malformed on" / "filter malformed off", standaard uit. Builds vanaf v1.19.0 laten pakketten met rust die de Public-sleutel niet kan openen (een privékanaal dat toevallig dezelfde hash-byte heeft); oudere builds lieten die vallen.',

    s_dryrun_h: 'Dry-run (vanaf v1.18.0.1)',
    s_dryrun: 'Twijfel je of een limiet klopt? "filter dryrun on" evalueert elke regel en telt elke drop precies zoals hij zou gebeuren, maar stuurt het pakket toch door. De statusregel eindigt dan op "(dry-run)". Kijk naar "filter stats <onderwerp>" en "filter stats air" (de zendtijd die de drops zouden besparen) en zet daarna "filter dryrun off" om af te dwingen. Dry-run wordt bewaard en blijft na een herstart staan.',

    s_advert_h: 'Advertentievenster per afzender (vanaf v1.18.0.1)',
    s_advert: 'De snelheidslimiet voor advertenties begrenst het totale budget, dus één node die elke paar minuten adverteert, gebruikt het op voor iedereen. "filter advert <uren>" stuurt de flood-advertentie van elke afzender hooguit eens per venster door (0-720 uur, 0 = uit), zodat elke node toch één keer doorkomt. Builds vanaf v1.19.0.1 houden afzenders bij in een vaste cache van 4 KB voor 2048 per venster ("cache N/2048"): die mist nooit een herhaling en houdt zelden een node tegen die nog niet doorkwam (ongeveer 2 op 100 bij 2048). Oudere builds hielden er 256 bij. "filter advert clear" wist ze. Drops staan in "filter stats advert".',

    s_path_h: 'Geblokkeerde pad-prefixen (vanaf v1.18.0.1)',
    s_path: 'Blijft één repeater stroomopwaarts rommel insturen, dan laat "filter path add <hex>" alles vallen wat via hem is doorgestuurd (2-8 hex-cijfers, maximaal 16 prefixen op dev-builds vanaf 18 december 2026, daarvoor 8). Vanaf v1.19.0.1 raakt een volledige repeater-ID die repeater bij pad-hashes van 2 en 3 bytes; vul op oudere builds precies zoveel cijfers in als de paden gebruiken (4 bij 2-byte-hashes). Hij wordt nooit ingekort tot één byte, die ongeveer 1 op de 256 repeaters delen; blokkeer dus ook het 2-cijferige prefix om hem ook bij 1-byte-verkeer te raken. Korte prefixen raken ook andere repeaters die zo beginnen. Drops per prefix: "filter stats path". "filter path first <1-3>" (dev, 18 december 2026) vergelijkt de prefixen alleen met de eerste hops van het pad, waar een pakket de mesh binnenkwam: verkeer uit een gebied valt weg, verkeer dat er alleen doorheen gaat niet; "off" vergelijkt weer elke hop. De afzender schrijft het begin van het pad, dus dit vermindert overlast en bewijst niets over de herkomst.',

    s_rules_h: 'Afzender- en tekstregels (vanaf v1.18.0.1)',
    s_rules: 'Voor één bot die een kanaal overspoelt dat je wilt houden: "filter sender add <naam> [secs] [prob]" en "filter text add <patroon> [secs] [prob]". secs 0 blokkeert, 1-65535 laat één passend bericht per zoveel seconden door; prob 1-100 laat de regel alleen over dat deel van de treffers beslissen. Eindig een naam op * voor een prefix; begin een tekstpatroon met ^ om alleen aan het begin te matchen. Regels worden van boven naar beneden gecontroleerd en de eerste die beslist, laat het pakket vallen. Maximaal 8 van elk, namen tot 15 en teksten tot 23 tekens; dev-builds vanaf 31 december 2026 nemen er op de meeste boards tot 64 van elk, 48 en 64 tekens lang. Ze lezen alleen Public plus maximaal 4 #kanalen op de volglijst ("filter watch add #naam"), matchen de naam in het bericht (geen geverifieerde identiteit) en rapporteren in "filter stats sender" / "filter stats text". Een privékanaal komt met zijn sleutel op de volglijst: "filter watch add ops <32 of 64 hex>" (de sleutel wordt nooit meer getoond; de lijst toont "ops (5f key)"). Sinds v1.19.0.1 kan een naam- of tekstpatroon ook [a-z] of [^0-9] (één teken uit een set), x{2,4} (een aantal), .{0,6} (willekeurige tekens), a|b (het een of het ander), $ aan het eind en \\c voor een letterlijk teken gebruiken; foute syntax wordt geweigerd. Sinds v1.19.0.1 staat \\s voor een spatie, die je in de CLI niet in een patroon kunt typen: "filter sender add .{0,64}\\s" blokkeert namen die op een spatie eindigen, een bekende manier om iemand na te doen.',

    s_allow_h: 'Uitzonderingen (v1.19.0.1+)',
    s_allow: 'Een uitzondering laat een afzender langs alle afzender- en tekstregels, bijvoorbeeld een clubstation dat door een vangnetregel heen moet: "filter allow add <afzender> [kanaal]", "filter allow remove <afzender> [kanaal]", "filter allow list". De afzender neemt dezelfde patronen als een afzenderregel; het kanaal is Public, een gevolgd kanaal of een #naam, of laat het weg voor elk kanaal dat de regels lezen. Snelheidslimieten, de leeftijdsgrens en kanaalblokkades gelden nog wel. Maximaal 8; treffers per uitzondering in "filter stats allow".',

    s_snr_h: 'Minimale SNR (v1.19.0.1+)',
    s_snr: 'Een flood die heel zwak binnenkomt, komt meestal van ver, waar andere repeaters dichterbij zijn en hem toch doorsturen. "filter snr <dB>" stuurt floods die zwakker dan die SNR binnenkomen niet meer door (-30 tot 20 dB in stappen van een kwart dB, "off" om uit te zetten). Direct-gerouteerde pakketten en prioriteitspakketten van ACL-contacten worden nooit geraakt. Een repeater aan de rand van de mesh is soms de enige die een zwakke node hoort, dus probeer het eerst in dry-run. Drops: "filter stats snr".',
    s_loop_h: 'Loopcontrole (dev, 18 december 2026)',
    s_loop: 'Een flood die een rondje over repeaters heeft gemaakt, bevat dezelfde repeater twee keer in zijn pad. "filter loop on" stuurt zulke floods niet meer door (standaard uit; "filter loop" toont de status). Alleen paden met 2- of 3-byte hashes worden gecontroleerd: met 1-byte hashes delen twee verschillende repeaters 1 op 256 keer een hash, dus een herhaling bewijst geen loop. Direct-gerouteerde pakketten en prioriteitspakketten van ACL-contacten worden nooit geraakt. De kerninstelling "set loop.detect" zoekt alleen naar de eigen ID van deze repeater; de loopcontrole vangt een loop tussen willekeurige repeaters onderweg. Hij werkt vóór de snelheidslimieten, dus een flood in een loop gebruikt nooit een snelheidsbudget op. Drops per pakkettype: "filter stats loop".',
    s_checks_h: 'Hops zonder scope, multipart en advertentietijd (dev, 18 december 2026)',
    s_checks: 'Drie kleine controles, standaard allemaal uit, voor firmware die "unscoped" en "multipart" onder "filter stats" noemt, of op nieuwere builds onder "filter help limits". "filter hops unscoped <type> <0-64|off>" voegt per type een tweede hop-limiet toe die alleen voor floods zonder scope geldt (een gewone flood, of een transport-flood met code 0): "filter hops unscoped 7 1" houdt logins zonder scope lokaal terwijl die met scope verder mogen. "filter multipart on" laat een MULTIPART-pakket ook de hop-limieten halen van het type dat het draagt; de huidige routering stuurt geen multipart-floods door, dus er valt nog niets weg te gooien. "filter advert time on" gooit een doorgestuurde advertentie weg die niet nieuwer is dan de vorige van dezelfde afzender (een herhaling) of meer dan de voorsprong vóór de klok van de repeater ligt ("filter advert time <minuten>", 1-10080, standaard 60; het toekomst-deel vraagt een ingestelde klok). Drops: "filter stats unscoped", "filter stats multipart" en de tweede regel van "filter stats advert".',
    s_flow_h: 'Limieten per gesprek (dev, 18 december 2026)',
    s_flow: 'De snelheidslimieten per type zijn gedeeld: twee nodes die elkaar steeds bevragen kunnen het hele REQ-budget opmaken. "filter flow on" geeft elk gesprek een eigen tokenemmer, gecontroleerd vóór de limiet per type. De klassen zijn req (REQ/RESPONSE), conv (TXT_MSG/PATH), group (groepstekst, per kanaal en eerste doorstuur-hop) en anon (logins); stel er een in met "filter flow <klasse> <burst> <secs>" (burst 0-255, 0 = klasse uit; bijvullen in 1-3600 s). Standaard: req 3/60s, conv 6/20s, group 10/12s, anon 4/150s. "filter flow direct on" begrenst ook direct-gerouteerde pakketten, en "filter flow acl <1-16>" maakt de emmer ruimer voor opgeslagen ACL-contacten (standaard 4). Een gesprek met een machinaal regelmatig ritme vult half zo snel bij. Drops per klasse: "filter stats flow".',
    s_key_h: 'Volledige-sleutelregels (dev, 18 december 2026)',
    s_key: 'Alle andere regels zien een node alleen aan de 1-byte hash voor zijn pakketten, die hij deelt met ongeveer één op de 256 nodes. Advertenties en logins dragen de volledige publieke sleutel, dus "filter key add <hex> [secs]" kan de advertenties en logins van één node blokkeren (geen secs, of 0) of afremmen (één pakket per secs) op het begin van zijn sleutel, 8-16 hex-tekens. Passen meerdere regels, dan beslist het langste prefix, zodat een smalle regel een uitzondering op een brede kan maken. Maximaal 16 regels; "filter key list [from]" toont ze in pagina\'s, "filter key remove <hex>" en "filter key clear" halen ze weg. Ze worden vóór alle andere regels gecontroleerd, ook voor direct gerouteerde logins, en alleen voor pakketten die deze repeater doorstuurt. Drops per regel: "filter stats key".',
    s_guard_h: 'Login-sweep en dode doelen (dev, 18 december 2026)',
    s_guard: 'Twee controles bovenop de limieten per gesprek. "filter flow sweep <targets 1-8> <minutes 1-1440>" laat één sleutel per venster op hoogstens zoveel verschillende nodes inloggen; opnieuw inloggen op een node die hij al gebruikte, mag altijd, en sleutels op de toegangslijst tellen niet mee. Een sleutel is gratis te maken, dus dit stopt een slordige of gescripte sweep, niet iemand die per node een nieuwe sleutel gebruikt. "filter flow dead <requests 1-50> <minutes 1-1440>" let op geflood verzoeken: na zoveel verzoeken van A naar B zonder antwoord laat hij er nog één per periode door tot B antwoordt. "off" zet ze uit (de standaard). Drops: "filter stats sweep" en "filter stats dead".',
    s_forged_h: 'Verzonnen hops (dev, 26 december 2026)',
    s_forged: 'Een afzender schrijft zelf het begin van zijn pad, dus spam kan hops bevatten die nooit zijn genomen. Eén generator achter de meeste spam op de Nederlandse kanalen zet er 3 tot 6 verzonnen hops voor, allemaal van één vaste lijst met hashes van echte repeaters. Eén zo\'n hop zegt niets; meerdere op rij wel. "filter forged add 011e,01c8,0490" vult een lijst van maximaal 128 hashes (4 of 6 hex-tekens, komma\'s zonder spaties), en een kanaalbericht of kanaaldata waarvan de eerste 3 hops er allemaal op staan, in welke volgorde ook, wordt niet doorgestuurd. "filter forged run <2-8>" verandert dat aantal; met "filter forged list", "remove" en "clear" beheer je de lijst. Die is leeg, en de regel staat uit, tot je hem vult. Het filterpaneel en de CLI-generator hebben een knop voor de lijst die tegen de Nederlandse generator is gemeten (52 hashes, 25 december 2026). Het zijn hashes van echte repeaters: een afzender van wie het verkeer echt bij drie ervan op rij begint, valt ook weg. Probeer het dus eerst in dry-run en haal de hashes weg waarmee echte routes bij jou in de buurt beginnen. Zet de lijst niet in "filter path": dat gooit alles weg wat door één van deze repeaters gaat. Een hash past alleen op hops van dezelfde breedte, 1-byte hops passen nooit, en andere pakkettypes blijven met rust. De generator kan zijn lijst altijd veranderen; dan werkt deze niet meer. "filter allow" kan geen uitzondering maken. Drops: "filter stats forged".',
    s_air_h: 'Zendtijd per buur (dev, 26 december 2026)',
    s_air: 'De repeater telt op hoe lang elke buur het afgelopen uur heeft gezonden: de laatste hop van een flood is de repeater van wie hij hem net hoorde. "filter air" toont ze, drukste eerst: "A1B2 11.4% over, C3D4 4.1%". De meter loopt altijd. Met "filter air gate on" (standaard uit) grijpt hij ook in: van een buur die de limiet bereikt, worden kanaalberichten, kanaaldata en advertenties niet meer doorgestuurd, tot genoeg van zijn zendtijd ouder is dan een uur. Directe berichten, logins en hun antwoorden, direct gerouteerde pakketten en kanalen op een actieve whitelist gaan er nog door. De limiet is "filter air limit <1-100|auto>": auto is de wettelijke zendtijd van de frequentie, 10% op 869,4-869,65 MHz; buiten 863-870 MHz is die er niet en doet de zendtijdlimiet niets tot je er zelf een instelt. Kijk eerst een paar dagen naar de cijfers voordat je dit aanzet, of gebruik dry-run. Een goed geplaatste repeater zendt vooral verkeer van anderen, een bericht dat hier wegvalt wordt ook niet doorgestuurd als er via een andere buur een kopie binnenkomt, en hops kunnen verzonnen zijn: dit is dus een aanwijzing en geen bewijs van een overtreding. Buren worden herkend aan de eerste 2 bytes van hun hash; floods met 1-byte hops tellen niet mee. Drops: "filter stats air gate". "filter stats air" is nog steeds de zendtijd die het hele filter bespaarde.',
    s_lite_h: 'STM32-repeaters (dev, 18 december 2026)',
    s_lite: 'De STM32-repeaters (wio-e5, wio-e5-mini, RAK3x72, Tiny Relay, Nucleo WL55JC) hebben 256 KB flash, te weinig voor elke regel. Hun builds laten de limieten per gesprek (met login-sweep en dode doelen), de kanaal-whitelist, de advertentietijd-controle, hop-limieten zonder scope, de multipart-controle, de volglijst, uitzonderingen, padmatching op de eerste hops, volledige-sleutelregels, de lijst met verzonnen hops en de zendtijd per buur weg. Zo\'n opdracht antwoordt "<name> not supported on this board" en ontbreekt in "filter help". Al het andere blijft, ook de berichtleeftijd en de padlijst van 16 prefixen. Het filterpaneel leest dit van de radio en zegt welke regels het board weglaat; instellingen van weggelaten regels in een sjabloon worden niet verstuurd.',

    s_age_h: 'Maximale berichtleeftijd (vanaf v1.18.0.1)',
    s_age: '"filter age <minuten>" laat groepsteksten op leesbare kanalen vallen waarvan de tijdstempel van de afzender verder van de klok van de repeater ligt dan de grens, in het verleden of de toekomst (1-10080, "off" om uit te zetten), zodat late, herhaalde of vooruit gedateerde berichten niet worden doorgestuurd. De klok van de repeater moet zijn ingesteld: tot dan toont "filter age" "(clock not set, inactive)". Berichten van telefoons met een verkeerde klok vallen ook weg, dus begin ruim (bijv. 60) en probeer het eerst in dry-run.',


    s_stats_h: 'Statistieken',
    s_stats: 'De statusregel "filter" toont het aantal geblokkeerde pakketten, bijv. "Filter on: Blocked [ Hops: 3 | Rate: 12 | Channel: 1 | Hash: 0 | Malformed: 2 ]". Alleen die vijf staan erin; wat de andere regels tegenhouden staat in "filter stats <onderwerp>". "filter count" toont de aantallen per type: "05: 2, 10" betekent dat pakkettype 05 (Group Text) 2 keer door de hop-limiet en 10 keer door de snelheidslimiet is geblokkeerd. "filter stats <onderwerp>" geeft details voor hops, rate, hash, channel, malformed en top, plus advert, path, air, sender, text en age vanaf v1.18.0.1, allow en snr op builds vanaf v1.19.0.1, en loop en whitelist op dev-builds vanaf 18 december 2026; unscoped, multipart, flow, sweep, dead en key op dev-builds vanaf 18 december 2026, en forged en air gate vanaf 26 december 2026. Firmware vanaf die datum groepeert zijn help: "filter help <group>" toont per groep de instellingen en stats-onderwerpen. Statistieken worden samen met de repeater-statistieken gereset.',

    s_persist_h: 'Blijvende configuratie',
    s_persist: 'Alle filterinstellingen worden opgeslagen in /filter_prefs en blijven na een herstart bewaard: de aan/uit-status, hop-limieten, snelheidslimieten en zachte grenzen, geblokkeerde kanalen, minimale hash-grootte, het filteren op ongeldige berichten, en vanaf v1.18.0.1 dry-run, het advertentievenster, pad-prefixen, afzender-/tekstregels, de volglijst en de leeftijdsgrens, vanaf v1.19.0.1 de uitzonderingen, de minimale SNR en sleutels van privékanalen, en op dev-builds vanaf 18 december 2026 de loopcontrole, de kanaal-whitelist en de andere regels van die datum en later. Bestanden van oudere firmware laden de nieuwe instellingen op hun standaardwaarden.',

    s_comp_h: 'Ontvangstfilter van de companion (DMC Companion, Meshcomod)',
    s_comp: 'De DMC Companion Filter- en Companion Observer-firmware (vanaf v1.18.0.1) en Meshcomod (EV Fork) hebben een eigen filter, met dezelfde regelengine en lijstsyntaxis. Het houdt rommel en ongewenste kanaalberichten weg uit de app, de webclient en het touchscreen, in plaats van te bepalen wat de mesh doorstuurt. Het staat standaard uit.',
    comp_tbl_reason: 'Controle', comp_tbl_verdict: 'Resultaat', comp_tbl_shown: 'Getoond in de app', comp_tbl_repeated: 'Doorgestuurd (repeat aan)',
    comp_drop: 'verwijderd', comp_hide: 'verborgen', comp_no: 'nee', comp_yes: 'ja',
    comp_row_junk: 'malformed, age, path', comp_row_personal: 'sender, text, echo',
    s_echo_h: 'Herhaalde berichten (echo)',
    s_echo: '"filter echo <minuten>" (1-1440, of "off") verbergt een kanaalbericht als dezelfde afzender en tekst in de laatste zoveel minuten al op dat kanaal zijn getoond. Het is bedoeld tegen opnames: iemand stuurt oude berichten opnieuw als nieuwe pakketten, en die herkent de gewone dubbelcontrole van de mesh niet. Spaties aan het begin en eind tellen niet mee. Het eerste bericht wordt altijd getoond, en na afloop van de tijd het volgende ook. Het geldt ook voor afzenders in "filter allow", want een opname draagt hun naam. Directe berichten worden nooit gecontroleerd, en je eigen berichten gaan gewoon de lucht in. "filter echo" toont hoeveel er verborgen zijn. Staat standaard uit; in de dev-builds van de DMC Companion (ook die met een webpagina) en de DMC Companion Observer vanaf januari 2027, en in Meshcomod (EV Fork) vanaf pre13.',
    s_comp_notes: 'Opdrachten: "filter", "filter on|off|reset", "filter malformed on|off", "filter age <minuten>|off", "filter path add|remove|list", "filter sender|text add|remove|list" en "filter stats <onderwerp>", via de opdrachtregel van de app, USB-serieel of remote CLI. Er zijn geen hops-, rate-, kanaal-, hash-, dry-run-, advertentie- of volglijstinstellingen: de inhoudscontroles lopen op elk kanaal waarvan de companion de sleutel heeft. Dev-builds van de DMC-companions vanaf 28 december 2026 kennen ook "filter allow", "filter key", "filter forged" en "filter path first"; "filter help" toont wat de jouwe heeft. Patroontekens als [a-z] en x{2,4} zitten niet in de stabiele v1.19.0: die neemt ze aan, maar zo\'n regel vindt nooit iets. Alleen flood-verkeer wordt gecontroleerd, nooit directe berichten. Het ruwe RX-log dat de radio naar de app stuurt, wordt niet gefilterd. De statusregel luidt "Filter on: Hidden [ Malformed | Age | Path | Sender | Text ]"; de instellingen staan in /cfilter.json. De Filter CLI-generator heeft een companion-doel.',
    s_reco_h: 'Aanbevolen configuraties',
    s_reco_note: 'In het drukke voorbeeld staat "filter rate 02 5 60", dat de spammer van juli 2026 tegenhield. Alle directe berichten via de repeater delen die 5 per minuut, dus bij drukte vallen ook echte berichten weg. Laat de regel weg als niemand directe berichten spamt.',
    reco_typical_h: 'Typische publieke repeater',
    reco_busy_h: 'Drukke of misbruikte repeater',
    reco_busy_note: 'Let op: "filter hash 2" houdt elk pakket met pad-hashes van 1 byte tegen, ook normaal verkeer van nodes die nooit op 2 bytes zijn gezet. Laat die regel weg als zulke nodes deze repeater nodig hebben.',
    reco_noisy_h: 'Een druk kanaal blokkeren',
    reco_noisy: 'Voeg het kanaal toe en houd daarna "filter" en "filter stats channel" in de gaten om het effect te zien. De repeater ontvangt de pakketten nog steeds; hij stopt alleen met doorsturen naar andere repeaters en companions.',

    tbl_id: 'ID', tbl_type: 'Type', tbl_maxhops: 'Max. hops', tbl_limit: 'Limiet', tbl_window: 'Venster (s)',
    links_h: 'Gerelateerde tools',
    go_used: 'Meest gebruikte commando\'s', go_cli: 'Filter CLI-generator', go_tpl: 'Filtersjablonen', go_usb: 'USB-instellingen', go_wiki: 'CLI-wiki',

    live_h: 'Je node live beheren',
    live_intro: 'Verbind een filter-geschikte node via USB en lees, bewerk en pas het filter direct toe.',
    live_connect: 'Verbinden', live_connecting: 'Verbinden…',
    live_disconnect: 'Verbinding verbreken', live_apply: 'Toepassen op apparaat', live_reread: 'Opnieuw inlezen',
    live_unsupported: 'Je browser ondersteunt de Web Serial API niet. Gebruik Chrome of Edge op een desktop.',
    live_nofilter: 'Dit apparaat is verbonden, maar de firmware heeft geen pakketfilter. Flash de aangepaste DMC-repeater-firmware om het te gebruiken.',
    live_applied: 'Filter toegepast op apparaat.',
    live_stats_h: 'Live geblokkeerde aantallen', live_stats_refresh: 'Statistieken verversen',
    live_stats_auto: 'Automatisch verversen bij verbinden',
    live_stats_updated: 'bijgewerkt om {t}',
    live_stats_toast: 'Statistieken bijgewerkt.', live_stats_error: 'Kon statistieken niet van het apparaat lezen.',
    stat_hops: 'Hops', stat_rate: 'Snelheid', stat_channel: 'Kanaal', stat_hash: 'Hash', stat_malformed: 'Ongeldig',
  },
  de: {
    intro: 'Der Paketfilter blockiert gezielt weitergeleitete Pakete auf einem DutchMeshCore-Repeater, um das Mesh sauber zu halten. Diese Seite erklärt jede Einstellung und ihre Anwendung. Er ist nur in der angepassten DMC-Firmware verfügbar.',
    bannerTitle: 'Angepasste DMC-Firmware',
    bannerSub: 'Der Paketfilter ist nur in der angepassten DutchMeshCore-Repeater-Firmware verfügbar.',

    s_what_h: 'Was der Filter macht',
    s_what: 'Der Filter kann weitergeleitete Pakete nach Hop-Anzahl, Ratenlimits pro Typ, minimaler Path-Hash-Größe, Gruppenkanalname, fehlerhaftem Gruppentext und Pakettyp blockieren. DMC v1.18.0.1 brachte ein Advert-Fenster pro Absender, blockierte Pfad-Präfixe, Absender- und Textregeln, ein maximales Nachrichtenalter und einen Dry-run-Modus.',
    rule1: 'Der Filter ist standardmäßig deaktiviert; du musst ihn aktivieren.',
    rule2: 'Nur weitergeleitete Pakete werden gefiltert.',
    rule3: 'Direkt geroutete Pakete umgehen den Filter (auf Dev-Builds prüfen die Vollschlüssel-Regeln und "filter flow direct on" sie doch), und Prioritätspakete mit bekannten ACL-Kontakten sind ebenfalls ausgenommen.',

    s_enable_h: 'Aktivieren und Zurücksetzen',
    s_enable: 'Nutze "filter", um den Status anzuzeigen, "filter on" / "filter off" zum Umschalten und "filter reset", um alle Einstellungen auf die Standardwerte zurückzusetzen.',

    s_types_h: 'Pakettypen',
    s_types: 'Hop- und Ratenlimits beziehen sich über die zweistellige ID auf einen Pakettyp. "filter types" listet sie auf dem Gerät auf:',

    s_hops_h: 'Filtern nach Hop-Anzahl',
    s_hops: 'Ein Paket, das die eingestellte Hop-Zahl für seinen Typ bereits erreicht hat (oder mehr), wird verworfen; 0 blockiert diesen Typ. Setze ein Limit mit "filter hops <Typ> <max>", z. B. "filter hops 05 16". Zeige die aktuellen Limits mit "filter hops". Standardwerte:',

    s_rate_h: 'Ratenlimit',
    s_rate: 'Begrenzt, wie viele Pakete eines Typs innerhalb eines Zeitfensters weitergeleitet werden. Konfiguriere mit "filter rate <Typ> <Limit> <Sekunden>": "filter rate 05 20 60" erlaubt 20 Group-Text-Pakete alle 60 Sekunden. Ein Limit von 0 deaktiviert das Ratenlimit für diesen Typ. Standardwerte:',
    s_rate_soft: 'Ab v1.18.0.1 gibt es eine optionale weiche Grenze als viertes Argument: "filter rate 05 20 60 15" leitet bis zu 15 Pakete pro Fenster normal weiter und verwirft danach zwischen 15 und 20 einen wachsenden Anteil, statt bei 20 hart zu stoppen. 0 (oder weglassen) schaltet sie aus; sie muss unter dem Limit bleiben. Auf Builds ab v1.19.0 wird Group Text zuletzt gezählt, nach den blockierten Kanälen, der Malformed-Prüfung, der Altersgrenze und den Absender- und Textregeln, damit dort schon verworfener Verkehr das Budget nicht aufbraucht.',

    s_channel_h: 'Kanäle blockieren',
    s_channel: 'Hindert einen Repeater daran, einen lauten Gruppenkanal weiterzuleiten: "filter channel add <Name>", "filter channel remove <Name>", "filter channel list". Bis zu 16 Kanäle können blockiert werden. Group-Text (GRP_TXT)-Pakete sind betroffen, und auf Dev-Builds ab dem 18. Dezember 2026 auch Group Data (GRP_DATA) auf einem blockierten Kanal; der Repeater empfängt sie weiterhin; er leitet sie nur nicht weiter. Ein Name hat höchstens 31 Zeichen, einschließlich #. Builds ab v1.19.0 erkennen einen blockierten Kanal an seinem Schlüssel: der Kanal-Hash ist nur ein Byte, etwa 1 von 256 anderen Kanälen teilt ihn also, und ältere Builds verwarfen auch diese. Mit älterer Firmware gespeicherte Einträge werden nach dem Update am Schlüssel erkannt. "filter channel add hash <Name>" behält den alten Vergleich per Hash-Byte; einen Kanal erneut hinzuzufügen wechselt den Modus, und "filter channel list" zeigt ihn als "#test (5c hash)".',
    s_whitelist_h: 'Kanal-Whitelist (Dev, 18. Dezember 2026)',
    s_whitelist: 'Die Sperrliste kommt nicht hinterher, wenn ständig neue Kanäle auftauchen. Ein Repeater, der nur wenige Kanäle tragen soll, listet stattdessen diese: "filter whitelist add <#name|Public>", "filter whitelist on", "filter whitelist list", "filter whitelist remove <Name>". Mit eingeschalteter Whitelist und mindestens einem Eintrag werden Gruppentext und Gruppendaten nur auf einem gelisteten Kanal weitergeleitet; eine leere Whitelist hat keine Wirkung. Public und beobachtete Kanäle sind nicht besonders: auch sie listen. Ein normaler Eintrag wird am Schlüssel erkannt, "add hash <#name|Public>" nur am Hash-Byte, und ein privater Kanal, der keinen #name hat, an seinem Hash-Byte, zum Beispiel "add 5A" oder "add 0x5a" (gelistet als "5A (5A hash)"). Die Sperrliste wird zuerst geprüft, Dry-run wird beachtet, und andere Pakettypen sind nie betroffen. Anders als "filter allow", das einen Absender an den Regeln vorbeilässt, entscheidet die Whitelist, welche Kanäle überhaupt weitergeleitet werden. Bis zu 16 Kanäle; Drops in "filter stats whitelist". Damit ein neuer Kanal nicht bei seiner ersten Nachricht abgeschnitten wird, lässt "filter whitelist limit <1-9999>" jeden nicht gelisteten Kanal so viele Gruppenpakete pro Tag senden; ein Kanal darüber bleibt bis zum Tag nach der nächsten täglichen Prüfung gesperrt ("filter whitelist limit hour <0-23>", UTC). Kanäle werden per Hash-Byte gezählt, Kanäle mit demselben Byte teilen sich das Budget (Dev, 18. Dezember 2026).',

    s_hash_h: 'Minimale Path-Hash-Größe',
    s_hash: 'Verwirft Pakete, deren Path-Hash kleiner ist als die konfigurierte Anzahl Bytes: "filter hash <1|2|3>", Standard 1. Beachte: "filter hash 2" blockiert (leitet nicht weiter) alle Legacy-Pakete, die keine Multibyte-Pfade verwenden.',

    s_malformed_h: 'Filtern fehlerhafter Gruppennachrichten',
    s_malformed: 'Wenn aktiv, werden Nachrichten auf dem Kanal Public geprüft auf einen Zeitstempel innerhalb von ±1 Woche (nur wenn die Uhr des Repeaters gestellt ist; älter als v1.18.0.1 prüft das immer, ein Repeater mit falscher Uhr blockiert dann alles; Zeitstempel 0 ist immer ungültig), eine gültige Nachrichtenstruktur, nicht leeren Text und gültiges UTF-8: "filter malformed on" / "filter malformed off", Standard aus. Builds ab v1.19.0 lassen Pakete in Ruhe, die der Public-Schlüssel nicht öffnen kann (ein privater Kanal, der zufällig dasselbe Hash-Byte hat); ältere Builds verwarfen sie.',

    s_dryrun_h: 'Dry-run (ab v1.18.0.1)',
    s_dryrun: 'Unsicher, ob ein Limit passt? "filter dryrun on" wertet jede Regel aus und zählt jeden Drop genau so, wie er passieren würde, leitet das Paket aber trotzdem weiter. Die Statuszeile endet dann auf "(dry-run)". Beobachte "filter stats <Thema>" und "filter stats air" (die Sendezeit, die die Drops sparen würden), dann "filter dryrun off" zum Erzwingen. Dry-run wird gespeichert und übersteht einen Neustart.',

    s_advert_h: 'Advert-Fenster pro Absender (ab v1.18.0.1)',
    s_advert: 'Das Advert-Ratenlimit begrenzt das Gesamtbudget, also verbraucht ein Knoten, der alle paar Minuten advertet, es für alle. "filter advert <Stunden>" leitet das Flood-Advert jedes Absenders höchstens einmal pro Fenster weiter (0-720 h, 0 = aus), sodass jeder Knoten trotzdem einmal durchkommt. Builds ab v1.19.0.1 halten Absender in einem festen 4-KB-Cache für 2048 pro Fenster ("cache N/2048"): er verpasst nie eine Wiederholung und hält selten einen Node zurück, der noch nicht durchkam (etwa 2 von 100 bei 2048). Ältere Builds hielten 256. "filter advert clear" vergisst sie. Drops stehen in "filter stats advert".',

    s_path_h: 'Blockierte Pfad-Präfixe (ab v1.18.0.1)',
    s_path: 'Wenn ein vorgelagerter Repeater ständig Müll einspeist, verwirft "filter path add <hex>" alles, was über ihn weitergeleitet wurde (2-8 Hex-Ziffern, bis zu 16 Präfixe auf Dev-Builds ab dem 18. Dezember 2026, davor 8). Ab v1.19.0.1 trifft eine vollständige Repeater-ID diesen Repeater bei Pfad-Hashes von 2 und 3 Byte; gib auf älteren Builds genau so viele Ziffern ein, wie die Pfade verwenden (4 bei 2-Byte-Hashes). Sie wird nie auf ein Byte gekürzt, das sich etwa 1 von 256 Repeatern teilen; um ihn auch bei 1-Byte-Verkehr zu treffen, blockiere zusätzlich sein 2-stelliges Präfix. Kurze Präfixe treffen auch andere Repeater mit gleichem Anfang. Drops pro Präfix: "filter stats path". "filter path first <1-3>" (Dev, 18. Dezember 2026) vergleicht die Präfixe nur mit den ersten Hops des Pfads, über die ein Paket ins Mesh kam: Verkehr aus einem Gebiet fällt weg, Verkehr, der nur hindurchläuft, nicht; "off" vergleicht wieder jeden Hop. Der Absender schreibt den Pfadanfang, daher mindert das Störungen und beweist nichts über die Herkunft.',

    s_rules_h: 'Absender- und Textregeln (ab v1.18.0.1)',
    s_rules: 'Für einen Bot, der einen Kanal flutet, den du behalten willst: "filter sender add <Name> [secs] [prob]" und "filter text add <Muster> [secs] [prob]". secs 0 blockiert, 1-65535 lässt eine passende Nachricht pro so vielen Sekunden durch; prob 1-100 lässt die Regel nur über diesen Anteil der Treffer entscheiden. Name mit * beenden für ein Präfix; Textmuster mit ^ beginnen, um nur am Anfang zu suchen. Regeln werden von oben nach unten geprüft, die erste, die entscheidet, verwirft das Paket. Je bis zu 8, Namen bis 15 und Texte bis 23 Zeichen; Dev-Builds ab dem 31. Dezember 2026 nehmen auf den meisten Boards je bis zu 64, 48 und 64 Zeichen lang. Sie lesen nur Public plus bis zu 4 #Kanäle der Beobachtungsliste ("filter watch add #Name"), vergleichen den Namen in der Nachricht (keine geprüfte Identität) und berichten in "filter stats sender" / "filter stats text". Ein privater Kanal kommt per Schlüssel auf die Beobachtungsliste: "filter watch add ops <32 oder 64 Hex>" (der Schlüssel wird nie wieder angezeigt; die Liste zeigt "ops (5f key)"). Seit v1.19.0.1 kann ein Namens- oder Textmuster auch [a-z] oder [^0-9] (ein Zeichen aus einer Menge), x{2,4} (eine Anzahl), .{0,6} (beliebige Zeichen), a|b (das eine oder andere), $ am Ende und \\c für ein wörtliches Zeichen verwenden; fehlerhafte Syntax wird abgelehnt. Seit v1.19.0.1 steht \\s für ein Leerzeichen, das die CLI in einem Muster nicht annimmt: "filter sender add .{0,64}\\s" blockiert Namen, die auf ein Leerzeichen enden, eine gängige Art, sich als jemand anderes auszugeben.',

    s_allow_h: 'Ausnahmen (v1.19.0.1+)',
    s_allow: 'Eine Ausnahme lässt einen Absender an allen Absender- und Textregeln vorbei, zum Beispiel eine Clubstation, die durch eine Auffangregel muss: "filter allow add <Absender> [Kanal]", "filter allow remove <Absender> [Kanal]", "filter allow list". Der Absender nimmt dieselben Muster wie eine Absenderregel; der Kanal ist Public, ein beobachteter Kanal oder ein #name, oder weglassen für jeden Kanal, den die Regeln lesen. Ratenlimits, die Altersgrenze und Kanalsperren gelten weiter. Bis zu 8; Treffer pro Ausnahme in "filter stats allow".',

    s_snr_h: 'Mindest-SNR (v1.19.0.1+)',
    s_snr: 'Ein sehr schwach empfangener Flood kommt meist von weit her, wo andere Repeater näher sind und ihn ohnehin weiterleiten. "filter snr <dB>" leitet Floods unter diesem SNR nicht mehr weiter (-30 bis 20 dB in Viertel-dB-Schritten, "off" zum Abschalten). Direkt geroutete Pakete und Prioritätspakete von ACL-Kontakten sind nie betroffen. Ein Repeater am Rand des Mesh ist manchmal der einzige, der einen schwachen Node hört, also zuerst im Dry-run testen. Drops: "filter stats snr".',
    s_loop_h: 'Schleifenprüfung (Dev, 18. Dezember 2026)',
    s_loop: 'Ein Flood, der eine Schleife über Repeater gelaufen ist, trägt denselben Repeater zweimal im Pfad. "filter loop on" leitet solche Floods nicht mehr weiter (standardmäßig aus; "filter loop" zeigt den Zustand). Nur Pfade mit 2- oder 3-Byte-Hashes werden geprüft: bei 1-Byte-Hashes teilen zwei verschiedene Repeater in 1 von 256 Fällen einen Hash, eine Wiederholung beweist also keine Schleife. Direkt geroutete Pakete und Prioritätspakete von ACL-Kontakten sind nie betroffen. Die Kerneinstellung "set loop.detect" sucht nur nach der eigenen ID dieses Repeaters; die Schleifenprüfung erkennt eine Schleife zwischen beliebigen Repeatern unterwegs. Sie läuft vor den Ratenlimits, ein Flood in einer Schleife verbraucht also nie ein Ratenbudget. Drops pro Pakettyp: "filter stats loop".',
    s_checks_h: 'Hops ohne Scope, Multipart und Advert-Zeit (Dev, 18. Dezember 2026)',
    s_checks: 'Drei kleine Prüfungen, standardmäßig alle aus, für Firmware, die "unscoped" und "multipart" unter "filter stats" nennt, oder auf neueren Builds unter "filter help limits". "filter hops unscoped <Typ> <0-64|off>" fügt pro Typ ein zweites Hop-Limit hinzu, das nur für Floods ohne Scope gilt (ein normaler Flood oder ein Transport-Flood mit Code 0): "filter hops unscoped 7 1" hält Logins ohne Scope lokal, während solche mit Scope weiter reisen. "filter multipart on" lässt ein MULTIPART-Paket auch die Hop-Limits des getragenen Typs einhalten; das heutige Routing leitet keine Multipart-Floods weiter, es gibt also noch nichts zu verwerfen. "filter advert time on" verwirft ein weitergeleitetes Advert, das nicht neuer ist als das letzte desselben Absenders (eine Wiederholung) oder mehr als die Toleranz vor der Uhr des Repeaters liegt ("filter advert time <Minuten>", 1-10080, Standard 60; der Zukunftsteil braucht eine gestellte Uhr). Drops: "filter stats unscoped", "filter stats multipart" und die zweite Zeile von "filter stats advert".',
    s_flow_h: 'Limits pro Fluss (Dev, 18. Dezember 2026)',
    s_flow: 'Die Ratenlimits pro Typ sind geteilt: zwei Nodes, die sich ständig abfragen, können das ganze REQ-Budget aufbrauchen. "filter flow on" gibt jedem Gespräch einen eigenen Token-Bucket, geprüft vor dem Limit pro Typ. Die Klassen sind req (REQ/RESPONSE), conv (TXT_MSG/PATH), group (Gruppentext, pro Kanal und erstem Weiterleitungs-Hop) und anon (Logins); eine einstellen mit "filter flow <Klasse> <burst> <secs>" (Burst 0-255, 0 = Klasse aus; Auffüllen in 1-3600 s). Standard: req 3/60s, conv 6/20s, group 10/12s, anon 4/150s. "filter flow direct on" begrenzt auch direkt geroutete Pakete, und "filter flow acl <1-16>" vergrößert den Bucket für gespeicherte ACL-Kontakte (Standard 4). Ein Fluss mit maschinenhaft gleichmäßigem Takt füllt halb so schnell auf. Drops pro Klasse: "filter stats flow".',
    s_key_h: 'Vollschlüssel-Regeln (Dev, 18. Dezember 2026)',
    s_key: 'Alle anderen Regeln sehen einen Node nur am 1-Byte-Hash vor seinen Paketen, den er mit etwa einem von 256 Nodes teilt. Adverts und Logins tragen den vollen öffentlichen Schlüssel, daher kann "filter key add <hex> [secs]" die Adverts und Logins eines Nodes über den Anfang seines Schlüssels (8-16 Hex-Ziffern) blockieren (ohne secs oder 0) oder drosseln (ein Paket pro secs). Passen mehrere Regeln, entscheidet das längste Präfix, so kann eine schmale Regel eine Ausnahme von einer breiten machen. Bis zu 16 Regeln; "filter key list [from]" zeigt sie seitenweise, "filter key remove <hex>" und "filter key clear" entfernen sie. Sie werden vor allen anderen Regeln geprüft, auch bei direkt gerouteten Logins, und nur für Pakete, die dieser Repeater weiterleitet. Drops pro Regel: "filter stats key".',
    s_guard_h: 'Login-Sweep und tote Ziele (Dev, 18. Dezember 2026)',
    s_guard: 'Zwei Prüfungen zusätzlich zu den Limits pro Fluss. "filter flow sweep <targets 1-8> <minutes 1-1440>" lässt einen Schlüssel sich pro Fenster bei höchstens so vielen verschiedenen Nodes anmelden; erneutes Anmelden bei einem schon genutzten Node geht immer, und Schlüssel auf der Zugriffsliste sind ausgenommen. Ein Schlüssel ist kostenlos, daher stoppt das einen nachlässigen oder geskripteten Sweep, nicht jemanden, der pro Node einen neuen Schlüssel nutzt. "filter flow dead <requests 1-50> <minutes 1-1440>" beobachtet geflutete Anfragen: nach so vielen Anfragen von A an B ohne Antwort lässt er nur noch eine pro Zeitraum durch, bis B antwortet. "off" schaltet sie aus (Standard). Drops: "filter stats sweep" und "filter stats dead".',
    s_forged_h: 'Erfundene Hops (Dev, 26. Dezember 2026)',
    s_forged: 'Ein Absender schreibt den Anfang seines Pfads selbst, daher kann Spam Hops enthalten, die nie genommen wurden. Ein Generator hinter dem meisten Spam auf den niederländischen Kanälen setzt 3 bis 6 erfundene Hops davor, alle aus einer festen Liste mit Hashes echter Repeater. Ein solcher Hop sagt nichts, mehrere hintereinander schon. "filter forged add 011e,01c8,0490" füllt eine Liste mit bis zu 128 Hashes (4 oder 6 Hex-Ziffern, Kommas ohne Leerzeichen), und eine Kanalnachricht oder Kanaldaten, deren erste 3 Hops in beliebiger Reihenfolge alle darauf stehen, werden nicht weitergeleitet. "filter forged run <2-8>" ändert diese Zahl; mit "filter forged list", "remove" und "clear" verwaltest du die Liste. Sie ist leer und die Regel aus, bis du sie füllst. Das Filter-Panel und der CLI-Generator haben einen Knopf für die Liste, die gegen den niederländischen Generator gemessen wurde (52 Hashes, 25. Dezember 2026). Es sind Hashes echter Repeater: Ein Absender, dessen Verkehr wirklich bei drei davon hintereinander beginnt, wird auch verworfen. Teste es also erst im Dry-Run und entferne die Hashes, mit denen echte Routen in deiner Nähe beginnen. Trage die Liste nicht bei "filter path" ein: Das verwirft alles, was über einen dieser Repeater läuft. Ein Hash passt nur auf Hops derselben Breite, 1-Byte-Hops passen nie, und andere Pakettypen bleiben unberührt. Der Generator kann seine Liste jederzeit ändern; dann wirkt diese nicht mehr. "filter allow" kann keine Ausnahme machen. Drops: "filter stats forged".',
    s_air_h: 'Sendezeit pro Nachbar (Dev, 26. Dezember 2026)',
    s_air: 'Der Repeater summiert, wie lange jeder Nachbar in der letzten Stunde gesendet hat: Der letzte Hop eines Floods ist der Repeater, von dem er gerade gehört wurde. "filter air" listet sie auf, der aktivste zuerst: "A1B2 11.4% over, C3D4 4.1%". Die Messung läuft immer. Mit "filter air gate on" (standardmäßig aus) greift er auch ein: Von einem Nachbarn, der das Limit erreicht, werden Kanalnachrichten, Kanaldaten und Adverts nicht mehr weitergeleitet, bis genug seiner Sendezeit älter als eine Stunde ist. Direktnachrichten, Logins und deren Antworten, direkt geroutete Pakete und Kanäle auf einer aktiven Whitelist kommen weiter durch. Das Limit ist "filter air limit <1-100|auto>": auto ist der gesetzliche Duty Cycle der Frequenz, 10 % auf 869,4-869,65 MHz; außerhalb von 863-870 MHz gibt es keinen, und die Sperre bewirkt nichts, bis du selbst ein Limit setzt. Beobachte die Werte erst ein paar Tage, bevor du die Sperre einschaltest, oder nutze den Dry-Run. Ein gut gelegener Repeater sendet vor allem fremden Verkehr, eine hier verworfene Nachricht wird auch dann nicht weitergeleitet, wenn eine Kopie über einen anderen Nachbarn ankommt, und Hops können erfunden sein: Das ist also ein Hinweis und kein Beweis für einen Verstoß. Nachbarn werden an den ersten 2 Bytes ihres Hashes unterschieden; Floods mit 1-Byte-Hops zählen nicht mit. Drops: "filter stats air gate". "filter stats air" ist weiterhin die Sendezeit, die der ganze Filter gespart hat.',
    s_lite_h: 'STM32-Repeater (Dev, 18. Dezember 2026)',
    s_lite: 'Die STM32-Repeater (wio-e5, wio-e5-mini, RAK3x72, Tiny Relay, Nucleo WL55JC) haben 256 KB Flash, zu wenig für jede Regel. Ihre Builds lassen die Limits pro Fluss (mit Login-Sweep und toten Zielen), die Kanal-Whitelist, die Advert-Zeitprüfung, Hop-Limits ohne Scope, die Multipart-Prüfung, die Beobachtungsliste, Ausnahmen, den Pfadabgleich mit den ersten Hops, Vollschlüssel-Regeln, die Liste erfundener Hops und die Sendezeit pro Nachbar weg. Ein solcher Befehl antwortet "<name> not supported on this board" und fehlt in "filter help". Alles andere bleibt, auch das Nachrichtenalter und die Pfadliste mit 16 Präfixen. Das Filter-Panel liest das vom Funkgerät und sagt, welche Regeln das Board weglässt; Einstellungen weggelassener Regeln in einer Vorlage werden nicht gesendet.',

    s_age_h: 'Maximales Nachrichtenalter (ab v1.18.0.1)',
    s_age: '"filter age <Minuten>" verwirft Gruppentexte auf lesbaren Kanälen, deren Absender-Zeitstempel weiter von der Uhr des Repeaters entfernt ist als die Grenze, in der Vergangenheit oder der Zukunft (1-10080, "off" zum Abschalten), damit verspätete, wiederholte oder vordatierte Nachrichten nicht weitergeleitet werden. Die Uhr des Repeaters muss gestellt sein: bis dahin zeigt "filter age" "(clock not set, inactive)". Nachrichten von Telefonen mit falscher Uhr fallen ebenfalls weg, also großzügig beginnen (z. B. 60) und zuerst im Dry-run testen.',


    s_stats_h: 'Statistiken',
    s_stats: 'Die Statuszeile "filter" zeigt die blockierten Zähler, z. B. "Filter on: Blocked [ Hops: 3 | Rate: 12 | Channel: 1 | Hash: 0 | Malformed: 2 ]". Nur diese fünf stehen darin; was die anderen Regeln verwerfen, zeigt "filter stats <Thema>". "filter count" zeigt die Zähler pro Typ: "05: 2, 10" bedeutet, dass bei Pakettyp 05 (Group Text) 2 durch das Hop-Limit und 10 durch das Ratenlimit blockiert wurden. "filter stats <Thema>" zeigt Details zu hops, rate, hash, channel, malformed und top, ab v1.18.0.1 zusätzlich advert, path, air, sender, text und age, auf Builds ab v1.19.0.1 allow und snr, und auf Dev-Builds ab dem 18. Dezember 2026 loop und whitelist; unscoped, multipart, flow, sweep, dead und key auf Dev-Builds ab dem 18. Dezember 2026, und forged und air gate ab dem 26. Dezember 2026. Firmware ab diesem Datum gruppiert ihre Hilfe: "filter help <group>" listet pro Gruppe die Einstellungen und Stats-Themen. Die Statistiken werden zusammen mit den Repeater-Statistiken zurückgesetzt.',

    s_persist_h: 'Dauerhafte Konfiguration',
    s_persist: 'Alle Filtereinstellungen werden in /filter_prefs gespeichert und überstehen Neustarts: der Aktiv-Status, Hop-Limits, Ratenlimits und weiche Grenzen, blockierte Kanäle, minimale Hash-Größe, das Filtern fehlerhafter Nachrichten und ab v1.18.0.1 Dry-run, das Advert-Fenster, Pfad-Präfixe, Absender-/Textregeln, die Beobachtungsliste und die Altersgrenze, und seit v1.19.0.1 die Ausnahmen, das Mindest-SNR und private Kanalschlüssel, und auf Dev-Builds ab dem 18. Dezember 2026 die Schleifenprüfung, die Kanal-Whitelist und die anderen Regeln von diesem Datum und später. Dateien älterer Firmware laden die neuen Einstellungen mit ihren Standardwerten.',

    s_comp_h: 'Empfangsfilter des Companions (DMC Companion, Meshcomod)',
    s_comp: 'Die DMC-Companion-Filter- und Companion-Observer-Firmware (ab v1.18.0.1) und Meshcomod (EV Fork) haben einen eigenen Filter mit derselben Regel-Engine und Listensyntax. Er hält Müll und unerwünschte Kanalnachrichten von der App, dem Webclient und dem Touchscreen fern, statt zu entscheiden, was das Mesh weiterleitet. Er ist standardmäßig aus.',
    comp_tbl_reason: 'Prüfung', comp_tbl_verdict: 'Ergebnis', comp_tbl_shown: 'In der App angezeigt', comp_tbl_repeated: 'Weitergeleitet (repeat an)',
    comp_drop: 'verworfen', comp_hide: 'ausgeblendet', comp_no: 'nein', comp_yes: 'ja',
    comp_row_junk: 'malformed, age, path', comp_row_personal: 'sender, text, echo',
    s_echo_h: 'Wiederholte Nachrichten (Echo)',
    s_echo: '"filter echo <Minuten>" (1-1440, oder "off") blendet eine Kanalnachricht aus, wenn derselbe Absender und Text in den letzten so vielen Minuten auf diesem Kanal schon angezeigt wurden. Gedacht ist es gegen Aufnahmen: Jemand sendet alte Nachrichten als neue Pakete noch einmal, und die erkennt die normale Duplikatprüfung des Mesh nicht. Leerzeichen am Anfang und Ende zählen nicht. Die erste Nachricht wird immer angezeigt, nach Ablauf der Zeit auch die nächste. Es gilt auch für Absender in "filter allow", denn eine Aufnahme trägt ihren Namen. Direktnachrichten werden nie geprüft, und deine eigenen Nachrichten gehen normal hinaus. "filter echo" zeigt, wie viele ausgeblendet wurden. Standardmäßig aus; in den Dev-Builds des DMC Companion (auch dem mit Webseite) und des DMC Companion Observer ab Januar 2027, und in Meshcomod (EV Fork) ab pre13.',
    s_comp_notes: 'Befehle: "filter", "filter on|off|reset", "filter malformed on|off", "filter age <Minuten>|off", "filter path add|remove|list", "filter sender|text add|remove|list" und "filter stats <Thema>", über die Befehlszeile der App, USB-seriell oder Remote-CLI. Es gibt keine Hops-, Rate-, Kanal-, Hash-, Dry-run-, Advert- oder Beobachtungslisten-Einstellungen: die Inhaltsprüfungen laufen auf jedem Kanal, dessen Schlüssel der Companion hat. Dev-Builds der DMC-Companions ab dem 28. Dezember 2026 kennen auch "filter allow", "filter key", "filter forged" und "filter path first"; "filter help" zeigt, was deiner hat. Musterzeichen wie [a-z] und x{2,4} fehlen in der stabilen v1.19.0: Sie nimmt sie an, aber so eine Regel trifft nie. Nur Flood-Verkehr wird geprüft, nie Direktnachrichten. Das rohe RX-Log, das das Funkmodul an die App schickt, wird nicht gefiltert. Die Statuszeile lautet "Filter on: Hidden [ Malformed | Age | Path | Sender | Text ]"; die Einstellungen liegen in /cfilter.json. Der Filter-CLI-Generator hat ein Companion-Ziel.',
    s_reco_h: 'Empfohlene Konfigurationen',
    s_reco_note: 'Das Beispiel für den ausgelasteten Repeater enthält "filter rate 02 5 60", das den Spammer vom Juli 2026 gestoppt hat. Alle Direktnachrichten über den Repeater teilen sich diese 5 pro Minute, bei viel Verkehr fallen also auch echte weg. Lass die Regel weg, wenn niemand Direktnachrichten spammt.',
    reco_typical_h: 'Typischer öffentlicher Repeater',
    reco_busy_h: 'Ausgelasteter oder missbrauchter Repeater',
    reco_busy_note: 'Hinweis: "filter hash 2" hält jedes Paket mit 1-Byte-Pfad-Hashes an, auch normalen Verkehr von Nodes, die nie auf 2 Byte gestellt wurden. Lass die Zeile weg, wenn solche Nodes auf diesen Repeater angewiesen sind.',
    reco_noisy_h: 'Einen lauten Kanal blockieren',
    reco_noisy: 'Füge den Kanal hinzu und beobachte dann "filter" und "filter stats channel", um den Effekt zu verstehen. Der Repeater empfängt die Pakete weiterhin; er leitet sie nur nicht mehr an andere Repeater und Companions weiter.',

    tbl_id: 'ID', tbl_type: 'Typ', tbl_maxhops: 'Max. Hops', tbl_limit: 'Limit', tbl_window: 'Fenster (s)',
    links_h: 'Verwandte Tools',
    go_used: 'Meistgenutzte Befehle', go_cli: 'Filter-CLI-Generator', go_tpl: 'Filtervorlagen', go_usb: 'USB Setup', go_wiki: 'CLI-Wiki',

    live_h: 'Deinen Knoten live verwalten',
    live_intro: 'Verbinde einen filterfähigen Knoten über USB und lies, bearbeite und wende den Filter direkt an.',
    live_connect: 'Verbinden', live_connecting: 'Verbinde…',
    live_disconnect: 'Trennen', live_apply: 'Auf Gerät anwenden', live_reread: 'Erneut einlesen',
    live_unsupported: 'Dein Browser unterstützt die Web Serial API nicht. Bitte nutze Chrome oder Edge am Desktop.',
    live_nofilter: 'Dieses Gerät ist verbunden, aber seine Firmware hat keinen Paketfilter. Flashe die angepasste DMC-Repeater-Firmware, um ihn zu nutzen.',
    live_applied: 'Filter auf das Gerät angewendet.',
    live_stats_h: 'Live blockierte Anzahlen', live_stats_refresh: 'Statistiken aktualisieren',
    live_stats_auto: 'Beim Verbinden automatisch aktualisieren',
    live_stats_updated: 'aktualisiert um {t}',
    live_stats_toast: 'Statistiken aktualisiert.', live_stats_error: 'Statistiken konnten nicht vom Gerät gelesen werden.',
    stat_hops: 'Hops', stat_rate: 'Rate', stat_channel: 'Kanal', stat_hash: 'Hash', stat_malformed: 'Fehlerhaft',
  },
} as const)

const LS_AUTO_STATS = 'meshcore-filter-autostats'

// Firmware defaults, sourced from the shared model so they match the device.
const DEFAULTS = defaultFilterSettings()

const TYPICAL_CONFIG = 'filter on\nfilter hash 1\nfilter malformed on\nfilter rate 05 20 60\nfilter rate 02 20 60\nfilter hops 05 32'
const BUSY_CONFIG = 'filter on\nfilter hash 2\nfilter malformed on\nfilter rate 05 10 60\nfilter rate 02 5 60\nfilter rate 04 5 60\nfilter advert 24\nfilter hops 05 16\nfilter hops 04 8'

/** The sections of the page: language-independent ids, titles in the chosen language (also used by the search). */
const SECTION_KEYS = [['live', 'live_h'], ['what', 's_what_h'], ['enable', 's_enable_h'], ['types', 's_types_h'], ['hops', 's_hops_h'], ['rate', 's_rate_h'], ['channel', 's_channel_h'], ['whitelist', 's_whitelist_h'], ['hash', 's_hash_h'], ['malformed', 's_malformed_h'], ['dry-run', 's_dryrun_h'], ['advert', 's_advert_h'], ['blocked-paths', 's_path_h'], ['rules', 's_rules_h'], ['allow', 's_allow_h'], ['snr', 's_snr_h'], ['loop', 's_loop_h'], ['checks', 's_checks_h'], ['flow', 's_flow_h'], ['sweep-dead', 's_guard_h'], ['key-rules', 's_key_h'], ['forged', 's_forged_h'], ['air', 's_air_h'], ['stm32', 's_lite_h'], ['age', 's_age_h'], ['stats', 's_stats_h'], ['persist', 's_persist_h'], ['companion', 's_comp_h'], ['recommended', 's_reco_h'], ['related', 'links_h']] as const

export function pageSections(lang: Lang): PageSection[] {
  const c = pickCopy(copy, lang)
  return SECTION_KEYS.map(([id, key]) => ({ id, title: c[key] }))
}

export default function FilterGuidePage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)

  const { supported, state, device, busy, connect, disconnect, setData, sendCommand, updateDevice, readFilter } = useSerialDevice()
  const { toasts, toast } = useToast()
  const [blocked, setBlocked] = useState<FilterBlockedCounts | null>(null)
  const [perType, setPerType] = useState<Record<number, { hops: number; rate: number }>>({})
  const [statsAt, setStatsAt] = useState<string | null>(null)
  const [autoStats, setAutoStats] = useState<boolean>(() => localStorage.getItem(LS_AUTO_STATS) !== 'off')

  async function refreshStats(notify = true) {
    try {
      const b = parseFilterBlockedCounts(await sendCommand('filter'))
      const pt = parseFilterCount(await sendCommand('filter count'))
      setBlocked(b)
      setPerType(pt)
      setStatsAt(new Date().toLocaleTimeString())
      if (notify) toast(c.live_stats_toast, 'ok')
    } catch {
      if (notify) toast(c.live_stats_error, 'err')
    }
  }

  // Persist the auto-refresh preference (default on).
  useEffect(() => {
    localStorage.setItem(LS_AUTO_STATS, autoStats ? 'on' : 'off')
  }, [autoStats])

  // Auto-load stats once per connection when the preference is on. Reset the
  // one-shot guard and clear stale stats when the device disconnects.
  const autoLoadedRef = useRef(false)
  useEffect(() => {
    if (state !== 'connected') {
      autoLoadedRef.current = false
      setBlocked(null)
      setPerType({})
      setStatsAt(null)
      return
    }
    if (autoStats && device?.filter && !autoLoadedRef.current) {
      autoLoadedRef.current = true
      void refreshStats(false)
    }
    // refreshStats is a stable closure over this render; deps intentionally
    // limited to the connection/preference signals that should trigger a load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, device?.filter, autoStats])

  async function applyFilter() {
    await setData()
    await refreshStats(false)
    toast(c.live_applied, 'ok')
  }

  return (
    <>
      <PageLayout>
        <PageHead lead={c.intro} actions={<Link className="btn btn-sm" to="/filter-commands">{c.go_used} →</Link>} />
        <OnThisPage sections={pageSections(lang)} />
        <div className="fw-banner">
          <span className="fw-banner-icon">🇳🇱</span>
          <div className="fw-banner-text">
            <strong>{c.bannerTitle}</strong>
            <p>{c.bannerSub}</p>
          </div>
          <a href="https://dutchmeshcore.nl" target="_blank" rel="noopener noreferrer">dutchmeshcore.nl</a>
        </div>


        <div className="panel">
          <SectionHeading id="live" className="panel-legend">{c.live_h}</SectionHeading>
          <p>{c.live_intro}</p>
          {!supported ? (
            <div className="note"><span>⚠</span><p>{c.live_unsupported}</p></div>
          ) : state !== 'connected' ? (
            <button className="btn btn-primary" onClick={connect} disabled={state === 'connecting'}>
              {state === 'connecting' ? c.live_connecting : c.live_connect}
            </button>
          ) : !device?.filter ? (
            <>
              <div className="note"><span>ℹ</span><p>{c.live_nofilter}</p></div>
              <button className="btn" onClick={disconnect}>{c.live_disconnect}</button>
            </>
          ) : (
            <>
              <FilterSettingsForm value={device.filter} onChange={f => updateDevice({ filter: f })} features={device.filterFeatures} />
              <div className="gs-links mt-6">
                <button className="btn btn-primary" onClick={applyFilter}>{c.live_apply}</button>
                <button className="btn btn-sm" onClick={readFilter}>{c.live_reread}</button>
                <button className="btn btn-sm" onClick={disconnect}>{c.live_disconnect}</button>
              </div>

              <FilterShareControls
                value={device.filter}
                lastRead={device.filterDevice}
                onImport={f => updateDevice({ filter: f })}
                onToast={toast}
              />

              <div className="output-header mt-100">
                <p className="section-title">
                  {c.live_stats_h}
                  {statsAt && <span className="field-hint"> · {c.live_stats_updated.replace('{t}', statsAt)}</span>}
                </p>
                <button className="btn btn-sm" onClick={() => refreshStats()}>{c.live_stats_refresh}</button>
              </div>
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={autoStats}
                  onChange={e => setAutoStats(e.target.checked)}
                />
                {c.live_stats_auto}
              </label>
              {blocked && (
                <p>
                  {c.stat_hops}: {blocked.hops} | {c.stat_rate}: {blocked.rate} | {c.stat_channel}: {blocked.channel} | {c.stat_hash}: {blocked.hash} | {c.stat_malformed}: {blocked.malformed}
                </p>
              )}
              {Object.keys(perType).length > 0 && (
                <table className="filter-type-table">
                  <thead><tr><th>{c.tbl_type}</th><th>{c.stat_hops}</th><th>{c.stat_rate}</th></tr></thead>
                  <tbody>
                    {Object.entries(perType).map(([idx, v]) => {
                      const pt = PAYLOAD_TYPES[Number(idx)]
                      return (
                        <tr key={idx}>
                          <td><code>{idx.padStart(2, '0')}</code> {pt?.name ?? ''}</td>
                          <td>{v.hops}</td><td>{v.rate}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}
            </>
          )}
          {busy && <p className="field-hint">{busy}</p>}
        </div>

        <div className="panel">
          <SectionHeading id="what" className="panel-legend">{c.s_what_h}</SectionHeading>
          <p>{c.s_what}</p>
          <div className="note privacy-box"><span>ℹ</span><p>{c.rule1} {c.rule2} {c.rule3}</p></div>
        </div>

        <div className="panel"><SectionHeading id="enable" className="panel-legend">{c.s_enable_h}</SectionHeading><p>{c.s_enable}</p></div>

        <div className="panel">
          <SectionHeading id="types" className="panel-legend">{c.s_types_h}</SectionHeading>
          <p>{c.s_types}</p>
          <table className="filter-type-table">
            <thead><tr><th>{c.tbl_id}</th><th>{c.tbl_type}</th></tr></thead>
            <tbody>
              {PAYLOAD_TYPES.map(pt => (
                <tr key={pt.index}><td><code>{String(pt.index).padStart(2, '0')}</code></td><td>{pt.name}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <SectionHeading id="hops" className="panel-legend">{c.s_hops_h}</SectionHeading>
          <p>{c.s_hops}</p>
          <table className="filter-type-table">
            <thead><tr><th>{c.tbl_type}</th><th>{c.tbl_maxhops}</th></tr></thead>
            <tbody>
              {PAYLOAD_TYPES.map(pt => (
                <tr key={pt.index}><td><code>{String(pt.index).padStart(2, '0')}</code> {pt.name}</td><td>{DEFAULTS.perType[pt.index].hops}</td></tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel">
          <SectionHeading id="rate" className="panel-legend">{c.s_rate_h}</SectionHeading>
          <p>{c.s_rate}</p>
          <p>{c.s_rate_soft}</p>
          <table className="filter-type-table">
            <thead><tr><th>{c.tbl_type}</th><th>{c.tbl_limit}</th><th>{c.tbl_window}</th></tr></thead>
            <tbody>
              {PAYLOAD_TYPES.map(pt => (
                <tr key={pt.index}>
                  <td><code>{String(pt.index).padStart(2, '0')}</code> {pt.name}</td>
                  <td>{DEFAULTS.perType[pt.index].rateLimit}</td>
                  <td>{DEFAULTS.perType[pt.index].rateSecs}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="panel"><SectionHeading id="channel" className="panel-legend">{c.s_channel_h}</SectionHeading><p>{c.s_channel}</p></div>
        <div className="panel"><SectionHeading id="whitelist" className="panel-legend">{c.s_whitelist_h}</SectionHeading><p>{c.s_whitelist}</p></div>
        <div className="panel"><SectionHeading id="hash" className="panel-legend">{c.s_hash_h}</SectionHeading><p>{c.s_hash}</p></div>
        <div className="panel"><SectionHeading id="malformed" className="panel-legend">{c.s_malformed_h}</SectionHeading><p>{c.s_malformed}</p></div>
        <div className="panel"><SectionHeading id="dry-run" className="panel-legend">{c.s_dryrun_h}</SectionHeading><p>{c.s_dryrun}</p></div>
        <div className="panel"><SectionHeading id="advert" className="panel-legend">{c.s_advert_h}</SectionHeading><p>{c.s_advert}</p></div>
        <div className="panel"><SectionHeading id="blocked-paths" className="panel-legend">{c.s_path_h}</SectionHeading><p>{c.s_path}</p></div>
        <div className="panel"><SectionHeading id="rules" className="panel-legend">{c.s_rules_h}</SectionHeading><p>{c.s_rules}</p></div>
        <div className="panel"><SectionHeading id="allow" className="panel-legend">{c.s_allow_h}</SectionHeading><p>{c.s_allow}</p></div>
        <div className="panel"><SectionHeading id="snr" className="panel-legend">{c.s_snr_h}</SectionHeading><p>{c.s_snr}</p></div>
        <div className="panel"><SectionHeading id="loop" className="panel-legend">{c.s_loop_h}</SectionHeading><p>{c.s_loop}</p></div>
        <div className="panel"><SectionHeading id="checks" className="panel-legend">{c.s_checks_h}</SectionHeading><p>{c.s_checks}</p></div>
        <div className="panel"><SectionHeading id="flow" className="panel-legend">{c.s_flow_h}</SectionHeading><p>{c.s_flow}</p></div>
        <div className="panel"><SectionHeading id="sweep-dead" className="panel-legend">{c.s_guard_h}</SectionHeading><p>{c.s_guard}</p></div>
        <div className="panel"><SectionHeading id="key-rules" className="panel-legend">{c.s_key_h}</SectionHeading><p>{c.s_key}</p></div>
        <div className="panel"><SectionHeading id="forged" className="panel-legend">{c.s_forged_h}</SectionHeading><p>{c.s_forged}</p></div>
        <div className="panel"><SectionHeading id="air" className="panel-legend">{c.s_air_h}</SectionHeading><p>{c.s_air}</p></div>
        <div className="panel"><SectionHeading id="stm32" className="panel-legend">{c.s_lite_h}</SectionHeading><p>{c.s_lite}</p></div>
        <div className="panel"><SectionHeading id="age" className="panel-legend">{c.s_age_h}</SectionHeading><p>{c.s_age}</p></div>
        <div className="panel"><SectionHeading id="stats" className="panel-legend">{c.s_stats_h}</SectionHeading><p>{c.s_stats}</p></div>
        <div className="panel"><SectionHeading id="persist" className="panel-legend">{c.s_persist_h}</SectionHeading><p>{c.s_persist}</p></div>

        <div className="panel">
          <SectionHeading id="companion" className="panel-legend">{c.s_comp_h}</SectionHeading>
          <p>{c.s_comp}</p>
          <table className="filter-type-table">
            <thead>
              <tr><th>{c.comp_tbl_reason}</th><th>{c.comp_tbl_verdict}</th><th>{c.comp_tbl_shown}</th><th>{c.comp_tbl_repeated}</th></tr>
            </thead>
            <tbody>
              <tr><td>{c.comp_row_junk}</td><td>{c.comp_drop}</td><td>{c.comp_no}</td><td>{c.comp_no}</td></tr>
              <tr><td>{c.comp_row_personal}</td><td>{c.comp_hide}</td><td>{c.comp_no}</td><td>{c.comp_yes}</td></tr>
            </tbody>
          </table>
          <p>{c.s_comp_notes}</p>
          <h3 className="section-title mt-6">{c.s_echo_h}</h3>
          <p>{c.s_echo}</p>
          <FilterEchoWarning />
        </div>

        <div className="panel">
          <SectionHeading id="recommended" className="panel-legend">{c.s_reco_h}</SectionHeading>
          <div className="note"><span>⚠</span><p>{c.s_reco_note}</p></div>
          <h3 className="section-title">{c.reco_typical_h}</h3>
          <CodeBlock code={TYPICAL_CONFIG} />
          <h3 className="section-title">{c.reco_busy_h}</h3>
          <CodeBlock code={BUSY_CONFIG} />
          <p className="field-hint">{c.reco_busy_note}</p>
          <h3 className="section-title">{c.reco_noisy_h}</h3>
          <p>{c.reco_noisy}</p>
        </div>

        <div className="panel">
          <SectionHeading id="related" className="panel-legend">{c.links_h}</SectionHeading>
          <div className="gs-links">
            <Link className="btn btn-sm" to="/filter-cli">{c.go_cli}</Link>
            <Link className="btn btn-sm" to="/filter-templates">{c.go_tpl}</Link>
            <Link className="btn btn-sm" to="/usb-config">{c.go_usb}</Link>
            <Link className="btn btn-sm" to="/cli-wiki">{c.go_wiki}</Link>
          </div>
        </div>
      </PageLayout>

      <Toast toasts={toasts} />
    </>
  )
}
