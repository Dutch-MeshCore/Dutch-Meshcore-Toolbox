import { Link } from 'react-router-dom'
import { defineCopy, pickCopy } from '../locales'
import type { Lang } from '../i18n'
import type { PageSection } from '../lib/siteSearch'
import { useLang } from '../hooks/useLang'
import Bullets from '../components/page/Bullets'
import FirmwareDemo from '../components/page/FirmwareDemo'
import OnThisPage from '../components/page/OnThisPage'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'

const MANUAL = 'https://github.com/Dutch-MeshCore/MeshCore/blob/dmc-observer-dev/dmc-docs/web-panel'

const copy = defineCopy('observerSettings', {
  en: {
    lead: 'The MQTT observer has its own settings page. Try it here with a made-up node, then open it on your own.',
    manual: 'Manual',
    what_h: 'What it is',
    what: 'A page that runs on the node itself. You open it in a browser in the same network and change the name, radio, MQTT servers and Wi-Fi, without a USB cable. It also shows live numbers, the neighbours on a map, and a command line. The page is in English.',
    what_note: 'The demo is the page of the dev version. The stable version v1.19.0.1 has an older page, without the Neighbours tab.',
    try_h: 'Try it here',
    try: 'This is the page of the firmware, with a made-up node behind it. It runs in your browser: nothing is sent, and the node and its neighbours are invented.',
    try_lan: 'Node on your network', try_setup: 'New node: first setup', try_full: 'Open in its own tab',
    try_l: [
      'Node on your network: log in with any password. Change the name or an MQTT server and save. Each field shows whether the node accepted it.',
      'Tap a dot on the map under Neighbours, or look at the numbers under Stats.',
      'Open CLI and type "get mqtt.status". Tab completes a command.',
      'New node: choose a network, your radio settings and an admin password, and save. A moment later the demo opens the page again, as you would see it on your own network.',
    ],
    try_real: 'Press a button again to start over. A real node answers slower, and has the settings of your own board.',
    open_h: 'Open it on your own node',
    open: [
      'A new node without Wi-Fi opens a hotspot by itself: MeshCore-Setup-XXXX. Join it and the setup opens. If it does not, go to http://192.168.4.1. The hotspot closes after 10 minutes without a visitor.',
      'Is the node on your Wi-Fi already? Send "start webconfig" over USB or with remote admin. "get wifi.status" shows the IP address. Open http:// and that address, and log in with the admin password.',
      'Send "stop webconfig" when you are done. That leaves more memory for MQTT.',
    ],
    good_h: 'Good to know',
    good: [
      'MQTT settings work at once, radio settings after a restart. After a change of Wi-Fi the node restarts, and may get another IP address.',
      'The page does not show passwords and tokens that are set, only that there is one.',
      'The connection is not encrypted, and the setup hotspot has no password. Use the page only in a network that you trust, and do not open it to the internet.',
      'After five wrong passwords you have to wait 30 seconds. After 20 minutes without use you have to log in again.',
    ],
    more_h: 'Other ways',
    more: 'You can also change these settings over USB, or let the toolbox write the MQTT commands for you.',
    usb: 'Set up over USB', mqtt: 'MQTT commands', flasher: 'Flasher',
  },
  nl: {
    lead: 'De MQTT-observer heeft een eigen instellingenpagina. Probeer hem hier met een verzonnen node, en open hem daarna op je eigen node.',
    manual: 'Handleiding',
    what_h: 'Wat het is',
    what: 'Een pagina die op de node zelf draait. Je opent hem in een browser in hetzelfde netwerk en wijzigt de naam, radio, MQTT-servers en wifi, zonder USB-kabel. Je ziet er ook actuele cijfers, de buren op een kaart en een opdrachtregel. De pagina is in het Engels.',
    what_note: 'De demo is de pagina van de dev-versie. De stabiele versie v1.19.0.1 heeft een oudere pagina, zonder het tabblad Neighbours.',
    try_h: 'Probeer het hier',
    try: 'Dit is de pagina van de firmware, met een verzonnen node erachter. Hij draait in je browser: er wordt niets verstuurd, en de node en zijn buren zijn bedacht.',
    try_lan: 'Node in je netwerk', try_setup: 'Nieuwe node: eerste keer instellen', try_full: 'Openen in een eigen tabblad',
    try_l: [
      'Node in je netwerk: log in met een willekeurig wachtwoord. Wijzig de naam of een MQTT-server en sla op. Bij elk veld zie je of de node het heeft aangenomen.',
      'Tik op een stip op de kaart bij Neighbours, of bekijk de cijfers bij Stats.',
      'Open CLI en typ "get mqtt.status". Met Tab vul je een opdracht aan.',
      'Nieuwe node: kies een netwerk, je radio-instellingen en een beheerderswachtwoord, en sla op. Even later opent de demo de pagina opnieuw, zoals je hem in je eigen netwerk zou zien.',
    ],
    try_real: 'Druk nog eens op een knop om opnieuw te beginnen. Een echte node antwoordt trager, en heeft de instellingen van je eigen bord.',
    open_h: 'Openen op je eigen node',
    open: [
      'Een nieuwe node zonder wifi opent zelf een hotspot: MeshCore-Setup-XXXX. Maak verbinding, en de eerste instellingen openen vanzelf. Gebeurt dat niet, ga dan naar http://192.168.4.1. De hotspot sluit na 10 minuten zonder bezoeker.',
      'Zit de node al op je wifi? Stuur "start webconfig" via USB of met beheer op afstand. "get wifi.status" toont het IP-adres. Open http:// met dat adres, en log in met het beheerderswachtwoord.',
      'Stuur "stop webconfig" als je klaar bent. Dan blijft er meer geheugen over voor MQTT.',
    ],
    good_h: 'Goed om te weten',
    good: [
      'MQTT-instellingen werken meteen, radio-instellingen na een herstart. Na een wijziging van de wifi herstart de node, en kan hij een ander IP-adres krijgen.',
      'De pagina toont ingestelde wachtwoorden en tokens niet, alleen dat er een is.',
      'De verbinding is niet versleuteld, en de hotspot voor de eerste keer heeft geen wachtwoord. Gebruik de pagina alleen in een netwerk dat je vertrouwt, en maak hem niet bereikbaar vanaf internet.',
      'Na vijf verkeerde wachtwoorden moet je 30 seconden wachten. Na 20 minuten zonder gebruik log je opnieuw in.',
    ],
    more_h: 'Andere manieren',
    more: 'Je kunt deze instellingen ook via USB wijzigen, of de toolbox de MQTT-opdrachten laten maken.',
    usb: 'Instellen via USB', mqtt: 'MQTT-opdrachten', flasher: 'Flasher',
  },
  de: {
    lead: 'Der MQTT-Observer hat eine eigene Einstellungsseite. Probiere sie hier mit einem erfundenen Node aus, und öffne sie dann auf deinem eigenen.',
    manual: 'Handbuch',
    what_h: 'Was es ist',
    what: 'Eine Seite, die auf dem Node selbst läuft. Du öffnest sie in einem Browser im selben Netz und änderst Name, Funk, MQTT-Server und WLAN, ohne USB-Kabel. Sie zeigt auch aktuelle Zahlen, die Nachbarn auf einer Karte und eine Befehlszeile. Die Seite ist auf Englisch.',
    what_note: 'Die Demo ist die Seite der Dev-Version. Die stabile Version v1.19.0.1 hat eine ältere Seite, ohne den Tab Neighbours.',
    try_h: 'Hier ausprobieren',
    try: 'Das ist die Seite der Firmware, mit einem erfundenen Node dahinter. Sie läuft in deinem Browser: Es wird nichts gesendet, und der Node und seine Nachbarn sind ausgedacht.',
    try_lan: 'Node in deinem Netz', try_setup: 'Neuer Node: erste Einrichtung', try_full: 'In eigenem Tab öffnen',
    try_l: [
      'Node in deinem Netz: Melde dich mit einem beliebigen Passwort an. Ändere den Namen oder einen MQTT-Server und speichere. Bei jedem Feld siehst du, ob der Node es angenommen hat.',
      'Tippe unter Neighbours auf einen Punkt auf der Karte, oder sieh dir die Zahlen unter Stats an.',
      'Öffne CLI und tippe "get mqtt.status". Mit Tab ergänzt du einen Befehl.',
      'Neuer Node: Wähle ein Netz, deine Funkeinstellungen und ein Admin-Passwort, und speichere. Kurz darauf öffnet die Demo die Seite erneut, so wie du sie in deinem eigenen Netz sehen würdest.',
    ],
    try_real: 'Drücke noch einmal auf einen Knopf, um neu zu beginnen. Ein echter Node antwortet langsamer und hat die Einstellungen deines eigenen Boards.',
    open_h: 'Auf deinem eigenen Node öffnen',
    open: [
      'Ein neuer Node ohne WLAN öffnet selbst einen Hotspot: MeshCore-Setup-XXXX. Verbinde dich, und die Einrichtung öffnet sich. Falls nicht, gehe zu http://192.168.4.1. Der Hotspot schließt nach 10 Minuten ohne Besucher.',
      'Ist der Node schon in deinem WLAN? Sende "start webconfig" über USB oder per Fernverwaltung. "get wifi.status" zeigt die IP-Adresse. Öffne http:// mit dieser Adresse, und melde dich mit dem Admin-Passwort an.',
      'Sende "stop webconfig", wenn du fertig bist. Dann bleibt mehr Speicher für MQTT.',
    ],
    good_h: 'Gut zu wissen',
    good: [
      'MQTT-Einstellungen gelten sofort, Funkeinstellungen nach einem Neustart. Nach einer Änderung des WLANs startet der Node neu und kann eine andere IP-Adresse bekommen.',
      'Die Seite zeigt gesetzte Passwörter und Tokens nicht, nur dass es eines gibt.',
      'Die Verbindung ist nicht verschlüsselt, und der Hotspot für die Einrichtung hat kein Passwort. Nutze die Seite nur in einem Netz, dem du vertraust, und mache sie nicht aus dem Internet erreichbar.',
      'Nach fünf falschen Passwörtern musst du 30 Sekunden warten. Nach 20 Minuten ohne Nutzung meldest du dich neu an.',
    ],
    more_h: 'Andere Wege',
    more: 'Du kannst diese Einstellungen auch über USB ändern, oder die Toolbox die MQTT-Befehle schreiben lassen.',
    usb: 'Über USB einrichten', mqtt: 'MQTT-Befehle', flasher: 'Flasher',
  },
} as const)

/** The sections of the page: language-independent ids, titles in the chosen language (also used by the search). */
const SECTION_KEYS = [
  ['what', 'what_h'], ['try', 'try_h'], ['open', 'open_h'], ['good', 'good_h'], ['more', 'more_h'],
] as const

export function pageSections(lang: Lang): PageSection[] {
  const c = pickCopy(copy, lang)
  return SECTION_KEYS.map(([id, key]) => ({ id, title: c[key] }))
}

export default function ObserverSettingsPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const manual = `${MANUAL}${lang === 'nl' ? '' : lang === 'de' ? '.de' : '.en'}.md`
  const body = {
    what: <><p>{c.what}</p><div className="note privacy-box"><span>ℹ</span><p>{c.what_note}</p></div></>,
    try: <>
      <p>{c.try}</p>
      <Bullets items={c.try_l} />
      <FirmwareDemo
        folder="observer-demo" title={c.try_h} openFull={c.try_full}
        starts={[{ label: c.try_lan, query: '' }, { label: c.try_setup, query: '?setup' }]}
      />
      <p className="mt-5">{c.try_real}</p>
    </>,
    open: <Bullets items={c.open} />,
    good: <Bullets items={c.good} />,
    more: <>
      <p>{c.more}</p>
      <div className="gs-links">
        <Link className="btn btn-sm" to="/usb-config">{c.usb} →</Link>
        <Link className="btn btn-sm" to="/mqtt-cli">{c.mqtt} →</Link>
        <Link className="btn btn-sm" to="/flasher">{c.flasher} →</Link>
      </div>
    </>,
  }
  return (
    <PageLayout>
      <PageHead lead={c.lead} actions={<a className="btn btn-sm" href={manual} target="_blank" rel="noopener noreferrer">{c.manual}</a>} />
      <OnThisPage sections={pageSections(lang)} />
      {SECTION_KEYS.map(([id, key]) => (
        <div key={id} className="panel">
          <SectionHeading id={id} className="panel-legend">{c[key]}</SectionHeading>
          {body[id]}
        </div>
      ))}
    </PageLayout>
  )
}
