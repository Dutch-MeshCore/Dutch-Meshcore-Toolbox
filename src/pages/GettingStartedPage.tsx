import { defineCopy, pickCopy } from '../locales'
import { Link } from 'react-router-dom'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import OnThisPage, { type PageSection } from '../components/page/OnThisPage'
import type { Lang } from '../i18n'

const copy = defineCopy('gettingStarted', {
  en: {
    intro: 'DutchMeshCore (DMC) firmware is a fork of the official meshcore.io firmware, tuned for the Dutch network. This guide explains what it adds and how to switch.',
    s1h: 'What is DutchMeshCore firmware?',
    s1: 'DMC firmware takes official MeshCore and adds features the Dutch network relies on – packet filtering, MQTT observer reporting, and NL broker presets – while staying compatible with the wider MeshCore mesh.',
    s2h: 'What each build adds',
    s2official: 'the meshcore.io baseline. Companion, repeater and room-server roles.',
    s2rep: 'official plus the RF packet filter and rate limiting, to keep the mesh clean.',
    s2packetlog: 'the repeater build plus per-packet RX/TX logging to the USB serial console (MESH_PACKET_LOGGING). Lets an external tool – such as an MC-to-MQTT bridge or logger – ingest live packet data over serial, without the on-device MQTT stack.',
    s2mqtt: 'everything in the repeater build plus the MQTT observer bridge, per-broker packet filter, neighbour publishing, WebConfig, SNMP, fault alerts and pull-based OTA – run "ota check" then "ota update" to upgrade the node to the latest DMC firmware over its existing WiFi connection, no re-flash needed.',
    s2roomserver: 'a room server (store-and-forward group-chat hub) with the same MQTT observer bridge, per-broker filter and neighbour publishing as the MQTT build – for boards that host a public room.',
    s2companion: 'the DMC companion build for use with the app, over BLE or WiFi, with a receive filter that hides junk and spam in channels.',
    s2compobs: 'a companion and an MQTT observer in one, over WiFi (a pre-release).',
    s3h: 'Which build do I want?',
    s3: 'Chatting from a handheld? Stay on the companion (official) firmware. Running a relay? Use the DMC repeater build. Feeding packet data to an external MC-to-MQTT bridge or logger over serial? Use the DMC Repeater PacketLog build. Want your node to show up on the analyzers and the map on its own? Use the MQTT/observer build. Hosting a group-chat room? Use the DMC Room Server MQTT build.',
    s3comp: 'Want a handheld that hides junk and spam channel messages? Take the DMC Companion Filter firmware. The Meshcomod (EV Fork) companion, a pre-release, has the same kind of filter plus SNMP and OTA. Both are in the Flasher. Set the filter in USB Setup, or with the Filter CLI (companion target) and paste the commands into the app\'s command line. Companions with a web page can also set it there.',
    s4h: 'Flash it',
    s4: 'Open the Flasher, pick your board and the DMC firmware, and use the merged “Full flash” image for a first install on an ESP32 board so the partition table is written. An nRF52 board (RAK4631, T114, T-Echo) takes the .zip or .uf2 instead. Export your config first if you are re-flashing – flashing can wipe settings.',
    s5h: 'Configure it',
    s5: 'Use USB Setup for a repeater or room-server over serial, MQTT CLI to generate broker commands, and Filter CLI for the packet filter. The recommended NL radio settings are on the home page: a new node starts on SF8, while most of the Netherlands uses SF7 (Limburg SF8), so set this first. The room server has no packet filter.',
    s6h: 'Verify',
    s6: 'Send an advert, then check an analyzer to see your node. Use the CLI Wiki to look up ver, stats-core and the rest.',
    goFlash: 'Open the Flasher', goUsb: 'USB Setup', goMqtt: 'MQTT CLI',
    goFilter: 'Filter CLI', goWiki: 'CLI Wiki', goHome: 'Radio settings',
  },
  nl: {
    intro: 'DutchMeshCore (DMC)-firmware is een fork van de officiële meshcore.io-firmware, afgestemd op het Nederlandse netwerk. Deze gids legt uit wat het toevoegt en hoe je overstapt.',
    s1h: 'Wat is DutchMeshCore-firmware?',
    s1: 'DMC-firmware neemt de officiële MeshCore en voegt functies toe waar het Nederlandse netwerk op leunt – packetfiltering, MQTT-observer-rapportage en NL-brokerpresets – en blijft compatibel met het bredere MeshCore-mesh.',
    s2h: 'Wat elke build toevoegt',
    s2official: 'de meshcore.io-basis. Companion-, repeater- en room-server-rollen.',
    s2rep: 'officieel plus het RF-packetfilter en rate limiting, om het mesh schoon te houden.',
    s2packetlog: 'de repeater-build plus per-pakket RX/TX-logging naar de USB-seriële console (MESH_PACKET_LOGGING). Laat een externe tool – zoals een MC-naar-MQTT-bridge of logger – live pakketdata via serieel inlezen, zonder de MQTT-stack op het apparaat.',
    s2mqtt: 'alles uit de repeater-build plus de MQTT-observer-bridge, packetfilter per broker, buurpublicatie, WebConfig, SNMP, storingsmeldingen en pull-gebaseerde OTA – draai "ota check" en daarna "ota update" om de node via zijn bestaande WiFi-verbinding naar de nieuwste DMC-firmware bij te werken, zonder opnieuw te flashen.',
    s2roomserver: 'een room-server (store-and-forward groepschat-hub) met dezelfde MQTT-observer-bridge, filter per broker en buurpublicatie als de MQTT-build – voor boards die een publieke room hosten.',
    s2companion: 'de DMC-companion-build voor gebruik met de app, via BLE of WiFi, met een ontvangstfilter dat rommel en spam in kanalen verbergt.',
    s2compobs: 'een companion en een MQTT-observer in één, via WiFi (een pre-release).',
    s3h: 'Welke build wil ik?',
    s3: 'Chatten vanaf een handheld? Blijf op de companion-firmware (officieel). Draai je een relay? Gebruik de DMC-repeater-build. Wil je pakketdata via serieel naar een externe MC-naar-MQTT-bridge of logger sturen? Gebruik de DMC Repeater PacketLog-build. Wil je dat je node zelf op de analyzers en de kaart verschijnt? Gebruik de MQTT/observer-build. Host je een groepschat-room? Gebruik de DMC Room Server MQTT-build.',
    s3comp: 'Wil je een handheld die rommel en spam in kanalen verbergt? Neem de DMC Companion Filter-firmware. De Meshcomod (EV Fork)-companion, een pre-release, heeft hetzelfde soort filter plus SNMP en OTA. Beide staan in de Flasher. Stel het filter in via USB Setup, of met de Filter CLI (doel companion) en plak de opdrachten in de opdrachtregel van de app. Op companions met een webpagina kan het ook daar.',
    s4h: 'Flashen',
    s4: 'Open de Flasher, kies je board en de DMC-firmware, en gebruik het merged “Full flash”-image voor een eerste installatie op een ESP32-board zodat de partitietabel wordt geschreven. Een nRF52-board (RAK4631, T114, T-Echo) krijgt de .zip of .uf2. Exporteer eerst je config als je opnieuw flasht – flashen kan instellingen wissen.',
    s5h: 'Configureren',
    s5: 'Gebruik USB-instellingen voor een repeater of room-server via serieel, MQTT CLI om broker-commando’s te maken en Filter CLI voor het packetfilter. De aanbevolen NL-radio-instellingen staan op de startpagina: een nieuwe node begint op SF8, terwijl het grootste deel van Nederland SF7 gebruikt (Limburg SF8), dus stel dit eerst in. De room-server heeft geen packetfilter.',
    s6h: 'Controleren',
    s6: 'Stuur een advert en bekijk daarna een analyzer om je node te zien. Gebruik de CLI-wiki om ver, stats-core en de rest op te zoeken.',
    goFlash: 'Open de Flasher', goUsb: 'USB-instellingen', goMqtt: 'MQTT CLI',
    goFilter: 'Filter CLI', goWiki: 'CLI-wiki', goHome: 'Radio-instellingen',
  },
  de: {
    intro: 'DutchMeshCore (DMC)-Firmware ist ein Fork der offiziellen meshcore.io-Firmware, abgestimmt auf das niederländische Netz. Diese Anleitung erklärt, was sie hinzufügt und wie du umsteigst.',
    s1h: 'Was ist DutchMeshCore-Firmware?',
    s1: 'DMC-Firmware nimmt das offizielle MeshCore und ergänzt Funktionen, auf die sich das niederländische Netz stützt – Paketfilter, MQTT-Observer-Berichte und NL-Broker-Presets – und bleibt dabei mit dem breiteren MeshCore-Mesh kompatibel.',
    s2h: 'Was jeder Build hinzufügt',
    s2official: 'die meshcore.io-Basis. Companion-, Repeater- und Room-Server-Rollen.',
    s2rep: 'offiziell plus den RF-Paketfilter und Rate-Limiting, um das Mesh sauber zu halten.',
    s2packetlog: 'der Repeater-Build plus RX/TX-Logging pro Paket auf die serielle USB-Konsole (MESH_PACKET_LOGGING). Lässt ein externes Tool – etwa eine MC-to-MQTT-Bridge oder einen Logger – Live-Paketdaten über seriell einlesen, ohne den MQTT-Stack auf dem Gerät.',
    s2mqtt: 'alles aus dem Repeater-Build plus die MQTT-Observer-Bridge, Paketfilter pro Broker, Nachbarn-Veröffentlichung, WebConfig, SNMP, Störungsmeldungen und Pull-basiertes OTA – führe "ota check" und danach "ota update" aus, um den Knoten über seine bestehende WiFi-Verbindung auf die neueste DMC-Firmware zu aktualisieren, ohne erneut zu flashen.',
    s2roomserver: 'ein Room-Server (Store-and-Forward-Gruppenchat-Hub) mit derselben MQTT-Observer-Bridge, Filter pro Broker und Nachbarn-Veröffentlichung wie der MQTT-Build – für Boards, die einen öffentlichen Room hosten.',
    s2companion: 'der DMC-Companion-Build für die App, über BLE oder WLAN, mit einem Empfangsfilter, der Müll und Spam in Kanälen ausblendet.',
    s2compobs: 'Companion und MQTT-Observer in einem, über WLAN (ein Pre-Release).',
    s3h: 'Welchen Build will ich?',
    s3: 'Chattest du von einem Handheld? Bleib bei der Companion-Firmware (offiziell). Betreibst du ein Relais? Nimm den DMC-Repeater-Build. Willst du Paketdaten über seriell an eine externe MC-to-MQTT-Bridge oder einen Logger senden? Nimm den DMC Repeater PacketLog-Build. Willst du, dass dein Knoten von allein auf den Analyzern und der Karte erscheint? Nimm den MQTT/Observer-Build. Hostest du einen Gruppenchat-Room? Nimm den DMC Room Server MQTT-Build.',
    s3comp: 'Willst du ein Handheld, das Müll und Spam in Kanälen ausblendet? Nimm die DMC-Companion-Filter-Firmware. Der Meshcomod (EV Fork)-Companion, ein Pre-Release, hat dieselbe Art Filter plus SNMP und OTA. Beide stehen im Flasher. Stelle den Filter im USB Setup ein, oder mit der Filter CLI (Ziel Companion), und füge die Befehle in die Befehlszeile der App ein. Auf Companions mit Webseite geht es auch dort.',
    s4h: 'Flashen',
    s4: 'Öffne den Flasher, wähle dein Board und die DMC-Firmware und nutze das zusammengeführte „Voll-Flash“-Image für eine Erstinstallation auf einem ESP32-Board, damit die Partitionstabelle geschrieben wird. Ein nRF52-Board (RAK4631, T114, T-Echo) bekommt die .zip oder .uf2. Exportiere zuerst deine Konfiguration, wenn du neu flashst – Flashen kann Einstellungen löschen.',
    s5h: 'Konfigurieren',
    s5: 'Nutze USB Setup für einen Repeater oder Room-Server über seriell, MQTT CLI zum Erzeugen von Broker-Befehlen und Filter CLI für den Paketfilter. Die empfohlenen NL-Funkeinstellungen stehen auf der Startseite: Ein neuer Node beginnt mit SF8, der größte Teil der Niederlande nutzt SF7 (Limburg SF8), stelle das also zuerst ein. Der Room-Server hat keinen Paketfilter.',
    s6h: 'Überprüfen',
    s6: 'Sende ein Advert und prüfe dann einen Analyzer, um deinen Knoten zu sehen. Nutze das CLI Wiki, um ver, stats-core und den Rest nachzuschlagen.',
    goFlash: 'Flasher öffnen', goUsb: 'USB Setup', goMqtt: 'MQTT CLI',
    goFilter: 'Filter CLI', goWiki: 'CLI Wiki', goHome: 'Funkeinstellungen',
  },
} as const)

/** The sections of the page: language-independent ids, titles in the chosen language (also used by the search). */
const SECTION_KEYS = [['what', 's1h'], ['builds', 's2h'], ['choose', 's3h'], ['flash', 's4h'], ['configure', 's5h'], ['verify', 's6h']] as const

export function pageSections(lang: Lang): PageSection[] {
  const c = pickCopy(copy, lang)
  return SECTION_KEYS.map(([id, key]) => ({ id, title: c[key] }))
}

export default function GettingStartedPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  return (
    <>
      <PageLayout className="getting-started-page">
        <PageHead lead={c.intro} />
        <OnThisPage sections={pageSections(lang)} />

        <div className="panel"><SectionHeading id="what" className="panel-legend">{c.s1h}</SectionHeading><p>{c.s1}</p></div>

        <div className="panel">
          <SectionHeading id="builds" className="panel-legend">{c.s2h}</SectionHeading>
          <ul className="gs-tier-list">
            <li><strong>MeshCore</strong> – {c.s2official}</li>
            <li><strong>DMC Repeater</strong> – {c.s2rep}</li>
            <li><strong>DMC Repeater PacketLog</strong> – {c.s2packetlog}</li>
            <li><strong>DMC MQTT / Observer</strong> – {c.s2mqtt}</li>
            <li><strong>DMC Room Server MQTT</strong> – {c.s2roomserver}</li>
            <li><strong>DMC Companion Filter</strong> – {c.s2companion}</li>
            <li><strong>DMC Companion Observer</strong> – {c.s2compobs}</li>
          </ul>
          <Link className="btn btn-sm" to="/cli-wiki">{c.goWiki} →</Link>
        </div>

        <div className="panel"><SectionHeading id="choose" className="panel-legend">{c.s3h}</SectionHeading><p>{c.s3}</p><p>{c.s3comp}</p></div>

        <div className="panel">
          <SectionHeading id="flash" className="panel-legend">{c.s4h}</SectionHeading><p>{c.s4}</p>
          <Link className="btn" to="/flasher">{c.goFlash}</Link>
        </div>

        <div className="panel">
          <SectionHeading id="configure" className="panel-legend">{c.s5h}</SectionHeading><p>{c.s5}</p>
          <div className="gs-links">
            <Link className="btn btn-sm" to="/usb-config">{c.goUsb}</Link>
            <Link className="btn btn-sm" to="/mqtt-cli">{c.goMqtt}</Link>
            <Link className="btn btn-sm" to="/filter-cli">{c.goFilter}</Link>
            <Link className="btn btn-sm" to="/">{c.goHome}</Link>
          </div>
        </div>

        <div className="panel">
          <SectionHeading id="verify" className="panel-legend">{c.s6h}</SectionHeading><p>{c.s6}</p>
          <Link className="btn btn-sm" to="/cli-wiki">{c.goWiki}</Link>
        </div>
      </PageLayout>
    </>
  )
}
