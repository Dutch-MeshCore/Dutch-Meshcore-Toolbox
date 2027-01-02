import { defineCopy, defineLabels, pickCopy, sayLabel } from '../locales'
import { Link } from 'react-router-dom'
import { useMemo, useState } from 'react'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import Freshness from '../components/page/Freshness'
import SectionHeading from '../components/page/SectionHeading'
import CopyButton from '../components/page/CopyButton'
import HelpCmdTables, { type HelpGroup } from '../components/page/HelpCmdTables'
import MqttMessageExamples, { mqttMessagesTitle } from '../components/mqtt/MqttMessageExamples'
import type { PageSection } from '../lib/siteSearch'
import type { Lang } from '../i18n'
import { parseServerUrl } from '../utils/mqttUtils'
import { FIRMWARE_DEFAULT_SLOTS, MQTT_CLI_PRESETS as PRESETS, type MqttCliPreset } from '../data/mqtt'

type Credential = MqttCliPreset['credentials'][number]
type Credentials = Record<Credential, string>

interface CustomConfig {
  server: string
  port: string
  /** No 'token' here: a token only fills {token} in a preset's topic; a custom slot sets its own topic. */
  authMode: 'none' | 'jwt' | 'pass'
  audience: string
  username: string
  password: string
  topic: string
}

const AIRPORTS = [
  ['AMS', 'Schiphol Airport'],
  ['DHR', 'Den Helder Airport'],
  ['EIN', 'Eindhoven Airport'],
  ['ENS', 'Enschede Airport'],
  ['GLZ', 'Gilze-Rijen Airbase'],
  ['GRQ', 'Eelde Airport'],
  ['LEY', 'Lelystad Airport'],
  ['LID', 'Valkenburg Airbase (Closed)'],
  ['LWR', 'Leeuwarden Airbase'],
  ['MST', 'Maastricht Airport'],
  ['QAR', 'Deelen Airbase'],
  ['RTM', 'Rotterdam Airport'],
  ['UDE', 'Volkel Airbase'],
  ['UTC', 'Soesterberg Airbase (Closed)'],
  ['WOE', 'Woensdrecht Airbase'],
]

const copy = defineCopy('mqttCli', {
  nl: {
    sub: 'Stel je MQTT-slots in en krijg kant-en-klare CLI-opdrachten voor je node.',
    bannerTitle: 'DutchMeshCore Firmware',
    bannerSub: 'Deze tool is afgestemd op de DutchMeshCore MQTT-firmware, een fork van de observer-firmware van agessaman, en het Nederlandse meshnetwerk.',
    stepsTitle: 'Hoe gebruik je deze tool',
    steps: 'Kies een IATA-luchthavencode, kies de MQTT-presets die je wil inschakelen, vul tokens in waar nodig en kopieer de gegenereerde opdrachten naar de MeshCore CLI.',
    defaultsTitle: 'Standaard slots',
    defaults: 'DutchMeshCore firmware gebruikt standaard slot 1 voor dutchmeshcore-1, slot 2 voor dutchmeshcore-2 en slot 3 voor meshcore-analyzer-eu. Meestal hoef je alleen je IATA-code te zetten.',
    beta: 'Gegenereerde opdrachten kunnen onvolledig of onjuist zijn. Controleer altijd de uitvoer voordat je deze toepast op je node.',
    privacy: 'Deze pagina slaat niets op en verstuurt niets. Alles wordt alleen lokaal gebruikt om opdrachten te genereren.',
    global: 'Algemene instellingen',
    airport: 'IATA Luchthavencode',
    pick: 'Kies een luchthaven',
    other: 'Anders',
    custom: 'Aangepaste IATA-code',
    wifiSsid: 'WiFi-netwerknaam (SSID)',
    wifiSsidHint: 'Naam van het WiFi-netwerk waarmee je node verbinding maakt.',
    wifiPassword: 'WiFi-wachtwoord',
    wifiPasswordHint: 'Wachtwoord van het WiFi-netwerk.',
    wifiSection: 'WiFi-instellingen',
    email: 'E-mailadres eigenaar',
    emailHint: 'Optioneel, voor eigendomsverificatie of observermeldingen.',
    slots: 'MQTT-slots (1-6)',
    slotWarningTitle: 'Experimentele slots 3-6',
    slotWarning: 'Met PSRAM kun je 6 slots instellen, die allemaal tegelijk actief kunnen zijn (v1.19.0 en ouder: 5). Zonder PSRAM zijn er 2 tegelijk actief en worden slots 4 tot en met 6 niet gebruikt; de instelling blijft bewaard. Een eigen build is niet nodig.',
    output: 'Gegenereerde opdrachten',
    copyAll: 'Alles kopiëren',
    duplicate: '{preset} staat in twee slots. De firmware weigert dat: kies in een van de twee iets anders.',
    incomplete: 'Regels met <...> zijn nog niet af en gaan niet mee met Alles kopiëren. Vul hierboven in wat ontbreekt.',
    empty: 'Selecteer een preset om opdrachten te genereren.',
    token: 'Token',
    help: 'Commandoreferentie',
    customServer: 'Server-URL',
    customServerHint: 'Volledige broker-URL inclusief pad, bijv. wss://my-broker.example.com:443/mqtt',
    customPort: 'Poort',
    customAuth: 'Authenticatie',
    authNone: 'Geen',
    authJwt: 'JWT',
    authPass: 'Gebruiker / Wachtwoord',
    customAudience: 'Audience',
    customAudienceHint: 'JWT-audience, meestal de hostnaam van de broker',
    customUsername: 'Gebruikersnaam',
    customPassword: 'Wachtwoord',
    customTopic: 'Aangepast topic (optioneel)',
    customTopicHint: 'Placeholders: {iata} {device} {token} {type}',
  },
  en: {
    sub: 'Configure MQTT slots and get ready-to-paste CLI commands for your node.',
    bannerTitle: 'DutchMeshCore Firmware',
    bannerSub: 'This tool is tailored for DutchMeshCore MQTT firmware, a fork of agessaman\'s observer firmware, and the Dutch mesh network.',
    stepsTitle: 'How to use this tool',
    steps: 'Choose an IATA airport code, pick the MQTT presets you want to enable, fill tokens where needed, and copy the generated commands into the MeshCore CLI.',
    defaultsTitle: 'Default slots',
    defaults: 'DutchMeshCore firmware uses slot 1 for dutchmeshcore-1, slot 2 for dutchmeshcore-2 and slot 3 for meshcore-analyzer-eu by default. Usually you only need to set your IATA code.',
    beta: 'Generated commands may be incomplete or incorrect. Always review the output before applying it to your node.',
    privacy: 'This page does not store or send anything. Everything is only used locally to generate commands.',
    global: 'Global settings',
    airport: 'IATA Airport Code',
    pick: 'Pick an airport',
    other: 'Other',
    custom: 'Custom IATA code',
    wifiSsid: 'WiFi network name (SSID)',
    wifiSsidHint: 'Name of the WiFi network your node connects to.',
    wifiPassword: 'WiFi password',
    wifiPasswordHint: 'Password for the WiFi network.',
    wifiSection: 'WiFi settings',
    email: 'Owner email address',
    emailHint: 'Optional, for ownership verification or observer notifications.',
    slots: 'MQTT slots (1-6)',
    slotWarningTitle: 'Experimental slots 3-6',
    slotWarning: 'With PSRAM you can set 6 slots, all of them active at a time (v1.19.0 and older: 5). Without PSRAM 2 are active at a time and slots 4 through 6 are not used; the setting is kept. No custom build is needed.',
    output: 'Generated commands',
    copyAll: 'Copy all',
    duplicate: '{preset} is in two slots. The firmware refuses that: choose something else in one of them.',
    incomplete: 'Lines with <...> are not finished and are left out of Copy all. Fill in above what is missing.',
    empty: 'Select a preset to generate commands.',
    token: 'Token',
    help: 'Command reference',
    customServer: 'Server URL',
    customServerHint: 'Full broker URL including path, e.g. wss://my-broker.example.com:443/mqtt',
    customPort: 'Port',
    customAuth: 'Authentication',
    authNone: 'None',
    authJwt: 'JWT',
    authPass: 'Username / Password',
    customAudience: 'Audience',
    customAudienceHint: 'JWT audience, usually the broker hostname',
    customUsername: 'Username',
    customPassword: 'Password',
    customTopic: 'Custom topic (optional)',
    customTopicHint: 'Placeholders: {iata} {device} {token} {type}',
  },
  de: {
    sub: 'Konfiguriere MQTT-Slots und erhalte fertige CLI-Befehle zum Einfügen für deinen Knoten.',
    bannerTitle: 'DutchMeshCore Firmware',
    bannerSub: 'Dieses Tool ist auf die DutchMeshCore MQTT-Firmware, einen Fork der Observer-Firmware von agessaman, und das niederländische Meshnetzwerk abgestimmt.',
    stepsTitle: 'So benutzt du dieses Tool',
    steps: 'Wähle einen IATA-Flughafencode, wähle die MQTT-Presets, die du aktivieren möchtest, trage Tokens ein, wo nötig, und kopiere die generierten Befehle in die MeshCore CLI.',
    defaultsTitle: 'Standard-Slots',
    defaults: 'DutchMeshCore Firmware verwendet standardmäßig Slot 1 für dutchmeshcore-1, Slot 2 für dutchmeshcore-2 und Slot 3 für meshcore-analyzer-eu. Meistens musst du nur deinen IATA-Code festlegen.',
    beta: 'Generierte Befehle können unvollständig oder falsch sein. Überprüfe die Ausgabe immer, bevor du sie auf deinen Knoten anwendest.',
    privacy: 'Diese Seite speichert und sendet nichts. Alles wird nur lokal verwendet, um Befehle zu generieren.',
    global: 'Globale Einstellungen',
    airport: 'IATA-Flughafencode',
    pick: 'Flughafen auswählen',
    other: 'Andere',
    custom: 'Benutzerdefinierter IATA-Code',
    wifiSsid: 'WiFi-Netzwerkname (SSID)',
    wifiSsidHint: 'Name des WiFi-Netzwerks, mit dem sich dein Knoten verbindet.',
    wifiPassword: 'WiFi-Passwort',
    wifiPasswordHint: 'Passwort für das WiFi-Netzwerk.',
    wifiSection: 'WiFi-Einstellungen',
    email: 'E-Mail-Adresse des Eigentümers',
    emailHint: 'Optional, zur Eigentumsprüfung oder für observer-Benachrichtigungen.',
    slots: 'MQTT-Slots (1-6)',
    slotWarningTitle: 'Experimentelle Slots 3-6',
    slotWarning: 'Mit PSRAM lassen sich 6 Slots einstellen, alle gleichzeitig aktiv (v1.19.0 und älter: 5). Ohne PSRAM sind 2 gleichzeitig aktiv und die Slots 4 bis 6 werden nicht benutzt; die Einstellung bleibt gespeichert. Ein eigener Build ist nicht nötig.',
    output: 'Generierte Befehle',
    copyAll: 'Alle kopieren',
    duplicate: '{preset} steht in zwei Slots. Die Firmware lehnt das ab: wähle in einem davon etwas anderes.',
    incomplete: 'Zeilen mit <...> sind noch nicht fertig und werden von Alle kopieren ausgelassen. Ergänze oben, was fehlt.',
    empty: 'Wähle ein Preset, um Befehle zu generieren.',
    token: 'Token',
    help: 'Befehlsreferenz',
    customServer: 'Server-URL',
    customServerHint: 'Vollständige broker-URL inklusive Pfad, z. B. wss://my-broker.example.com:443/mqtt',
    customPort: 'Port',
    customAuth: 'Authentifizierung',
    authNone: 'Keine',
    authJwt: 'JWT',
    authPass: 'Benutzer / Passwort',
    customAudience: 'Audience',
    customAudienceHint: 'JWT-Audience, meist der Hostname des broker',
    customUsername: 'Benutzername',
    customPassword: 'Passwort',
    customTopic: 'Benutzerdefiniertes Topic (optional)',
    customTopicHint: 'Platzhalter: {iata} {device} {token} {type}',
  },
})

function normalizeIata(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)
}

/** Badge class and text, or null for a firmware preset the toolbox says nothing about. */
function authBadge(auth: MqttCliPreset['auth']): [string, string] | null {
  if (auth === 'jwt') return ['badge-jwt', 'JWT']
  if (auth === 'token') return ['badge-token', 'Token']
  if (auth === 'pass') return ['badge-pass', 'User/Pass']
  if (auth === 'none') return ['badge-none', 'none']
  return null
}

/** The sections of the page: language-independent ids, titles in the chosen language (also used by the search). */
const SECTION_KEYS = [['settings', 'global'], ['slots', 'slots'], ['commands', 'output']] as const

/** Comment lines in the generated commands. */
const COMMENTS = defineLabels({
  iata: { nl: 'Stel je IATA-code in', en: 'Set your IATA code', de: 'IATA-Code festlegen' },
  email: { nl: 'Stel je e-mailadres in', en: 'Set your email address', de: 'E-Mail-Adresse festlegen' },
  recommended: { nl: 'Aanbevolen observer-instellingen', en: 'Recommended observer settings', de: 'Empfohlene Observer-Einstellungen' },
  reboot: { nl: 'Herstart om instellingen toe te passen', en: 'Reboot to apply settings', de: 'Neustart, um Einstellungen zu übernehmen' },
})

/** The command reference of the help dialog. */
const HELP_GROUPS: HelpGroup[] = defineLabels([
  {
    title: { nl: 'Algemeen MQTT', en: 'Global MQTT', de: 'Globales MQTT' },
    rows: [
      { cmd: 'set mqtt.iata <code>', text: { nl: 'IATA-luchthavencode (automatisch hoofdletters).', en: 'IATA airport code (auto-uppercased).', de: 'IATA-Flughafencode (automatisch Großbuchstaben).' } },
      { cmd: 'set mqtt.email <email>', text: { nl: 'E-mailadres eigenaar.', en: 'Owner email address.', de: 'E-Mail-Adresse des Eigentümers.' } },
      { cmd: 'set mqtt.origin <name>', text: { nl: 'Overschrijft de origin-naam.', en: 'Overrides the origin name.', de: 'Überschreibt den origin-Namen.' } },
      { cmd: 'set mqtt.status <on|off>', text: { nl: 'Schakel statuspublicatie in/uit.', en: 'Enable/disable status publishing.', de: 'Statusveröffentlichung aktivieren/deaktivieren.' } },
      { cmd: 'set mqtt.packets <on|off>', text: { nl: 'Schakel pakket-uplinking in/uit.', en: 'Enable/disable packet uplinking.', de: 'Paket-Uplinking aktivieren/deaktivieren.' } },
      { cmd: 'set mqtt.raw <on|off>', text: { nl: 'Schakel raw frame-uplinking in/uit.', en: 'Enable/disable raw frame uplinking.', de: 'Raw-Frame-Uplinking aktivieren/deaktivieren.' } },
      { cmd: 'set mqtt.rx <on|off>', text: { nl: 'Uplink ontvangen (RX) pakketten.', en: 'Uplink received (RX) packets.', de: 'Empfangene (RX) Pakete per Uplink senden.' } },
      { cmd: 'set mqtt.tx <on|off|advert>', text: { nl: 'Uplink verzonden (TX) pakketten.', en: 'Uplink transmitted (TX) packets.', de: 'Gesendete (TX) Pakete per Uplink senden.' } },
      { cmd: 'set mqtt.interval <minutes>', text: { nl: 'Status publicatie-interval (1–60 min).', en: 'Status publish interval (1–60 min).', de: 'Intervall der Statusveröffentlichung (1–60 min).' } },
      { cmd: 'set mqtt.filter.interval <secs>', text: { nl: 'Repeater: publicatie-interval van het filter-topic (60-600 s, 0 = uit). Builds vanaf v1.19.0.1 sturen daarin ook totals.snr, totals.allow, snr.min_db, allow[], watch_private[] (alleen namen, nooit de sleutel) en de blokken clock_mesh, radio2, fleet en battery_gate mee. Observer-builds met MeshCore PR #148 (samengevoegd op 19 december 2026) voegen de filterregels van 18 december 2026 toe (loop, whitelist, unscoped, multipart, advert.time, path_first, keys, flow); zie Berichten per firmware.', en: 'Repeater: publish interval of the filter topic (60-600 s, 0 = off). Builds from v1.19.0.1 also send totals.snr, totals.allow, snr.min_db, allow[], watch_private[] (names only, never the key) and the clock_mesh, radio2, fleet and battery_gate blocks in it. Observer builds with MeshCore PR #148 (merged 19 December 2026) add the filter rules of 18 December 2026 (loop, whitelist, unscoped, multipart, advert.time, path_first, keys, flow); see Messages per firmware.', de: 'Repeater: Veröffentlichungsintervall des filter-Topics (60-600 s, 0 = aus). Builds ab v1.19.0.1 senden darin auch totals.snr, totals.allow, snr.min_db, allow[], watch_private[] (nur Namen, nie der Schlüssel) und die Blöcke clock_mesh, radio2, fleet und battery_gate. Observer-Builds mit MeshCore PR #148 (zusammengeführt am 19. Dezember 2026) ergänzen die Filterregeln vom 18. Dezember 2026 (loop, whitelist, unscoped, multipart, advert.time, path_first, keys, flow); siehe Nachrichten pro Firmware.' } },
      { cmd: 'set mqtt.config <on|off>', text: { nl: 'Instellingen van de node (zonder wachtwoorden of sleutels) op het config-topic publiceren. Builds vanaf v1.19.0.1 voegen radio.rxps, power.cpu_freq/cpu_mhz, clock_mesh, radio2, fleet.enabled en battery_gate toe; fleet-sleutels en het kanaalgeheim gaan nooit mee.', en: 'Publish the node\'s settings (no passwords or keys) on the config topic. Builds from v1.19.0.1 add radio.rxps, power.cpu_freq/cpu_mhz, clock_mesh, radio2, fleet.enabled and battery_gate; fleet keys and the channel secret are never sent.', de: 'Die Einstellungen des Nodes (ohne Passwörter oder Schlüssel) auf dem config-Topic veröffentlichen. Builds ab v1.19.0.1 ergänzen radio.rxps, power.cpu_freq/cpu_mhz, clock_mesh, radio2, fleet.enabled und battery_gate; Fleet-Schlüssel und das Kanalgeheimnis werden nie gesendet.' } },
      { cmd: 'set cpu.freq <default|160|240>', text: { nl: 'ESP32-klok. Observer-builds weigeren 80 MHz: wifi, TLS en de webconfig hebben 160 MHz of meer nodig.', en: 'ESP32 clock. Observer builds refuse 80 MHz: WiFi, TLS and the web config need 160 MHz or more.', de: 'ESP32-Takt. Observer-Builds lehnen 80 MHz ab: WLAN, TLS und die Web-Konfiguration brauchen 160 MHz oder mehr.' } },
      { cmd: 'clock mesh', text: { nl: 'Mesh-kloksync. Op een observer zet NTP de klok: zodra een NTP-server antwoordt, staat mesh-sync op stand-by (NTP).', en: 'Mesh clock sync. On an observer NTP sets the clock: once an NTP server answers, mesh sync goes to standby (NTP).', de: 'Mesh-Uhrsync. Auf einem Observer stellt NTP die Uhr: sobald ein NTP-Server antwortet, geht der Mesh-Sync in Standby (NTP).' } },
    ],
  },
  {
    title: { nl: 'Per slot', en: 'Per slot', de: 'Pro Slot' },
    rows: [
      { cmd: 'set mqtt<N>.preset <name>', text: { nl: 'Kiest de preset voor slot N.', en: 'Selects the preset for slot N.', de: 'Wählt das preset für Slot N.' } },
      { cmd: 'set mqtt<N>.token <token>', text: { nl: 'Token voor slot N, voor een preset die er een vraagt.', en: 'Token for slot N, for a preset that asks for one.', de: 'Token für Slot N, für ein preset, das eines verlangt.' } },
      { cmd: 'get mqtt.presets', text: { nl: 'Toont alle beschikbare presets.', en: 'Lists all available presets.', de: 'Listet alle verfügbaren presets auf.' } },
    ],
  },
  {
    title: { nl: 'Aangepast slot (preset: custom)', en: 'Custom slot (preset: custom)', de: 'Benutzerdefinierter Slot (preset: custom)' },
    rows: [
      { cmd: 'set mqtt<N>.server <url>', text: { nl: 'Broker-URL.', en: 'Broker URL.', de: 'Broker-URL.' } },
      { cmd: 'set mqtt<N>.port <port>', text: { nl: 'Broker-poort (1–65535).', en: 'Broker port (1–65535).', de: 'Broker-Port (1–65535).' } },
      { cmd: 'set mqtt<N>.audience <host>', text: { nl: 'JWT-audience (Ed25519-authenticatie). Leegmaken → gebruiker/wachtwoord.', en: 'JWT audience (Ed25519 auth). Clear to revert to user/pass.', de: 'JWT-Audience (Ed25519-Authentifizierung). Leeren → Benutzer/Passwort.' } },
      { cmd: 'set mqtt<N>.username <user>', text: { nl: 'Gebruikersnaam (gebruiker/wachtwoord).', en: 'Username (user/pass auth).', de: 'Benutzername (Benutzer/Passwort).' } },
      { cmd: 'set mqtt<N>.password <pass>', text: { nl: 'Wachtwoord (gebruiker/wachtwoord).', en: 'Password (user/pass auth).', de: 'Passwort (Benutzer/Passwort).' } },
      { cmd: 'set mqtt<N>.topic <template>', text: { nl: 'Aangepast topic-template. Placeholders: {iata} {device} {token} {type}.', en: 'Custom topic template. Placeholders: {iata} {device} {token} {type}.', de: 'Benutzerdefiniertes Topic-Template. Platzhalter: {iata} {device} {token} {type}.' } },
    ],
  },
  {
    title: 'WiFi',
    rows: [
      { cmd: 'set wifi.ssid <ssid>', text: { nl: 'WiFi-netwerknaam.', en: 'WiFi network name.', de: 'WiFi-Netzwerkname.' } },
      { cmd: 'set wifi.pwd <password>', text: { nl: 'WiFi-wachtwoord.', en: 'WiFi password.', de: 'WiFi-Passwort.' } },
      { cmd: 'set wifi.powersave <none|min|max>', text: { nl: 'WiFi energiebesparing.', en: 'WiFi power saving mode.', de: 'WiFi-Energiesparmodus.' } },
      { cmd: 'set wifi.ipv6 <on|off>', text: { nl: 'WiFi IPv6: MQTT verbindt eerst via IPv6, terugval op IPv4 (standaard on).', en: 'WiFi IPv6: MQTT connects IPv6-first with IPv4 fallback (default on).', de: 'WiFi-IPv6: MQTT verbindet zuerst über IPv6, Rückfall auf IPv4 (Standard on).' } },
    ],
  },
  {
    title: { nl: 'Operationeel', en: 'Operational', de: 'Betrieb' },
    rows: [
      { cmd: 'reboot', text: { nl: 'Herstart de node om instellingen toe te passen.', en: 'Reboot the node to apply settings.', de: 'Startet den Knoten neu, um Einstellungen zu übernehmen.' } },
    ],
  },
])

export function pageSections(lang: Lang): PageSection[] {
  const c = pickCopy(copy, lang)
  return [...SECTION_KEYS.map(([id, key]) => ({ id, title: c[key] })), { id: 'messages', title: mqttMessagesTitle(lang) }]
}

export default function MqttCliPage() {
  const { lang, t } = useLang()
  const c = pickCopy(copy, lang)
  const [iataSelect, setIataSelect] = useState('')
  const [iataCustom, setIataCustom] = useState('')
  const [wifiSsid, setWifiSsid] = useState('')
  const [wifiPassword, setWifiPassword] = useState('')
  const [email, setEmail] = useState('')
  const [slots, setSlots] = useState([...FIRMWARE_DEFAULT_SLOTS])
  const [credentials, setCredentials] = useState<Credentials[]>(
    Array.from({ length: 6 }, () => ({ username: '', password: '', token: '' }))
  )
  const emptyCustomConfig = (): CustomConfig => ({
    server: '', port: '', authMode: 'none',
    audience: '', username: '', password: '', topic: '',
  })
  const [customConfigs, setCustomConfigs] = useState<CustomConfig[]>(
    Array.from({ length: 6 }, emptyCustomConfig)
  )
  const [helpOpen, setHelpOpen] = useState(false)

  const presetMap = useMemo(() => Object.fromEntries(PRESETS.map(p => [p.id, p])) as Record<string, MqttCliPreset>, [])
  const iata = iataSelect === 'other' ? normalizeIata(iataCustom) : iataSelect

  const commands = useMemo(() => {
    // `todo`: still has a <placeholder> the visitor has to fill in, so it is shown but not copied.
    const lines: Array<{ type: 'comment' | 'cmd' | 'todo'; text: string }> = []
    const active = slots.map((id, idx) => ({ preset: presetMap[id], idx })).filter(s => s.preset.id !== 'none')
    // Choosing None for a slot the firmware fills by default has to switch it off. So does moving
    // its preset: the firmware refuses a preset that is still in another slot.
    const turnedOff = slots.map((id, idx) => ({ id, idx, was: FIRMWARE_DEFAULT_SLOTS[idx] }))
      .filter(s => s.was !== 'none' && s.id !== s.was && (s.id === 'none' || slots.includes(s.was)))
    const hasWifi = wifiSsid.trim() !== '' || wifiPassword.trim() !== ''
    if (active.length === 0 && turnedOff.length === 0 && !hasWifi && !email.trim()) return lines

    if (hasWifi) {
      lines.push({ type: 'comment', text: c.wifiSection })
      if (wifiSsid.trim()) lines.push({ type: 'cmd', text: `set wifi.ssid ${wifiSsid.trim()}` })
      if (wifiPassword.trim()) lines.push({ type: 'cmd', text: `set wifi.pwd ${wifiPassword.trim()}` })
    }

    if (active.some(s => s.preset.needsIata)) {
      lines.push({ type: 'comment', text: sayLabel(COMMENTS.iata, lang) })
      lines.push(iata ? { type: 'cmd', text: `set mqtt.iata ${iata}` } : { type: 'todo', text: 'set mqtt.iata <code>' })
    }

    if (email.trim()) {
      lines.push({ type: 'comment', text: sayLabel(COMMENTS.email, lang) })
      lines.push({ type: 'cmd', text: `set mqtt.email ${email.trim()}` })
    }

    if (active.length > 0) {
      lines.push({ type: 'comment', text: sayLabel(COMMENTS.recommended, lang) })
      lines.push({ type: 'cmd', text: 'set mqtt.status on' })
      lines.push({ type: 'cmd', text: 'set mqtt.raw on' })
      lines.push({ type: 'cmd', text: 'set mqtt.interval 1' })
    }

    for (const { idx } of turnedOff) {
      lines.push({ type: 'comment', text: `Slot ${idx + 1} - ${presetMap.none.label}` })
      lines.push({ type: 'cmd', text: `set mqtt${idx + 1}.preset none` })
    }

    for (const { preset, idx } of active) {
      lines.push({ type: 'comment', text: `Slot ${idx + 1} - ${preset.label}` })
      lines.push({ type: 'cmd', text: `set mqtt${idx + 1}.preset ${preset.id}` })

      if (preset.id === 'custom') {
        const cfg = customConfigs[idx]
        if (cfg.server) lines.push({ type: 'cmd', text: `set mqtt${idx + 1}.server ${cfg.server}` })
        if (cfg.port) lines.push({ type: 'cmd', text: `set mqtt${idx + 1}.port ${cfg.port}` })
        if (cfg.authMode === 'jwt' && cfg.audience) {
          lines.push({ type: 'cmd', text: `set mqtt${idx + 1}.audience ${cfg.audience}` })
        } else if (cfg.authMode === 'pass') {
          if (cfg.username) lines.push({ type: 'cmd', text: `set mqtt${idx + 1}.username ${cfg.username}` })
          if (cfg.password) lines.push({ type: 'cmd', text: `set mqtt${idx + 1}.password ${cfg.password}` })
        }
        if (cfg.topic) lines.push({ type: 'cmd', text: `set mqtt${idx + 1}.topic ${cfg.topic}` })
      } else {
        for (const key of preset.credentials) {
          const value = credentials[idx][key]
          lines.push({ type: value ? 'cmd' : 'todo', text: `set mqtt${idx + 1}.${key} ${value || `<${key}>`}` })
        }
      }
    }


    lines.push({ type: 'comment', text: sayLabel(COMMENTS.reboot, lang) })
    lines.push({ type: 'cmd', text: 'reboot' })
    return lines
  }, [c.wifiSection, credentials, customConfigs, email, iata, lang, presetMap, slots, wifiSsid, wifiPassword])

  function updateSlot(index: number, value: string) {
    setSlots(current => current.map((slot, i) => i === index ? value : slot))
  }

  function updateCredential(index: number, key: Credential, value: string) {
    setCredentials(current => current.map((cred, i) => i === index ? { ...cred, [key]: value.trim() } : cred))
  }

  function updateCustomConfig(index: number, patch: Partial<CustomConfig>) {
    setCustomConfigs(current =>
      current.map((cfg, i) => {
        if (i !== index) return cfg
        const next = { ...cfg, ...patch }
        if ('server' in patch) {
          // Follow the address while it is typed, but leave a value of your own alone.
          const before = parseServerUrl(cfg.server)
          const now = parseServerUrl(patch.server ?? '')
          if (!cfg.port || cfg.port === before.port) next.port = now.port
          if (!cfg.audience || cfg.audience === before.audience) next.audience = now.audience
        }
        return next
      })
    )
  }

  const duplicate = slots.find((id, i) => id !== 'none' && id !== 'custom' && slots.indexOf(id) !== i)
  const incomplete = commands.some(line => line.type === 'todo')
  const copyAllText = duplicate ? '' : commands.filter(line => line.type === 'cmd').map(line => line.text).join('\n')

  return (
    <>
      <PageLayout>
        <PageHead lead={c.sub} />
        <div className="fw-banner">
          <span className="fw-banner-icon">🇳🇱</span>
          <div className="fw-banner-text">
            <strong>{c.bannerTitle}</strong>
            <p>{c.bannerSub}</p>
          </div>
          <a href="https://dutchmeshcore.nl" target="_blank" rel="noopener noreferrer">dutchmeshcore.nl</a>
        </div>

        <div className="beta-banner">
          <span className="beta-banner-icon">⚠</span>
          <span className="beta-banner-text"><strong>Beta – </strong>{c.beta}</span>
        </div>


        <details className="info-panel" open>
          <summary><span>{c.stepsTitle}</span><span className="arrow">▼</span></summary>
          <div className="info-panel-body">
            <div className="note">
              <h4>{c.stepsTitle}</h4>
              <p>{c.steps}</p>
            </div>
            <div className="note">
              <h4>{c.defaultsTitle}</h4>
              <p>{c.defaults}</p>
            </div>
            <div className="note">
              <h4>Links</h4>
              <div className="quick-links">
                <a className="quick-link" href="https://www.iata.org/en/publications/directories/code-search/" target="_blank" rel="noopener noreferrer">IATA</a>
                <Link className="quick-link" to="/flasher">DMC Flasher</Link>
                <a className="quick-link" href="https://github.com/Dutch-MeshCore/MeshCore" target="_blank" rel="noopener noreferrer">Firmware Repo</a>
              </div>
            </div>
          </div>
        </details>

        <div className="note privacy-box">
          <span>🔒</span>
          <p>{c.privacy}</p>
        </div>

        <SectionHeading id="settings" className="section-title">{c.global}</SectionHeading>
        <div className="global-card">
          <div className="global-wifi-row">
            <div className="field-group">
              <label htmlFor="wifissid">{c.wifiSsid}</label>
              <input id="wifissid" type="text" value={wifiSsid} onChange={e => setWifiSsid(e.target.value)} placeholder="MyNetwork" autoComplete="off" spellCheck={false} />
              <span className="field-hint">{c.wifiSsidHint}</span>
            </div>
            <div className="field-group">
              <label htmlFor="wifipassword">{c.wifiPassword}</label>
              <input id="wifipassword" type="text" value={wifiPassword} onChange={e => setWifiPassword(e.target.value)} placeholder="••••••••" autoComplete="off" spellCheck={false} />
              <span className="field-hint">{c.wifiPasswordHint}</span>
            </div>
          </div>
          <hr className="global-card-divider" />
          <div className="global-wifi-row">
            <div className="field-group">
              <label htmlFor="iataselect">{c.airport}</label>
              <select id="iataselect" value={iataSelect} onChange={event => setIataSelect(event.target.value)}>
                <option value="">{c.pick}</option>
                {AIRPORTS.map(([code, name]) => <option key={code} value={code}>{code} - {name}</option>)}
                <option value="other">{c.other}</option>
              </select>
              {iataSelect === 'other' && (
                <input id="iatainput" className="iata-input" value={iataCustom} onChange={event => setIataCustom(normalizeIata(event.target.value))} placeholder="AMS" />
              )}
            </div>
            <div className="field-group">
              <label htmlFor="emailinput">{c.email}</label>
              <input id="emailinput" type="text" value={email} onChange={event => setEmail(event.target.value)} placeholder="name@example.nl" />
              <span className="field-hint">{c.emailHint}</span>
            </div>
          </div>
        </div>

        <SectionHeading id="slots" className="section-title">{c.slots}</SectionHeading>
        <div className="note warn slot-warning">
          <h4>{c.slotWarningTitle}</h4>
          <p>{c.slotWarning}</p>
        </div>
        <div className="slots-grid">
          {slots.map((slot, index) => {
            const preset = presetMap[slot]
            const effectiveAuth = slot === 'custom'
              ? customConfigs[index].authMode
              : preset.auth
            const badge = authBadge(effectiveAuth)
            return (
              <div key={index} className={`slot-card${slot !== 'none' ? ' has-preset' : ''}`}>
                <div className="slot-head">
                  <span className="slot-label">mqtt{index + 1}</span>
                  {badge && <span className={`slot-badge ${badge[0]}`}>{badge[1]}</span>}
                </div>
                <select className="slot-select" value={slot} onChange={event => updateSlot(index, event.target.value)}>
                  {PRESETS.map(presetOption => (
                    <option key={presetOption.id} value={presetOption.id}>
                      {presetOption.id === 'none' || presetOption.id === 'custom' ? presetOption.label : presetOption.id}
                    </option>
                  ))}
                </select>

                {slot === 'custom' && (
                  <div className="slot-extra">
                    <div className="field-group">
                      <label htmlFor={`slot-server-${index}`}>{c.customServer}</label>
                      <input
                        id={`slot-server-${index}`}
                        value={customConfigs[index].server}
                        onChange={e => updateCustomConfig(index, { server: e.target.value })}
                        placeholder="wss://my-broker.example.com:443/mqtt"
                        autoComplete="off"
                        spellCheck={false}
                      />
                      <span className="field-hint">{c.customServerHint}</span>
                    </div>
                    <div className="field-group">
                      <label htmlFor={`slot-port-${index}`}>{c.customPort}</label>
                      <input
                        id={`slot-port-${index}`}
                        value={customConfigs[index].port}
                        onChange={e => updateCustomConfig(index, { port: e.target.value })}
                        placeholder="443"
                        autoComplete="off"
                      />
                    </div>
                    <div className="field-group">
                      <label>{c.customAuth}</label>
                      <div className="auth-mode-group">
                        {(['none', 'jwt', 'pass'] as const).map(mode => (
                          <label key={mode} className="radio-label" htmlFor={`slot-auth-${mode}-${index}`}>
                            <input
                              id={`slot-auth-${mode}-${index}`}
                              type="radio"
                              name={`slot-auth-${index}`}
                              value={mode}
                              checked={customConfigs[index].authMode === mode}
                              onChange={() => updateCustomConfig(index, { authMode: mode })}
                            />
                            {mode === 'none' ? c.authNone : mode === 'jwt' ? c.authJwt : c.authPass}
                          </label>
                        ))}
                      </div>
                    </div>
                    {customConfigs[index].authMode === 'jwt' && (
                      <div className="field-group">
                        <label htmlFor={`slot-audience-${index}`}>{c.customAudience}</label>
                        <input
                          id={`slot-audience-${index}`}
                          value={customConfigs[index].audience}
                          onChange={e => updateCustomConfig(index, { audience: e.target.value })}
                          placeholder="my-broker.example.com"
                          autoComplete="off"
                          spellCheck={false}
                        />
                        <span className="field-hint">{c.customAudienceHint}</span>
                      </div>
                    )}
                    {customConfigs[index].authMode === 'pass' && (
                      <>
                        <div className="field-group">
                          <label htmlFor={`slot-username-${index}`}>{c.customUsername}</label>
                          <input
                            id={`slot-username-${index}`}
                            value={customConfigs[index].username}
                            onChange={e => updateCustomConfig(index, { username: e.target.value })}
                            placeholder="username"
                            autoComplete="off"
                          />
                        </div>
                        <div className="field-group">
                          <label htmlFor={`slot-password-${index}`}>{c.customPassword}</label>
                          <input
                            id={`slot-password-${index}`}
                            type="password"
                            value={customConfigs[index].password}
                            onChange={e => updateCustomConfig(index, { password: e.target.value })}
                            placeholder="••••••••"
                            autoComplete="new-password"
                          />
                        </div>
                      </>
                    )}
                    <details className="custom-topic-details">
                      <summary className="custom-topic-summary">{c.customTopic}</summary>
                      <div className="field-group">
                        <label htmlFor={`slot-topic-${index}`}>{c.customTopic}</label>
                        <input
                          id={`slot-topic-${index}`}
                          value={customConfigs[index].topic}
                          onChange={e => updateCustomConfig(index, { topic: e.target.value })}
                          placeholder="meshcore/{iata}/{device}/{type}"
                          autoComplete="off"
                          spellCheck={false}
                        />
                        <span className="field-hint">{c.customTopicHint}</span>
                      </div>
                    </details>
                  </div>
                )}

                {slot !== 'custom' && preset.credentials.length > 0 && (
                  <div className="slot-extra">
                    {preset.credentials.map(key => (
                      <div className="field-group" key={key}>
                        <label htmlFor={`slot-${key}-${index}`}>{{ token: c.token, username: c.customUsername, password: c.customPassword }[key]}</label>
                        <input
                          id={`slot-${key}-${index}`}
                          type={key === 'username' ? 'text' : 'password'}
                          value={credentials[index][key]}
                          onChange={event => updateCredential(index, key, event.target.value)}
                          placeholder="..."
                          autoComplete={key === 'username' ? 'off' : 'new-password'}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <Freshness facts={PRESETS} />

        <div className="output-section">
          <div className="output-header">
            <SectionHeading id="commands" className="section-title">{c.output}</SectionHeading>
            <div className="output-actions">
              <button className="icon-btn" onClick={() => setHelpOpen(true)} title={c.help}>?</button>
              <CopyButton variant="primary" label={c.copyAll} text={copyAllText} disabled={copyAllText === ''} />
            </div>
          </div>
          {duplicate && <p className="note" role="alert">{c.duplicate.replace('{preset}', duplicate)}</p>}
          {incomplete && <p className="field-hint">{c.incomplete}</p>}
          <div className="output-box">
            {commands.length === 0 ? (
              <p className="empty-msg">{c.empty}</p>
            ) : commands.map((line, index) => line.type === 'comment' ? (
              <span key={index} className="cmd-comment"># {line.text}</span>
            ) : (
              <div key={index} className="cmd-line">
                <code>{line.text}</code>
                {line.type === 'cmd' && <CopyButton text={line.text} />}
              </div>
            ))}
          </div>
        </div>

        <MqttMessageExamples />

      </PageLayout>

      {helpOpen && (
        <div className="help-overlay open" role="dialog" aria-modal="true" onClick={event => { if (event.target === event.currentTarget) setHelpOpen(false) }}>
          <div className="help-dialog">
            <div className="help-dialog-head">
              <h3>{c.help}</h3>
              <button className="help-close-btn" onClick={() => setHelpOpen(false)} aria-label={t('close')}>×</button>
            </div>
            <div className="help-body">
              <HelpCmdTables groups={HELP_GROUPS} lang={lang} />
</div>
          </div>
        </div>
      )}

    </>
  )
}
