import { Link } from 'react-router-dom'
import { defineCopy, pickCopy } from '../locales'
import type { Lang } from '../i18n'
import type { PageSection } from '../lib/siteSearch'
import { useLang } from '../hooks/useLang'
import Bullets from '../components/page/Bullets'
import CodeBlock from '../components/page/CodeBlock'
import OnThisPage from '../components/page/OnThisPage'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'

const RELEASES = 'https://github.com/Dutch-MeshCore/MeshCore/releases/tag'
const RELEASE = `${RELEASES}/test-rx8a3`
const ISSUE = 'https://github.com/meshcore-dev/MeshCore/issues/4172'

/** Weak packets received with a strong signal next to the channel, in percent, as reported in issue 4172. */
const MEASURED: [board: string, by: string, old: number, fixed: number][] = [
  ['Heltec V4.2', 'HansvanMeer', 13, 78],
  ['RAK3401 1W', 'liquidraver', 53, 79],
  ['Ikoka Nano 30 dBm', 'liquidraver', 23, 91],
  ['RAK4631', 'liquidraver', 64, 82],
  ['XIAO ESP32-S3 + SX1262', 'liquidraver', 28, 74],
]

type Role = 'repeater' | 'observer' | 'companion'
const board = (name: string, file: string, roles: string) =>
  ({ name, file, roles: [...roles].map(r => ({ r: 'repeater', o: 'observer', c: 'companion' })[r] as Role) })

/** The boards of the test release. `file`: how its file names start. r: repeater, o: observer, c: companion with a web page. */
export const BOARDS = [
  board('Ebyte EoRa-S3', 'Ebyte_EoRa-S3', 'ro'),
  board('EtherMesh 1W', 'EtherMesh_1W', 'o'),
  board('EtherMesh 1W r3', 'EtherMesh_1W_r3', 'o'),
  board('GAT562 30S Mesh Kit', 'GAT562_30S_Mesh_Kit', 'r'),
  board('Generic E22 (SX1262)', 'Generic_E22_sx1262', 'r'),
  board('Heltec CT62', 'Heltec_ct62', 'r'),
  board('Heltec E213', 'Heltec_E213', 'r'),
  board('Heltec E290', 'Heltec_E290', 'ro'),
  board('Heltec Mesh Solar', 'Heltec_mesh_solar', 'r'),
  board('Heltec RC32', 'heltec_rc32', 'r'),
  board('Heltec RC32 (no display)', 'heltec_rc32_without_display', 'r'),
  board('Heltec T096', 'Heltec_t096', 'r'),
  board('Heltec T114', 'Heltec_t114', 'r'),
  board('Heltec T114 (no display)', 'Heltec_t114_without_display', 'r'),
  board('Heltec T190', 'Heltec_T190', 'o'),
  board('Heltec Tower V2', 'Heltec_tower_v2', 'r'),
  board('Heltec V3', 'Heltec_v3', 'roc'),
  board('Heltec V4', 'heltec_v4', 'roc'),
  board('Heltec V4 Expansion Kit', 'heltec_v4_expansionkit', 'ro'),
  board('Heltec V4 R8', 'heltec_v4_r8', 'roc'),
  board('Heltec V4 R8 TFT', 'heltec_v4_r8_tft', 'r'),
  board('Heltec V4 R8 TFT (portrait)', 'heltec_v4_r8_tft_portrait', 'o'),
  board('Heltec V4 TFT', 'heltec_v4_tft', 'rc'),
  board('Heltec Wireless Paper', 'Heltec_Wireless_Paper', 'ro'),
  board('Heltec Wireless Stick Lite V3', 'Heltec_WSL3', 'roc'),
  board('Heltec Wireless Tracker', 'Heltec_Wireless_Tracker', 'roc'),
  board('Heltec Wireless Tracker V1.1', 'heltec_tracker_v1_1', 'o'),
  board('Heltec Wireless Tracker V2', 'heltec_tracker_v2', 'roc'),
  board('Ikoka Nano nRF 30 dBm', 'ikoka_nano_nrf_30dbm', 'r'),
  board('LilyGo T-Beam (SX1262)', 'Tbeam_SX1262', 'ro'),
  board('LilyGo T-Beam 1W', 'LilyGo_TBeam_1W', 'roc'),
  board('LilyGo T-Beam Supreme (SX1262)', 'T_Beam_S3_Supreme_SX1262', 'oc'),
  board('LilyGo T-Deck', 'LilyGo_TDeck', 'rc'),
  board('LilyGo T-Echo', 'LilyGo_T-Echo', 'r'),
  board('LilyGo T3S3 (SX1262)', 'LilyGo_T3S3_sx1262', 'ro'),
  board('M5Stack Unit C6L', 'M5Stack_Unit_C6L', 'r'),
  board('Meshadventurer (SX1262)', 'Meshadventurer_sx1262', 'r'),
  board('Nano G2 Ultra', 'Nano_G2_Ultra', 'r'),
  board('ProMicro', 'ProMicro', 'r'),
  board('RAK WisMesh Tag', 'RAK_WisMesh_Tag', 'r'),
  board('RAK3112', 'RAK_3112', 'roc'),
  board('RAK3401', 'RAK_3401', 'r'),
  board('RAK4631', 'RAK_4631', 'r'),
  board('Raspberry Pi Pico W', 'PicoW', 'r'),
  board('Seeed SenseCAP Solar', 'SenseCap_Solar', 'r'),
  board('Seeed Wio-E5', 'wio-e5', 'r'),
  board('Seeed Wio-E5 mini', 'wio-e5-mini', 'r'),
  board('Seeed Wio Tracker L1', 'WioTrackerL1', 'r'),
  board('Seeed Wio Tracker L1 1W', 'WioTrackerL1-1W', 'r'),
  board('Seeed XIAO ESP32S3', 'Xiao_S3', 'ro'),
  board('Seeed XIAO ESP32S3 + Wio-SX1262', 'Xiao_S3_WIO', 'roc'),
  board('Seeed XIAO nRF52', 'Xiao_nrf52', 'r'),
  board('Station G2', 'Station_G2', 'roc'),
  board('Station G3 (ESP32)', 'Station_G3_ESP32', 'ro'),
  board('Tenstar C3 (SX1262)', 'Tenstar_C3_sx1262', 'r'),
  board('ThinkNode M1', 'ThinkNode_M1', 'r'),
  board('ThinkNode M6', 'ThinkNode_M6', 'r'),
]

// In English for everybody: it goes into an English issue.
const REPORT = `Firmware: DMC, version (command: ver):
Board:
Radio settings (command: get radio):
Other transmitter nearby (what, how far):
Normal version: days, packets received, neighbours with SNR:
Test version: days, packets received, neighbours with SNR:
Anything that got worse:`

const copy = defineCopy('rxFixTest', {
  en: {
    lead: 'Test firmware for radios with an SX1262: it should miss fewer weak packets when there is a strong signal nearby. Does it help on your node?',
    download: 'Download the test release', issue: 'Issue 4172 on GitHub',
    what_h: 'What it fixes',
    what: 'An SX1262 radio can miss weak packets when a strong signal starts next to its channel, such as another transmitter on your roof. The firmware can prevent that with a setting inside the radio chip. MeshCore now uses register 0x8B5 for it. This test version uses register 0x8A3 instead, which did better in the first measurements.',
    what_same: 'The rest is the same: the DMC dev firmware with all its filters and settings, or the DMC companion with a web page.',
    what_note: 'This is a test version, and we have tried it on one Heltec V4 observer only. Install it first on a node that you can easily reach.',
    measured_h: 'What others measured',
    measured: 'Weak packets that were received while there was a strong signal nearby:',
    m_board: 'Board', m_by: 'Measured by', m_old: 'Now (0x8B5)', m_new: 'Test version (0x8A3)',
    measured_after: 'Only compare the numbers within one row, because the tests were not the same. recrof saw a clear gain on a RAK 1W, but no difference on a RAK4631. These are only a few radios, so your result helps.',
    boards_h: 'Boards',
    boards: 'The file names on the download page start with the name in the second column.',
    b_board: 'Board', b_file: 'File name', b_roles: 'Versions',
    repeater: 'Repeater', observer: 'Observer', companion: 'Web companion',
    boards_after: 'Nobody has measured the fix on the Wio-E5 boards yet: they have another chip with the same radio inside. Is your board not in the list, and does it have an SX1262? Open an issue on GitHub.',
    install_h: 'Install',
    install: [
      'Save your settings first.',
      'ESP32: the .bin without "merged" is for an update and keeps your settings. The -merged.bin is for a new installation.',
      'nRF52: the .zip for an update over Bluetooth or USB, or copy the .uf2 to the board.',
      'Pico W: copy the .uf2 to the board. Wio-E5: use the .bin or .hex with your usual STM32 tool.',
      'The flasher does not list these files, but it can install a file from your computer: a .bin for ESP32 or a .zip for nRF52.',
    ],
    install_web: 'Web companion? First read how to install it and which app can connect.',
    web: 'Companion with a web page',
    test_h: 'How to test',
    test: [
      'Run the normal DMC version for a few days first. Write down how many packets the node receives, and which neighbours it hears with which SNR.',
      'Install the test version. The command "ver" then shows rx8A3 in the version.',
      'Run it for the same number of days and compare. Leave the filters, the settings and the antenna as they were.',
    ],
    test_after: 'Use the dev version as the normal version if your board has one: then the fix is the only big difference.',
    normal: { repeater: 'Repeater, dev', observer: 'Observer, dev', companion: 'Web companion' },
    report_h: 'Tell us',
    report: 'Put your result in issue 4172 of MeshCore, also when you see no difference. The other testers are there too, so write in English. You can copy this:',
    report_web: 'Is something wrong with the web page of the companion? Then tell us on Discord, not in that issue.',
    discord: 'Discord',
    good_h: 'Good to know',
    good: [
      'Observer: "ota update" installs a normal dev version again as soon as there is a newer one. Your test then ends.',
      'Receive power save ("radio.rxps") may be on. The fix stays active since the files of 29 December 2026.',
      'To go back, install the normal version again, in the same way.',
    ],
    thanks: 'Thanks to HansvanMeer, who found and measured this fix, and to recrof and liquidraver, who repeated the tests.',
  },
  nl: {
    lead: 'Testfirmware voor radio\'s met een SX1262: die zou minder zwakke pakketten moeten missen als er een sterk signaal in de buurt is. Helpt het op jouw node?',
    download: 'Testversie downloaden', issue: 'Issue 4172 op GitHub',
    what_h: 'Wat het oplost',
    what: 'Een SX1262-radio kan zwakke pakketten missen als er vlak naast zijn kanaal een sterk signaal begint, zoals van een andere zender op je dak. De firmware kan dat voorkomen met een instelling in de radiochip. MeshCore gebruikt daar nu register 0x8B5 voor. Deze testversie gebruikt register 0x8A3, dat het in de eerste metingen beter deed.',
    what_same: 'De rest is hetzelfde: de DMC-devfirmware met alle filters en instellingen, of de DMC-companion met webpagina.',
    what_note: 'Dit is een testversie, en we hebben hem zelf alleen op één Heltec V4-observer geprobeerd. Installeer hem eerst op een node waar je makkelijk bij kunt.',
    measured_h: 'Wat anderen hebben gemeten',
    measured: 'Zwakke pakketten die zijn ontvangen terwijl er een sterk signaal in de buurt was:',
    m_board: 'Bord', m_by: 'Gemeten door', m_old: 'Nu (0x8B5)', m_new: 'Testversie (0x8A3)',
    measured_after: 'Vergelijk alleen de getallen binnen één rij, want de tests waren niet hetzelfde. recrof zag een duidelijke winst op een RAK 1W, maar geen verschil op een RAK4631. Het gaat om een paar radio\'s, dus jouw resultaat helpt.',
    boards_h: 'Borden',
    boards: 'De bestandsnamen op de downloadpagina beginnen met de naam in de tweede kolom.',
    b_board: 'Bord', b_file: 'Bestandsnaam', b_roles: 'Versies',
    repeater: 'Repeater', observer: 'Observer', companion: 'Webcompanion',
    boards_after: 'Op de Wio-E5-borden heeft nog niemand de fix gemeten: die hebben een andere chip met dezelfde radio erin. Staat je bord niet in de lijst, en heeft het een SX1262? Open een issue op GitHub.',
    install_h: 'Installeren',
    install: [
      'Sla eerst je instellingen op.',
      'ESP32: de .bin zonder "merged" is voor een update en behoudt je instellingen. De -merged.bin is voor een nieuwe installatie.',
      'nRF52: de .zip voor een update via Bluetooth of USB, of kopieer de .uf2 naar het bord.',
      'Pico W: kopieer de .uf2 naar het bord. Wio-E5: gebruik de .bin of .hex met je gewone STM32-programma.',
      'De flasher toont deze bestanden niet, maar kan wel een bestand van je computer installeren: een .bin voor ESP32 of een .zip voor nRF52.',
    ],
    install_web: 'Webcompanion? Lees eerst hoe je die installeert en welke app verbinding kan maken.',
    web: 'Companion met webpagina',
    test_h: 'Zo test je',
    test: [
      'Gebruik eerst een paar dagen de gewone DMC-versie. Noteer hoeveel pakketten de node ontvangt, en welke buren hij hoort met welke SNR.',
      'Installeer de testversie. De opdracht "ver" toont dan rx8A3 in de versie.',
      'Gebruik die evenveel dagen en vergelijk. Laat de filters, de instellingen en de antenne zoals ze waren.',
    ],
    test_after: 'Neem als gewone versie de dev-versie, als je bord die heeft: dan is de fix het enige grote verschil.',
    normal: { repeater: 'Repeater, dev', observer: 'Observer, dev', companion: 'Webcompanion' },
    report_h: 'Laat het weten',
    report: 'Zet je resultaat in issue 4172 van MeshCore, ook als je geen verschil ziet. Daar zitten ook de andere testers, dus schrijf in het Engels. Je kunt dit kopiëren:',
    report_web: 'Is er iets mis met de webpagina van de companion? Meld dat dan op Discord, niet in dat issue.',
    discord: 'Discord',
    good_h: 'Goed om te weten',
    good: [
      'Observer: "ota update" installeert weer een gewone dev-versie zodra er een nieuwere is. Je test stopt dan.',
      'Energiebesparing bij ontvangst ("radio.rxps") mag aan staan. De fix blijft actief sinds de bestanden van 29 december 2026.',
      'Terug? Installeer de gewone versie weer, op dezelfde manier.',
    ],
    thanks: 'Met dank aan HansvanMeer, die deze fix vond en mat, en aan recrof en liquidraver, die de tests herhaalden.',
  },
  de: {
    lead: 'Testfirmware für Funkgeräte mit einem SX1262: Sie sollte weniger schwache Pakete verpassen, wenn ein starkes Signal in der Nähe ist. Hilft sie auf deinem Node?',
    download: 'Testversion herunterladen', issue: 'Issue 4172 auf GitHub',
    what_h: 'Was sie behebt',
    what: 'Ein SX1262 kann schwache Pakete verpassen, wenn direkt neben seinem Kanal ein starkes Signal beginnt, etwa von einem anderen Sender auf deinem Dach. Die Firmware kann das mit einer Einstellung im Funkchip verhindern. MeshCore nutzt dafür jetzt Register 0x8B5. Diese Testversion nutzt Register 0x8A3, das in den ersten Messungen besser abschnitt.',
    what_same: 'Der Rest ist gleich: die DMC-Dev-Firmware mit allen Filtern und Einstellungen, oder der DMC-Companion mit Webseite.',
    what_note: 'Das ist eine Testversion, und wir haben sie selbst nur auf einem Heltec-V4-Observer ausprobiert. Installiere sie zuerst auf einem Node, den du leicht erreichst.',
    measured_h: 'Was andere gemessen haben',
    measured: 'Schwache Pakete, die empfangen wurden, während ein starkes Signal in der Nähe war:',
    m_board: 'Board', m_by: 'Gemessen von', m_old: 'Jetzt (0x8B5)', m_new: 'Testversion (0x8A3)',
    measured_after: 'Vergleiche nur die Zahlen innerhalb einer Zeile, denn die Tests waren nicht gleich. recrof sah einen klaren Gewinn auf einem RAK 1W, aber keinen Unterschied auf einem RAK4631. Es sind nur ein paar Funkgeräte, dein Ergebnis hilft also.',
    boards_h: 'Boards',
    boards: 'Die Dateinamen auf der Download-Seite beginnen mit dem Namen in der zweiten Spalte.',
    b_board: 'Board', b_file: 'Dateiname', b_roles: 'Versionen',
    repeater: 'Repeater', observer: 'Observer', companion: 'Web-Companion',
    boards_after: 'Auf den Wio-E5-Boards hat noch niemand den Fix gemessen: Sie haben einen anderen Chip mit demselben Funkteil. Fehlt dein Board in der Liste, und hat es einen SX1262? Öffne ein Issue auf GitHub.',
    install_h: 'Installieren',
    install: [
      'Sichere zuerst deine Einstellungen.',
      'ESP32: Die .bin ohne "merged" ist für ein Update und behält deine Einstellungen. Die -merged.bin ist für eine Neuinstallation.',
      'nRF52: die .zip für ein Update über Bluetooth oder USB, oder kopiere die .uf2 auf das Board.',
      'Pico W: Kopiere die .uf2 auf das Board. Wio-E5: Nimm die .bin oder .hex mit deinem üblichen STM32-Programm.',
      'Der Flasher zeigt diese Dateien nicht, kann aber eine Datei von deinem Computer installieren: eine .bin für ESP32 oder eine .zip für nRF52.',
    ],
    install_web: 'Web-Companion? Lies zuerst, wie du ihn installierst und welche App sich verbinden kann.',
    web: 'Companion mit Webseite',
    test_h: 'So testest du',
    test: [
      'Nutze zuerst ein paar Tage die normale DMC-Version. Notiere, wie viele Pakete der Node empfängt, und welche Nachbarn er mit welchem SNR hört.',
      'Installiere die Testversion. Der Befehl "ver" zeigt dann rx8A3 in der Version.',
      'Nutze sie genauso viele Tage und vergleiche. Lass die Filter, die Einstellungen und die Antenne, wie sie waren.',
    ],
    test_after: 'Nimm als normale Version die Dev-Version, wenn es sie für dein Board gibt: Dann ist der Fix der einzige große Unterschied.',
    normal: { repeater: 'Repeater, dev', observer: 'Observer, dev', companion: 'Web-Companion' },
    report_h: 'Sag Bescheid',
    report: 'Schreibe dein Ergebnis in Issue 4172 von MeshCore, auch wenn du keinen Unterschied siehst. Dort sind auch die anderen Tester, schreibe also auf Englisch. Das kannst du kopieren:',
    report_web: 'Stimmt etwas mit der Webseite des Companions nicht? Dann melde es auf Discord, nicht in diesem Issue.',
    discord: 'Discord',
    good_h: 'Gut zu wissen',
    good: [
      'Observer: "ota update" installiert wieder eine normale Dev-Version, sobald es eine neuere gibt. Dein Test endet dann.',
      'Energiesparen beim Empfang ("radio.rxps") darf an sein. Der Fix bleibt seit den Dateien vom 29. Dezember 2026 aktiv.',
      'Zurück? Installiere die normale Version wieder, auf demselben Weg.',
    ],
    thanks: 'Danke an HansvanMeer, der diesen Fix gefunden und gemessen hat, und an recrof und liquidraver, die die Tests wiederholt haben.',
  },
} as const)

/** The sections of the page: language-independent ids, titles in the chosen language (also used by the search). */
const SECTION_KEYS = [
  ['what', 'what_h'], ['measured', 'measured_h'], ['test', 'test_h'], ['boards', 'boards_h'], ['install', 'install_h'],
  ['report', 'report_h'], ['good', 'good_h'],
] as const

export function pageSections(lang: Lang): PageSection[] {
  const c = pickCopy(copy, lang)
  return SECTION_KEYS.map(([id, key]) => ({ id, title: c[key] }))
}

function External({ href, children }: { href: string; children: string }) {
  return <a className="btn btn-sm" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
}

export default function RxFixTestPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const release = <External href={RELEASE}>{c.download}</External>
  const issue = <External href={ISSUE}>{c.issue}</External>
  const body = {
    what: <>
      <p>{c.what}</p><p>{c.what_same}</p>
      <div className="note privacy-box"><span>ℹ</span><p>{c.what_note}</p></div>
    </>,
    measured: <>
      <p>{c.measured}</p>
      <table className="filter-type-table">
        <thead><tr><th>{c.m_board}</th><th>{c.m_by}</th><th>{c.m_old}</th><th>{c.m_new}</th></tr></thead>
        <tbody>{MEASURED.map(([name, by, old, fixed]) => <tr key={name}><td>{name}</td><td>{by}</td><td>{old}%</td><td><strong>{fixed}%</strong></td></tr>)}</tbody>
      </table>
      <p className="mt-5">{c.measured_after}</p>
    </>,
    test: <>
      <Bullets items={c.test} />
      <p className="mt-5">{c.test_after}</p>
      <div className="gs-links">
        <External href={`${RELEASES}/dmc-repeater-dev`}>{c.normal.repeater}</External>
        <External href={`${RELEASES}/observer-mqtt-dev`}>{c.normal.observer}</External>
        <External href={`${RELEASES}/test-companion-web`}>{c.normal.companion}</External>
      </div>
    </>,
    boards: <>
      <p>{c.boards}</p>
      <table className="filter-type-table">
        <thead><tr><th>{c.b_board}</th><th>{c.b_file}</th><th>{c.b_roles}</th></tr></thead>
        <tbody>{BOARDS.map(b => <tr key={b.file}><td>{b.name}</td><td><code>{b.file}</code></td><td>{b.roles.map(role => c[role]).join(', ')}</td></tr>)}</tbody>
      </table>
      <p className="mt-5">{c.boards_after}</p>
    </>,
    install: <>
      <Bullets items={c.install} />
      <p className="mt-5">{c.install_web}</p>
      <div className="gs-links">{release}<Link className="btn btn-sm" to="/companion-web-test">{c.web} →</Link></div>
    </>,
    report: <>
      <p>{c.report}</p>
      <CodeBlock code={REPORT} />
      <p>{c.report_web}</p>
      <div className="gs-links">{issue}<External href="https://discord.dutchmeshcore.nl/">{c.discord}</External></div>
    </>,
    good: <><Bullets items={c.good} /><p className="mt-5">{c.thanks}</p></>,
  }
  return (
    <PageLayout>
      <PageHead lead={c.lead} actions={<>{release}{issue}</>} />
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
