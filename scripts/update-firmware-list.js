#!/usr/bin/env node
/**
 * Builds public/community-firmware.json and public/dmc-firmware.json from GitHub releases.
 *
 * A list is only written when every maker group of the current file is still there with at
 * least half of its boards.
 * The exit code is 1 when any source failed, so the workflow run goes red.
 *
 * Run locally:   node scripts/update-firmware-list.js
 * With token:    GITHUB_TOKEN=ghp_xxx node scripts/update-firmware-list.js
 *
 * Requires Node.js 18+ (built-in fetch).
 *
 * The parsing helpers are exported so the tests can check them against the TS
 * mirror in src/utils/communityFirmwareConfigs.ts; main() only runs when this file
 * is executed directly.
 */

import { writeFileSync, mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, dirname, resolve } from 'node:path'

const ROOT    = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT     = join(ROOT, 'public', 'community-firmware.json')
const DMC_OUT = join(ROOT, 'public', 'dmc-firmware.json')

// Load .env.local if present (keeps GITHUB_TOKEN off disk and out of git)
try {
  const envPath = join(ROOT, '.env.local')
  for (const line of readFileSync(envPath, 'utf8').split('\n')) {
    const [key, ...rest] = line.trim().split('=')
    if (key && !key.startsWith('#') && rest.length) {
      process.env[key] = rest.join('=').replace(/^["']|["']$/g, '')
    }
  }
} catch {}

const GH_TOKEN  = process.env.GITHUB_TOKEN
const GH_HEADERS = {
  Accept: 'application/vnd.github.v3+json',
  ...(GH_TOKEN ? { Authorization: `Bearer ${GH_TOKEN}` } : {}),
}

// ─── Role definitions (mirrors communityFirmwareConfigs.ts) ──────────────────

const MESHCORE_DEV_ROLES = [
  { separator: '_companion_radio_ble-',     role: 'companion_radio_ble',  icon: '📻', title: 'Companion Radio',  subTitle: 'BLE transport'                  },
  { separator: '_companion_radio_usb-',     role: 'companion_radio_usb',  icon: '🔌', title: 'Companion Radio',  subTitle: 'USB transport'                  },
  { separator: '_room_server-',             role: 'room_server',          icon: '🏠', title: 'Room Server',      subTitle: ''                               },
  { separator: '_repeater_observer-',       role: 'repeater_observer',    icon: '📡', title: 'Repeater',         subTitle: 'Observer mode'                  },
  { separator: '_repeater-',               role: 'repeater',             icon: '📡', title: 'Repeater',         subTitle: ''                               },
]

// meshcomod companion envs (Elektr0Vodka/meshcomod build.sh MESHCOMOD_COMPANION_ENVS).
// A separator only matches when the version follows it (see MESHCOMOD_ASSET_TAIL).
const MESHCOMOD_ROLES = [
  { separator: '_companion_radio_usb_tcp',   role: 'companion_radio_usb_tcp',   icon: '🔌', title: 'Companion Radio', subTitle: 'USB + TCP transport' },
  { separator: '_companion_radio_ethernet',  role: 'companion_radio_ethernet',  icon: '🌐', title: 'Companion Radio', subTitle: 'Ethernet transport'  },
  { separator: '_companion_radio_ble',       role: 'companion_radio_ble',       icon: '📻', title: 'Companion Radio', subTitle: 'BLE transport'       },
  { separator: '_companion_radio_usb',       role: 'companion_radio_usb',       icon: '🔌', title: 'Companion Radio', subTitle: 'USB transport'       },
]

const DMC_ROLE_DEFS = [
  { separator: '_repeater_observer_mqtt-',    role: 'dutchmeshcore_mqtt',            icon: '📡', title: 'DutchMeshCore MQTT',            subTitle: 'Repeater + Observer + MQTT'   },
  { separator: '_room_server_observer_mqtt-', role: 'dutchmeshcore_roomserver_mqtt', icon: '🏠', title: 'DutchMeshCore Roomserver MQTT', subTitle: 'Room Server + Observer + MQTT' },
  { separator: '_room_server_mqtt-',          role: 'dutchmeshcore_roomserver_mqtt', icon: '🏠', title: 'DutchMeshCore Roomserver MQTT', subTitle: 'Room Server + MQTT'            },
  { separator: '_roomserver_mqtt-',           role: 'dutchmeshcore_roomserver_mqtt', icon: '🏠', title: 'DutchMeshCore Roomserver MQTT', subTitle: 'Room Server + MQTT'            },
]

// Non-MQTT repeater firmware (separate GitHub Releases source – see buildDmcRepeaterConfig)
const DMC_REPEATER_ROLE = { separator: '_repeater-', role: 'dutchmeshcore_repeater', icon: '📡', title: 'DutchMeshCore Repeater', subTitle: 'Repeater (non-MQTT)' }

// Repeater firmware with packet logging enabled (dmc-repeater-packetlog-* releases)
const DMC_PACKETLOG_ROLE = { separator: '_repeater-', role: 'dutchmeshcore_packetlog', icon: '📝', title: 'DutchMeshCore Repeater PacketLog', subTitle: 'Repeater + packet logging' }

// DMC companion firmware with the receive filter (dmc-companion-* releases). Role keys
// are kept distinct from meshcomod's `companion_radio_*` roles.
const DMC_COMPANION_ROLES = [
  { separator: '_companion_radio_ble-',  role: 'dutchmeshcore_companion_ble',  icon: '📻', title: 'DutchMeshCore Companion', subTitle: 'BLE + receive filter'   },
  { separator: '_companion_radio_wifi-', role: 'dutchmeshcore_companion_wifi', icon: '📶', title: 'DutchMeshCore Companion', subTitle: 'Wi-Fi + receive filter' },
]

// Wi-Fi companion radio + MQTT observer in one image (dmc-companion-observer-* releases,
// `*_companion_observer_wifi` envs; firmware reports `-comp-obs`). No pull OTA.
const DMC_COMP_OBS_ROLE = { separator: '_companion_observer_wifi-', role: 'dutchmeshcore_comp_obs', icon: '📡', title: 'DutchMeshCore Companion Observer', subTitle: 'Wi-Fi companion + MQTT observer' }

const ALL_ROLE_DEFS = [
  ...MESHCORE_DEV_ROLES,
  ...MESHCOMOD_ROLES,
  ...DMC_ROLE_DEFS,
  DMC_REPEATER_ROLE,
  DMC_PACKETLOG_ROLE,
  ...DMC_COMPANION_ROLES,
  DMC_COMP_OBS_ROLE,
]

// MQTT and non-MQTT repeater firmware render as two separate maker groups.
const DMC_MQTT_MAKER_META = {
  name:    'DutchMeshCore-MQTT-Firmware',
  repo:    'https://github.com/Dutch-MeshCore/MeshCore/releases?q=mqtt',
  website: 'https://dutchmeshcore.nl',
}

const DMC_REPEATER_MAKER_META = {
  name:    'DutchMeshCore Firmware',
  repo:    'https://github.com/Dutch-MeshCore/MeshCore',
  website: 'https://dutchmeshcore.nl',
}

const DMC_PACKETLOG_MAKER_META = {
  name:    'DutchMeshCore-PacketLog-Firmware',
  repo:    'https://github.com/Dutch-MeshCore/MeshCore/releases?q=dmc-repeater-packetlog',
  website: 'https://dutchmeshcore.nl',
}

const DMC_COMPANION_MAKER_META = {
  name:    'DutchMeshCore Companion Filter Firmware',
  repo:    'https://github.com/Dutch-MeshCore/MeshCore/releases?q=dmc-companion',
  website: 'https://dutchmeshcore.nl',
}

const DMC_COMP_OBS_MAKER_META = {
  name:    'DutchMeshCore Companion Observer Firmware',
  repo:    'https://github.com/Dutch-MeshCore/MeshCore/releases?q=dmc-companion-observer',
  website: 'https://dutchmeshcore.nl',
}

const ROLE_DISPLAY = Object.fromEntries(
  ALL_ROLE_DEFS.map(rd => [rd.role, { icon: rd.icon, title: rd.title, subTitle: rd.subTitle }])
)

// ─── Device labels ────────────────────────────────────────────────────────────

const DEVICE_LABELS = {
  'Ebyte_EoRa-S3':              'Ebyte EoRa-S3',
  GAT562_30S_Mesh_Kit:          'GAT562 30S Mesh Kit',
  GAT562_Mesh_EVB_Pro:          'GAT562 Mesh EVB Pro',
  GAT562_Mesh_Tracker_Pro:      'GAT562 Mesh Tracker Pro',
  GAT562_Mesh_Watch13:          'GAT562 Mesh Watch 13',
  Generic_E22_sx1262:           'Generic E22 SX1262',
  Generic_E22_sx1268:           'Generic E22 SX1268',
  Heltec_ct62:                  'Heltec CT62',
  Heltec_E213:                  'Heltec E213',
  Heltec_E290:                  'Heltec E290',
  Heltec_mesh_solar:            'Heltec Mesh Solar',
  Heltec_T190:                  'Heltec T190',
  Heltec_t096:                  'Heltec T096',
  Heltec_t1:                    'Heltec T1',
  Heltec_t114:                  'Heltec T114',
  Heltec_t114_without_display:  'Heltec T114 (No Display)',
  heltec_tracker_v2:            'Heltec Tracker V2',
  Heltec_v2:                    'Heltec V2',
  Heltec_v3:                    'Heltec V3',
  heltec_v3:                    'Heltec V3',
  heltec_v4:                    'Heltec V4',
  Heltec_v4:                    'Heltec V4',
  heltec_v4_expansionkit:       'Heltec V4 Expansion Kit',
  heltec_v4_r8:                 'Heltec V4 R8',
  heltec_v4_r8_tft:             'Heltec V4 R8 TFT',
  heltec_v4_tft:                'Heltec V4 TFT',
  Heltec_WSL3:                  'Heltec WSL3',
  Heltec_Wireless_Paper:        'Heltec Wireless Paper',
  Heltec_Wireless_Tracker:      'Heltec Wireless Tracker',
  ikoka_handheld_nrf_e22_30dbm: 'iKoka Handheld NRF E22 30dBm',
  ikoka_nano_nrf_22dbm:         'iKoka Nano NRF 22dBm',
  ikoka_nano_nrf_30dbm:         'iKoka Nano NRF 30dBm',
  ikoka_nano_nrf_33dbm:         'iKoka Nano NRF 33dBm',
  ikoka_stick_nrf_22dbm:        'iKoka Stick NRF 22dBm',
  ikoka_stick_nrf_30dbm:        'iKoka Stick NRF 30dBm',
  ikoka_stick_nrf_33dbm:        'iKoka Stick NRF 33dBm',
  KeepteenLT1:                  'Keepteen LT1',
  'LilyGo_T-Echo':              'LilyGo T-Echo',
  'LilyGo_T-Echo-Lite':         'LilyGo T-Echo Lite',
  LilyGo_TBeam_1W:              'LilyGo T-Beam 1W',
  LilyGo_TDeck:                 'LilyGo T-Deck',
  LilyGo_TETH_Elite_sx1262:     'LilyGo T-ETH Elite SX1262',
  LilyGo_T3S3_sx1262:           'LilyGo T3S3 SX1262',
  LilyGo_TLora_V2_1_1_6:       'LilyGo T-LoRa V2.1.1.6',
  RAK_3112:                     'RAK3112',
  RAK_4631:                     'RAK4631',
  SenseCap_Solar:               'SenseCAP Solar',
  Station_G2:                   'Station G2',
  T_Beam_S3_Supreme_SX1262:    'T-Beam S3 Supreme SX1262',
  Tbeam_SX1262:                 'T-Beam SX1262',
  Tbeam_SX1276:                 'T-Beam SX1276',
  ThinkNode_M7:                 'ThinkNode M7',
  Waveshare_S3_LR1121:          'Waveshare S3 LR1121',
  Xiao_S3_WIO:                  'Xiao S3 WIO',
}

function deviceLabel(key) {
  return DEVICE_LABELS[key] ?? key.replace(/_/g, ' ')
}

// ─── Filename parsers ─────────────────────────────────────────────────────────

function extOf(name) {
  if (name.endsWith('.bin')) return 'bin'
  if (name.endsWith('.uf2')) return 'uf2'
  if (name.endsWith('.zip')) return 'zip'
  return null
}

// Display version for a `dmc-repeater[-packetlog]-*` / `dmc-companion-*` asset: from
// the tag (dmc-repeater-v1.17.1 → 1.17.1). A rolling dev tag (`dmc-repeater-dev`,
// `dmc-companion-dev`) has no semver, so it comes from the filename right after
// `separator` (`{Device}_repeater-v1.17.1-{hash}.bin`) and is labelled `1.17.1-dev`,
// matching the MQTT `observer-mqtt-dev` builds.
export function repeaterVersion(tag, prefix, assetName, separator = '_repeater-') {
  const fromTag = tag.replace(prefix, '').replace(/^v/, '')
  if (/^\d+\.\d+\.\d+/.test(fromTag) || !/(?:^|[-_])dev$/i.test(fromTag)) return fromTag
  const sepIdx = separatorIndex(assetName, separator)
  const tail = sepIdx < 0 ? '' : assetName.slice(sepIdx + separator.length)
  const semver = (tail.match(/^v?(\d+\.\d+\.\d+(?:\.\d+)?)/) || [])[1]
  return semver ? `${semver}-dev` : fromTag
}

// Where the role separator starts. Case-insensitive: a few envs spell it `_Repeater`
// (Ebyte EoRa-S3, ThinkNode M2 / M5).
function separatorIndex(name, separator) {
  return name.toLowerCase().indexOf(separator)
}

// Version in a DMC release tag: `dmc-repeater-mqtt-v1.18.0.1` → `1.18.0.1`,
// `dmc-room-server-mqtt-v1.16.0-dev` → `1.16.0-dev`, `observer-mqtt-dev` → ''.
export function dmcTagVersion(tag) {
  return ((tag.match(/v?\d+\.\d+\.\d+(?:\.\d+)?(?:-[\w.]+)?/) || [])[0] || '').replace(/^v/, '')
}

function parseReleaseAsset(name, url, roleDefs) {
  const ext = extOf(name)
  if (!ext) return null
  for (const rd of roleDefs) {
    const sepIdx = separatorIndex(name, rd.separator)
    if (sepIdx < 0) continue
    const deviceKey = name.slice(0, sepIdx)
    let rest = name.slice(sepIdx + rd.separator.length)
    const suffix = '-merged.' + ext
    const isMerged = rest.endsWith(suffix)
    rest = isMerged ? rest.slice(0, -suffix.length) : rest.slice(0, -('.' + ext).length)
    const versionKey = rest.match(/^(v?\d+\.\d+\.\d+)/)?.[1] ?? rest
    return { deviceKey, role: rd.role, versionKey, isMerged, ext, url }
  }
  return null
}

// What must follow the role separator in a meshcomod release asset:
// `-vX.Y.Z.W[-preN]-<sha>[-merged].bin` (ESP32), or `-vX.Y.Z.W[-preN]-<sha>.uf2|.zip`
// (nRF52). The plain `<env>.bin` copy, the timestamped `<env>-YYYYMMDD_HHMMSS-<sha>.bin`
// copy and `<env>.partsig` do not match.
const MESHCOMOD_ASSET_TAIL = /^-(v\d+\.\d+\.\d+\.\d+(?:-[A-Za-z]+\d*)?)-[0-9a-f]+(?:(-merged)?\.bin|\.(uf2|zip))$/

// Companion release tag: `companion-vX.Y.Z.W`, or with a `-preN` / `-rcN` suffix for a pre-release.
const MESHCOMOD_TAG = /^companion-(v\d+\.\d+\.\d+\.\d+)(-[A-Za-z]+\d*)?$/

export function parseMeshcomodAsset(name, url) {
  for (const rd of MESHCOMOD_ROLES) {
    // Try every occurrence, so `_companion_radio_usb_tcp_touch` cannot match `_companion_radio_usb_tcp`.
    for (let sepIdx = name.indexOf(rd.separator); sepIdx >= 0; sepIdx = name.indexOf(rd.separator, sepIdx + 1)) {
      const m = name.slice(sepIdx + rd.separator.length).match(MESHCOMOD_ASSET_TAIL)
      if (!m) continue
      return { deviceKey: name.slice(0, sepIdx), role: rd.role, versionKey: m[1], isMerged: !!m[2], ext: m[3] ?? 'bin', url }
    }
  }
  return null
}

function parseDmcAsset(name, url) {
  if (!name.endsWith('.bin')) return null
  for (const rd of DMC_ROLE_DEFS) {
    const sepIdx = name.indexOf(rd.separator)
    if (sepIdx < 0) continue
    const deviceKey = name.slice(0, sepIdx)
    const rest = name.slice(sepIdx + rd.separator.length)
    const isMerged = rest.endsWith('-merged.bin')
    const versionFull = isMerged ? rest.slice(0, -'-merged.bin'.length) : rest.slice(0, -'.bin'.length)
    const versionKey = versionFull.match(/^(v?\d+\.\d+\.\d+(?:\.\d+)?)/)?.[1] ?? versionFull
    return { deviceKey, role: rd.role, versionKey, isMerged, ext: 'bin', url }
  }
  return null
}

// ─── Config builder ───────────────────────────────────────────────────────────

// A rolling release can hold two builds of one file while (or after) it is rebuilt. Of
// files that would fill the same slot, the one uploaded last wins.
function newestFiles(files) {
  const slots = new Map()
  for (const f of files) {
    const slot = `${f.deviceKey}/${f.role}/${f.versionKey}/${f.ext}/${f.isMerged}`
    const prev = slots.get(slot)
    if (!prev || (f.created ?? '') >= (prev.created ?? '')) slots.set(slot, f)
  }
  return [...slots.values()]
}

function buildConfig(files, makerKey, makerMeta, compareVersions = (a, b) => b.localeCompare(a)) {
  const esp32Map = new Map()
  const nrf52Map = new Map()

  for (const f of files) {
    const k = `${f.deviceKey}/${f.role}/${f.versionKey}`
    if (f.ext === 'bin') {
      const entry = esp32Map.get(k) ?? { appUrl: '', mergedUrl: '' }
      if (f.isMerged) entry.mergedUrl = f.url
      else            entry.appUrl    = f.url
      esp32Map.set(k, entry)
    } else {
      const existing = nrf52Map.get(k)
      if (!existing || (f.ext === 'zip' && existing.ext === 'uf2')) {
        nrf52Map.set(k, { url: f.url, ext: f.ext })
      }
    }
  }

  const deviceMap = new Map()

  for (const [k, { appUrl, mergedUrl }] of esp32Map) {
    const [deviceKey, role, versionKey] = k.split('/')
    if (!deviceMap.has(deviceKey)) deviceMap.set(deviceKey, new Map())
    const roleMap = deviceMap.get(deviceKey)
    if (!roleMap.has(role)) roleMap.set(role, new Map())
    roleMap.get(role).set(versionKey, { type: 'esp32', appUrl, mergedUrl })
  }

  for (const [k, { url }] of nrf52Map) {
    const [deviceKey, role, versionKey] = k.split('/')
    if (!deviceMap.has(deviceKey)) deviceMap.set(deviceKey, new Map())
    const roleMap = deviceMap.get(deviceKey)
    if (!roleMap.has(role)) roleMap.set(role, new Map())
    roleMap.get(role).set(versionKey, { type: 'nrf52', appUrl: url, mergedUrl: '' })
  }

  const devices = [...deviceMap.entries()]
    .map(([deviceKey, roleMap]) => {
      const firstEntry = [...[...roleMap.values()][0]?.values() ?? []].at(0)
      const deviceType = firstEntry?.type ?? 'esp32'

      const firmware = [...roleMap.entries()].map(([role, versionMap]) => {
        const roleDisplay = ROLE_DISPLAY[role]
        const version = {}

        for (const [versionKey, entry] of [...versionMap.entries()].sort(([a], [b]) => compareVersions(a, b))) {
          if (entry.type === 'esp32') {
            if (entry.appUrl) {
              version[`${versionKey} – App update`] = {
                files: [{ type: 'flash-update', name: entry.appUrl, title: 'App update – keeps bootloader, partition table & config' }],
                notes: 'Updates firmware only. Bootloader and saved settings are preserved.',
              }
            }
            if (entry.mergedUrl) {
              version[`${versionKey} – Full flash`] = {
                files: [{ type: 'flash-wipe', name: entry.mergedUrl, title: 'Full flash – merged binary (bootloader + partition + app)' }],
                notes: 'Flashes the complete merged binary to 0x0. Use for new devices or factory resets. ⚠ Overwrites all existing firmware.',
              }
            }
          } else {
            const fileType = entry.appUrl.endsWith('.zip') ? 'nrf-dfu-zip' : 'uf2'
            version[versionKey] = {
              files: [{ type: fileType, name: entry.appUrl, title: 'Firmware update' }],
            }
          }
        }

        return {
          role,
          tooltip: deviceType === 'esp32'
            ? 'App update keeps bootloader & settings. Full flash is for new or factory-reset devices.'
            : undefined,
          icon:     roleDisplay?.icon,
          title:    roleDisplay?.title,
          subTitle: roleDisplay?.subTitle,
          version,
        }
      })

      return {
        maker: makerKey,
        class: 'community',
        name:  deviceLabel(deviceKey),
        type:  deviceType,
        firmware,
      }
    })
    .sort((a, b) => a.name.localeCompare(b.name))

  return {
    staticPath: '',
    role: ROLE_DISPLAY,
    notice: {},
    maker: { [makerKey]: makerMeta },
    device: devices,
  }
}

function mergeConfigs(configs) {
  return {
    staticPath: '',
    role:   Object.assign({}, ...configs.map(c => c.role)),
    notice: Object.assign({}, ...configs.map(c => c.notice)),
    maker:  Object.assign({}, ...configs.map(c => c.maker)),
    device: configs.flatMap(c => c.device),
  }
}

// ─── GitHub fetchers ──────────────────────────────────────────────────────────

// A rolling release (`dmc-repeater-dev`, `observer-mqtt-dev`, ...) is rebuilt in place: every
// firmware build replaces its files under new names. Those builds are listed, so the list has
// to be rebuilt right after a firmware build: the firmware release workflow triggers this
// script for that (repository_dispatch `dmc-firmware-released`, see update-firmware-list.yml).

const PAGE_SIZE = 100

// GitHub's API now and then answers a request with a 502/504 that works seconds later.
const RETRY_WAITS_MS = [5_000, 15_000, 30_000]
const sleep = ms => new Promise(done => setTimeout(done, ms))

// One page as parsed JSON. Server errors, network errors and a cut-off body are retried;
// other HTTP errors (rate limit, not found) would only fail again, so they throw at once.
async function fetchPage(url, label, fetchImpl, wait) {
  for (let attempt = 0; ; attempt++) {
    let error
    try {
      const resp = await fetchImpl(url, { headers: GH_HEADERS })
      if (resp.ok) return await resp.json()
      error = new Error(`${label}: HTTP ${resp.status}`)
      if (resp.status < 500) attempt = RETRY_WAITS_MS.length
    } catch (err) {
      error = new Error(`${label}: ${err.message}`, { cause: err })
    }
    if (attempt >= RETRY_WAITS_MS.length) throw error
    console.warn(`  ${error.message}, retrying in ${RETRY_WAITS_MS[attempt] / 1000} s`)
    await wait(RETRY_WAITS_MS[attempt])
  }
}

// Every release of a repo, following pagination. A failed page throws: a partial list
// would silently drop firmware.
export async function fetchAllReleases(owner, repo, fetchImpl = fetch, wait = sleep) {
  const releases = []
  for (let page = 1; ; page++) {
    const url = `https://api.github.com/repos/${owner}/${repo}/releases?per_page=${PAGE_SIZE}&page=${page}`
    console.log(`  GET ${url}`)
    const batch = await fetchPage(url, `${owner}/${repo} releases page ${page}`, fetchImpl, wait)
    if (!Array.isArray(batch)) throw new Error(`${owner}/${repo} releases page ${page}: not a list`)
    releases.push(...batch)
    if (batch.length < PAGE_SIZE) break
  }
  console.log(`  → ${releases.length} releases, ${releases.reduce((n, r) => n + r.assets.length, 0)} assets`)
  return releases
}

// ─── Per-source builders ──────────────────────────────────────────────────────

// How many official versions to list. Upstream publishes three releases per version
// (companion, repeater, room server); listing all of them since v1.0 would make the JSON
// several times larger for versions nobody should flash.
const OFFICIAL_VERSIONS = 7
const OFFICIAL_TAG = /^(?:companion|repeater|room-server)-v(\d+(?:\.\d+)+)$/

// All releases of the newest `keep` official versions, so a version is never cut off
// halfway (as a fixed page size did).
export function newestOfficialReleases(releases, keep = OFFICIAL_VERSIONS) {
  const versionOf = r => (r.draft || typeof r.tag_name !== 'string' ? undefined : r.tag_name.match(OFFICIAL_TAG)?.[1])
  const versions = [...new Set(releases.map(versionOf).filter(Boolean))]
    .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    .slice(0, keep)
  return releases.filter(r => versions.includes(versionOf(r)))
}

export function meshcoreDevConfigFromReleases(releases) {
  const assets = newestOfficialReleases(releases).flatMap(r => r.assets)
  const files = assets.flatMap(a => {
    const p = parseReleaseAsset(a.name, a.browser_download_url, MESHCORE_DEV_ROLES)
    return p ? [p] : []
  })
  return buildConfig(files, 'meshcore_dev', {
    name: 'MeshCore.io Firmware (Official)',
    repo: 'https://github.com/meshcore-dev/MeshCore',
    website: 'https://meshcore.io',
  })
}

async function buildMeshcoreDevConfig() {
  console.log('meshcore-dev/MeshCore')
  return meshcoreDevConfigFromReleases(await fetchAllReleases('meshcore-dev', 'MeshCore'))
}

// meshcomod companion firmware – `companion-vX.Y.Z.W` GitHub Releases on the
// Elektr0Vodka/meshcomod fork. A stable release is listed as `vX.Y.Z.W`; a pre-release
// (flagged, or with a `-preN` / `-rcN` tag) as the dev build `vX.Y.Z.W-dev`, like the
// DMC dev channel. Drafts are skipped (their assets are not public).
function meshcomodReleaseVersions(releases) {
  const picked = new Map()
  for (const rel of releases) {
    const m = typeof rel.tag_name === 'string' ? rel.tag_name.match(MESHCOMOD_TAG) : null
    if (!m || rel.draft) continue
    const tagVersion = m[1] + (m[2] ?? '')
    const versionKey = rel.prerelease || m[2] ? `${m[1]}-dev` : m[1]
    // Pre-releases of one version share its `-dev` slot: the newest tag wins (pre10 over pre9).
    const prev = picked.get(versionKey)
    if (!prev || tagVersion.localeCompare(prev.tagVersion, undefined, { numeric: true }) > 0) {
      picked.set(versionKey, { rel, tagVersion, versionKey })
    }
  }
  return [...picked.values()]
}

// Each picked release becomes one version; an asset must carry its release's version.
export function meshcomodConfigFromReleases(releases) {
  const picked = meshcomodReleaseVersions(releases)
  const files = picked.flatMap(({ rel, tagVersion, versionKey }) =>
    (rel.assets ?? []).flatMap(a => {
      const p = parseMeshcomodAsset(a.name, a.browser_download_url)
      return p && p.versionKey === tagVersion ? [{ ...p, versionKey }] : []
    }))
  if (!picked.length) console.warn('  ⚠ meshcomod: no companion release found – no meshcomod devices')
  else console.log(`  → ${picked.length} companion versions (${picked.filter(p => p.versionKey.endsWith('-dev')).length} dev), ${files.length} firmware files`)
  return buildConfig(files, 'meshcomod', {
    name: 'Meshcomod (EV Fork) Companion Filter Firmware',
    repo: 'https://github.com/Elektr0Vodka/meshcomod',
  }, (a, b) => b.localeCompare(a, undefined, { numeric: true }))
}

async function buildMeshcomodConfig() {
  console.log('Elektr0Vodka/meshcomod (companion releases)')
  return meshcomodConfigFromReleases(await fetchAllReleases('Elektr0Vodka', 'meshcomod'))
}

// The channel of a release without a version in its tag: the last word of the tag.
// `observer-mqtt-dev` → `dev`, `observer-mqtt-poll` → `poll`.
export function rollingChannel(tag) {
  return tag.match(/([a-z]+)$/i)?.[1].toLowerCase() ?? 'dev'
}

// MQTT observer firmware – GitHub Releases on the fork whose tag contains `mqtt`
// (e.g. `repeater-mqtt-*`, `dmc-room-server-mqtt-*`). The `dmc-repeater-*` (non-MQTT)
// releases are excluded by the tag filter. Asset filenames carry the version, so the
// existing `_repeater_observer_mqtt-` / `_room_server_observer_mqtt-` parser is reused.
export function dmcMqttConfigFromReleases(allReleases) {
  const releases = allReleases
    .filter(r => typeof r.tag_name === 'string' && /mqtt/i.test(r.tag_name) && !r.draft)
  const files = releases.flatMap(rel => {
    // Some assets (e.g. room-server) carry only `dev-<hash>` in the filename, so take
    // the canonical version from the release tag (sans `v` to match the repeater list).
    const tagVer = dmcTagVersion(rel.tag_name)
    // Rolling channel (`observer-mqtt-dev`, `observer-mqtt-poll`): the tag has no semver,
    // so the version comes from the filename. Append the last word of the tag, so these
    // builds are labelled `1.17.1-dev` or `1.19.0.1-poll`: never mistaken for the stable
    // `1.17.1` MQTT builds, and a dev build to the flasher.
    const channel = tagVer ? '' : rollingChannel(rel.tag_name)
    return (rel.assets ?? []).flatMap(a => {
      const p = parseDmcAsset(a.name, a.browser_download_url)
      if (!p) return []
      const versionKey = tagVer || (channel ? `${p.versionKey.replace(/^v/, '')}-${channel}` : p.versionKey)
      return [{ ...p, versionKey, created: a.created_at }]
    })
  })
  console.log(`  → ${releases.length} mqtt releases, ${files.length} firmware files`)
  return buildConfig(newestFiles(files), 'dutchmeshcore', DMC_MQTT_MAKER_META)
}

// Non-MQTT repeater firmware – GitHub Releases tagged `dmc-repeater-*` on the fork.
// Filenames carry no semver, so the version comes from the release tag. Rendered as
// its own maker group (separate from the MQTT firmware).
export function dmcRepeaterConfigFromReleases(allReleases) {
  const releases = allReleases
    // `dmc-repeater-packetlog-*` shares the `dmc-repeater-` prefix but is its own
    // maker group (see buildDmcPacketlogConfig), so exclude it here.
    .filter(r => typeof r.tag_name === 'string'
      && r.tag_name.startsWith('dmc-repeater-')
      && !r.tag_name.startsWith('dmc-repeater-packetlog-')
      // `dmc-repeater-mqtt-*` shares the prefix too (see dmcMqttConfigFromReleases).
      && !r.tag_name.startsWith('dmc-repeater-mqtt-')
      && !r.draft)

  const files = releases.flatMap(rel => {
    return (rel.assets ?? []).flatMap(a => {
      const ext = extOf(a.name)
      if (!ext) return []
      const sepIdx = separatorIndex(a.name, '_repeater-')
      if (sepIdx < 0) return []
      const versionKey = repeaterVersion(rel.tag_name, 'dmc-repeater-', a.name)
      const deviceKey = a.name.slice(0, sepIdx)
      const isMerged = a.name.endsWith('-merged.' + ext)
      return [{ deviceKey, role: 'dutchmeshcore_repeater', versionKey, isMerged, ext, url: a.browser_download_url, created: a.created_at }]
    })
  })
  console.log(`  → ${releases.length} dmc-repeater releases, ${files.length} firmware files`)
  return buildConfig(newestFiles(files), 'dutchmeshcore_repeater', DMC_REPEATER_MAKER_META)
}

// PacketLog repeater firmware – GitHub Releases tagged `dmc-repeater-packetlog-*` on
// the fork. Same asset shape as the plain repeater firmware (`{Device}_repeater-…`),
// but built with MESH_PACKET_LOGGING enabled and shown as its own maker group.
export function dmcPacketlogConfigFromReleases(allReleases) {
  const releases = allReleases
    .filter(r => typeof r.tag_name === 'string' && r.tag_name.startsWith('dmc-repeater-packetlog-') && !r.draft)

  const files = releases.flatMap(rel => {
    return (rel.assets ?? []).flatMap(a => {
      const ext = extOf(a.name)
      if (!ext) return []
      const sepIdx = separatorIndex(a.name, '_repeater-')
      if (sepIdx < 0) return []
      const versionKey = repeaterVersion(rel.tag_name, 'dmc-repeater-packetlog-', a.name)
      const deviceKey = a.name.slice(0, sepIdx)
      const isMerged = a.name.endsWith('-merged.' + ext)
      return [{ deviceKey, role: 'dutchmeshcore_packetlog', versionKey, isMerged, ext, url: a.browser_download_url, created: a.created_at }]
    })
  })
  console.log(`  → ${releases.length} dmc-repeater-packetlog releases, ${files.length} firmware files`)
  return buildConfig(newestFiles(files), 'dutchmeshcore_packetlog', DMC_PACKETLOG_MAKER_META)
}

// DMC companion firmware with the receive filter – GitHub Releases tagged
// `dmc-companion-*` on the fork: the rolling `dmc-companion-dev` prerelease and the
// versioned `dmc-companion-vX.Y.Z` ones. Assets are `{Device}_companion_radio_ble-…` and
// `{Device}_companion_radio_wifi-…` (ESP32 app/merged .bin, nRF52 .uf2/.zip, RP2040
// .bin + .uf2). Drafts are skipped (their assets are not public).
export function dmcCompanionConfigFromReleases(releases) {
  // `dmc-companion-observer-*` shares the prefix but is its own maker group.
  const picked = releases.filter(r =>
    typeof r.tag_name === 'string' && r.tag_name.startsWith('dmc-companion-')
      && !r.tag_name.startsWith('dmc-companion-observer-') && !r.draft)
  const files = picked.flatMap(rel => (rel.assets ?? []).flatMap(a => {
    const ext = extOf(a.name)
    if (!ext) return []
    const rd = DMC_COMPANION_ROLES.find(r => separatorIndex(a.name, r.separator) >= 0)
    if (!rd) return []
    return [{
      created:    a.created_at,
      deviceKey:  a.name.slice(0, separatorIndex(a.name, rd.separator)),
      role:       rd.role,
      versionKey: repeaterVersion(rel.tag_name, 'dmc-companion-', a.name, rd.separator),
      isMerged:   a.name.endsWith('-merged.' + ext),
      ext,
      url:        a.browser_download_url,
    }]
  }))
  // RP2040 Wi-Fi builds ship a .bin next to the .uf2. The flasher cannot write an RP2040
  // .bin over serial, so a device/role/version that has a .uf2 or .zip keeps only that.
  const imageKey = f => `${f.deviceKey}/${f.role}/${f.versionKey}`
  const hasImage = new Set(files.filter(f => f.ext !== 'bin').map(imageKey))
  const kept = files.filter(f => f.ext !== 'bin' || !hasImage.has(imageKey(f)))
  console.log(`  → ${picked.length} dmc-companion releases, ${kept.length} firmware files`)
  return buildConfig(newestFiles(kept), 'dutchmeshcore_companion', DMC_COMPANION_MAKER_META)
}

// DMC Wi-Fi companion + MQTT observer – GitHub Releases tagged
// `dmc-companion-observer-*` on the fork (built from dmc-observer-dev). Assets are
// `{Device}_companion_observer_wifi-vX.Y.Z-{hash}[-merged].bin`, ESP32 only. Drafts
// are skipped. Mirrors buildDmcCompObsConfig() in src/utils/dutchFlasherConfig.ts.
export function dmcCompObsConfigFromReleases(releases) {
  const prefix = 'dmc-companion-observer-'
  const picked = releases.filter(r =>
    typeof r.tag_name === 'string' && r.tag_name.startsWith(prefix) && !r.draft)
  const rd = DMC_COMP_OBS_ROLE
  const files = picked.flatMap(rel => (rel.assets ?? []).flatMap(a => {
    const ext = extOf(a.name)
    if (!ext || separatorIndex(a.name, rd.separator) < 0) return []
    return [{
      created:    a.created_at,
      deviceKey:  a.name.slice(0, separatorIndex(a.name, rd.separator)),
      role:       rd.role,
      versionKey: repeaterVersion(rel.tag_name, prefix, a.name, rd.separator),
      isMerged:   a.name.endsWith('-merged.' + ext),
      ext,
      url:        a.browser_download_url,
    }]
  }))
  console.log(`  → ${picked.length} dmc-companion-observer releases, ${files.length} firmware files`)
  return buildConfig(newestFiles(files), 'dutchmeshcore_comp_obs', DMC_COMP_OBS_MAKER_META)
}

// ─── Main ─────────────────────────────────────────────────────────────────────

// A maker must keep at least this share of its boards. Releases add a few boards at a time
// and rarely drop one, so a bigger loss means the source answered only part of its list.
const MIN_BOARDS_KEPT = 0.5

/** Boards per maker group. */
function boardCounts(config) {
  const counts = new Map()
  for (const { maker } of config?.device ?? []) counts.set(maker, (counts.get(maker) ?? 0) + 1)
  return counts
}

/**
 * Build one list from its sources and write it, unless a maker group of the previous file
 * would disappear or lose most of its boards. Every failed or empty source ends up in
 * `errors`.
 *
 * To drop a maker, or most of its boards, on purpose: change its source here and delete
 * those devices from the JSON, so the previous file no longer has them.
 */
export async function updateList({ name, sources, previous, write }) {
  const errors = []
  const results = await Promise.allSettled(sources.map(async s => s.build()))
  const configs = []
  results.forEach((res, i) => {
    const { maker } = sources[i]
    if (res.status === 'rejected') errors.push(`${name}: ${maker} failed: ${res.reason?.message ?? res.reason}`)
    else if (!res.value.device.length) errors.push(`${name}: ${maker} has no devices`)
    else configs.push(res.value)
  })

  const merged = mergeConfigs(configs)
  const have = boardCounts(merged)
  const had = [...boardCounts(previous)]
  const lost = had.filter(([m]) => !have.has(m)).map(([m]) => m)
  const shrunk = had
    .filter(([m, n]) => have.has(m) && have.get(m) < n * MIN_BOARDS_KEPT)
    .map(([m, n]) => `${m} ${n} to ${have.get(m)}`)
  if (lost.length) errors.push(`${name}: not written, it would lose ${lost.join(', ')}`)
  if (shrunk.length) errors.push(`${name}: not written, too few boards left: ${shrunk.join(', ')}`)
  if (lost.length || shrunk.length || !merged.device.length) return { written: false, errors }

  write({ generated: new Date().toISOString(), ...merged })
  console.log(`✓ ${name}: ${have.size} makers, ${merged.device.length} devices`)
  return { written: true, errors }
}

// The list as it is now. A missing file is a first run; an unreadable one is an error.
function readList(path) {
  let text
  try {
    text = readFileSync(path, 'utf8')
  } catch (err) {
    if (err.code === 'ENOENT') return null
    throw err
  }
  return JSON.parse(text)
}

function writeList(path) {
  return data => {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, JSON.stringify(data, null, 2))
  }
}

async function main() {
  console.log('Building firmware lists…')
  if (!GH_TOKEN) {
    console.warn('GITHUB_TOKEN not set – using unauthenticated API (60 req/hr limit)\n')
  }

  const community = await updateList({
    name: 'community-firmware.json',
    sources: [
      { maker: 'meshcore_dev', build: buildMeshcoreDevConfig },
      { maker: 'meshcomod',    build: buildMeshcomodConfig },
    ],
    previous: readList(OUT),
    write: writeList(OUT),
  })

  // All five DMC groups come from one repo, so its releases are fetched once.
  console.log('Dutch-MeshCore/MeshCore')
  const dmcReleases = fetchAllReleases('Dutch-MeshCore', 'MeshCore')
  const fromDmc = build => async () => build(await dmcReleases)
  const dmc = await updateList({
    name: 'dmc-firmware.json',
    sources: [
      { maker: 'dutchmeshcore_repeater',  build: fromDmc(dmcRepeaterConfigFromReleases) },
      { maker: 'dutchmeshcore_packetlog', build: fromDmc(dmcPacketlogConfigFromReleases) },
      { maker: 'dutchmeshcore',           build: fromDmc(dmcMqttConfigFromReleases) },
      { maker: 'dutchmeshcore_companion', build: fromDmc(dmcCompanionConfigFromReleases) },
      { maker: 'dutchmeshcore_comp_obs',  build: fromDmc(dmcCompObsConfigFromReleases) },
    ],
    previous: readList(DMC_OUT),
    write: writeList(DMC_OUT),
  })

  const errors = [...community.errors, ...dmc.errors]
  for (const e of errors) console.error(process.env.GITHUB_ACTIONS ? `::error::${e}` : `✗ ${e}`)
  if (errors.length) process.exitCode = 1
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(err => { console.error(err); process.exit(1) })
}
