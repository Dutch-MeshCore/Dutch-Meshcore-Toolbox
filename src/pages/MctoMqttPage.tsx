import { useMemo, useRef, useState } from 'react'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import Freshness from '../components/page/Freshness'
import SectionHeading from '../components/page/SectionHeading'
import CodeBlock from '../components/page/CodeBlock'
import type { PageSection } from '../lib/siteSearch'
import type { Lang } from '../i18n'
import { MCTOMQTT_BROKERS as ALL_BROKERS, brokerBadge } from '../data/mqtt'

type ConfigMode = 'toml' | 'legacy'

interface BrokerState {
  enabled: boolean
}

// Brokers that publish to DutchMeshCore – used to determine whether receiver brokers should be locked.
const DMC_SOURCE_IDS = new Set<string>(ALL_BROKERS.filter(b => b.dmc === 'source').map(b => b.id))

// Brokers that already receive a full copy of DutchMeshCore data via the subscriber feed.
// Publishing to these directly would duplicate every packet – lock them while any DMC source is active.
const DMC_RECEIVER_IDS = new Set<string>(ALL_BROKERS.filter(b => b.dmc === 'receiver').map(b => b.id))

// Brokers that may be connected to the DutchMeshCore subscriber in the future.
// Still configurable, but shown with a warning.
const DMC_PENDING_IDS = new Set<string>(ALL_BROKERS.filter(b => b.dmc === 'pending').map(b => b.id))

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
] as const

function normalizeIata(value: string) {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)
}

const SEPARATOR = [
  ``,
  ``,
  `# ${'─'.repeat(77)}`,
  `# DutchMeshCore Toolbox – gegenereerde toevoegingen / generated additions`,
  `#`,
  `# ⚠  Controleer dit gedeelte zorgvuldig voor je het toepast.`,
  `#    Kopieer dit niet blindelings over je bestaande configuratie heen.`,
  `#`,
  `# ⚠  Review this section carefully before applying it.`,
  `#    Do not blindly copy it over your existing configuration.`,
  `# ${'─'.repeat(77)}`,
  ``,
  ``,
].join('\n')

const copy = {
  nl: {
    merged: 'samengevoegd',
    sub: 'Genereer een MCtoMQTT-configuratiebestand voor de DutchMeshCore collectors.',
    modeLabel: 'Welke versie gebruik je?',
    modeToml: 'Nieuw (TOML)',
    modeLegacy: 'Oud (.env.local)',
    infoTitle: 'Wat is MCtoMQTT?',
    infoBody: 'MCtoMQTT is een brug-applicatie die MeshCore-apparaten verbindt met MQTT-brokers. Het configuratiebestand bepaalt met welke brokers verbinding wordt gemaakt en hoe authenticatie verloopt.',
    requiresPacketlog: 'Deze brug heeft repeater-firmware met pakketlogging nodig (MESH_PACKET_LOGGING=1), zoals de DutchMeshCore PacketLog-firmware, die de pakketdata via de USB-seriële console beschikbaar maakt. Zet het gemaakte bestand in /etc/mctomqtt/config.d/.',
    beta: 'Gegenereerde configuratie kan onvolledig of onjuist zijn. Controleer altijd de uitvoer voordat je deze toepast op je systeem.',
    privacyNote: 'Niets verlaat je apparaat – ook geüploade bestanden worden volledig lokaal in je browser verwerkt en nooit verstuurd.',
    importTitle: 'Bestaande configuratie importeren (optioneel)',
    importHint: '.toml of .env.local bestand – wordt alleen lokaal gelezen, verlaat je apparaat niet.',
    importBtn: 'Bestand kiezen',
    importClear: 'Verwijderen',
    importWarnTitle: 'Controleer voor gebruik',
    importWarnBody: 'De gegenereerde toevoegingen staan onderaan je originele configuratie. Controleer het gecombineerde resultaat zorgvuldig voordat je het toepast – kopieer dit niet blindelings over je bestaande bestand heen zonder het te controleren.',
    settingsTitle: 'Instellingen',
    ownerLabel: 'Publieke sleutel eigenaar (64 hex tekens)',
    ownerHint: 'De publieke sleutel van je MeshCore companion device – 64 hexadecimale tekens.',
    ownerInvalid: 'Voer precies 64 hexadecimale tekens in (0–9, a–f / A–F).',
    emailLabel: 'E-mailadres eigenaar (optioneel)',
    emailHint: 'Optioneel e-mailadres van de node-eigenaar.',
    iataLabel: 'IATA-luchthavencode',
    iataPick: 'Kies een luchthaven',
    iataOther: 'Anders',
    iataCustom: 'Aangepaste IATA-code',
    iataHint: 'Locatiecode van je node, bijv. RTM voor Rotterdam.',
    serialLabel: 'Seriële poorten (optioneel)',
    serialHint: 'Kommagescheiden lijst van seriële poorten, bijv. /dev/ttyUSB0. Leeg = de standaard /dev/ttyACM0.',
    brokersTitle: 'Brokers',
    brokerEnabled: 'Ingeschakeld',
    authPassword: 'wachtwoord (vast)',
    blockedBadge: 'Ontvangt DMC-data',
    blockedHint: 'Dit platform ontvangt al data via de DutchMeshCore subscriber. Het direct toevoegen zou dubbele pakketten veroorzaken.',
    pendingBadge: 'DMC-koppeling binnenkort',
    pendingHint: 'Dit platform wordt mogelijk binnenkort verbonden met DutchMeshCore. Controleer de Connected Brokers-pagina voor updates.',
    outputTitleToml: 'Gegenereerde configuratie (99-user.toml)',
    outputTitleLegacy: 'Gegenereerde configuratie (.env.local)',
    outputTitleMergedToml: 'Gecombineerde configuratie (99-user.toml)',
    outputTitleMergedLegacy: 'Gecombineerde configuratie (.env.local)',
    download: 'Downloaden',
  },
  en: {
    merged: 'merged',
    sub: 'Generate a MCtoMQTT configuration file for the DutchMeshCore collectors.',
    modeLabel: 'Which version are you using?',
    modeToml: 'New (TOML)',
    modeLegacy: 'Old (.env.local)',
    infoTitle: 'What is MCtoMQTT?',
    infoBody: 'MCtoMQTT is a bridge application that connects MeshCore devices to MQTT brokers. The configuration file defines which brokers to connect to and how authentication is handled.',
    requiresPacketlog: 'This bridge needs repeater firmware with packet logging (MESH_PACKET_LOGGING=1), such as the DutchMeshCore PacketLog firmware, which exposes the packet data over the USB serial console. Put the generated file in /etc/mctomqtt/config.d/.',
    beta: 'Generated configuration may be incomplete or incorrect. Always review the output before applying it to your system.',
    privacyNote: 'Nothing leaves your device – uploaded files are processed entirely in your browser and are never sent anywhere.',
    importTitle: 'Import existing config (optional)',
    importHint: '.toml or .env.local file – read locally only, never leaves your device.',
    importBtn: 'Choose file',
    importClear: 'Remove',
    importWarnTitle: 'Review before applying',
    importWarnBody: 'The generated additions are appended below your original config. Review the combined result carefully before applying it – do not blindly copy it over your existing file without checking.',
    settingsTitle: 'Settings',
    ownerLabel: 'Owner public key (64 hex chars)',
    ownerHint: 'The public key of your MeshCore companion device – 64 hexadecimal characters.',
    ownerInvalid: 'Enter exactly 64 hexadecimal characters (0–9, a–f / A–F).',
    emailLabel: 'Owner email address (optional)',
    emailHint: 'Optional e-mail address of the node owner.',
    iataLabel: 'IATA airport code',
    iataPick: 'Pick an airport',
    iataOther: 'Other',
    iataCustom: 'Custom IATA code',
    iataHint: 'Location code for your node, e.g. RTM for Rotterdam.',
    serialLabel: 'Serial ports (optional)',
    serialHint: 'Comma-separated list of serial ports, e.g. /dev/ttyUSB0. Empty = the default /dev/ttyACM0.',
    brokersTitle: 'Brokers',
    brokerEnabled: 'Enabled',
    authPassword: 'password (fixed)',
    blockedBadge: 'Receives DMC data',
    blockedHint: 'This platform already receives data via the DutchMeshCore subscriber. Adding it directly would duplicate every packet.',
    pendingBadge: 'DMC connection pending',
    pendingHint: 'This platform may be connected to DutchMeshCore soon. Check the Connected Brokers page for updates.',
    outputTitleToml: 'Generated configuration (99-user.toml)',
    outputTitleLegacy: 'Generated configuration (.env.local)',
    outputTitleMergedToml: 'Combined configuration (99-user.toml)',
    outputTitleMergedLegacy: 'Combined configuration (.env.local)',
    download: 'Download',
  },
  de: {
    merged: 'zusammengeführt',
    sub: 'Erzeuge eine MCtoMQTT-Konfigurationsdatei für die DutchMeshCore-Collectors.',
    modeLabel: 'Welche Version verwendest du?',
    modeToml: 'Neu (TOML)',
    modeLegacy: 'Alt (.env.local)',
    infoTitle: 'Was ist MCtoMQTT?',
    infoBody: 'MCtoMQTT ist eine Bridge-Anwendung, die MeshCore-Geräte mit MQTT-Brokern verbindet. Die Konfigurationsdatei legt fest, mit welchen Brokern eine Verbindung hergestellt wird und wie die Authentifizierung erfolgt.',
    requiresPacketlog: 'Diese Bridge braucht Repeater-Firmware mit Paket-Logging (MESH_PACKET_LOGGING=1), etwa die DutchMeshCore-PacketLog-Firmware, die die Paketdaten über die USB-serielle Konsole bereitstellt. Lege die erzeugte Datei in /etc/mctomqtt/config.d/ ab.',
    beta: 'Die erzeugte Konfiguration kann unvollständig oder fehlerhaft sein. Überprüfe die Ausgabe immer, bevor du sie auf deinem System anwendest.',
    privacyNote: 'Nichts verlässt dein Gerät – auch hochgeladene Dateien werden vollständig lokal in deinem Browser verarbeitet und niemals versendet.',
    importTitle: 'Bestehende Konfiguration importieren (optional)',
    importHint: '.toml- oder .env.local-Datei – wird nur lokal gelesen und verlässt dein Gerät nicht.',
    importBtn: 'Datei wählen',
    importClear: 'Entfernen',
    importWarnTitle: 'Vor dem Anwenden prüfen',
    importWarnBody: 'Die erzeugten Ergänzungen werden unter deiner ursprünglichen Konfiguration angehängt. Überprüfe das kombinierte Ergebnis sorgfältig, bevor du es anwendest – kopiere es nicht blindlings über deine bestehende Datei, ohne es zu prüfen.',
    settingsTitle: 'Einstellungen',
    ownerLabel: 'Öffentlicher Schlüssel des Eigentümers (64 Hex-Zeichen)',
    ownerHint: 'Der öffentliche Schlüssel deines MeshCore-Companion-Geräts – 64 hexadezimale Zeichen.',
    ownerInvalid: 'Gib genau 64 hexadezimale Zeichen ein (0–9, a–f / A–F).',
    emailLabel: 'E-Mail-Adresse des Eigentümers (optional)',
    emailHint: 'Optionale E-Mail-Adresse des Knoten-Eigentümers.',
    iataLabel: 'IATA-Flughafencode',
    iataPick: 'Flughafen wählen',
    iataOther: 'Andere',
    iataCustom: 'Eigener IATA-Code',
    iataHint: 'Standortcode für deinen Knoten, z. B. RTM für Rotterdam.',
    serialLabel: 'Serielle Ports (optional)',
    serialHint: 'Kommagetrennte Liste serieller Ports, z. B. /dev/ttyUSB0. Leer = der Standard /dev/ttyACM0.',
    brokersTitle: 'Broker',
    brokerEnabled: 'Aktiviert',
    authPassword: 'Passwort (fest)',
    blockedBadge: 'Empfängt DMC-Daten',
    blockedHint: 'Diese Plattform empfängt bereits Daten über den DutchMeshCore-Subscriber. Ein direktes Hinzufügen würde jedes Paket duplizieren.',
    pendingBadge: 'DMC-Verbindung ausstehend',
    pendingHint: 'Diese Plattform wird möglicherweise bald mit DutchMeshCore verbunden. Überprüfe die Connected-Brokers-Seite auf Updates.',
    outputTitleToml: 'Erzeugte Konfiguration (99-user.toml)',
    outputTitleLegacy: 'Erzeugte Konfiguration (.env.local)',
    outputTitleMergedToml: 'Kombinierte Konfiguration (99-user.toml)',
    outputTitleMergedLegacy: 'Kombinierte Konfiguration (.env.local)',
    download: 'Herunterladen',
  },
}

function isValidHex64(val: string) {
  return /^[0-9a-fA-F]{64}$/.test(val)
}

function toTomlArray(csv: string): string {
  const ports = csv.split(',').map(s => s.trim()).filter(Boolean)
  if (ports.length === 0) return '[]'
  return '[' + ports.map(p => `"${p}"`).join(', ') + ']'
}

function buildToml(owner: string, email: string, iata: string, serialPorts: string, states: BrokerState[]) {
  const header = [
    `[general]`,
    `iata = "${iata}"`,
    ``,
    // No [serial] block when empty: `ports = []` would make the bridge try no port at all.
    ...(toTomlArray(serialPorts) === '[]' ? [] : [`[serial]`, `ports = ${toTomlArray(serialPorts)}`]),
  ].join('\n')

  const blocks: string[] = []
  ALL_BROKERS.forEach((broker, i) => {
    if (!states[i].enabled) return

    const authLines =
      broker.auth === 'token'
        ? [
            `method = "token"`,
            `audience = "${broker.audience}"`,
            `# owner: public key of the owner's MeshCore companion device (64 hex chars)`,
            `owner = "${owner}"`,
            `# email: e-mail of the node owner (optional)`,
            `email = "${email}"`,
          ]
        : broker.auth === 'password'
        ? [
            `method = "password"`,
            `username = "${broker.username}"`,
            `password = "${broker.password}"`,
          ]
        : [`method = "none"`]

    blocks.push(
      [
        `[[broker]]`,
        `name = "${broker.id}"`,
        `enabled = true`,
        `server = "${broker.server}"`,
        `port = ${broker.port}`,
        `transport = "${broker.transport}"`,
        `keepalive = 60`,
        `qos = 0`,
        `retain = ${broker.retain}`,
        ``,
        `[broker.tls]`,
        `enabled = true`,
        `verify = true`,
        ``,
        `[broker.auth]`,
        ...authLines,
      ].join('\n'),
    )
  })
  return header + '\n\n\n' + blocks.join('\n\n\n')
}

function buildLegacy(
  owner: string,
  email: string,
  iata: string,
  serialPorts: string,
  states: BrokerState[],
) {
  const lines: string[] = [
    `# MeshCore to MQTT Configuration`,
    `# This file contains your local overrides to the defaults in .env`,
    ``,
    `# Update source (configured by installer)`,
    `MCTOMQTT_UPDATE_REPO=Cisien/meshcoretomqtt`,
    `MCTOMQTT_UPDATE_BRANCH=main`,
    ``,
    `# Serial Configuration`,
    `MCTOMQTT_SERIAL_PORTS=${serialPorts || '/dev/ttyACM0'}`,
    ``,
    `# Location Code`,
    `MCTOMQTT_IATA=${iata}`,
  ]

  let num = 0
  ALL_BROKERS.forEach((broker, i) => {
    if (!states[i].enabled) return
    num++
    lines.push(``)
    lines.push(`# MQTT Broker ${num} - ${broker.label}`)
    lines.push(`MCTOMQTT_MQTT${num}_ENABLED=true`)
    lines.push(`MCTOMQTT_MQTT${num}_SERVER=${broker.server}`)
    lines.push(`MCTOMQTT_MQTT${num}_PORT=${broker.port}`)
    lines.push(`MCTOMQTT_MQTT${num}_TRANSPORT=${broker.transport}`)
    lines.push(`MCTOMQTT_MQTT${num}_USE_TLS=true`)

    if (broker.auth === 'token') {
      lines.push(`MCTOMQTT_MQTT${num}_USE_AUTH_TOKEN=true`)
      lines.push(`MCTOMQTT_MQTT${num}_TOKEN_AUDIENCE=${broker.audience}`)
      lines.push(`MCTOMQTT_MQTT${num}_TOKEN_OWNER=${owner}`)
      lines.push(`MCTOMQTT_MQTT${num}_TOKEN_EMAIL=${email}`)
    } else if (broker.auth === 'password') {
      lines.push(`MCTOMQTT_MQTT${num}_USE_AUTH_TOKEN=false`)
      lines.push(`MCTOMQTT_MQTT${num}_USERNAME=${broker.username}`)
      lines.push(`MCTOMQTT_MQTT${num}_PASSWORD=${broker.password}`)
    } else {
      lines.push(`MCTOMQTT_MQTT${num}_USE_AUTH_TOKEN=false`)
    }
  })

  return lines.join('\n')
}

/** The sections of the page: language-independent ids, titles in the chosen language (also used by the search). */
const SECTION_KEYS = [['import', 'importTitle'], ['settings', 'settingsTitle'], ['brokers', 'brokersTitle'], ['output', 'outputTitleToml']] as const

export function pageSections(lang: Lang): PageSection[] {
  const c = copy[lang]
  return SECTION_KEYS.map(([id, key]) => ({ id, title: c[key] }))
}

export default function MctoMqttPage() {
  const { lang } = useLang()
  const c = copy[lang]
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [mode, setMode] = useState<ConfigMode>('toml')
  const [owner, setOwner] = useState('')
  const [email, setEmail] = useState('')
  const [iataSelect, setIataSelect] = useState('')
  const [iataCustom, setIataCustom] = useState('')
  const [serialPorts, setSerialPorts] = useState('')

  const iata = iataSelect === 'other' ? normalizeIata(iataCustom) : iataSelect
  const [brokerStates, setBrokerStates] = useState<BrokerState[]>(
    ALL_BROKERS.map(b => ({ enabled: DMC_SOURCE_IDS.has(b.id) })),
  )
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null)
  const [uploadedContent, setUploadedContent] = useState<string | null>(null)

  const ownerError = owner !== '' && !isValidHex64(owner)

  const dmcActive = ALL_BROKERS.some((b, i) => DMC_SOURCE_IDS.has(b.id) && brokerStates[i].enabled)

  // Receivers are forced to disabled while any DMC source broker is active.
  const effectiveBrokerStates = ALL_BROKERS.map((b, i) => ({
    enabled: DMC_RECEIVER_IDS.has(b.id) && dmcActive ? false : brokerStates[i].enabled,
  }))

  const output = useMemo(() => {
    const effective = ALL_BROKERS.map((b, i) => ({
      enabled: DMC_RECEIVER_IDS.has(b.id) && ALL_BROKERS.some((sb, si) => DMC_SOURCE_IDS.has(sb.id) && brokerStates[si].enabled) ? false : brokerStates[i].enabled,
    }))
    const generated =
      mode === 'toml'
        ? buildToml(owner, email, iata, serialPorts, effective)
        : buildLegacy(owner, email, iata, serialPorts, effective)

    if (!uploadedContent) return generated
    return uploadedContent.trimEnd() + SEPARATOR + generated
  }, [mode, owner, email, iata, serialPorts, brokerStates, uploadedContent])

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      setUploadedContent(ev.target?.result as string)
      setUploadedFileName(file.name)
    }
    reader.readAsText(file)
    // Reset input so the same file can be re-selected after clearing
    e.target.value = ''
  }

  function clearUpload() {
    setUploadedContent(null)
    setUploadedFileName(null)
  }

  function downloadConfig() {
    const filename = mode === 'toml' ? '99-user.toml' : '.env.local'
    const blob = new Blob([output], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    a.click()
    URL.revokeObjectURL(url)
  }

  function toggleBroker(i: number) {
    setBrokerStates(prev =>
      prev.map((b, idx) => (idx === i ? { ...b, enabled: !b.enabled } : b)),
    )
  }

  const isMerged = !!uploadedContent
  const outputTitle = isMerged
    ? (mode === 'toml' ? c.outputTitleMergedToml : c.outputTitleMergedLegacy)
    : (mode === 'toml' ? c.outputTitleToml : c.outputTitleLegacy)

  return (
    <>
      <PageLayout className="mcmqtt-page">
        <PageHead lead={c.sub} />

        <p className="note warn">{c.requiresPacketlog}</p>

        <div className="mcmqtt-version-select">
          <span className="mcmqtt-version-label">{c.modeLabel}</span>
          <div className="mcmqtt-mode-toggle">
            <button
              className={`mcmqtt-mode-btn${mode === 'toml' ? ' active' : ''}`}
              onClick={() => { setMode('toml'); clearUpload() }}
            >
              {c.modeToml}
            </button>
            <button
              className={`mcmqtt-mode-btn${mode === 'legacy' ? ' active' : ''}`}
              onClick={() => { setMode('legacy'); clearUpload() }}
            >
              {c.modeLegacy}
            </button>
          </div>
        </div>

        <div className="beta-banner">
          <span className="beta-banner-icon">⚠</span>
          <span className="beta-banner-text"><strong>Beta – </strong>{c.beta}</span>
        </div>

        <details className="info-panel" open>
          <summary>
            <span>{c.infoTitle}</span>
            <span className="arrow">▼</span>
          </summary>
          <div className="info-panel-body">
            <div className="note">
              <p>{c.infoBody}</p>
              <p className="mcmqtt-privacy-note">{c.privacyNote}</p>
            </div>
          </div>
        </details>

        {/* Import existing config */}
        <div className="global-card mcmqtt-import-card">
          <SectionHeading id="import" level={3} className="section-label">{c.importTitle}</SectionHeading>

          <input
            ref={fileInputRef}
            type="file"
            accept={mode === 'toml' ? '.toml' : '.env,.env.local,.txt,text/plain'} className="d-none"
            onChange={handleFileUpload}
          />

          {!uploadedFileName ? (
            <button
              className="mcmqtt-upload-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <span className="mcmqtt-upload-icon">📂</span>
              {c.importBtn}
              <span className="field-hint d-block mt-4px">
                {c.importHint}
              </span>
            </button>
          ) : (
            <div className="mcmqtt-uploaded-row">
              <span className="mcmqtt-upload-icon">📄</span>
              <span className="mcmqtt-filename">{uploadedFileName}</span>
              <button className="btn btn-sm" onClick={clearUpload}>{c.importClear}</button>
            </div>
          )}

          {isMerged && (
            <div className="mcmqtt-import-warn">
              <strong>⚠ {c.importWarnTitle}</strong>
              <p>{c.importWarnBody}</p>
            </div>
          )}
        </div>

        {/* Settings */}
        <div className="global-card">
          <SectionHeading id="settings" level={3} className="section-label">{c.settingsTitle}</SectionHeading>

          <div className="field-group">
            <label htmlFor="mcmqtt-owner">{c.ownerLabel}</label>
            <input
              id="mcmqtt-owner"
              className={ownerError ? 'input-error' : ''}
              value={owner}
              onChange={e => setOwner(e.target.value.trim())}
              placeholder="0000000000000000000000000000000000000000000000000000000000000000"
              maxLength={64}
              spellCheck={false}
              autoComplete="off"
            />
            {ownerError
              ? <span className="field-error">{c.ownerInvalid}</span>
              : <span className="field-hint">{c.ownerHint}</span>
            }
          </div>

          <div className="field-group">
            <label htmlFor="mcmqtt-email">{c.emailLabel}</label>
            <input
              id="mcmqtt-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value.trim())}
              placeholder="user@example.com"
            />
            <span className="field-hint">{c.emailHint}</span>
          </div>

          <div className="field-group">
            <label htmlFor="mcmqtt-iata">{c.iataLabel}</label>
            <select
              id="mcmqtt-iata"
              value={iataSelect}
              onChange={e => setIataSelect(e.target.value)}
            >
              <option value="">{c.iataPick}</option>
              {AIRPORTS.map(([code, name]) => (
                <option key={code} value={code}>{code} – {name}</option>
              ))}
              <option value="other">{c.iataOther}</option>
            </select>
            <span className="field-hint">{c.iataHint}</span>
          </div>
          {iataSelect === 'other' && (
            <div className="field-group">
              <label htmlFor="mcmqtt-iata-custom">{c.iataCustom}</label>
              <input
                id="mcmqtt-iata-custom"
                className="iata-input"
                value={iataCustom}
                onChange={e => setIataCustom(normalizeIata(e.target.value))}
                placeholder="AMS"
              />
            </div>
          )}

          <div className="field-group">
            <label htmlFor="mcmqtt-serial">{c.serialLabel}</label>
            <input
              id="mcmqtt-serial"
              value={serialPorts}
              onChange={e => setSerialPorts(e.target.value.trim())}
              placeholder="/dev/serial/by-id/usb-Heltec_…"
              spellCheck={false}
              autoComplete="off"
            />
            <span className="field-hint">{c.serialHint}</span>
          </div>
        </div>

        {/* Broker toggles */}
        <div className="slots-section">
          <SectionHeading id="brokers" level={3} className="section-label">{c.brokersTitle}</SectionHeading>
          <div className="slots-grid mcmqtt-brokers">
            {ALL_BROKERS.map((broker, i) => {
              const isBlocked = DMC_RECEIVER_IDS.has(broker.id) && dmcActive
              const isPending = DMC_PENDING_IDS.has(broker.id)
              const effectiveEnabled = effectiveBrokerStates[i].enabled
              return (
                <div
                  key={broker.id}
                  className={`slot-card mcmqtt-broker-card${isBlocked ? ' slot-blocked' : !effectiveEnabled ? ' slot-disabled' : ''}`}
                >
                  <div className="slot-header">
                    <span className="slot-name">
                      {broker.id}
                      {broker.auth === 'password' && (
                        <span className="mcmqtt-badge mcmqtt-badge-fixed">
                          {c.authPassword}
                        </span>
                      )}
                    </span>
                    {isBlocked ? (
                      <span className="mcmqtt-badge mcmqtt-badge-blocked" title={c.blockedHint}>
                        🔒 {c.blockedBadge}
                      </span>
                    ) : (
                      <label className="mcmqtt-toggle">
                        <input
                          type="checkbox"
                          checked={effectiveEnabled}
                          onChange={() => toggleBroker(i)}
                        />
                        <span>{c.brokerEnabled}</span>
                      </label>
                    )}
                  </div>
                  <div className="slot-meta">
                    <span className="mcmqtt-server">{broker.server}</span>
                    <span className="mcmqtt-badge">{brokerBadge(broker)}</span>
                    {isPending && (
                      <span className="mcmqtt-badge mcmqtt-badge-pending" title={c.pendingHint}>
                        ⏳ {c.pendingBadge}
                      </span>
                    )}
                  </div>
                  {isBlocked && (
                    <p className="mcmqtt-blocked-note">{c.blockedHint}</p>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <Freshness facts={ALL_BROKERS} />

        {/* Output */}
        <div className="output-section">
          <div className="output-header">
            <SectionHeading id="output" level={3}>
              {outputTitle}
              {isMerged && <span className="mcmqtt-merged-pill">{c.merged}</span>}
            </SectionHeading>
            <div className="output-actions">
              <button className="btn btn-sm" onClick={downloadConfig}>
                {c.download}
              </button>
            </div>
          </div>
          <CodeBlock className="output-box toml-output" code={output} />
        </div>

      </PageLayout>
    </>
  )
}
