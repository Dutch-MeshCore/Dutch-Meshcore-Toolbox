// src/lib/cli/firmwareRegistry.ts
// Typed CLI command catalog for the toolbox CLI Wiki.
// Ported and updated from meshcore.js/public/ui/firmware-registry.js.
// Pure data + pure functions – no DOM, unit-testable in isolation.

import { isLang, type StringKey } from '../../i18n'
import { bundleFor } from '../../locales'
import { CLI_DESC_NL } from './descriptions.nl'
import { CLI_DESC_DE } from './descriptions.de'

export type DeviceTypeKey = 'companion' | 'repeater' | 'roomserver' | 'sensor'

export type CategoryKey =
  | 'system' | 'radio' | 'networking' | 'timing' | 'security' | 'wifi'
  | 'mqtt' | 'timezone' | 'snmp' | 'ota' | 'region' | 'stats' | 'logging'
  | 'neighbors' | 'bridge' | 'gps' | 'sensor' | 'power' | 'alert' | 'filter'

export interface DeviceType {
  id: number
  name: string
  nameKey: StringKey
  icon: string
  descKey: StringKey
}

export interface CliCommand {
  cmd: string
  category: CategoryKey
  deviceTypes: 'all' | DeviceTypeKey[]
  desc: string
  placeholder?: string
  sinceVersion?: string
  note?: 'build-dependent' | 'serial-only' | 'command-contact'
  // Key into the NL/DE description maps when the same token means something else
  // on another firmware (e.g. the companion receive filter). Defaults to `cmd`.
  descKey?: string
}

export interface FirmwareDoc {
  labelKey: StringKey
  href: string
}

export interface FirmwareVariant {
  id: string
  name: string
  shortDescKey: StringKey
  fullDescKey: StringKey
  source: string
  /** Reference pages for the variant's own features (OID tables, filter, OTA). */
  docs?: FirmwareDoc[]
  deviceTypes: DeviceTypeKey[]
  commands: CliCommand[]
}

export const FW_DEVICE_TYPES: Record<DeviceTypeKey, DeviceType> = {
  companion:  { id: 1, name: 'Companion',   nameKey: 'wiki_dt_companion',  icon: '📱', descKey: 'wiki_dt_companion_desc' },
  repeater:   { id: 2, name: 'Repeater',    nameKey: 'wiki_dt_repeater',   icon: '📡', descKey: 'wiki_dt_repeater_desc' },
  roomserver: { id: 3, name: 'Room Server', nameKey: 'wiki_dt_roomserver', icon: '🏠', descKey: 'wiki_dt_roomserver_desc' },
  sensor:     { id: 4, name: 'Sensor',      nameKey: 'wiki_dt_sensor',     icon: '📊', descKey: 'wiki_dt_sensor_desc' },
}

export const FW_CATEGORIES: Record<CategoryKey, string> = {
  system: 'System', radio: 'Radio', networking: 'Networking', timing: 'Timing',
  security: 'Security', wifi: 'WiFi', mqtt: 'On-device MQTT', timezone: 'Timezone',
  snmp: 'SNMP', ota: 'OTA Update', region: 'Region', stats: 'Statistics',
  logging: 'Logging', neighbors: 'Neighbors', bridge: 'Bridge', gps: 'GPS',
  sensor: 'Sensor', power: 'Power', alert: 'Alerts', filter: 'Packet Filter',
}

// i18n keys for the translated category headings shown in the CLI Wiki.
export const FW_CATEGORY_LABEL_KEYS: Record<CategoryKey, StringKey> = {
  system: 'wiki_cat_system', radio: 'wiki_cat_radio', networking: 'wiki_cat_networking',
  timing: 'wiki_cat_timing', security: 'wiki_cat_security', wifi: 'wiki_cat_wifi',
  mqtt: 'wiki_cat_mqtt', timezone: 'wiki_cat_timezone', snmp: 'wiki_cat_snmp',
  ota: 'wiki_cat_ota', region: 'wiki_cat_region', stats: 'wiki_cat_stats',
  logging: 'wiki_cat_logging', neighbors: 'wiki_cat_neighbors', bridge: 'wiki_cat_bridge',
  gps: 'wiki_cat_gps', sensor: 'wiki_cat_sensor', power: 'wiki_cat_power',
  alert: 'wiki_cat_alert', filter: 'wiki_cat_filter',
}

// i18n keys for the small note tags shown on individual commands.
export const FW_NOTE_LABEL_KEYS: Record<NonNullable<CliCommand['note']>, StringKey> = {
  'build-dependent': 'wiki_note_build',
  'serial-only': 'wiki_note_serial',
  'command-contact': 'wiki_note_cmdcontact',
}

// The roles that run the shared server CLI (CommonCLI). Since v1.18 the companion has a
// smaller CLI of its own (examples/companion_radio/MyMesh.cpp handleCommand): the radio
// settings (CommonRadioPrefs), board commands, name, PIN, timezone and WiFi. Commands
// that only CommonCLI handles are therefore limited to these roles.
const SERVER_ROLES: DeviceTypeKey[] = ['repeater', 'roomserver', 'sensor']

// A command whose roles and first version depend on the firmware that lists it: the DMC
// builds had these in v1.18.0.1, upstream MeshCore released them in v1.19.0.
type SharedCommand = Omit<CliCommand, 'deviceTypes' | 'sinceVersion'>
function shared(list: SharedCommand[], deviceTypes: CliCommand['deviceTypes'], sinceVersion: string): CliCommand[] {
  return list.map(c => ({ ...c, deviceTypes, sinceVersion }))
}

// Location in adverts (CommonCLI.cpp), on every role with the server CLI. Works without a GPS.
const ADVERT_LOC_COMMANDS: SharedCommand[] = [
  { cmd: 'get advert.loc', category: 'timing', desc: 'Show which location adverts carry (none, share or prefs). Works without a GPS.' },
  { cmd: 'set advert.loc ', category: 'timing', placeholder: 'set advert.loc ', desc: 'Set which location adverts carry: none, share (GPS position) or prefs (set lat/lon). Default prefs.' },
]

// GPS fix control (CommonGpsPrefs.cpp), shared by the server CLI and the companion CLI.
const GPS_FIX_COMMANDS: SharedCommand[] = [
  { cmd: 'gps fix', category: 'gps', desc: 'Show the current or last GPS fix: satellites, position and age.', note: 'build-dependent' },
  { cmd: 'gps once', category: 'gps', desc: 'Get one fix now. A GPS that was off is turned off again after the fix (5 minutes at most). Add -s to also sync the clock.', note: 'build-dependent' },
  { cmd: 'gps period', category: 'gps', desc: 'Show the GPS period in seconds (0 = continuous).', note: 'build-dependent' },
  { cmd: 'gps period ', category: 'gps', placeholder: 'gps period ', desc: 'Acquire a fix every N seconds (suffix s, m, h or d; 0 = continuous, default). Also turns the GPS on. Example: gps period 30m', note: 'build-dependent' },
  { cmd: 'gps firstfix', category: 'gps', desc: 'Show the first-fix timeout in seconds (0 = no limit).', note: 'build-dependent' },
  { cmd: 'gps firstfix ', category: 'gps', placeholder: 'gps firstfix ', desc: 'Set the first-fix timeout in seconds (suffix s, m, h or d; up to 1 day, 0 = no limit). Default 1 hour.', note: 'build-dependent' },
  { cmd: 'gps fix_stats', category: 'gps', desc: 'Show the last and longest time to first fix, plus consecutive starts with and without a fix.', note: 'build-dependent' },
]

// Companion settings (examples/companion_radio/MyMesh.cpp): Bluetooth name, buzzer and display.
const COMPANION_DEVICE_COMMANDS: SharedCommand[] = [
  { cmd: 'get ble.name', category: 'system', desc: 'Show the Bluetooth name.', descKey: 'dmccomp:get ble.name' },
  { cmd: 'set ble.name ', category: 'system', placeholder: 'set ble.name ', desc: 'Set the Bluetooth name (reboot to apply). Without a name it is reset to the default.', descKey: 'dmccomp:set ble.name ' },
  { cmd: 'get buzzer', category: 'system', desc: 'Show whether the buzzer is on.', note: 'build-dependent', descKey: 'dmccomp:get buzzer' },
  { cmd: 'set buzzer ', category: 'system', placeholder: 'set buzzer ', desc: 'Turn the buzzer on or off: on | off.', note: 'build-dependent', descKey: 'dmccomp:set buzzer ' },
  { cmd: 'get ui.show_clock', category: 'system', desc: 'Show whether the clock is on the display (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:get ui.show_clock' },
  { cmd: 'set ui.show_clock ', category: 'system', placeholder: 'set ui.show_clock ', desc: 'Set whether the clock is on the display (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:set ui.show_clock ' },
  { cmd: 'get ui.auto_off_delay', category: 'system', desc: 'Show the display auto-off delay in seconds.', note: 'build-dependent', descKey: 'dmccomp:get ui.auto_off_delay' },
  { cmd: 'set ui.auto_off_delay ', category: 'system', placeholder: 'set ui.auto_off_delay ', desc: 'Set the display auto-off delay in seconds.', note: 'build-dependent', descKey: 'dmccomp:set ui.auto_off_delay ' },
  { cmd: 'get ui.backlight_delay', category: 'system', desc: 'Show the backlight delay in seconds (-1 = always on, below -1 = off).', note: 'build-dependent', descKey: 'dmccomp:get ui.backlight_delay' },
  { cmd: 'set ui.backlight_delay ', category: 'system', placeholder: 'set ui.backlight_delay ', desc: 'Set the backlight delay in seconds (-1 = always on, below -1 = off).', note: 'build-dependent', descKey: 'dmccomp:set ui.backlight_delay ' },
  { cmd: 'get ui.backlight_on_keys', category: 'system', desc: 'Show whether a key press turns on the backlight (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:get ui.backlight_on_keys' },
  { cmd: 'set ui.backlight_on_keys ', category: 'system', placeholder: 'set ui.backlight_on_keys ', desc: 'Set whether a key press turns on the backlight (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:set ui.backlight_on_keys ' },
  { cmd: 'get ui.backlight_on_msgs', category: 'system', desc: 'Show whether a message turns on the backlight (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:get ui.backlight_on_msgs' },
  { cmd: 'set ui.backlight_on_msgs ', category: 'system', placeholder: 'set ui.backlight_on_msgs ', desc: 'Set whether a message turns on the backlight (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:set ui.backlight_on_msgs ' },
  { cmd: 'get ui.auto_off_blank', category: 'system', desc: 'Show whether the screen is blanked at auto-off (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:get ui.auto_off_blank' },
  { cmd: 'set ui.auto_off_blank ', category: 'system', placeholder: 'set ui.auto_off_blank ', desc: 'Set whether the screen is blanked at auto-off (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:set ui.auto_off_blank ' },
  { cmd: 'get ui.auto_off_keep_msgs', category: 'system', desc: 'Show whether a message on screen is kept when the display blanks at auto-off (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:get ui.auto_off_keep_msgs' },
  { cmd: 'set ui.auto_off_keep_msgs ', category: 'system', placeholder: 'set ui.auto_off_keep_msgs ', desc: 'Set whether a message on screen is kept when the display blanks at auto-off (1 or 0).', note: 'build-dependent', descKey: 'dmccomp:set ui.auto_off_keep_msgs ' },
  { cmd: 'get ui.max_partial', category: 'system', desc: 'Show the number of partial e-ink refreshes before a full one (0 = no limit).', note: 'build-dependent', descKey: 'dmccomp:get ui.max_partial' },
  { cmd: 'set ui.max_partial ', category: 'system', placeholder: 'set ui.max_partial ', desc: 'Set the number of partial e-ink refreshes before a full one (0 = no limit).', note: 'build-dependent', descKey: 'dmccomp:set ui.max_partial ' },
  { cmd: 'get ui.nd_name', category: 'system', desc: 'Show whether the discovery page shows names (1) or keys (0).', note: 'build-dependent', descKey: 'dmccomp:get ui.nd_name' },
  { cmd: 'set ui.nd_name ', category: 'system', placeholder: 'set ui.nd_name ', desc: 'Set whether the discovery page shows names (1) or keys (0).', note: 'build-dependent', descKey: 'dmccomp:set ui.nd_name ' },
  { cmd: 'get ui.gps_action', category: 'gps', desc: 'Show what the GPS key does: toggle or once.', note: 'build-dependent', descKey: 'dmccomp:get ui.gps_action' },
  { cmd: 'set ui.gps_action ', category: 'gps', placeholder: 'set ui.gps_action ', desc: 'Set what the GPS key does: once (get one fix) or toggle (GPS on/off).', note: 'build-dependent', descKey: 'dmccomp:set ui.gps_action ' },
]

// Baseline MeshCore command catalog up to v1.18.0, ported from meshcore.js/public/ui/firmware-registry.js.
// The DMC and Meshcomod builds are based on v1.18, so they take this list, not MESHCORE_COMMANDS.
const MESHCORE_V118_COMMANDS: CliCommand[] = [

  // System
  { cmd: 'ver',             category: 'system',  deviceTypes: 'all',                      desc: 'Show firmware version string.' },
  { cmd: 'board',           category: 'system',  deviceTypes: 'all',                      desc: 'Show board/hardware info.' },
  { cmd: 'reboot',          category: 'system',  deviceTypes: 'all',                      desc: 'Reboot the device.' },
  { cmd: 'clkreboot',       category: 'system',  deviceTypes: SERVER_ROLES,               desc: 'Reset the clock to 15 May 2024, then reboot. Use this when the clock runs ahead: it cannot be set backwards.' },
  { cmd: 'poweroff',        category: 'system',  deviceTypes: 'all',                      desc: 'Power off the device (same as shutdown). No reply is sent.' },
  { cmd: 'clock',           category: 'system',  deviceTypes: SERVER_ROLES,               desc: 'Show current device clock.' },
  { cmd: 'clock sync',      category: 'system',  deviceTypes: SERVER_ROLES,               desc: 'Set the clock from the sender\'s clock (remote CLI only, forwards only). Over serial use time.' },
  { cmd: 'time ',           category: 'system',  deviceTypes: SERVER_ROLES, placeholder: 'time ', desc: 'Set epoch time. Example: time 1700000000' },
  { cmd: 'get name',        category: 'system',  deviceTypes: 'all',                      desc: 'Show device name/advert.' },
  { cmd: 'get lat',         category: 'system',  deviceTypes: SERVER_ROLES,               desc: 'Show configured latitude.' },
  { cmd: 'get lon',         category: 'system',  deviceTypes: SERVER_ROLES,               desc: 'Show configured longitude.' },
  { cmd: 'get prv.key',     category: 'system',  deviceTypes: SERVER_ROLES,               desc: 'Show private key.', note: 'serial-only' },
  { cmd: 'get public.key',  category: 'system',  deviceTypes: SERVER_ROLES,               desc: 'Show public key.' },
  { cmd: 'get role',        category: 'system',  deviceTypes: SERVER_ROLES,               desc: 'Show device role.' },
  { cmd: 'erase',           category: 'system',  deviceTypes: SERVER_ROLES, desc: 'Format the file system: wipes config, identity and logs (serial only).', note: 'serial-only' },

  // Radio
  { cmd: 'get radio',              category: 'radio', deviceTypes: 'all',                    desc: 'Show current radio parameters.' },
  { cmd: 'get freq',               category: 'radio', deviceTypes: 'all',                    desc: 'Show radio frequency.' },
  { cmd: 'get tx',                 category: 'radio', deviceTypes: 'all',                    desc: 'Show TX power level.' },
  { cmd: 'get radio.rxgain',       category: 'radio', deviceTypes: 'all',                    desc: 'Show RX gain setting.' },
  { cmd: 'set radio.rxgain on',    category: 'radio', deviceTypes: 'all',                    desc: 'Enable RX gain boost.' },
  { cmd: 'set radio.rxgain off',   category: 'radio', deviceTypes: 'all',                    desc: 'Disable RX gain boost.' },
  { cmd: 'get dutycycle',          category: 'radio', deviceTypes: 'all',                    desc: 'Show current duty-cycle limit (%).' },
  { cmd: 'set dutycycle ',         category: 'radio', deviceTypes: 'all', placeholder: 'set dutycycle ', desc: 'Set duty-cycle limit. Range: 1-100.' },
  { cmd: 'get af',                 category: 'radio', deviceTypes: 'all',                    desc: 'Show airtime factor (duty-cycle budget).' },
  { cmd: 'set af ',                category: 'radio', deviceTypes: 'all', placeholder: 'set af ',        desc: 'Set airtime factor directly (duty-cycle budget), 0-9.' },
  { cmd: 'get int.thresh',         category: 'radio', deviceTypes: 'all',                    desc: 'Show interference threshold.' },
  { cmd: 'set int.thresh ',        category: 'radio', deviceTypes: 'all', placeholder: 'set int.thresh ', desc: 'Set interference threshold.' },
  { cmd: 'get agc.reset.interval', category: 'radio', deviceTypes: 'all',                    desc: 'Show AGC reset interval.' },
  { cmd: 'set agc.reset.interval ', category: 'radio', deviceTypes: 'all', placeholder: 'set agc.reset.interval ', desc: 'Set AGC reset interval in seconds (0-1020, rounded to a multiple of 4).' },
  { cmd: 'get cad',                category: 'radio', deviceTypes: 'all',                    desc: 'Show whether channel activity detection (listen before talk) is on.', sinceVersion: 'v1.17' },
  { cmd: 'set cad ',               category: 'radio', deviceTypes: 'all', placeholder: 'set cad ', desc: 'Turn channel activity detection on or off: on|off. With CAD on the radio waits while another transmission is in progress.', sinceVersion: 'v1.17' },
  { cmd: 'tempradio ',             category: 'radio', deviceTypes: SERVER_ROLES, placeholder: 'tempradio ', desc: 'Temporarily change radio params: freq (MHz), bw (kHz), sf (5-12), cr (5-8), timeout in minutes. Example: tempradio 869.618,62.5,8,8,10' },

  // Timing
  { cmd: 'get advert.interval',       category: 'timing', deviceTypes: SERVER_ROLES,             desc: 'Show advert broadcast interval.' },
  { cmd: 'set advert.interval ',      category: 'timing', deviceTypes: SERVER_ROLES, placeholder: 'set advert.interval ', desc: 'Set advert interval in minutes (60-240), or 0 to disable.' },
  { cmd: 'get flood.advert.interval', category: 'timing', deviceTypes: SERVER_ROLES,             desc: 'Show flood-advert interval.' },
  { cmd: 'set flood.advert.interval ', category: 'timing', deviceTypes: SERVER_ROLES, placeholder: 'set flood.advert.interval ', desc: 'Set flood-advert interval in hours (3-168), or 0 to disable. Default 47 (v1.16+; sensor: 0).' },
  { cmd: 'get path.hash.mode',        category: 'timing', deviceTypes: 'all',                    desc: 'Show path hash mode.' },
  { cmd: 'set path.hash.mode ',       category: 'timing', deviceTypes: 'all', placeholder: 'set path.hash.mode ', desc: 'Set path hash mode. 0, 1 or 2 (1, 2 or 3 bytes per hop).' },
  { cmd: 'get rxdelay',               category: 'timing', deviceTypes: 'all',                    desc: 'Show RX delay.' },
  { cmd: 'set rxdelay ',              category: 'timing', deviceTypes: 'all', placeholder: 'set rxdelay ', desc: 'Set RX delay. Factor 0-20, 0 = off.' },
  { cmd: 'get txdelay',               category: 'timing', deviceTypes: 'all',                    desc: 'Show TX delay.' },
  { cmd: 'set txdelay ',              category: 'timing', deviceTypes: 'all', placeholder: 'set txdelay ', desc: 'Set TX delay. Factor 0-2.' },
  { cmd: 'get direct.txdelay',        category: 'timing', deviceTypes: 'all',                    desc: 'Show direct TX delay.' },
  { cmd: 'set direct.txdelay ',       category: 'timing', deviceTypes: 'all', placeholder: 'set direct.txdelay ', desc: 'Set direct TX delay. Factor 0-2.' },

  // Networking
  { cmd: 'get repeat',            category: 'networking', deviceTypes: SERVER_ROLES,             desc: 'Show repeat (relay) mode.' },
  { cmd: 'set repeat on',         category: 'networking', deviceTypes: SERVER_ROLES,             desc: 'Enable packet repeating. Room servers on v1.18+ refuse it (ERR - repeat now deprecated).' },
  { cmd: 'set repeat off',        category: 'networking', deviceTypes: SERVER_ROLES,             desc: 'Disable packet repeating.' },
  { cmd: 'get flood.max',         category: 'networking', deviceTypes: SERVER_ROLES,             desc: 'Show maximum flood hops.' },
  { cmd: 'set flood.max ',        category: 'networking', deviceTypes: SERVER_ROLES, placeholder: 'set flood.max ', desc: 'Set maximum flood hops. Range 0-64, default 64.' },
  { cmd: 'get flood.max.unscoped', category: 'networking', deviceTypes: SERVER_ROLES,            desc: 'Show cap on unscoped flood traffic (v1.16+). Default 64.', sinceVersion: 'v1.16' },
  { cmd: 'set flood.max.unscoped ', category: 'networking', deviceTypes: SERVER_ROLES, placeholder: 'set flood.max.unscoped ', desc: 'Cap unscoped flood traffic (v1.16+). Default 64. Range 0-64.', sinceVersion: 'v1.16' },
  { cmd: 'get flood.max.advert',  category: 'networking', deviceTypes: SERVER_ROLES,             desc: 'Show cap on flooded advert packets (v1.16+). Default 8.', sinceVersion: 'v1.16' },
  { cmd: 'set flood.max.advert ', category: 'networking', deviceTypes: SERVER_ROLES, placeholder: 'set flood.max.advert ', desc: 'Cap flooded advert packets (v1.16+). Default 8. Range 0-64.', sinceVersion: 'v1.16' },
  { cmd: 'get allow.read.only',   category: 'networking', deviceTypes: SERVER_ROLES,             desc: 'Show read-only access setting.' },
  { cmd: 'set allow.read.only on',  category: 'networking', deviceTypes: SERVER_ROLES,           desc: 'Allow read-only access.' },
  { cmd: 'set allow.read.only off', category: 'networking', deviceTypes: SERVER_ROLES,           desc: 'Disallow read-only access.' },
  { cmd: 'get loop.detect',       category: 'networking', deviceTypes: SERVER_ROLES,             desc: 'Show loop detection mode.' },
  { cmd: 'set loop.detect ',      category: 'networking', deviceTypes: SERVER_ROLES, placeholder: 'set loop.detect ', desc: 'Set loop detection. Values: off/minimal/moderate/strict. New repeater installs default to minimal (v1.18).' },
  { cmd: 'get multi.acks',        category: 'networking', deviceTypes: 'all',                    desc: 'Show multi-ack setting.' },
  { cmd: 'set multi.acks ',       category: 'networking', deviceTypes: 'all', placeholder: 'set multi.acks ', desc: 'Send an extra ACK for direct messages: 1 = on, 0 = off.' },

  // Neighbors
  { cmd: 'neighbors',          category: 'neighbors', deviceTypes: ['repeater'],            desc: 'List known neighbors.' },
  { cmd: 'neighbor.remove ',   category: 'neighbors', deviceTypes: ['repeater'], placeholder: 'neighbor.remove ', desc: 'Remove neighbor by pubkey.' },
  { cmd: 'discover.neighbors', category: 'neighbors', deviceTypes: ['repeater'],                                  desc: 'Trigger neighbor discovery.' },

  // Security
  { cmd: 'get guest.password',  category: 'security', deviceTypes: SERVER_ROLES,                                   desc: 'Show guest password.' },
  { cmd: 'set guest.password ', category: 'security', deviceTypes: SERVER_ROLES, placeholder: 'set guest.password ',      desc: 'Set guest password.' },
  { cmd: 'get owner.info',      category: 'security', deviceTypes: SERVER_ROLES,                                   desc: 'Show owner info string.' },
  { cmd: 'set owner.info ',     category: 'security', deviceTypes: SERVER_ROLES, placeholder: 'set owner.info ',          desc: 'Set owner info string (at most 119 characters; | starts a new line). Apps get it together with the version and name in one answer of at most 163 bytes; on dev builds from 27 December 2026 the end is left out if it does not fit.' },
  { cmd: 'password ',           category: 'security', deviceTypes: SERVER_ROLES, placeholder: 'password ', desc: 'Change admin password.' },
  { cmd: 'setperm ',            category: 'security', deviceTypes: SERVER_ROLES, placeholder: 'setperm ', desc: 'Set ACL permissions for a node. Example: setperm <pubkey> <0-3>' },
  { cmd: 'get acl',             category: 'security', deviceTypes: SERVER_ROLES,                       desc: 'Show access control list (local serial only).', note: 'serial-only' },

  // Statistics
  { cmd: 'stats-core',    category: 'stats', deviceTypes: SERVER_ROLES, desc: 'Show battery, uptime, error flags and queue (local serial only). Error flags: 1 = memory pool full, 2 = sent into a busy channel after waiting 4 s, 4 = radio out of receive for more than 8 s, 8 = radio watchdog fired (observers). They stay set until a reboot or clear stats.', note: 'serial-only' },
  { cmd: 'stats-radio',   category: 'stats', deviceTypes: SERVER_ROLES, desc: 'Show noise floor, RSSI/SNR and TX/RX airtime (local serial only).', note: 'serial-only' },
  { cmd: 'stats-packets', category: 'stats', deviceTypes: SERVER_ROLES, desc: 'Show packet RX/TX counters.', note: 'serial-only' },
  { cmd: 'clear stats',   category: 'stats', deviceTypes: SERVER_ROLES, desc: 'Clear statistics counters.' },

  // Logging
  { cmd: 'log',       category: 'logging', deviceTypes: SERVER_ROLES, desc: 'Dump log.', note: 'serial-only' },
  { cmd: 'log start', category: 'logging', deviceTypes: SERVER_ROLES, desc: 'Start log capture.' },
  { cmd: 'log stop',  category: 'logging', deviceTypes: SERVER_ROLES, desc: 'Stop log capture.' },
  { cmd: 'log erase', category: 'logging', deviceTypes: SERVER_ROLES, desc: 'Erase stored log.' },

  // Companion CLI (v1.18): reached from the app's command console (CMD_RUN_CLI_COMMAND),
  // USB serial, or as remote CLI from a contact allowed to use it.
  { cmd: 'set pin ',       category: 'security', deviceTypes: ['companion'], placeholder: 'set pin ', desc: 'Set the BLE pairing PIN (6 digits). Replies with the new PIN.', sinceVersion: 'v1.18' },
  { cmd: 'get tz.offset',  category: 'timezone', deviceTypes: ['companion'],                          desc: 'Show the UTC offset in hours.', sinceVersion: 'v1.18' },
  { cmd: 'set tz.offset ', category: 'timezone', deviceTypes: ['companion'], placeholder: 'set tz.offset ', desc: 'Set the UTC offset in hours (-12 to +14). Since v1.19.0 fractions are allowed (e.g. 5.5); v1.18 keeps whole hours.', sinceVersion: 'v1.18' },

  // WiFi: the server roles have no runtime WiFi CLI in official MeshCore (build-time
  // `#ifdef WIFI_SSID` only; the DMC observer set below adds one). Since v1.18 WiFi companion
  // builds (ENABLE_WIFI_INTERFACE) accept these; changes apply after a reboot.
  { cmd: 'set wifi.ssid ',    category: 'wifi', deviceTypes: ['companion'], placeholder: 'set wifi.ssid ',    desc: 'Set WiFi SSID (reboot to reconnect).', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'set wifi.pwd ',     category: 'wifi', deviceTypes: ['companion'], placeholder: 'set wifi.pwd ',     desc: 'Set WiFi password (reboot to reconnect).', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'get wifi.ssid',     category: 'wifi', deviceTypes: ['companion'], desc: 'Show WiFi SSID.', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'get wifi.pwd',      category: 'wifi', deviceTypes: ['companion'], desc: 'Show WiFi password.', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'set wifi.clear',    category: 'wifi', deviceTypes: ['companion'], desc: 'Forget the WiFi SSID and password (reboot to apply).', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'get wifi.enabled',  category: 'wifi', deviceTypes: ['companion'], desc: 'Show whether WiFi is enabled (1/0).', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'set wifi.enabled ', category: 'wifi', deviceTypes: ['companion'], placeholder: 'set wifi.enabled ', desc: 'Enable or disable WiFi: 1|0 (reboot to apply).', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'get wifi.status',   category: 'wifi', deviceTypes: ['companion'], desc: 'Show whether WiFi is connected.', sinceVersion: 'v1.18', note: 'build-dependent', descKey: 'companion:get wifi.status' },
  { cmd: 'get wifi.ip',       category: 'wifi', deviceTypes: ['companion'], desc: 'Show the WiFi IP address, or (not connected).', sinceVersion: 'v1.18', note: 'build-dependent' },

  // OTA
  { cmd: 'start ota', category: 'ota', deviceTypes: SERVER_ROLES, desc: 'Start OTA firmware update mode. On dev builds the update page asks for a login: user admin and the node\'s admin password. In v1.19.0.1 and older the page has no password.' },

  // Region
  { cmd: 'region',           category: 'region', deviceTypes: SERVER_ROLES,                desc: 'Show region hierarchy.' },
  { cmd: 'region save',      category: 'region', deviceTypes: SERVER_ROLES,                desc: 'Save region configuration.' },
  { cmd: 'region home ',     category: 'region', deviceTypes: SERVER_ROLES, placeholder: 'region home ',    desc: 'Set home region.' },
  { cmd: 'region default ',  category: 'region', deviceTypes: SERVER_ROLES, placeholder: 'region default ', desc: 'Set the default region (created if needed, saved at once); <null> clears it.' },
  { cmd: 'region def ',      category: 'region', deviceTypes: SERVER_ROLES, placeholder: 'region def ', desc: 'Define a region with shorthand nesting notation (v1.16+).', sinceVersion: 'v1.16' },
  { cmd: 'region put ',      category: 'region', deviceTypes: SERVER_ROLES, placeholder: 'region put ', desc: 'Register a region code. Example: region put NL-ZH *' },
  { cmd: 'region get ',      category: 'region', deviceTypes: SERVER_ROLES, placeholder: 'region get ',    desc: 'Get a region entry.' },
  { cmd: 'region remove ',   category: 'region', deviceTypes: SERVER_ROLES, placeholder: 'region remove ', desc: 'Remove a region entry.' },
  { cmd: 'region allowf ',   category: 'region', deviceTypes: SERVER_ROLES, placeholder: 'region allowf ', desc: 'Allow flood traffic in a region (* = unscoped traffic). Run region save to keep it.' },
  { cmd: 'region denyf ',    category: 'region', deviceTypes: SERVER_ROLES, placeholder: 'region denyf ',  desc: 'Block flood traffic in a region (* = unscoped traffic). Run region save to keep it.' },
  { cmd: 'region list allowed', category: 'region', deviceTypes: SERVER_ROLES,            desc: 'List regions permitting flood.' },
  { cmd: 'region list denied',  category: 'region', deviceTypes: SERVER_ROLES,            desc: 'List regions blocking flood.' },
  { cmd: 'region load',      category: 'region', deviceTypes: SERVER_ROLES,                desc: 'Start a multi-line region import: send the region lines next, then a blank line to finish.' },

  // Setters paired with existing getters (official v1.16 CommonCLI)
  { cmd: 'set name ',     category: 'system', deviceTypes: 'all', placeholder: 'set name ',     desc: 'Set device name/advert. Not allowed: [ ] \\ : , ? * (on observers also /).' },
  { cmd: 'set lat ',      category: 'system', deviceTypes: SERVER_ROLES, placeholder: 'set lat ',      desc: 'Set latitude.' },
  { cmd: 'set lon ',      category: 'system', deviceTypes: SERVER_ROLES, placeholder: 'set lon ',      desc: 'Set longitude.' },
  { cmd: 'set prv.key ',  category: 'system', deviceTypes: SERVER_ROLES, placeholder: 'set prv.key ', desc: 'Set private key. Takes effect after a reboot.' },
  { cmd: 'set freq ',     category: 'radio',  deviceTypes: SERVER_ROLES, placeholder: 'set freq ',     desc: 'Set radio frequency (serial only). Takes effect after a reboot.', note: 'serial-only' },
  { cmd: 'set radio ',    category: 'radio',  deviceTypes: 'all', placeholder: 'set radio ',    desc: 'Set full radio params: freq,bw,sf,cr.' },
  { cmd: 'set tx ',       category: 'radio',  deviceTypes: 'all', placeholder: 'set tx ',       desc: 'Set TX power (dBm).' },

  // Advert triggers / power (official CommonCLI)
  { cmd: 'advert',          category: 'timing', deviceTypes: SERVER_ROLES,               desc: 'Send a flood advert now.' },
  { cmd: 'advert.zerohop',  category: 'timing', deviceTypes: SERVER_ROLES,               desc: 'Send a zero-hop advert now.' },
  { cmd: 'shutdown',        category: 'system', deviceTypes: 'all',                      desc: 'Power off the device.' },
  { cmd: 'powersaving on',  category: 'system', deviceTypes: SERVER_ROLES,               desc: 'Enable power saving (build-dependent). Not on ESP32 builds with a bridge, such as observers: they answer "Bridge not supported".', note: 'build-dependent' },
  { cmd: 'powersaving off', category: 'system', deviceTypes: SERVER_ROLES,               desc: 'Disable power saving (build-dependent).', note: 'build-dependent' },

  // ADC / power management / bootloader (official; build-dependent – only on builds that compile them in)
  { cmd: 'get adc.multiplier',     category: 'radio',  deviceTypes: SERVER_ROLES,               desc: 'Show ADC multiplier (build-dependent).', note: 'build-dependent' },
  { cmd: 'set adc.multiplier ',    category: 'radio',  deviceTypes: SERVER_ROLES, placeholder: 'set adc.multiplier ', desc: 'Set ADC multiplier (build-dependent).', note: 'build-dependent' },
  { cmd: 'get bootloader.ver',     category: 'system', deviceTypes: SERVER_ROLES,               desc: 'Show bootloader version (nRF52 builds).' },
  { cmd: 'power',                  category: 'power',  deviceTypes: SERVER_ROLES, desc: 'Show battery mV and USB / solar / external power and charger state.', sinceVersion: 'v1.18' },
  { cmd: 'get pwrmgt.support',     category: 'power',  deviceTypes: SERVER_ROLES,               desc: 'Show power-management support (nRF52 builds).' },
  { cmd: 'get pwrmgt.source',      category: 'power',  deviceTypes: SERVER_ROLES,               desc: 'Show power source (nRF52 builds).' },
  { cmd: 'get pwrmgt.bootreason',  category: 'power',  deviceTypes: SERVER_ROLES,               desc: 'Show boot reason (nRF52 builds).' },
  { cmd: 'get pwrmgt.bootmv',      category: 'power',  deviceTypes: SERVER_ROLES,               desc: 'Show boot voltage mV (nRF52 builds).' },

  // GPS (official; only when the ENV_INCLUDE_GPS build flag is set)
  { cmd: 'gps on',     category: 'gps', deviceTypes: SERVER_ROLES, desc: 'Enable GPS (build-dependent).', note: 'build-dependent' },
  { cmd: 'gps off',    category: 'gps', deviceTypes: SERVER_ROLES, desc: 'Disable GPS (build-dependent).', note: 'build-dependent' },
  { cmd: 'gps sync',   category: 'gps', deviceTypes: SERVER_ROLES, desc: 'Sync time from GPS (build-dependent).', note: 'build-dependent' },
  { cmd: 'gps setloc', category: 'gps', deviceTypes: SERVER_ROLES, desc: 'Set location from GPS (build-dependent).', note: 'build-dependent' },
  { cmd: 'gps advert', category: 'gps', deviceTypes: SERVER_ROLES, desc: 'Show or set which location adverts carry: none | share (GPS position) | prefs (set lat/lon, default). Example: gps advert share (build-dependent).', note: 'build-dependent' },
  { cmd: 'gps diag',   category: 'gps', deviceTypes: SERVER_ROLES, desc: 'Show GPS provider diagnostics (build-dependent).', sinceVersion: 'v1.18', note: 'build-dependent' },

  // Board commands. Since v1.18 each board handles its own (MainBoard::handleCommand), so
  // they work on every role of a board that has the hardware.
  // External-FEM gain: RX on Heltec T096, Tracker V2, V4, V4 R8 and Station G3 (the Wio Tracker
  // L1 1W answers "unsupported"); TX only on Station G3 and Wio Tracker L1 1W.
  { cmd: 'get radio.fem.rxgain',    category: 'radio', deviceTypes: 'all',                                  desc: 'Show external-FEM RX LNA gain state (Heltec T096, Tracker V2, V4, V4 R8, Station G3).', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'set radio.fem.rxgain on', category: 'radio', deviceTypes: 'all',                                  desc: 'Enable external-FEM RX LNA gain.', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'set radio.fem.rxgain off',category: 'radio', deviceTypes: 'all',                                  desc: 'Disable external-FEM RX LNA gain.', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'get radio.fem.txgain',    category: 'radio', deviceTypes: 'all',                                  desc: 'Show external-FEM TX PA gain state (Station G3, Wio Tracker L1 1W).', note: 'build-dependent', sinceVersion: 'v1.17.1' },
  { cmd: 'set radio.fem.txgain on', category: 'radio', deviceTypes: 'all',                                  desc: 'Enable external-FEM TX PA gain.', note: 'build-dependent', sinceVersion: 'v1.17.1' },
  { cmd: 'set radio.fem.txgain off',category: 'radio', deviceTypes: 'all',                                  desc: 'Disable external-FEM TX PA gain.', note: 'build-dependent', sinceVersion: 'v1.17.1' },

  // Fan control (T-Beam 1W, the only board with a software-controlled fan)
  { cmd: 'get fan', category: 'power', deviceTypes: 'all', desc: 'Show fan mode, measured temperature, fan state and cooldown, e.g. auto 52.4C fan=on cd=18s.', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'set fan ', category: 'power', deviceTypes: 'all', placeholder: 'set fan ', desc: 'Set fan mode: on | off | auto (default).', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'set fan.lo ', category: 'power', deviceTypes: 'all', placeholder: 'set fan.lo ', desc: 'In auto, stop the fan below this temperature (°C, 0-100, below fan.hi). Default 30.', sinceVersion: 'v1.18', note: 'build-dependent' },
  { cmd: 'set fan.hi ', category: 'power', deviceTypes: 'all', placeholder: 'set fan.hi ', desc: 'In auto, start the fan from this temperature (°C, up to 120, above fan.lo). Default 36.', sinceVersion: 'v1.18', note: 'build-dependent' },

  // Bridge (official; only when a WITH_*_BRIDGE build flag is set)
  { cmd: 'get bridge.type',     category: 'bridge', deviceTypes: SERVER_ROLES,               desc: 'Show bridge type (build-dependent). Observers answer "none": it does not show the MQTT bridge.', note: 'build-dependent' },
  { cmd: 'get bridge.enabled',  category: 'bridge', deviceTypes: SERVER_ROLES,               desc: 'Show bridge enabled (build-dependent).', note: 'build-dependent' },
  { cmd: 'set bridge.enabled ', category: 'bridge', deviceTypes: SERVER_ROLES, placeholder: 'set bridge.enabled ', desc: 'Turn the bridge on or off: on|off (build-dependent). On an observer this is the whole MQTT bridge.', note: 'build-dependent' },
  { cmd: 'set bridge.delay ',   category: 'bridge', deviceTypes: SERVER_ROLES, placeholder: 'set bridge.delay ',   desc: 'Set bridge delay in ms, 0-10000 (build-dependent).', note: 'build-dependent' },
  { cmd: 'set bridge.source ',  category: 'bridge', deviceTypes: SERVER_ROLES, placeholder: 'set bridge.source ',  desc: 'Set bridge source: rx or tx (build-dependent). Anything that does not start with rx selects tx, also logRx. On an observer this also switches mqtt.rx and mqtt.tx.', note: 'build-dependent' },
  { cmd: 'set bridge.baud ',    category: 'bridge', deviceTypes: SERVER_ROLES, placeholder: 'set bridge.baud ',    desc: 'Set RS232 bridge baud (build-dependent).', note: 'build-dependent' },
  { cmd: 'set bridge.channel ', category: 'bridge', deviceTypes: SERVER_ROLES, placeholder: 'set bridge.channel ', desc: 'Set ESP-NOW bridge channel (build-dependent).', note: 'build-dependent' },
  { cmd: 'set bridge.secret ',  category: 'bridge', deviceTypes: SERVER_ROLES, placeholder: 'set bridge.secret ',  desc: 'Set ESP-NOW bridge secret (build-dependent).', note: 'build-dependent' },

  // Sensor / GPIO (official; sensor builds)
  { cmd: 'sensor list',  category: 'sensor', deviceTypes: SERVER_ROLES,                       desc: 'List sensor variables.' },
  { cmd: 'sensor get ',  category: 'sensor', deviceTypes: SERVER_ROLES, placeholder: 'sensor get ', desc: 'Get a sensor variable.' },
  { cmd: 'sensor set ',  category: 'sensor', deviceTypes: SERVER_ROLES, placeholder: 'sensor set ', desc: 'Set a sensor variable.' },
  { cmd: 'io ',          category: 'sensor', deviceTypes: ['sensor'], placeholder: 'io ',         desc: 'GPIO read/set/reset/toggle. e.g. io / io s<hex> / io r<hex> / io t<hex>' },

  // Released in v1.18.0 or earlier, added after the 2026-12-01 audit against repeater-v1.18.0
  { cmd: 'room.post ', category: 'system', deviceTypes: ['roomserver'], placeholder: 'room.post ', desc: 'Post a message in the room as the room server itself (max 150 characters).', sinceVersion: 'v1.17' },
  { cmd: 'get extra.sf', category: 'radio', deviceTypes: ['repeater'], desc: 'Show the extra spreading factors the radio also listens on (LR2021).', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'set extra.sf ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'set extra.sf ', desc: 'Listen on up to 3 extra spreading factors (LR2021 boards: Meshnology W12, MeshTracker X1). Each must be 5-12, higher than the main SF and at most 4 above it; only one when the main SF is 10 or higher. Example: set extra.sf 9,10', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'powersaving', category: 'system', deviceTypes: SERVER_ROLES, desc: 'Show whether power saving is on.' },
  { cmd: 'gps', category: 'gps', deviceTypes: SERVER_ROLES, desc: 'Show GPS state, fix and satellites.', note: 'build-dependent' },
  { cmd: 'region home', category: 'region', deviceTypes: SERVER_ROLES, desc: 'Show the home region.' },
  { cmd: 'region default', category: 'region', deviceTypes: SERVER_ROLES, desc: 'Show the default region.' },
  { cmd: 'get bridge.delay', category: 'bridge', deviceTypes: SERVER_ROLES, desc: 'Show bridge delay (ms).', note: 'build-dependent' },
  { cmd: 'get bridge.source', category: 'bridge', deviceTypes: SERVER_ROLES, desc: 'Show bridge source: logRx (set as rx) or logTx (set as tx).', note: 'build-dependent' },
  { cmd: 'get bridge.baud', category: 'bridge', deviceTypes: SERVER_ROLES, desc: 'Show RS232 bridge baud rate.', note: 'build-dependent' },
  { cmd: 'get bridge.channel', category: 'bridge', deviceTypes: SERVER_ROLES, desc: 'Show ESP-NOW bridge channel.', note: 'build-dependent' },
  { cmd: 'get bridge.secret', category: 'bridge', deviceTypes: SERVER_ROLES, desc: 'Show ESP-NOW bridge secret.', note: 'build-dependent' },
]

// Released in v1.19.0 (repeater-, room-server- and companion-v1.19.0, 2026-12-03). Checked against
// CommonCLI.cpp, CommonGpsPrefs.cpp, examples/companion_radio/MyMesh.cpp and docs/companion_cli.md.
const V119 = 'v1.19.0'
const MESHCORE_V119_COMMANDS: CliCommand[] = [
  // Read-only logins: the CLI stores it on every server role, but only the repeater and the
  // sensor accept it at login. Not saved to the ACL, so a new password locks them out after a reboot.
  { cmd: 'get ro.password', category: 'security', deviceTypes: ['repeater', 'sensor'], desc: 'Show the read-only password (blank = read-only logins off).', sinceVersion: V119 },
  { cmd: 'set ro.password ', category: 'security', deviceTypes: ['repeater', 'sensor'], placeholder: 'set ro.password ', desc: 'Set the read-only password, different from the admin and guest passwords; without a password it is cleared. Read-only logins get telemetry but are not saved to the access list. On a sensor they do not get the location.', sinceVersion: V119 },

  ...shared(ADVERT_LOC_COMMANDS, SERVER_ROLES, V119),
  ...shared(GPS_FIX_COMMANDS, 'all', V119),

  // GPS anti-spoofing guard: only in builds with the GPS_GUARD flag (no official v1.19.0 build
  // sets it, so these answer "Error, gps guard not supported" there).
  { cmd: 'gps guard', category: 'gps', deviceTypes: 'all', desc: 'Show the GPS guard: whether the last fix passed the checks (satellites, HDOP, fence, speed) and whether GPS time may set the clock. Builds with GPS_GUARD only.', sinceVersion: V119, note: 'build-dependent' },
  { cmd: 'gps guard on', category: 'gps', deviceTypes: 'all', desc: 'Check every fix before it is used for position, adverts or the clock (default, saved).', sinceVersion: V119, note: 'build-dependent' },
  { cmd: 'gps guard off', category: 'gps', deviceTypes: 'all', desc: 'Accept every fix and GPS time without checks (saved).', sinceVersion: V119, note: 'build-dependent' },
  { cmd: 'gps guard accept', category: 'gps', deviceTypes: 'all', desc: 'While a clock alert is shown, confirm that the GPS time is right and set the clock from it.', sinceVersion: V119, note: 'build-dependent' },
  { cmd: 'gps fence', category: 'gps', deviceTypes: 'all', desc: 'Show the fence radius in metres around the set lat/lon (0 = off).', sinceVersion: V119, note: 'build-dependent' },
  { cmd: 'gps fence ', category: 'gps', deviceTypes: 'all', placeholder: 'gps fence ', desc: 'Reject fixes further than N metres from the set lat/lon (0 = off, saved). Default 1000.', sinceVersion: V119, note: 'build-dependent' },
  { cmd: 'gps ref', category: 'gps', deviceTypes: 'all', desc: 'Show the reference position of the fence. It follows set lat, set lon and gps setloc.', sinceVersion: V119, note: 'build-dependent' },

  // The companion now runs the shared GPS commands too (not gps setloc and gps advert), and the
  // ADC multiplier, Bluetooth name, buzzer and display settings.
  ...MESHCORE_V118_COMMANDS
    .filter(c => ['gps', 'gps on', 'gps off', 'gps sync', 'gps diag', 'get adc.multiplier', 'set adc.multiplier '].includes(c.cmd))
    .map((c): CliCommand => ({ ...c, deviceTypes: ['companion'], sinceVersion: V119 })),
  ...shared(COMPANION_DEVICE_COMMANDS, ['companion'], V119),
]

export const MESHCORE_COMMANDS: CliCommand[] = [...MESHCORE_V118_COMMANDS, ...MESHCORE_V119_COMMANDS]

// DutchMeshCore repeater build: additions over the MeshCore baseline.
// Tokens verified against the toolbox's own config code (src/lib/config/filterCommands.ts,
// hardwareCommands.ts) and the source at tag dmc-repeater-v1.18.0.1
// (packet_filter_reference.md, cli_commands.md).
export const DMC_REPEATER_COMMANDS: CliCommand[] = [
  // Read-only logins (from MeshCore v1.19.0)
  { cmd: 'get ro.password', category: 'security', deviceTypes: ['repeater'], desc: 'Show the read-only password (blank = read-only logins off).', sinceVersion: 'v1.19.0' },
  { cmd: 'set ro.password ', category: 'security', deviceTypes: ['repeater'], placeholder: 'set ro.password ', desc: 'Set the read-only password, different from the admin and guest passwords; without a password it is cleared. Read-only logins get telemetry but are not saved to the access list. On a sensor they do not get the location.', sinceVersion: 'v1.19.0' },

  // RF packet filter (examples/simple_repeater/Filter.{h,cpp}) – v1.17.
  { cmd: 'filter',                  category: 'filter', deviceTypes: ['repeater'],                                 desc: 'Show packet-filter status and the number of drops per reason: hops, rate, channel, hash, malformed.', sinceVersion: 'v1.16' },
  { cmd: 'filter help',             category: 'filter', deviceTypes: ['repeater'],                                 desc: 'List every filter subcommand.', sinceVersion: 'v1.16' },
  { cmd: 'filter types',            category: 'filter', deviceTypes: ['repeater'],                                 desc: 'List all packet-type IDs and names (0-11).', sinceVersion: 'v1.16' },
  { cmd: 'filter on',               category: 'filter', deviceTypes: ['repeater'],                                 desc: 'Enable the RF packet filter.', sinceVersion: 'v1.16' },
  { cmd: 'filter off',              category: 'filter', deviceTypes: ['repeater'],                                 desc: 'Disable the RF packet filter.', sinceVersion: 'v1.16' },
  { cmd: 'filter reset',            category: 'filter', deviceTypes: ['repeater'],                                 desc: 'Back to the defaults: turns the filter off and deletes all channels, rules, prefixes and the watch list. The counters stay (clear stats).', sinceVersion: 'v1.16' },
  { cmd: 'filter hops ',            category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter hops ',    desc: 'Drop a payload type once it has travelled this many hops or more (0-64). Example: filter hops 5 20 (type,max_hops). Bare "filter hops" shows current limits.', sinceVersion: 'v1.16' },
  { cmd: 'filter rate ',            category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter rate ',    desc: 'Rate-limit a payload type. Example: filter rate 2 20 60 (type,limit,seconds[,soft]). Optional soft cutoff (below limit, 0 = off) drops probabilistically. Bare "filter rate" shows config. Limit 0 = no limit. The soft argument needs v1.18.0.1.', sinceVersion: 'v1.16' },
  { cmd: 'filter channel list',     category: 'filter', deviceTypes: ['repeater'],                                 desc: 'List blocked channels with their hash byte. "(5c hash)" marks an entry that matches on the hash byte alone.', sinceVersion: 'v1.16' },
  { cmd: 'filter channel add ',     category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter channel add ',    desc: 'Block a channel by name (max 31 characters, including the #). Example: filter channel add Public. Firmware from v1.19.0 matches by the channel key; older firmware also blocks every other channel with the same hash byte. The list holds 16 channels.', sinceVersion: 'v1.16' },
  { cmd: 'filter channel add hash ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter channel add hash ', desc: 'Block on the hash byte alone, including every other channel that shares it (about 1 in 256). Adding a listed channel again switches its mode. Firmware without this command blocks a channel named "hash" instead.', sinceVersion: 'v1.19.0' },
  { cmd: 'filter channel remove ',  category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter channel remove ', desc: 'Unblock a channel by name.', sinceVersion: 'v1.16' },
  { cmd: 'filter hash ',            category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter hash ',    desc: 'Set minimum path-hash bytes (1-3). Bare "filter hash" shows the current value.', sinceVersion: 'v1.16' },
  { cmd: 'filter malformed',        category: 'filter', deviceTypes: ['repeater'],                                 desc: 'Show the malformed-text scan state.', sinceVersion: 'v1.16' },
  { cmd: 'filter malformed on',     category: 'filter', deviceTypes: ['repeater'],                                 desc: 'Drop Public-channel text that is malformed: bad timestamp or structure, empty, or invalid UTF-8.', sinceVersion: 'v1.16' },
  { cmd: 'filter malformed off',    category: 'filter', deviceTypes: ['repeater'],                                 desc: 'Allow malformed public-channel text.', sinceVersion: 'v1.16' },
  { cmd: 'filter count',            category: 'filter', deviceTypes: ['repeater'],                                 desc: 'Show per-payload-type blocking statistics.', sinceVersion: 'v1.16' },
  { cmd: 'filter stats ',           category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter stats ',   desc: 'Show detailed drop stats for a topic: hops | rate | hash | channel | malformed | top | advert | path | air | sender | text | allow | age | snr | loop | whitelist | unscoped | multipart | flow | sweep | dead | key | forged. On grouped firmware `filter help <group>` lists them; an STM32 lite build leaves some out. This is the data published to the MQTT filter topic on observer builds.', sinceVersion: 'v1.18.0.1' },

  // Filter additions released in v1.18.0.1 (dmc-dev PR #11): dry-run, per-origin advert
  // window, message age limit, blocked path prefixes, sender/text rules and their watch list.
  { cmd: 'filter dryrun', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the dry-run state.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter dryrun on', category: 'filter', deviceTypes: ['repeater'], desc: 'Count every drop but keep forwarding, to size a setting before enforcing it. The status line then ends in (dry-run).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter dryrun off', category: 'filter', deviceTypes: ['repeater'], desc: 'Enforce the filter again (drops are real).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter advert', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the per-origin advert window and cache fill.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter advert ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter advert ', desc: 'Forward each origin\'s flood advert at most once per N hours (0-720, 0 = off). Example: filter advert 48', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter advert clear', category: 'filter', deviceTypes: ['repeater'], desc: 'Forget every remembered advert origin (window unchanged).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter age', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the message age limit and its drops.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter age ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter age ', desc: 'Drop group texts stamped more than N minutes in the past or the future (1-10080), or "off". Needs a set clock on the repeater.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter path list', category: 'filter', deviceTypes: ['repeater'], desc: 'List blocked path prefixes.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter path add ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter path add ', desc: 'Block everything relayed by a repeater ID prefix (2-8 hex digits, max 8; 16 on dev builds from 18 December 2026). Example: filter path add a1b2', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter path remove ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter path remove ', desc: 'Unblock a path prefix.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter sender list', category: 'filter', deviceTypes: ['repeater'], desc: 'List sender rules in evaluation order.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter sender add ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter sender add ', desc: 'Block, throttle or dose a group-text sender: <name> [secs] [prob]. secs 0 = block, else one message per secs passes; prob 1-100 = share of matches decided. End a name with * for a prefix. Example: filter sender add Bob 60', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter sender remove ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter sender remove ', desc: 'Remove a sender rule.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter text list', category: 'filter', deviceTypes: ['repeater'], desc: 'List text rules in evaluation order.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter text add ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter text add ', desc: 'Block, throttle or dose group texts containing a word: <pattern> [secs] [prob]. Start with ^ to match only at the beginning. Example: filter text add ^BEACON', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter text remove ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter text remove ', desc: 'Remove a text rule.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter watch list', category: 'filter', deviceTypes: ['repeater'], desc: 'List the channels the rules can read (Public plus the watch list).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter watch add ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter watch add ', desc: 'Let the sender/text rules and age limit read a #channel, or a private channel by name and key (32/64 hex, never shown again; needs v1.19.0.1) (max 4). Example: filter watch add #bots', sinceVersion: 'v1.18.0.1' },
  { cmd: 'filter watch remove ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter watch remove ', desc: 'Stop reading a watched #channel.', sinceVersion: 'v1.18.0.1' },

  // Duty-cycle limit derived from the frequency (dmc-dev PR #5)
  { cmd: 'set dutycycle auto', category: 'radio', deviceTypes: ['repeater','roomserver'], desc: 'Follow the regulatory duty-cycle limit of the configured frequency (863-870 MHz ETSI table, e.g. 10% at 869.4-869.65 MHz; no limit outside it). Default.', sinceVersion: 'v1.18.0.1' },

  // Duty-cycle region gating (off by default; thresh 5 % true TX duty, hyst 2 %). Repeater
  // only: a room server stores the values but has no gating code.
  { cmd: 'get dc.gate',            category: 'radio', deviceTypes: ['repeater'],                    desc: 'Show duty-cycle region-gating state.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set dc.gate ',           category: 'radio', deviceTypes: ['repeater'], placeholder: 'set dc.gate ',        desc: 'Enable or disable duty-cycle region gating: on|off (1/0 also accepted).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get dc.gate.thresh',     category: 'radio', deviceTypes: ['repeater'],                    desc: 'Show the true TX duty cycle (%) above which gating activates.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set dc.gate.thresh ',    category: 'radio', deviceTypes: ['repeater'], placeholder: 'set dc.gate.thresh ', desc: 'Set gating threshold as true TX duty cycle: % of wall-clock time spent transmitting over the last 60 s (1-100). Default 5 on a new install. Updated from v1.18.0.1 or v1.19.0? Then the old 35 stays: set 5 yourself.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get dc.gate.hyst',       category: 'radio', deviceTypes: ['repeater'],                    desc: 'Show gating hysteresis margin.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set dc.gate.hyst ',      category: 'radio', deviceTypes: ['repeater'], placeholder: 'set dc.gate.hyst ',   desc: 'Set gating hysteresis in percentage points (0-50). Regions reopen below thresh minus hyst. Default 2 on a new install. Updated from v1.18.0.1 or v1.19.0? Then the old 10 stays: set 2 yourself.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get dc.gate.status',     category: 'radio', deviceTypes: ['repeater'],                    desc: 'Show the live true TX duty cycle (%) and the current gate level (level/max).', sinceVersion: 'v1.18.0.1' },

  // Location in adverts and GPS fix control (CommonCLI.cpp, CommonGpsPrefs.cpp)
  ...shared(ADVERT_LOC_COMMANDS, ['repeater', 'roomserver'], 'v1.18.0.1'),
  ...shared(GPS_FIX_COMMANDS, ['repeater', 'roomserver'], 'v1.18.0.1'),

  // Released in v1.19.0.1: mesh clock sync, battery gate, rx power save + cpu.freq,
  // the second preset (radio2), fleet jobs and the filter's allow exceptions and minimum SNR.
  { cmd: 'clock mesh', category: 'timing', deviceTypes: ['repeater'], desc: 'Show mesh clock sync: off, waiting (sources/quorum), synced (last sync and its step) or standby (clock already set, by an admin, by GPS or, on observers, by NTP), plus the node clock.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'clock mesh on', category: 'timing', deviceTypes: ['repeater'], desc: 'Set the clock from the timestamps in signed adverts when it is not set (no GPS, NTP or backed-up clock). Off by default.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'clock mesh off', category: 'timing', deviceTypes: ['repeater'], desc: 'Turn mesh clock sync off.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'clock mesh quorum ', category: 'timing', deviceTypes: ['repeater'], placeholder: 'clock mesh quorum ', desc: 'Distinct advert origins that must agree before the clock is set (3-16, default 5).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'clock mesh window ', category: 'timing', deviceTypes: ['repeater'], placeholder: 'clock mesh window ', desc: 'Agreement window around the median in seconds (10-3600, default 300).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'clock mesh timeout ', category: 'timing', deviceTypes: ['repeater'], placeholder: 'clock mesh timeout ', desc: 'Minutes after which a sample drops out of the batch (10-1440, default 360).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'get radio.rxps', category: 'power', deviceTypes: ['repeater','roomserver'], desc: 'Show the receive duty cycle (rx power save): off, or the level with the listen share and listen/sleep times. "unsupported" on radios other than SX1262/SX1268/LLCC68.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'set radio.rxps ', category: 'power', deviceTypes: ['repeater','roomserver'], placeholder: 'set radio.rxps ', desc: 'Set receive power save: off, or 1 (most margin) to 3 (most saving). Applies immediately. Little or no saving at SF9 and above.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'get cpu.freq', category: 'power', deviceTypes: ['repeater','roomserver'], desc: 'Show the CPU clock in MHz, "(default)" when it is the build default. ESP32 only.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'set cpu.freq ', category: 'power', deviceTypes: ['repeater','roomserver'], placeholder: 'set cpu.freq ', desc: 'Set the CPU clock: default, 80, 160 or 240 MHz (240 not on ESP32-C3/C6/H2). Applies immediately and at boot. ESP32 only; observer (MQTT) builds refuse 80.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'get bat.gate', category: 'power', deviceTypes: ['repeater'], desc: 'Show whether the battery gate is on (stop relaying below the cut-off voltage).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'set bat.gate ', category: 'power', deviceTypes: ['repeater'], placeholder: 'set bat.gate ', desc: 'Battery gate on or off (default off). Below the cut-off the repeater stops relaying but stays reachable.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'get bat.gate.cut', category: 'power', deviceTypes: ['repeater'], desc: 'Show the cut-off voltage in mV.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'set bat.gate.cut ', category: 'power', deviceTypes: ['repeater'], placeholder: 'set bat.gate.cut ', desc: 'Set the cut-off voltage in mV (at least 2000 and below resume, default 3400).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'get bat.gate.resume', category: 'power', deviceTypes: ['repeater'], desc: 'Show the resume voltage in mV.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'set bat.gate.resume ', category: 'power', deviceTypes: ['repeater'], placeholder: 'set bat.gate.resume ', desc: 'Set the resume voltage in mV (above cut-off, at most 30000, default 3600).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'get bat.gate.status', category: 'power', deviceTypes: ['repeater'], desc: 'Show forwarding or suspended, the battery voltage, the thresholds, time in that state, suspend count and packets held back.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2', category: 'radio', deviceTypes: ['repeater'], desc: 'Show the second-preset settings: on/off, params, period, window, wait, ttl, tx, cross, dir.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 params ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'radio2 params ', desc: 'Set the second preset: <freq>,<bw>,<sf>,<cr>. Example: radio2 params 869.618,62.5,8,8', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 on', category: 'radio', deviceTypes: ['repeater'], desc: 'Start visiting the second preset in scheduled windows. Needs radio2 params. The home preset is not heard during a window.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 off', category: 'radio', deviceTypes: ['repeater'], desc: 'Stop visiting the second preset (default).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 period ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'radio2 period ', desc: 'Seconds between windows (10-3600, default 60).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 window ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'radio2 window ', desc: 'Milliseconds per window (500-60000, default 3000, capped to a quarter of the period).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 wait ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'radio2 wait ', desc: 'Milliseconds to wait for the home preset to go quiet before skipping a window (0-30000, default 2000).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 ttl ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'radio2 ttl ', desc: 'Seconds a packet may wait for the second preset (0-7200, default 0 = two periods).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 tx ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'radio2 tx ', desc: 'on|off: off = listen only on the second preset (default on).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 cross ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'radio2 cross ', desc: 'What may cross between the presets: none|adverts|channels|all (default all). DMs, ACKs, paths and traces never cross.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 dir ', category: 'radio', deviceTypes: ['repeater'], placeholder: 'radio2 dir ', desc: 'Crossing direction: in (second to home), out (home to second) or both (default).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 status', category: 'radio', deviceTypes: ['repeater'], desc: 'Show the state, seconds to the next window, queue, windows run/skipped/cut and drops. WARN: window shorter than twice the longest packet.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 stats', category: 'radio', deviceTypes: ['repeater'], desc: 'Show RX/TX counts and airtime per preset and packets crossed in/out.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'radio2 stats reset', category: 'radio', deviceTypes: ['repeater'], desc: 'Reset the radio2 counters.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet', category: 'security', deviceTypes: ['repeater'], desc: 'Show fleet job state: on/off, channel set, keys, tags, max level and the last job.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet stats', category: 'security', deviceTypes: ['repeater'], desc: 'Show fleet counters: rx, bad, nt, dup, st, sig, dn, ex, rv, re, by, run, fail, ack, sup.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet on', category: 'security', deviceTypes: ['repeater'], desc: 'Accept signed fleet jobs (needs a fleet channel). Off by default.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet off', category: 'security', deviceTypes: ['repeater'], desc: 'Ignore all fleet traffic.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet channel ', category: 'security', deviceTypes: ['repeater'], placeholder: 'fleet channel ', desc: 'Set the fleet channel: #name or a 32/64 hex secret. Local or admin login only.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet key', category: 'security', deviceTypes: ['repeater'], desc: 'List the two admin key slots (key id and level).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet key set ', category: 'security', deviceTypes: ['repeater'], placeholder: 'fleet key set ', desc: 'Pin an admin key: <0|1> <pubkey hex or base64> <read|config|admin|keys>. Replacing a key resets its job history.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet key del ', category: 'security', deviceTypes: ['repeater'], placeholder: 'fleet key del ', desc: 'Remove an admin key: <0|1>.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet tags ', category: 'security', deviceTypes: ['repeater'], placeholder: 'fleet tags ', desc: 'Set the tags jobs can target this node by: a,b,c (a-z 0-9 . _ -, up to 8, 48 chars), or - for none.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet maxlevel ', category: 'security', deviceTypes: ['repeater'], placeholder: 'fleet maxlevel ', desc: 'Highest level this node accepts from any key: read|config|admin|keys (default config). Local or admin login only.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'fleet ack.spread ', category: 'security', deviceTypes: ['repeater'], placeholder: 'fleet ack.spread ', desc: 'Random ack delay in seconds (0-600, default 30), so nodes do not all answer at once.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'filter allow list', category: 'filter', deviceTypes: ['repeater'], desc: 'List allow exceptions as sender@channel (any = every channel the rules read).', sinceVersion: 'v1.19.0.1' },
  { cmd: 'filter allow add ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter allow add ', desc: 'Let a sender past every sender and text rule: <sender> [channel]. Channel is Public, a watched channel or #name; leave it out for any. Max 8.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'filter allow remove ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter allow remove ', desc: 'Remove an allow exception, with the channel it was added with.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'filter snr', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the minimum SNR for relaying a flood and its drops.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'filter snr ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter snr ', desc: 'Do not relay floods heard below this SNR: -30 to 20 dB in quarter-dB steps, or off. Direct and priority packets bypass it.', sinceVersion: 'v1.19.0.1' },
  { cmd: 'filter loop', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the loop check state.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter loop on', category: 'filter', deviceTypes: ['repeater'], desc: 'Drop relayed floods whose 2- or 3-byte path holds the same repeater hash twice: they went round a loop of repeaters. 1-byte paths, direct and priority packets are never touched. Off by default.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter loop off', category: 'filter', deviceTypes: ['repeater'], desc: 'Turn the loop check off (the default).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the whitelist usage line.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist on', category: 'filter', deviceTypes: ['repeater'], desc: 'Relay group text and group data only on whitelisted channels. Has no effect while the list is empty.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist off', category: 'filter', deviceTypes: ['repeater'], desc: 'Relay every channel again (the block list still applies).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist list', category: 'filter', deviceTypes: ['repeater'], desc: 'List whitelisted channels with their hash byte. "(5A hash)" marks an entry that matches on the hash byte alone.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist add ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter whitelist add ', desc: 'Whitelist a channel: #name or Public (matched by key), or a private channel\'s hash byte such as 5A or 0x5a (matched on the byte alone). Public is relayed only when listed. Max 16.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist add hash ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter whitelist add hash ', desc: 'Whitelist a #name or Public on its hash byte alone, so every channel sharing it passes too. Adding a listed channel again switches its mode.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist remove ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter whitelist remove ', desc: 'Remove a whitelisted channel by the name it is listed under (a hash byte as 5A).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter hops unscoped', category: 'filter', deviceTypes: ['repeater'], desc: 'List the extra hop limits for un-scoped floods.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter hops unscoped ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter hops unscoped ', desc: 'A second hop limit per type for un-scoped floods only: <type> <0-64|off>. Scoped floods and direct packets keep the normal limit. Example: filter hops unscoped 7 1 keeps un-scoped logins local.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter multipart', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the multipart check state.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter multipart on', category: 'filter', deviceTypes: ['repeater'], desc: 'A MULTIPART packet must also pass the hop limits of the type it carries. Today\'s routing does not relay multipart floods, so it has nothing to drop yet. Off by default.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter multipart off', category: 'filter', deviceTypes: ['repeater'], desc: 'Turn the multipart check off (the default).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter advert time', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the advert time check, its skew and cache fill.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter advert time on', category: 'filter', deviceTypes: ['repeater'], desc: 'Drop a relayed advert that is not newer than the last one from its origin (a replay), or stamped more than the skew ahead of the repeater\'s clock. Off by default.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter advert time off', category: 'filter', deviceTypes: ['repeater'], desc: 'Turn the advert time check off (the default).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter advert time ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter advert time ', desc: 'How many minutes ahead of the repeater\'s clock an advert may be stamped: 1-10080, default 60.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the per-flow limits.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow on', category: 'filter', deviceTypes: ['repeater'], desc: 'Give every conversation its own token bucket, checked before the shared per-type rate limit. Off by default.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow off', category: 'filter', deviceTypes: ['repeater'], desc: 'Turn the per-flow limits off (the default) and forget every tracked flow.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow clear', category: 'filter', deviceTypes: ['repeater'], desc: 'Forget every tracked flow, and what the login sweep and dead-target checks remember.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow req ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter flow req ', desc: 'REQ/RESPONSE bucket per destination and source: <burst 0-255> <secs 1-3600>. Burst 0 turns the class off. Default 3 60.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow conv ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter flow conv ', desc: 'TXT_MSG/PATH bucket per destination and source: <burst 0-255> <secs 1-3600>. Default 6 20.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow group ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter flow group ', desc: 'Group text bucket per channel and first relay hop: <burst 0-255> <secs 1-3600>. Default 10 12.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow anon ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter flow anon ', desc: 'Login (ANON_REQ) bucket per destination and sender key: <burst 0-255> <secs 1-3600>. Default 4 150.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow direct on', category: 'filter', deviceTypes: ['repeater'], desc: 'Also put direct-routed packets under the per-flow limits (and only those).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow direct off', category: 'filter', deviceTypes: ['repeater'], desc: 'Leave direct-routed packets alone again (the default).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow acl ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter flow acl ', desc: 'Bucket and refill multiplier for flows to or from saved, non-guest ACL contacts: 1-16, default 4.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist limit', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the daily limit for channels not on the whitelist, its UTC check hour and how many hash bytes are blocked.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist limit ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter whitelist limit ', desc: 'Let each channel not on the whitelist send this many group packets a day (1-9999); one that goes over stays blocked until the day after the next check. off drops every unlisted packet again. Channels are counted by hash byte. Only acts while the whitelist is on and not empty.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist limit hour ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter whitelist limit hour ', desc: 'UTC hour of the daily check (0-23, default 0). Without a set clock the check runs every 24 hours of uptime.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist limit list', category: 'filter', deviceTypes: ['repeater'], desc: 'List the hash bytes counted today and the blocked ones.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter whitelist limit reset', category: 'filter', deviceTypes: ['repeater'], desc: 'Forget the counts and release every blocked hash byte.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter path first', category: 'filter', deviceTypes: ['repeater'], desc: 'Show whether the path prefixes are matched against every hop or only the first ones.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter path first ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter path first ', desc: 'Match the blocked path prefixes against the first 1-3 hops only, where a packet entered the mesh; off matches every hop (the default). The sender writes the start of the path, so it is no proof of origin.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter key', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the full-key rules usage line.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter key list', category: 'filter', deviceTypes: ['repeater'], desc: 'List the full-key rules. A long list ends with more: <n>; filter key list <n> goes on from there.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter key add ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter key add ', desc: 'Block (no secs, or 0) or throttle to one packet per secs (1-65535) the adverts and logins of a node by its public key prefix, 8-16 hex digits. The longest matching prefix decides. Checked before every other rule, also for direct-routed logins. Max 16. Example: filter key add a1b2c3d4 600', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter key remove ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter key remove ', desc: 'Remove a full-key rule by its prefix.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter key clear', category: 'filter', deviceTypes: ['repeater'], desc: 'Remove every full-key rule.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter forged', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the usage line of the made-up hops list.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter forged list', category: 'filter', deviceTypes: ['repeater'], desc: 'List the made-up hops. A long list ends with more: <n>; filter forged list <n> goes on from there.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter forged add ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter forged add ', desc: 'Add hop hashes of 4 or 6 hex digits, separated by commas without spaces; up to 128. Channel messages and channel data whose first hops are all on the list are not relayed. One bad hash and nothing is added. Example: filter forged add 011e,01c8,0490', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter forged remove ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter forged remove ', desc: 'Remove hop hashes from the list, separated by commas.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter forged run ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter forged run ', desc: 'How many hops from the start of the path must all be on the list: 2-8, default 3.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter rules', category: 'filter', deviceTypes: ['repeater'], desc: 'Show how many sender and text rules are in use and how many fit on this board (dev builds from 31 December 2026).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter sender clear', category: 'filter', deviceTypes: ['repeater'], desc: 'Remove every sender rule at once (dev builds from 31 December 2026).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter text clear', category: 'filter', deviceTypes: ['repeater'], desc: 'Remove every text rule at once (dev builds from 31 December 2026).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter forged dm on', category: 'filter', deviceTypes: ['repeater'], desc: 'Apply the made-up hops list to flooded direct messages too. Off by default (dev builds from 31 December 2026).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter forged dm off', category: 'filter', deviceTypes: ['repeater'], desc: 'Leave direct messages out of the made-up hops rule (default).', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter forged clear', category: 'filter', deviceTypes: ['repeater'], desc: 'Empty the made-up hops list, which turns the rule off.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter stats forged', category: 'filter', deviceTypes: ['repeater'], desc: 'Show how many hashes are listed, the run and the packets dropped for made-up hops.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow sweep ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter flow sweep ', desc: 'Login sweep budget: one key may log in to at most <targets 1-8> nodes per <minutes 1-1440>; off turns it off (the default). Logins with a key on the access list are exempt. Example: filter flow sweep 4 60', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter flow dead ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter flow dead ', desc: 'Dead-target hold: after <requests 1-50> flooded requests from A to B without a reply, let one through per <minutes 1-1440>; off turns it off (the default). Example: filter flow dead 5 10', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter air', category: 'filter', deviceTypes: ['repeater'], desc: 'Show how much of the past hour each neighbour was transmitting, busiest first, with the limit and the gate state. The meter always runs, also with the filter off.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter air gate on', category: 'filter', deviceTypes: ['repeater'], desc: 'Stop relaying channel messages, channel data and adverts from a neighbour that reached the airtime limit, until enough of it is over an hour old. Direct messages, logins and channels on an active whitelist still pass. Off by default.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter air gate off', category: 'filter', deviceTypes: ['repeater'], desc: 'Turn the airtime gate off (the default). The meter keeps running.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter air limit', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the airtime limit.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter air limit ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'filter air limit ', desc: 'The airtime limit in percent of an hour: 1-100, or auto (the default) for the legal limit of the tuned frequency, 10% on 869.4-869.65 MHz. Example: filter air limit 10', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter air clear', category: 'filter', deviceTypes: ['repeater'], desc: 'Forget the measured airtime of every neighbour.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter stats air gate', category: 'filter', deviceTypes: ['repeater'], desc: 'Show the airtime gate\'s drops and the neighbours over the limit. filter stats air is something else: the airtime the whole filter saved.', sinceVersion: 'v1.19.0.1-dev' },
]

// DutchMeshCore MQTT / observer build: additions ON TOP of the repeater build.
// The on-device MQTT bridge, WiFi, timezone, SNMP and alert blocks are ported from
// meshcore.js/public/ui/firmware-registry.js (DMC_MQTT_COMMANDS). Token accuracy is
// cross-checked against the toolbox's own src/lib/config/mqttCommands.ts, which emits
// exactly these strings. The v1.17 per-broker filter + neighbour-publishing additions
// are verified against mqtt_broker_filter_reference.md and neighbour_discovery_reference.md.
export const DMC_MQTT_COMMANDS: CliCommand[] = [

  // MQTT bridge – global
  { cmd: 'set mqtt.origin ',      category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt.origin ', desc: 'Set MQTT origin / device name in topic (blank to clear).' },
  { cmd: 'get mqtt.origin',       category: 'mqtt', deviceTypes: 'all', desc: 'Show effective MQTT origin.' },
  { cmd: 'set mqtt.iata ',        category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt.iata ', desc: 'Set MQTT IATA code (exactly 3 letters/digits, empty clears).' },
  { cmd: 'get mqtt.iata',         category: 'mqtt', deviceTypes: 'all', desc: 'Show MQTT IATA code.' },
  { cmd: 'set mqtt.status on',    category: 'mqtt', deviceTypes: 'all', desc: 'Enable periodic status publishing.' },
  { cmd: 'set mqtt.status off',   category: 'mqtt', deviceTypes: 'all', desc: 'Disable periodic status publishing.' },
  { cmd: 'get mqtt.status',       category: 'mqtt', deviceTypes: 'all', desc: 'Show MQTT connection status report.' },
  { cmd: 'set mqtt.packets on',   category: 'mqtt', deviceTypes: 'all', desc: 'Enable per-packet publishing.' },
  { cmd: 'set mqtt.packets off',  category: 'mqtt', deviceTypes: 'all', desc: 'Disable per-packet publishing.' },
  { cmd: 'get mqtt.packets',      category: 'mqtt', deviceTypes: 'all', desc: 'Show per-packet publishing state.' },
  { cmd: 'set mqtt.raw on',       category: 'mqtt', deviceTypes: 'all', desc: 'Enable raw payload publishing.' },
  { cmd: 'set mqtt.raw off',      category: 'mqtt', deviceTypes: 'all', desc: 'Disable raw payload publishing.' },
  { cmd: 'get mqtt.raw',          category: 'mqtt', deviceTypes: 'all', desc: 'Show raw-payload publishing state.' },
  { cmd: 'set mqtt.tx ',          category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt.tx ', desc: 'TX publishing: on|off|advert.' },
  { cmd: 'get mqtt.tx',           category: 'mqtt', deviceTypes: 'all', desc: 'Show TX publishing mode (on/off/advert).' },
  { cmd: 'set mqtt.rx on',        category: 'mqtt', deviceTypes: 'all', desc: 'Enable received (RX) packet publishing.' },
  { cmd: 'set mqtt.rx off',       category: 'mqtt', deviceTypes: 'all', desc: 'Disable received (RX) packet publishing.' },
  { cmd: 'get mqtt.rx',           category: 'mqtt', deviceTypes: 'all', desc: 'Show RX publishing state.' },
  { cmd: 'set mqtt.interval ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt.interval ', desc: 'Status interval, 1-60 minutes.' },
  { cmd: 'get mqtt.interval',     category: 'mqtt', deviceTypes: 'all', desc: 'Show status interval.' },
  { cmd: 'set mqtt.ntp ',         category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt.ntp ', desc: 'Set NTP server ("none" = pool.ntp.org default).' },
  { cmd: 'get mqtt.ntp',          category: 'mqtt', deviceTypes: 'all', desc: 'Show configured NTP server.' },
  { cmd: 'get mqtt.ntp.diag',     category: 'mqtt', deviceTypes: 'all', desc: 'Show NTP sync diagnostics.' },
  { cmd: 'set mqtt.owner ',       category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt.owner ', desc: 'Set owner public key (64 hex).' },
  { cmd: 'get mqtt.owner',        category: 'mqtt', deviceTypes: 'all', desc: 'Show owner public key (serial only).', note: 'serial-only' },
  { cmd: 'set mqtt.email ',       category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt.email ', desc: 'Set owner email.' },
  { cmd: 'get mqtt.email',        category: 'mqtt', deviceTypes: 'all', desc: 'Show owner email (serial only).', note: 'serial-only' },
  { cmd: 'get mqtt.presets',      category: 'mqtt', deviceTypes: 'all', desc: 'List built-in broker presets (e.g. dutchmeshcore-1, dutchmeshcore-2, meshcore-analyzer-eu). The list takes several replies: when it ends with next:N, go on with get mqtt.presets N.' },
  { cmd: 'set mqtt.config on',    category: 'mqtt', deviceTypes: 'all', desc: "Enable opt-in publishing of this node's configuration to the MQTT config topic. Only a repeater publishes it.", sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt.config off',   category: 'mqtt', deviceTypes: 'all', desc: "Disable publishing this node's configuration to the MQTT config topic.", sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt.config',       category: 'mqtt', deviceTypes: 'all', desc: 'Show whether config publishing is enabled.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt.config.valid', category: 'mqtt', deviceTypes: 'all', desc: 'Show whether the MQTT config is valid.' },
  { cmd: 'get mqtt.advert.verify', category: 'mqtt', deviceTypes: 'all', desc: 'Show whether received adverts are signature-checked before publishing.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt.advert.verify on', category: 'mqtt', deviceTypes: 'all', desc: 'Skip publishing received adverts whose Ed25519 signature fails (counted as badsig= in get mqtt.stats).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt.advert.verify off', category: 'mqtt', deviceTypes: 'all', desc: 'Publish received adverts as heard (default), so over-the-air corruption stays visible to collectors.', sinceVersion: 'v1.18.0.1' },

  // 2026-11-22 catch-up with agessaman observer-firmware-dev (cli_commands.md, MQTT_IMPLEMENTATION.md)
  { cmd: 'get mqtt.breaker.interval',  category: 'mqtt', deviceTypes: 'all', desc: 'Show how often a slot that stopped reconnecting tries its broker again (minutes).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt.breaker.interval ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt.breaker.interval ', desc: 'Minutes between single retries once a slot has stopped reconnecting (10-30, default 30). Does not change how often WiFi reconnects. Applies live.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt.selfheal',          category: 'mqtt', deviceTypes: ['repeater','roomserver'], desc: 'Show whether MQTT self-heal is on, plus the last self-heal cause and count (or none).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt.selfheal ',         category: 'mqtt', deviceTypes: ['repeater','roomserver'], placeholder: 'set mqtt.selfheal ', desc: 'MQTT self-heal: on|off (default off). When on, the node alerts and reboots 1 min later if MQTT is stuck in a state only a reboot clears (a bridge stop that never completed, a client that could not be stopped, or every slot down for 2 h while the internet is reachable). Backs off, and only alerts after 5 reboots in a row.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt.stacks',            category: 'mqtt', deviceTypes: 'all', desc: 'Show free stack bytes per MQTT task: b= bridge, l= loop, a= AsyncTCP, m1= ... per slot client.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get crash',                  category: 'system', deviceTypes: 'all', desc: 'Show the last panic read from the flash core dump (task, pc, exception cause, address, firmware SHA prefix, backtrace), or none. MQTT status messages carry it until one is published.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'clear crash',                category: 'system', deviceTypes: 'all', desc: 'Erase the stored crash dump. It is also erased after the first published status message that carried it.', sinceVersion: 'v1.18.0.1' },

  // MQTT bridge – per slot (firmware exposes N=1..6; the toolbox drives all six)
  { cmd: 'set mqtt1.preset ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.preset ',   desc: 'Slot 1 preset (e.g. dutchmeshcore-1, meshcore-analyzer-eu, custom, none). Refused while the preset is still in another slot: set that one to none first.' },
  { cmd: 'set mqtt1.server ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.server ',   desc: 'Slot 1 broker: a host name or a full mqtt, mqtts, ws or wss address (custom preset).' },
  { cmd: 'set mqtt1.port ',     category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.port ',     desc: 'Slot 1 port (1-65535).' },
  { cmd: 'set mqtt1.username ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.username ', desc: 'Slot 1 username.' },
  { cmd: 'set mqtt1.password ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.password ', desc: 'Slot 1 password.' },
  { cmd: 'set mqtt1.token ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.token ',    desc: 'Slot 1 token: fills {token} in the topic (for a preset that asks for a token).' },
  { cmd: 'set mqtt1.topic ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.topic ',    desc: 'Slot 1 topic template (custom preset only).' },
  { cmd: 'set mqtt1.audience ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.audience ', desc: 'Slot 1 JWT audience (blank to clear).' },
  { cmd: 'get mqtt1.diag',      category: 'mqtt', deviceTypes: 'all', desc: 'Slot 1 connection diagnostics.' },
  { cmd: 'set mqtt2.preset ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.preset ',   desc: 'Slot 2 preset (e.g. dutchmeshcore-2, meshcore-analyzer-eu, custom, none). Refused while the preset is still in another slot: set that one to none first.' },
  { cmd: 'set mqtt2.server ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.server ',   desc: 'Slot 2 broker: a host name or a full mqtt, mqtts, ws or wss address (custom preset).' },
  { cmd: 'set mqtt2.port ',     category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.port ',     desc: 'Slot 2 port (1-65535).' },
  { cmd: 'set mqtt2.username ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.username ', desc: 'Slot 2 username.' },
  { cmd: 'set mqtt2.password ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.password ', desc: 'Slot 2 password.' },
  { cmd: 'set mqtt2.token ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.token ',    desc: 'Slot 2 token: fills {token} in the topic (for a preset that asks for a token).' },
  { cmd: 'set mqtt2.topic ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.topic ',    desc: 'Slot 2 topic template (custom preset only).' },
  { cmd: 'set mqtt2.audience ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.audience ', desc: 'Slot 2 JWT audience (blank to clear).' },
  { cmd: 'get mqtt2.diag',      category: 'mqtt', deviceTypes: 'all', desc: 'Slot 2 connection diagnostics.' },
  { cmd: 'set mqtt3.preset ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.preset ',   desc: 'Slot 3 preset (e.g. meshcore-analyzer-eu, custom, none). Refused while the preset is still in another slot: set that one to none first.' },
  { cmd: 'set mqtt3.server ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.server ',   desc: 'Slot 3 broker: a host name or a full mqtt, mqtts, ws or wss address (custom preset).' },
  { cmd: 'set mqtt3.port ',     category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.port ',     desc: 'Slot 3 port (1-65535).' },
  { cmd: 'set mqtt3.username ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.username ', desc: 'Slot 3 username.' },
  { cmd: 'set mqtt3.password ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.password ', desc: 'Slot 3 password.' },
  { cmd: 'set mqtt3.token ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.token ',    desc: 'Slot 3 token: fills {token} in the topic (for a preset that asks for a token).' },
  { cmd: 'set mqtt3.topic ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.topic ',    desc: 'Slot 3 topic template (custom preset only).' },
  { cmd: 'set mqtt3.audience ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.audience ', desc: 'Slot 3 JWT audience (blank to clear).' },
  { cmd: 'get mqtt3.diag',      category: 'mqtt', deviceTypes: 'all', desc: 'Slot 3 connection diagnostics.' },
  { cmd: 'set mqtt4.preset ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.preset ',   desc: 'Slot 4 preset (e.g. meshcore-analyzer-eu, custom, none). Refused while the preset is still in another slot: set that one to none first.' },
  { cmd: 'set mqtt4.server ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.server ',   desc: 'Slot 4 broker: a host name or a full mqtt, mqtts, ws or wss address (custom preset).' },
  { cmd: 'set mqtt4.port ',     category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.port ',     desc: 'Slot 4 port (1-65535).' },
  { cmd: 'set mqtt4.username ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.username ', desc: 'Slot 4 username.' },
  { cmd: 'set mqtt4.password ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.password ', desc: 'Slot 4 password.' },
  { cmd: 'set mqtt4.token ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.token ',    desc: 'Slot 4 token: fills {token} in the topic (for a preset that asks for a token).' },
  { cmd: 'set mqtt4.topic ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.topic ',    desc: 'Slot 4 topic template (custom preset only).' },
  { cmd: 'set mqtt4.audience ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.audience ', desc: 'Slot 4 JWT audience (blank to clear).' },
  { cmd: 'get mqtt4.diag',      category: 'mqtt', deviceTypes: 'all', desc: 'Slot 4 connection diagnostics.' },
  { cmd: 'set mqtt5.preset ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.preset ',   desc: 'Slot 5 preset (e.g. meshcore-analyzer-eu, custom, none). Refused while the preset is still in another slot: set that one to none first.' },
  { cmd: 'set mqtt5.server ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.server ',   desc: 'Slot 5 broker: a host name or a full mqtt, mqtts, ws or wss address (custom preset).' },
  { cmd: 'set mqtt5.port ',     category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.port ',     desc: 'Slot 5 port (1-65535).' },
  { cmd: 'set mqtt5.username ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.username ', desc: 'Slot 5 username.' },
  { cmd: 'set mqtt5.password ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.password ', desc: 'Slot 5 password.' },
  { cmd: 'set mqtt5.token ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.token ',    desc: 'Slot 5 token: fills {token} in the topic (for a preset that asks for a token).' },
  { cmd: 'set mqtt5.topic ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.topic ',    desc: 'Slot 5 topic template (custom preset only).' },
  { cmd: 'set mqtt5.audience ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.audience ', desc: 'Slot 5 JWT audience (blank to clear).' },
  { cmd: 'get mqtt5.diag',      category: 'mqtt', deviceTypes: 'all', desc: 'Slot 5 connection diagnostics.' },
  { cmd: 'set mqtt6.preset ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.preset ',   desc: 'Slot 6 preset (e.g. meshcore-analyzer-eu, custom, none). Refused while the preset is still in another slot: set that one to none first.' },
  { cmd: 'set mqtt6.server ',   category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.server ',   desc: 'Slot 6 broker: a host name or a full mqtt, mqtts, ws or wss address (custom preset).' },
  { cmd: 'set mqtt6.port ',     category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.port ',     desc: 'Slot 6 port (1-65535).' },
  { cmd: 'set mqtt6.username ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.username ', desc: 'Slot 6 username.' },
  { cmd: 'set mqtt6.password ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.password ', desc: 'Slot 6 password.' },
  { cmd: 'set mqtt6.token ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.token ',    desc: 'Slot 6 token: fills {token} in the topic (for a preset that asks for a token).' },
  { cmd: 'set mqtt6.topic ',    category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.topic ',    desc: 'Slot 6 topic template (custom preset only).' },
  { cmd: 'set mqtt6.audience ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.audience ', desc: 'Slot 6 JWT audience (blank to clear).' },
  { cmd: 'get mqtt6.diag',      category: 'mqtt', deviceTypes: 'all', desc: 'Slot 6 connection diagnostics.' },

  // Per-slot region code (topic {iata}); bare set clears it back to mqtt.iata
  ...[1, 2, 3, 4, 5, 6].flatMap((n): CliCommand[] => [
    { cmd: `get mqtt${n}.iata`,  category: 'mqtt', deviceTypes: 'all', desc: `Show the slot ${n} region code override.`, sinceVersion: 'v1.18.0.1' },
    { cmd: `set mqtt${n}.iata `, category: 'mqtt', deviceTypes: 'all', placeholder: `set mqtt${n}.iata `, desc: `Region code for slot ${n} topics instead of mqtt.iata; leave empty to clear.`, sinceVersion: 'v1.18.0.1' },
  ]),

  // v1.17 per-broker packet filter (mqtt_broker_filter_reference.md)
  { cmd: 'set mqtt1.filter ',   category: 'filter', deviceTypes: 'all', placeholder: 'set mqtt1.filter ', desc: 'Slot 1 publish filter: all | none | CSV of type names/numbers. Example: set mqtt1.filter txt_msg,advert', sinceVersion: 'v1.17.1' },
  { cmd: 'get mqtt1.filter',    category: 'filter', deviceTypes: 'all', desc: 'Show slot 1 publish filter.', sinceVersion: 'v1.17.1' },
  { cmd: 'set mqtt2.filter ',   category: 'filter', deviceTypes: 'all', placeholder: 'set mqtt2.filter ', desc: 'Slot 2 publish filter: all | none | CSV of type names/numbers.', sinceVersion: 'v1.17.1' },
  { cmd: 'get mqtt2.filter',    category: 'filter', deviceTypes: 'all', desc: 'Show slot 2 publish filter.', sinceVersion: 'v1.17.1' },
  { cmd: 'set mqtt3.filter ',   category: 'filter', deviceTypes: 'all', placeholder: 'set mqtt3.filter ', desc: 'Slot 3 publish filter: all | none | CSV of type names/numbers.', sinceVersion: 'v1.17.1' },
  { cmd: 'get mqtt3.filter',    category: 'filter', deviceTypes: 'all', desc: 'Show slot 3 publish filter.', sinceVersion: 'v1.17.1' },
  { cmd: 'set mqtt4.filter ',   category: 'filter', deviceTypes: 'all', placeholder: 'set mqtt4.filter ', desc: 'Slot 4 publish filter: all | none | CSV of type names/numbers.', sinceVersion: 'v1.17.1' },
  { cmd: 'get mqtt4.filter',    category: 'filter', deviceTypes: 'all', desc: 'Show slot 4 publish filter.', sinceVersion: 'v1.17.1' },
  { cmd: 'set mqtt5.filter ',   category: 'filter', deviceTypes: 'all', placeholder: 'set mqtt5.filter ', desc: 'Slot 5 publish filter: all | none | CSV of type names/numbers.', sinceVersion: 'v1.17.1' },
  { cmd: 'get mqtt5.filter',    category: 'filter', deviceTypes: 'all', desc: 'Show slot 5 publish filter.', sinceVersion: 'v1.17.1' },
  { cmd: 'set mqtt6.filter ',   category: 'filter', deviceTypes: 'all', placeholder: 'set mqtt6.filter ', desc: 'Slot 6 publish filter: all | none | CSV of type names/numbers.', sinceVersion: 'v1.17.1' },
  { cmd: 'get mqtt6.filter',    category: 'filter', deviceTypes: 'all', desc: 'Show slot 6 publish filter.', sinceVersion: 'v1.17.1' },
  { cmd: 'get mqtt.filter.interval', category: 'filter', deviceTypes: ['repeater'], desc: 'Show filter-stats MQTT publish interval (seconds).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt.filter.interval ', category: 'filter', deviceTypes: ['repeater'], placeholder: 'set mqtt.filter.interval ', desc: 'Set filter-stats MQTT publish interval in seconds (60-600, 0 = disable the filter topic). Default 60.', sinceVersion: 'v1.18.0.1' },

  // v1.17 neighbour publishing (neighbour_discovery_reference.md). PSRAM-only (WITH_MQTT_NEIGHBORS).
  { cmd: 'discover.scopes',            category: 'neighbors', deviceTypes: ['repeater','roomserver'], desc: 'Refresh the neighbour table and publish it to MQTT now (one-shot).', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'get mqtt.neighbors',         category: 'neighbors', deviceTypes: ['repeater','roomserver'], desc: 'Show periodic neighbour-publishing state; in auto also whether it is active.', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'set mqtt.neighbors auto',    category: 'neighbors', deviceTypes: ['repeater','roomserver'], desc: 'Publish neighbours periodically only to slots whose preset asks for them or that are set mqttN.neighbors on. Default.', sinceVersion: 'v1.18.0.1', note: 'build-dependent' },
  { cmd: 'set mqtt.neighbors on',      category: 'neighbors', deviceTypes: ['repeater','roomserver'], desc: 'Publish neighbours periodically to every connected slot (except slots set mqttN.neighbors off).', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'set mqtt.neighbors off',     category: 'neighbors', deviceTypes: ['repeater','roomserver'], desc: 'Disable periodic neighbour publishing on every slot.', sinceVersion: 'v1.17', note: 'build-dependent' },
  ...[1, 2, 3, 4, 5, 6].flatMap((n): CliCommand[] => [
    { cmd: `get mqtt${n}.neighbors`,  category: 'neighbors', deviceTypes: ['repeater','roomserver'], desc: `Show slot ${n} neighbour setting and whether periodic snapshots reach it.`, sinceVersion: 'v1.18.0.1', note: 'build-dependent' },
    { cmd: `set mqtt${n}.neighbors `, category: 'neighbors', deviceTypes: ['repeater','roomserver'], placeholder: `set mqtt${n}.neighbors `, desc: `Slot ${n} neighbour snapshots: auto (follow mqtt.neighbors, default) | on | off (also skips manual discover.scopes).`, sinceVersion: 'v1.18.0.1', note: 'build-dependent' },
  ]),
  // How far beside our own frequency each packet was sent (MQTTFrequencyError.h). SX1262, SX1268, LLCC68 and SX1276 measure it.
  ...[1, 2, 3, 4, 5, 6].flatMap((n): CliCommand[] => [
    { cmd: `get mqtt${n}.freqerror`,  category: 'mqtt', deviceTypes: 'all', desc: `Show slot ${n} frequency error setting and whether the slot gets it.`, sinceVersion: 'v1.19.0.1-dev' },
    { cmd: `set mqtt${n}.freqerror `, category: 'mqtt', deviceTypes: 'all', placeholder: `set mqtt${n}.freqerror `, desc: `Slot ${n}: send the frequency error of each packet (freq_error, in Hz) in the packet messages: auto (DutchMeshCore and EU analyzer only, default) | on | off.`, sinceVersion: 'v1.19.0.1-dev' },
  ]),
  { cmd: 'get mqtt.neighbors.interval', category: 'neighbors', deviceTypes: ['repeater','roomserver'], desc: 'Show neighbour-publish interval (hours).', sinceVersion: 'v1.17', note: 'build-dependent' },
  { cmd: 'set mqtt.neighbors.interval ', category: 'neighbors', deviceTypes: ['repeater','roomserver'], placeholder: 'set mqtt.neighbors.interval ', desc: 'Set neighbour-publish interval in hours (12-336). Default 24.', sinceVersion: 'v1.17', note: 'build-dependent' },

  // WiFi (esp32 observer transport the MQTT bridge runs on)
  { cmd: 'set wifi.ssid ',      category: 'wifi', deviceTypes: 'all', placeholder: 'set wifi.ssid ',      desc: 'Set WiFi SSID (reboot to reconnect).' },
  { cmd: 'set wifi.pwd ',       category: 'wifi', deviceTypes: 'all', placeholder: 'set wifi.pwd ',       desc: 'Set WiFi password (reboot to reconnect).' },
  { cmd: 'set wifi.powersave ', category: 'wifi', deviceTypes: 'all', placeholder: 'set wifi.powersave ', desc: 'WiFi power-save: none|min|max.' },
  { cmd: 'set wifi.ipv6 ',      category: 'wifi', deviceTypes: 'all', placeholder: 'set wifi.ipv6 ',      desc: 'WiFi IPv6 (IPv6-first MQTT, IPv4 fallback): on|off.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get wifi.ssid',       category: 'wifi', deviceTypes: 'all', desc: 'Show WiFi SSID.' },
  { cmd: 'get wifi.pwd',        category: 'wifi', deviceTypes: 'all', desc: 'Show WiFi password (serial only; remote CLI sees ********).', descKey: 'observer:get wifi.pwd' },
  { cmd: 'get wifi.powersave',  category: 'wifi', deviceTypes: 'all', desc: 'Show WiFi power-save mode.' },
  { cmd: 'get wifi.ipv6',       category: 'wifi', deviceTypes: 'all', desc: 'Show whether WiFi IPv6 is on.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get wifi.txpower',    category: 'wifi', deviceTypes: 'all', desc: 'Show the WiFi TX power cap the radio applied (dBm).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set wifi.txpower ',   category: 'wifi', deviceTypes: 'all', placeholder: 'set wifi.txpower ', desc: 'WiFi TX power cap in whole dBm: 2-20, or default (the build value, usually 11). Applies at once and on every WiFi start. Raise it when slots connect but drop on a weak WiFi link.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get link.status', category: 'wifi', deviceTypes: 'all', desc: 'Show the selected network medium (Ethernet or WiFi), connection status, IP, signal and uptime. Replaces get wifi.status.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get link.diag', category: 'wifi', deviceTypes: 'all', desc: 'Explain the automatic Ethernet / WiFi selection (ThinkNode M7 Ethernet builds).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get link.dns', category: 'wifi', deviceTypes: 'all', desc: 'Show the live DNS resolvers, the gateway and the DNS each medium\'s DHCP lease installed.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get wifi.status', category: 'wifi', deviceTypes: 'all', desc: 'WiFi-only compatibility alias of get link.status; reports n/a when another medium is selected.' },

  // Pull-based OTA over the observer WiFi connection (ota.dutchmeshcore.nl)
  { cmd: 'ota check',  category: 'ota', deviceTypes: ['repeater','roomserver'], desc: 'Check ota.dutchmeshcore.nl for a newer DutchMeshCore release over the observer WiFi connection.', sinceVersion: 'v1.16' },
  { cmd: 'ota update', category: 'ota', deviceTypes: ['repeater','roomserver'], desc: 'Download and install the latest DutchMeshCore firmware over the observer WiFi connection (pull-based OTA).', sinceVersion: 'v1.16' },
  { cmd: 'ota branch', category: 'ota', deviceTypes: ['repeater','roomserver'], desc: 'Show the selected OTA channel (prod, beta or poll), the channel this build was made for, and the manifest base ota check / ota update use.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'ota branch ', category: 'ota', deviceTypes: ['repeater','roomserver'], placeholder: 'ota branch ', desc: 'Switch the OTA channel this node pulls from: prod (alias stable), beta (alias dev), poll (test channel, from v1.19.0, only where that build exists), or default (follow the build). Persisted; run ota update to switch.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'stop ota', category: 'ota', deviceTypes: 'all', desc: 'Stop an idle manual-OTA web server (start ota) and release port 80. Refuses while an upload is in progress; the session also stops by itself after 15 minutes.', sinceVersion: 'v1.18.0.1' },

  // Timezone
  { cmd: 'set timezone ',        category: 'timezone', deviceTypes: 'all', placeholder: 'set timezone ', desc: 'Set IANA timezone (e.g. Europe/Amsterdam).' },
  { cmd: 'get timezone',         category: 'timezone', deviceTypes: 'all', desc: 'Show timezone.' },
  { cmd: 'set timezone.offset ', category: 'timezone', deviceTypes: 'all', placeholder: 'set timezone.offset ', desc: 'Set the UTC offset in whole hours (-12 to +14, default 1). Firmware v1.18.0.1 stores a negative value as 0.' },
  { cmd: 'get timezone.offset',  category: 'timezone', deviceTypes: 'all', desc: 'Show UTC offset.' },

  // SNMP
  { cmd: 'set snmp on',          category: 'snmp', deviceTypes: 'all', desc: 'Enable the SNMP agent (reboot to apply).' },
  { cmd: 'set snmp off',         category: 'snmp', deviceTypes: 'all', desc: 'Disable the SNMP agent (reboot to apply).' },
  { cmd: 'get snmp',             category: 'snmp', deviceTypes: 'all', desc: 'Show SNMP enabled state.' },
  { cmd: 'set snmp.community ',  category: 'snmp', deviceTypes: 'all', placeholder: 'set snmp.community ', desc: 'Set SNMP community string.' },
  { cmd: 'get snmp.community',   category: 'snmp', deviceTypes: 'all', desc: 'Show SNMP community string.' },

  // Fault alerts (mesh-channel alerting on WiFi/MQTT outages)
  { cmd: 'set alert on',         category: 'alert', deviceTypes: 'all', desc: 'Enable automatic fault alerts.' },
  { cmd: 'set alert off',        category: 'alert', deviceTypes: 'all', desc: 'Disable automatic fault alerts.' },
  { cmd: 'get alert',            category: 'alert', deviceTypes: 'all', desc: 'Show alert enabled state.' },
  { cmd: 'set alert.psk ',       category: 'alert', deviceTypes: 'all', placeholder: 'set alert.psk ',     desc: 'Alert channel PSK (32 hex; blank to clear).' },
  { cmd: 'get alert.psk',        category: 'alert', deviceTypes: 'all', desc: 'Show alert PSK (serial only).', note: 'serial-only' },
  { cmd: 'set alert.hashtag ',   category: 'alert', deviceTypes: 'all', placeholder: 'set alert.hashtag ', desc: 'Derive the alert channel PSK from a #hashtag.' },
  { cmd: 'get alert.hashtag',    category: 'alert', deviceTypes: 'all', desc: 'Show alert hashtag.' },
  { cmd: 'set alert.region ',    category: 'alert', deviceTypes: 'all', placeholder: 'set alert.region ',  desc: 'Override the scope region for alerts.' },
  { cmd: 'get alert.region',     category: 'alert', deviceTypes: 'all', desc: 'Show alert region override.' },
  { cmd: 'set alert.wifi ',      category: 'alert', deviceTypes: 'all', placeholder: 'set alert.wifi ',     desc: 'WiFi-down alert threshold minutes (0-1440, 0 = off). Default 30.' },
  { cmd: 'get alert.wifi',       category: 'alert', deviceTypes: 'all', desc: 'Show WiFi alert threshold.' },
  { cmd: 'set alert.mqtt ',      category: 'alert', deviceTypes: 'all', placeholder: 'set alert.mqtt ',     desc: 'MQTT-down alert threshold minutes (0-10080, 0 = off). Default 240.' },
  { cmd: 'get alert.mqtt',       category: 'alert', deviceTypes: 'all', desc: 'Show MQTT alert threshold.' },
  { cmd: 'set alert.interval ',  category: 'alert', deviceTypes: 'all', placeholder: 'set alert.interval ', desc: 'Minimum re-fire interval (60-10080 min). Default 60.' },
  { cmd: 'get alert.interval',   category: 'alert', deviceTypes: 'all', desc: 'Show alert re-fire interval.' },
  { cmd: 'alert test',           category: 'alert', deviceTypes: 'all', desc: 'Send a one-off test alert.' },

  // Radio watchdog (auto-reset the radio after N minutes without RX; 0 = off)
  { cmd: 'get radio.watchdog',      category: 'radio', deviceTypes: ['repeater','roomserver'],                                  desc: 'Show radio-watchdog timeout (minutes).', sinceVersion: 'v1.16' },
  { cmd: 'set radio.watchdog ',     category: 'radio', deviceTypes: ['repeater','roomserver'], placeholder: 'set radio.watchdog ', desc: 'Set radio-watchdog timeout in minutes (0-120, 0 = off). Default 5. No effect on a room server in v1.18.0.1.', sinceVersion: 'v1.16' },

  // Manual OTA on the hotspot: only the observer firmware parses the "ap" argument
  { cmd: 'start ota ap', category: 'ota', deviceTypes: SERVER_ROLES, desc: 'Start OTA update mode on the MeshCore-OTA hotspot, even when joined to a WiFi network (for networks with client isolation). On dev builds the update page asks for a login: user admin and the node\'s admin password. In v1.19.0.1 and older the page has no password.', sinceVersion: 'v1.17' },

  // Room servers with neighbour publishing (PSRAM boards) keep a neighbour table too
  { cmd: 'neighbors',          category: 'neighbors', deviceTypes: ['roomserver'], desc: 'List known neighbors.', note: 'build-dependent' },
  { cmd: 'neighbor.remove ',   category: 'neighbors', deviceTypes: ['roomserver'], placeholder: 'neighbor.remove ', desc: 'Remove neighbor by pubkey.', note: 'build-dependent' },
  { cmd: 'discover.neighbors', category: 'neighbors', deviceTypes: ['roomserver'], desc: 'Trigger neighbor discovery.', note: 'build-dependent' },

  // Added after the 2026-12-01 audit against dmc-repeater-mqtt-v1.18.0.1 (ObserverCLI.cpp)
  { cmd: 'get mqtt1.preset', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 1 preset.' },
  { cmd: 'get mqtt2.preset', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 2 preset.' },
  { cmd: 'get mqtt3.preset', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 3 preset.' },
  { cmd: 'get mqtt4.preset', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 4 preset.' },
  { cmd: 'get mqtt5.preset', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 5 preset.' },
  { cmd: 'get mqtt6.preset', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 6 preset.' },
  { cmd: 'get mqtt1.server', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 1 broker host.' },
  { cmd: 'get mqtt2.server', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 2 broker host.' },
  { cmd: 'get mqtt3.server', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 3 broker host.' },
  { cmd: 'get mqtt4.server', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 4 broker host.' },
  { cmd: 'get mqtt5.server', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 5 broker host.' },
  { cmd: 'get mqtt6.server', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 6 broker host.' },
  { cmd: 'get mqtt1.port', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 1 port.' },
  { cmd: 'get mqtt2.port', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 2 port.' },
  { cmd: 'get mqtt3.port', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 3 port.' },
  { cmd: 'get mqtt4.port', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 4 port.' },
  { cmd: 'get mqtt5.port', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 5 port.' },
  { cmd: 'get mqtt6.port', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 6 port.' },
  { cmd: 'get mqtt1.username', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 1 username.' },
  { cmd: 'get mqtt2.username', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 2 username.' },
  { cmd: 'get mqtt3.username', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 3 username.' },
  { cmd: 'get mqtt4.username', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 4 username.' },
  { cmd: 'get mqtt5.username', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 5 username.' },
  { cmd: 'get mqtt6.username', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 6 username.' },
  { cmd: 'get mqtt1.password', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 1 password (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt2.password', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 2 password (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt3.password', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 3 password (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt4.password', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 4 password (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt5.password', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 5 password (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt6.password', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 6 password (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt1.token', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 1 token (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt2.token', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 2 token (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt3.token', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 3 token (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt4.token', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 4 token (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt5.token', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 5 token (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt6.token', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 6 token (serial only; remote CLI sees ********).' },
  { cmd: 'get mqtt1.topic', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 1 topic template.' },
  { cmd: 'get mqtt2.topic', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 2 topic template.' },
  { cmd: 'get mqtt3.topic', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 3 topic template.' },
  { cmd: 'get mqtt4.topic', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 4 topic template.' },
  { cmd: 'get mqtt5.topic', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 5 topic template.' },
  { cmd: 'get mqtt6.topic', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 6 topic template.' },
  { cmd: 'get mqtt1.audience', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 1 JWT audience.' },
  { cmd: 'get mqtt2.audience', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 2 JWT audience.' },
  { cmd: 'get mqtt3.audience', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 3 JWT audience.' },
  { cmd: 'get mqtt4.audience', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 4 JWT audience.' },
  { cmd: 'get mqtt5.audience', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 5 JWT audience.' },
  { cmd: 'get mqtt6.audience', category: 'mqtt', deviceTypes: 'all', desc: 'Show slot 6 JWT audience.' },
  { cmd: 'get mqtt1.extras', category: 'mqtt', deviceTypes: 'all', desc: 'Show which DMC topics slot 1 receives (none, filter, config or all).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt2.extras', category: 'mqtt', deviceTypes: 'all', desc: 'Show which DMC topics slot 2 receives (none, filter, config or all).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt3.extras', category: 'mqtt', deviceTypes: 'all', desc: 'Show which DMC topics slot 3 receives (none, filter, config or all).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt4.extras', category: 'mqtt', deviceTypes: 'all', desc: 'Show which DMC topics slot 4 receives (none, filter, config or all).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt5.extras', category: 'mqtt', deviceTypes: 'all', desc: 'Show which DMC topics slot 5 receives (none, filter, config or all).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt6.extras', category: 'mqtt', deviceTypes: 'all', desc: 'Show which DMC topics slot 6 receives (none, filter, config or all).', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt1.extras ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt1.extras ', desc: 'DMC topics for slot 1 (only a repeater publishes them): none, filter, config or all. Choosing a preset resets it: all for dutchmeshcore-* and custom, none for other presets.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt2.extras ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt2.extras ', desc: 'DMC topics for slot 2 (only a repeater publishes them): none, filter, config or all. Choosing a preset resets it: all for dutchmeshcore-* and custom, none for other presets.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt3.extras ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt3.extras ', desc: 'DMC topics for slot 3 (only a repeater publishes them): none, filter, config or all. Choosing a preset resets it: all for dutchmeshcore-* and custom, none for other presets.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt4.extras ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt4.extras ', desc: 'DMC topics for slot 4 (only a repeater publishes them): none, filter, config or all. Choosing a preset resets it: all for dutchmeshcore-* and custom, none for other presets.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt5.extras ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt5.extras ', desc: 'DMC topics for slot 5 (only a repeater publishes them): none, filter, config or all. Choosing a preset resets it: all for dutchmeshcore-* and custom, none for other presets.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'set mqtt6.extras ', category: 'mqtt', deviceTypes: 'all', placeholder: 'set mqtt6.extras ', desc: 'DMC topics for slot 6 (only a repeater publishes them): none, filter, config or all. Choosing a preset resets it: all for dutchmeshcore-* and custom, none for other presets.', sinceVersion: 'v1.18.0.1' },
  { cmd: 'get mqtt.stats', category: 'mqtt', deviceTypes: 'all', desc: 'Show publish counters, queue and heap of the MQTT bridge.', sinceVersion: 'v1.17' },
  { cmd: 'start webconfig', category: 'wifi', deviceTypes: ['repeater','roomserver'], desc: 'Start the web config portal on the node\'s LAN address, or on a setup hotspot when the network is not configured yet.', sinceVersion: 'v1.17.1' },
  { cmd: 'start webconfig ap', category: 'wifi', deviceTypes: ['repeater','roomserver'], desc: 'Start the web config portal on its own setup hotspot. Refused over WiFi while the MQTT bridge runs: turn that off first with set bridge.enabled off (the node itself wrongly names set bridge off).', sinceVersion: 'v1.17.1' },
  { cmd: 'stop webconfig', category: 'wifi', deviceTypes: ['repeater','roomserver'], desc: 'Stop the web config portal.', sinceVersion: 'v1.17.1' },
  { cmd: 'get display.timeout', category: 'system', deviceTypes: ['repeater','roomserver'], desc: 'Show the display timeout (seconds).', sinceVersion: 'v1.18.0.1', note: 'build-dependent' },
  { cmd: 'set display.timeout ', category: 'system', deviceTypes: ['repeater','roomserver'], placeholder: 'set display.timeout ', desc: 'Blank the display after N seconds without activity (0-3600, 0 = always on). Default 60.', sinceVersion: 'v1.18.0.1', note: 'build-dependent' },
  { cmd: 'get display.flip', category: 'system', deviceTypes: ['repeater','roomserver'], desc: 'Show whether the display is rotated 180 degrees.', sinceVersion: 'v1.18.0.1', note: 'build-dependent' },
  { cmd: 'set display.flip ', category: 'system', deviceTypes: ['repeater','roomserver'], placeholder: 'set display.flip ', desc: 'Rotate the display 180 degrees: on or off (default). 1/0 also accepted.', sinceVersion: 'v1.18.0.1', note: 'build-dependent' },
  { cmd: 'memory', category: 'stats', deviceTypes: 'all', desc: 'Show free heap, queue and (ESP32) PSRAM.', sinceVersion: 'v1.16' },
  { cmd: 'stats-radio-diag', category: 'stats', deviceTypes: ['repeater','roomserver'], desc: 'Show radio state, packet and error counters and the time since the last packet.', sinceVersion: 'v1.16', note: 'serial-only' },
  { cmd: 'tls.bundletest ', category: 'mqtt', deviceTypes: 'all', placeholder: 'tls.bundletest ', desc: 'Test whether the built-in CA bundle accepts a host: <host[:port]> or a URL.', sinceVersion: 'v1.16' },
]

// Meshcomod (EV Fork) companion: Elektr0Vodka/meshcomod, examples/companion_radio.
// Its companion CLI maps the v1.18 commands onto meshcomod's own prefs layout. These
// answer "Error: unsupported" there (no prefs field), so they are left out:
const MESHCOMOD_UNSUPPORTED = new Set([
  'get int.thresh', 'set int.thresh ',
  'get agc.reset.interval', 'set agc.reset.interval ', 'get txdelay', 'set txdelay ',
  'get direct.txdelay', 'set direct.txdelay ', 'get tz.offset', 'set tz.offset ',
])

const MESHCOMOD_BASE = MESHCORE_V118_COMMANDS.filter(c =>
  (c.deviceTypes === 'all' || c.deviceTypes.includes('companion')) &&
  c.category !== 'wifi' && !MESHCOMOD_UNSUPPORTED.has(c.cmd))

// Additions in the fork: the filter, SNMP and manifest OTA since companion-v1.18.0.1-pre2, the MAC
// commands since pre4 (and CAD, from the shared list, since pre7). Checked against pre8 on 2026-12-02.
export const MESHCOMOD_COMMANDS: CliCommand[] = [

  // WiFi (usb_tcp builds). Settings live in NVS and apply live, unlike upstream.
  { cmd: 'set wifi.ssid ',    category: 'wifi', deviceTypes: ['companion'], placeholder: 'set wifi.ssid ', desc: 'Set WiFi SSID; set wifi.pwd next to connect.', note: 'build-dependent', descKey: 'meshcomod:set wifi.ssid ' },
  { cmd: 'set wifi.pwd ',     category: 'wifi', deviceTypes: ['companion'], placeholder: 'set wifi.pwd ',  desc: 'Set WiFi password and reconnect right away.', note: 'build-dependent', descKey: 'meshcomod:set wifi.pwd ' },
  { cmd: 'get wifi.ssid',     category: 'wifi', deviceTypes: ['companion'], desc: 'Show WiFi SSID.', note: 'build-dependent' },
  { cmd: 'get wifi.pwd',      category: 'wifi', deviceTypes: ['companion'], desc: 'Show WiFi password (local only; remote CLI gets an error).', note: 'build-dependent', descKey: 'meshcomod:get wifi.pwd' },
  { cmd: 'set wifi.clear',    category: 'wifi', deviceTypes: ['companion'], desc: 'Forget the WiFi SSID and password and disconnect.', note: 'build-dependent', descKey: 'meshcomod:set wifi.clear' },
  { cmd: 'wifi.apply',        category: 'wifi', deviceTypes: ['companion'], desc: 'Reconnect with the stored WiFi settings.', note: 'build-dependent' },
  { cmd: 'get wifi.enabled',  category: 'wifi', deviceTypes: ['companion'], desc: 'Show whether WiFi is enabled (1/0).', note: 'build-dependent' },
  { cmd: 'set wifi.enabled ', category: 'wifi', deviceTypes: ['companion'], placeholder: 'set wifi.enabled ', desc: 'Turn WiFi on or off: 1|0 (applies live).', note: 'build-dependent', descKey: 'meshcomod:set wifi.enabled ' },
  { cmd: 'get wifi.status',   category: 'wifi', deviceTypes: ['companion'], desc: 'Show whether WiFi is connected.', note: 'build-dependent', descKey: 'companion:get wifi.status' },
  { cmd: 'get wifi.ip',       category: 'wifi', deviceTypes: ['companion'], desc: 'Show the WiFi IP address, or (not connected).', note: 'build-dependent' },
  { cmd: 'get mac',           category: 'system', deviceTypes: ['companion'], desc: 'Show the WiFi and Bluetooth MAC addresses (ESP32; n/a elsewhere).', sinceVersion: 'v1.18.0.1-dev', descKey: 'dmccomp:get mac' },
  { cmd: 'get wifi.mac',      category: 'wifi', deviceTypes: ['companion'], desc: 'Show the WiFi MAC address (ESP32).', sinceVersion: 'v1.18.0.1-dev', descKey: 'dmccomp:get wifi.mac' },
  { cmd: 'get ble.mac',       category: 'system', deviceTypes: ['companion'], desc: 'Show the Bluetooth MAC address (ESP32).', sinceVersion: 'v1.18.0.1-dev', descKey: 'dmccomp:get ble.mac' },

  // Receive filter (docs/companion_receive_filter.md). Same rule engine and list syntax as
  // the DMC repeater filter, but it hides messages from the app instead of dropping
  // traffic: only malformed, age and path drop; sender and text rules still repeat.
  { cmd: 'filter',                category: 'filter', deviceTypes: ['companion'], desc: 'Show the receive-filter state and how many messages each check caught: Malformed, Age, Path, Sender, Text.', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter' },
  { cmd: 'filter help',           category: 'filter', deviceTypes: ['companion'], desc: 'List every filter subcommand.', sinceVersion: 'v1.18.0.1-dev' },
  { cmd: 'filter on',             category: 'filter', deviceTypes: ['companion'], desc: 'Enable the receive filter (off by default).', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter on' },
  { cmd: 'filter off',            category: 'filter', deviceTypes: ['companion'], desc: 'Disable the receive filter; every setting is kept.', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter off' },
  { cmd: 'filter reset',          category: 'filter', deviceTypes: ['companion'], desc: 'Restore the defaults (everything off, all lists empty). Counters are kept.', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter reset' },
  { cmd: 'filter malformed',      category: 'filter', deviceTypes: ['companion'], desc: 'Show the malformed-text scan state.', sinceVersion: 'v1.18.0.1-dev' },
  { cmd: 'filter malformed on',   category: 'filter', deviceTypes: ['companion'], desc: 'Drop group text with a zero or implausible timestamp, empty text or invalid UTF-8, on every channel the companion holds.', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter malformed on' },
  { cmd: 'filter malformed off',  category: 'filter', deviceTypes: ['companion'], desc: 'Allow malformed group text.', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter malformed off' },
  { cmd: 'filter age',            category: 'filter', deviceTypes: ['companion'], desc: 'Show the message age limit.', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter age' },
  { cmd: 'filter age ',           category: 'filter', deviceTypes: ['companion'], placeholder: 'filter age ', desc: 'Drop group text older than N minutes (1-10080), or "off". Inactive until the clock is set, which the app usually does.', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter age ' },
  { cmd: 'filter path list',      category: 'filter', deviceTypes: ['companion'], desc: 'List blocked path prefixes.', sinceVersion: 'v1.18.0.1-dev' },
  { cmd: 'filter path add ',      category: 'filter', deviceTypes: ['companion'], placeholder: 'filter path add ', desc: 'Drop flood adverts, group text and group data relayed by a repeater ID prefix (2-8 hex digits, max 8). A blocked advert no longer refreshes the contact. Example: filter path add a1b2', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter path add ' },
  { cmd: 'filter path remove ',   category: 'filter', deviceTypes: ['companion'], placeholder: 'filter path remove ', desc: 'Unblock a path prefix.', sinceVersion: 'v1.18.0.1-dev' },
  { cmd: 'filter sender list',    category: 'filter', deviceTypes: ['companion'], desc: 'List sender rules in evaluation order.', sinceVersion: 'v1.18.0.1-dev' },
  { cmd: 'filter sender add ',    category: 'filter', deviceTypes: ['companion'], placeholder: 'filter sender add ', desc: 'Hide or throttle group text from a sender: <name> [secs] [prob]. secs 0 = hide every match, else one message per secs is shown; prob 1-100 = share of matches decided. End a name with * for a prefix. Max 15 characters, 8 rules. Example: filter sender add Bot*', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter sender add ' },
  { cmd: 'filter sender remove ', category: 'filter', deviceTypes: ['companion'], placeholder: 'filter sender remove ', desc: 'Remove a sender rule.', sinceVersion: 'v1.18.0.1-dev' },
  { cmd: 'filter text list',      category: 'filter', deviceTypes: ['companion'], desc: 'List text rules in evaluation order.', sinceVersion: 'v1.18.0.1-dev' },
  { cmd: 'filter text add ',      category: 'filter', deviceTypes: ['companion'], placeholder: 'filter text add ', desc: 'Hide or throttle group text containing a word: <pattern> [secs] [prob]. Start with ^ to match only at the beginning. Max 23 characters, 8 rules. Example: filter text add ^!ping 300', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter text add ' },
  { cmd: 'filter text remove ',   category: 'filter', deviceTypes: ['companion'], placeholder: 'filter text remove ', desc: 'Remove a text rule.', sinceVersion: 'v1.18.0.1-dev' },
  { cmd: 'filter stats ',         category: 'filter', deviceTypes: ['companion'], placeholder: 'filter stats ', desc: 'Show the counts for one check: malformed | age | path | sender | text. Counters restart at zero after a reboot.', sinceVersion: 'v1.18.0.1-dev', descKey: 'cfilter:filter stats ' },

  // SNMPv2c agent (docs/companion_snmp.md), read-only on UDP 161, usb_tcp builds
  { cmd: 'get snmp',             category: 'snmp', deviceTypes: ['companion'], desc: 'Show SNMP enabled state.', sinceVersion: 'v1.18.0.1-dev', note: 'build-dependent' },
  { cmd: 'set snmp on',          category: 'snmp', deviceTypes: ['companion'], desc: 'Enable the SNMPv2c agent on UDP 161 (applies live, no reboot). It runs while WiFi has an address. Poll 1.3.6.1.4.1.99999: the DMC observer tree plus .9 (clients, contacts, channels) and .10 (receive-filter counters).', sinceVersion: 'v1.18.0.1-dev', note: 'build-dependent', descKey: 'meshcomod:set snmp on' },
  { cmd: 'set snmp off',         category: 'snmp', deviceTypes: ['companion'], desc: 'Disable the SNMP agent (applies live, no reboot).', sinceVersion: 'v1.18.0.1-dev', note: 'build-dependent', descKey: 'meshcomod:set snmp off' },
  { cmd: 'get snmp.status',      category: 'snmp', deviceTypes: ['companion'], desc: 'Show the agent state: running on udp/161, on and waiting for WiFi, or off.', sinceVersion: 'v1.18.0.1-dev', note: 'build-dependent' },
  { cmd: 'set snmp.community ',  category: 'snmp', deviceTypes: ['companion'], placeholder: 'set snmp.community ', desc: 'Set the SNMP community string (1-23 characters, applies live). It is the only access control and travels in clear text, so change it from public.', sinceVersion: 'v1.18.0.1-dev', note: 'build-dependent', descKey: 'meshcomod:set snmp.community ' },
  { cmd: 'get snmp.community',   category: 'snmp', deviceTypes: ['companion'], desc: 'Show the SNMP community string (local only; remote CLI gets an error).', sinceVersion: 'v1.18.0.1-dev', note: 'build-dependent', descKey: 'meshcomod:get snmp.community' },

  // Manifest OTA (docs/companion_manifest_ota.md): text commands for the meshcomod
  // command contact, not the CLI. Pre-releases are not served over the air.
  { cmd: 'ota check',  category: 'ota', deviceTypes: ['companion'], desc: 'Check ota.dutchmeshcore.nl for a newer meshcomod build of this env over WiFi.', sinceVersion: 'v1.18.0.1-dev', note: 'command-contact', descKey: 'meshcomod:ota check' },
  { cmd: 'ota update', category: 'ota', deviceTypes: ['companion'], desc: 'Download and install the newer build found by ota check. Start it from a WiFi TCP or WebSocket session; a partition-layout change needs a USB flash.', sinceVersion: 'v1.18.0.1-dev', note: 'command-contact', descKey: 'meshcomod:ota update' },
  { cmd: 'ota url ',   category: 'ota', deviceTypes: ['companion'], placeholder: 'ota url ', desc: 'Download and install an app image (not -merged) from an https URL.', note: 'command-contact' },
]

// DutchMeshCore Companion Observer (dmc-observer-dev, *_companion_observer_wifi envs):
// the v1.18 companion and the MQTT observer bridge in one image; the app connects over
// WiFi TCP 5000. CompanionObserver::handleCommand passes get/set to the observer CLI
// (mqtt*, wifi, timezone, crash) and refuses ota and mqtt.selfheal. SNMP, fault alerts,
// WebConfig and neighbour publishing are not built in. The DMC companion receive filter
// is the same engine and syntax as meshcomod's (docs/companion_filter_reference.md).
const COMP_OBS_LEFT_OUT = new Set<CategoryKey>(['ota', 'snmp', 'alert', 'neighbors'])

// The DMC companion reads tz.offset as a fraction; stock MeshCore truncates it.
function dmcTzOffset(c: CliCommand): CliCommand {
  return c.cmd === 'set tz.offset '
    ? { ...c, desc: 'Set the UTC offset in hours (-12 to +14, fractions allowed, e.g. 5.5).', descKey: 'compobs:set tz.offset ' }
    : c
}

// Handled by both DMC companions (examples/companion_radio/MyMesh.cpp and CompanionNet.cpp
// at dmc-companion-v1.18.0.1), on top of the stock companion CLI.
const DMC_COMPANION_SHARED: CliCommand[] = [
  { cmd: 'get mac', category: 'system', deviceTypes: ['companion'], desc: 'Show the WiFi and Bluetooth MAC addresses (ESP32; n/a elsewhere).', sinceVersion: 'v1.18.0.1', descKey: 'dmccomp:get mac' },
  { cmd: 'get wifi.mac', category: 'wifi', deviceTypes: ['companion'], desc: 'Show the WiFi MAC address (ESP32).', sinceVersion: 'v1.18.0.1', descKey: 'dmccomp:get wifi.mac' },
  { cmd: 'get ble.mac', category: 'system', deviceTypes: ['companion'], desc: 'Show the Bluetooth MAC address (ESP32).', sinceVersion: 'v1.18.0.1', descKey: 'dmccomp:get ble.mac' },
  ...shared(COMPANION_DEVICE_COMMANDS, ['companion'], 'v1.18.0.1'),
]

// Server commands the DMC companion shares: GPS (CommonGpsPrefs), duty cycle (CommonRadioPrefs)
// and the ADC multiplier. Not `gps setloc` and `gps advert`, which only the server CLI has.
const DMC_COMPANION_FROM_SERVER = new Set([
  'gps', 'gps on', 'gps off', 'gps sync', 'gps diag', 'gps fix', 'gps once', 'gps period', 'gps period ',
  'gps firstfix', 'gps firstfix ', 'gps fix_stats', 'set dutycycle auto', 'get adc.multiplier', 'set adc.multiplier ',
])
const DMC_COMPANION_SERVER = [...MESHCORE_V118_COMMANDS, ...DMC_REPEATER_COMMANDS]
  .filter(c => DMC_COMPANION_FROM_SERVER.has(c.cmd) && c.deviceTypes !== 'all')
  .map((c): CliCommand => ({ ...c, deviceTypes: ['companion'], sinceVersion: 'v1.18.0.1' }))

// DMC Companion Filter firmware only: OTA and SNMP, in the WiFi builds.
const DMC_COMPANION_NET: CliCommand[] = [
  { cmd: 'ota check', category: 'ota', deviceTypes: ['companion'], desc: 'Check ota.dutchmeshcore.nl for a newer build over WiFi (WiFi builds, not on 4 MB flash).', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:ota check' },
  { cmd: 'ota update', category: 'ota', deviceTypes: ['companion'], desc: 'Download and install the newer build, then reboot.', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:ota update' },
  { cmd: 'ota status', category: 'ota', deviceTypes: ['companion'], desc: 'Show whether an update is starting, or how the last one went.', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:ota status' },
  { cmd: 'ota branch', category: 'ota', deviceTypes: ['companion'], desc: 'Show the OTA channel.', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:ota branch' },
  { cmd: 'ota branch ', category: 'ota', deviceTypes: ['companion'], placeholder: 'ota branch ', desc: 'Switch the OTA channel: stable | dev | default (follow the build).', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:ota branch ' },
  { cmd: 'get snmp', category: 'snmp', deviceTypes: ['companion'], desc: 'Show whether the SNMP agent is on.', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:get snmp' },
  { cmd: 'set snmp on', category: 'snmp', deviceTypes: ['companion'], desc: 'Enable the SNMP agent on UDP 161 (WiFi builds, applies live).', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:set snmp on' },
  { cmd: 'set snmp off', category: 'snmp', deviceTypes: ['companion'], desc: 'Disable the SNMP agent.', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:set snmp off' },
  { cmd: 'get snmp.status', category: 'snmp', deviceTypes: ['companion'], desc: 'Show the agent state: running, waiting for WiFi, or off.', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:get snmp.status' },
  { cmd: 'get snmp.community', category: 'snmp', deviceTypes: ['companion'], desc: 'Show the SNMP community string (local only; remote CLI gets an error).', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:get snmp.community' },
  { cmd: 'set snmp.community ', category: 'snmp', deviceTypes: ['companion'], placeholder: 'set snmp.community ', desc: 'Set the SNMP community string (applies live). It travels in clear text.', sinceVersion: 'v1.18.0.1', note: 'build-dependent', descKey: 'dmccomp:set snmp.community ' },
]

const COMP_OBS_BASE = MESHCORE_V118_COMMANDS.filter(c =>
  (c.deviceTypes === 'all' || c.deviceTypes.includes('companion')) &&
  c.category !== 'wifi' && !COMP_OBS_LEFT_OUT.has(c.category))
  .map(dmcTzOffset)

const COMP_OBS_OBSERVER = DMC_MQTT_COMMANDS.filter(c =>
  c.deviceTypes === 'all' && !COMP_OBS_LEFT_OUT.has(c.category))

// The DMC companions also drop group text stamped in the future, Meshcomod (pre8) does not.
const COMP_OBS_FILTER = MESHCOMOD_COMMANDS
  .filter(c => c.category === 'filter')
  .map(c => ({ ...c, sinceVersion: 'v1.18.0.1' }))
  .map(c => c.cmd !== 'filter age ' ? c : {
    ...c, descKey: 'dmccomp:filter age ',
    desc: 'Drop group text stamped more than N minutes in the past or the future (1-10080), or "off". Inactive until the clock is set, which the app usually does.',
  })

// MeshCore PR #227, on every DMC companion and, from pre13, on Meshcomod (EV Fork).
const COMPANION_ECHO: CliCommand[] = [
  { cmd: 'filter echo', category: 'filter', deviceTypes: ['companion'], desc: 'Show the time of the echo filter and how many repeated messages it hid.', sinceVersion: 'v1.19.0.1-dev' },
  { cmd: 'filter echo ', category: 'filter', deviceTypes: ['companion'], placeholder: 'filter echo ', desc: 'Hide a channel message when the same sender and text were already shown on that channel in the last N minutes (1-1440), or "off" (default). Helps only you, not the mesh: the messages are still sent and relayed. Risk: it also hides messages that people send again on purpose.', sinceVersion: 'v1.19.0.1-dev' },
]

const COMPANION_STOCK = MESHCORE_V118_COMMANDS
  .filter(c => c.deviceTypes === 'all' || c.deviceTypes.includes('companion'))
  .map(dmcTzOffset)

const COMP_OBS_WIFI_IP = MESHCORE_V118_COMMANDS.filter(c => c.cmd === 'get wifi.ip')

export const FIRMWARE_VARIANTS: Record<string, FirmwareVariant> = {
  'meshcore': {
    id: 'meshcore',
    name: 'MeshCore',
    shortDescKey: 'wiki_fw_meshcore_short',
    fullDescKey: 'wiki_fw_meshcore_full',
    source: 'https://github.com/meshcore-dev/MeshCore',
    deviceTypes: ['companion', 'repeater', 'roomserver', 'sensor'],
    commands: MESHCORE_COMMANDS,
  },
  'dmc-repeater': {
    id: 'dmc-repeater',
    name: 'DutchMeshCore – Repeater',
    shortDescKey: 'wiki_fw_dmcrep_short',
    fullDescKey: 'wiki_fw_dmcrep_full',
    source: 'https://github.com/Dutch-MeshCore/MeshCore',
    deviceTypes: ['repeater'], // no plain DMC room server build is released
    commands: [...MESHCORE_V118_COMMANDS, ...DMC_REPEATER_COMMANDS],
  },
  'dmc-mqtt': {
    id: 'dmc-mqtt',
    name: 'DutchMeshCore – MQTT / Observer',
    shortDescKey: 'wiki_fw_dmcmqtt_short',
    fullDescKey: 'wiki_fw_dmcmqtt_full',
    source: 'https://github.com/Dutch-MeshCore/MeshCore',
    docs: [
      { labelKey: 'wiki_doc_cli', href: 'https://github.com/Dutch-MeshCore/MeshCore/blob/dmc-observer-dev/docs/cli_commands.md' },
      { labelKey: 'wiki_doc_snmp', href: 'https://github.com/Dutch-MeshCore/MeshCore/blob/dmc-observer-dev/MQTT_SNMP.md' },
      { labelKey: 'wiki_doc_observer_upstream', href: 'https://github.com/agessaman/MeshCore/tree/observer-firmware' },
    ],
    deviceTypes: ['repeater', 'roomserver'],
    commands: [...MESHCORE_V118_COMMANDS, ...DMC_REPEATER_COMMANDS, ...DMC_MQTT_COMMANDS],
  },
  'meshcomod': {
    id: 'meshcomod',
    name: 'Meshcomod (EV Fork) – Companion',
    shortDescKey: 'wiki_fw_meshcomod_short',
    fullDescKey: 'wiki_fw_meshcomod_full',
    source: 'https://github.com/Elektr0Vodka/meshcomod',
    docs: [
      { labelKey: 'wiki_doc_filter', href: 'https://github.com/Elektr0Vodka/meshcomod/blob/main/docs/companion_receive_filter.md' },
      { labelKey: 'wiki_doc_snmp', href: 'https://github.com/Elektr0Vodka/meshcomod/blob/main/docs/companion_snmp.md' },
      { labelKey: 'wiki_doc_ota', href: 'https://github.com/Elektr0Vodka/meshcomod/blob/main/docs/companion_manifest_ota.md' },
      { labelKey: 'wiki_doc_changelog', href: 'https://github.com/Elektr0Vodka/meshcomod/blob/main/changelog_ev.md' },
    ],
    deviceTypes: ['companion'],
    commands: [...MESHCOMOD_BASE, ...MESHCOMOD_COMMANDS, ...COMPANION_ECHO],
  },
  'dmc-comp-obs': {
    id: 'dmc-comp-obs',
    name: 'DutchMeshCore – Companion Observer',
    shortDescKey: 'wiki_fw_dmccompobs_short',
    fullDescKey: 'wiki_fw_dmccompobs_full',
    source: 'https://github.com/Dutch-MeshCore/MeshCore/tree/dmc-observer-dev',
    docs: [
      { labelKey: 'wiki_doc_compobs', href: 'https://github.com/Dutch-MeshCore/MeshCore/blob/dmc-observer-dev/MQTT_IMPLEMENTATION.md#companion-observer' },
      { labelKey: 'wiki_doc_cli', href: 'https://github.com/Dutch-MeshCore/MeshCore/blob/dmc-observer-dev/docs/cli_commands.md' },
      { labelKey: 'wiki_doc_filter', href: 'https://github.com/Dutch-MeshCore/MeshCore/blob/dmc-observer-dev/docs/companion_filter_reference.md' },
      { labelKey: 'wiki_doc_observer_upstream', href: 'https://github.com/agessaman/MeshCore/tree/observer-firmware' },
    ],
    deviceTypes: ['companion'],
    commands: [...COMP_OBS_BASE, ...COMP_OBS_OBSERVER, ...COMP_OBS_WIFI_IP, ...DMC_COMPANION_SHARED, ...DMC_COMPANION_SERVER, ...COMP_OBS_FILTER, ...COMPANION_ECHO],
  },
  'dmc-companion': {
    id: 'dmc-companion',
    name: 'DutchMeshCore – Companion',
    shortDescKey: 'wiki_fw_dmccomp_short',
    fullDescKey: 'wiki_fw_dmccomp_full',
    source: 'https://github.com/Dutch-MeshCore/MeshCore/tree/dmc-dev',
    docs: [
      { labelKey: 'wiki_doc_cli', href: 'https://github.com/Dutch-MeshCore/MeshCore/blob/dmc-dev/docs/cli_commands.md' },
      { labelKey: 'wiki_doc_filter', href: 'https://github.com/Dutch-MeshCore/MeshCore/blob/dmc-dev/docs/companion_filter_reference.md' },
    ],
    deviceTypes: ['companion'],
    commands: [...COMPANION_STOCK, ...DMC_COMPANION_SHARED, ...DMC_COMPANION_SERVER, ...DMC_COMPANION_NET, ...COMP_OBS_FILTER, ...COMPANION_ECHO],
  },
}

export function variantById(id: string): FirmwareVariant {
  return FIRMWARE_VARIANTS[id] ?? FIRMWARE_VARIANTS['meshcore']
}

export function getCommandsForContext(variantId: string, deviceTypeId: number): CliCommand[] {
  const fw = variantById(variantId)
  const typeKey = (Object.keys(FW_DEVICE_TYPES) as DeviceTypeKey[])
    .find(k => FW_DEVICE_TYPES[k].id === deviceTypeId)
  if (!typeKey) return []
  return fw.commands.filter(c =>
    c.deviceTypes === 'all' || (Array.isArray(c.deviceTypes) && c.deviceTypes.includes(typeKey))
  )
}

export function searchCommands(list: CliCommand[], query: string): CliCommand[] {
  const q = query.trim().toLowerCase()
  if (!q) return list
  return list.filter(c =>
    c.cmd.toLowerCase().includes(q) ||
    c.desc.toLowerCase().includes(q) ||
    (CLI_DESC_NL[descKeyOf(c)] ?? '').toLowerCase().includes(q)
  )
}

// The key a command's translations are stored under in CLI_DESC_NL / CLI_DESC_DE.
export function descKeyOf(cmd: CliCommand): string {
  return cmd.descKey ?? cmd.cmd
}

// The command description in the requested language. Descriptions are content
// (not UI chrome): English lives on the command, Dutch in CLI_DESC_NL. Falls
// back to English when no translation exists.
export function localizedDesc(cmd: CliCommand, lang: string): string {
  const key = descKeyOf(cmd)
  if (lang === 'de') return CLI_DESC_DE[key] ?? cmd.desc
  if (lang === 'nl') return CLI_DESC_NL[key] ?? cmd.desc
  return (isLang(lang) && bundleFor(lang)?.cli?.[key]) || cmd.desc
}
