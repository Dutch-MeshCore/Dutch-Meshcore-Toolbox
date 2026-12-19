// MeshCore FUOTA: third-party firmware, kept apart from the DMC firmware lists of the flasher.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { defineCopy, pickCopy } from '../locales'
import { useLang } from '../hooks/useLang'
import { useFlasher } from '../hooks/useFlasher'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import {
  FUOTA_ATTRIBUTION, FUOTA_CHANGELOG, FUOTA_DISCORD, FUOTA_ISSUES, FUOTA_SITE, FUOTA_TELEGRAM,
  checkFuotaZip, fetchFuotaList, fuotaZipUrl, type FuotaImage, type ZipProblem,
} from '../lib/fuota'

const copy = defineCopy('fuota', {
  en: {
    lead: 'Third-party repeater firmware for nRF52840 boards that takes later updates over LoRa. Not made by DMC.',
    badge: 'Third-party firmware',
    what_h: 'What it is',
    what: 'MeshCore FUOTA is MeshCore 1.19.0 repeater firmware by Marcel Verdult. Once a node runs it, later firmware updates reach it over LoRa from neighbouring seed nodes, so you no longer need a USB cable for each update. The updates spread with the Trickle algorithm (RFC 6206).',
    seed: 'This page only offers the seed package, as the project itself does for new nodes: a seed node fetches updates and also offers and forwards them to its neighbours.',
    notdmc_h: 'Not DMC firmware',
    notdmc: 'This is not DMC firmware. It has none of the DMC repeater additions: no packet filter, no dc.gate or region gating, no DMC MQTT or fleet commands. The USB Setup panels for those stay hidden on a FUOTA node, and the DMC guides and filter templates do not apply to it.',
    status_h: 'Status: alpha',
    status: 'The firmware is in alpha, in field testing. The v1.19.0-fuota6 release notes report the over-the-air update as tested on the bench with FakeTec and SenseCAP P1: a node on 1.18.0-fuota5 received the 1.19 update over LoRa. The 1.19 base package was flashed on a FakeTec. Flashing these seed images is not yet confirmed on a device, and the other boards are built but untested. On the bench a transfer took about 4 hours per receiving node; by default a node applies an update 7 days after it has received it completely.',
    closed: 'The firmware is closed source: only documentation and release files are public.',
    flash_h: 'Flash',
    board: 'Board',
    choose: 'Choose your board',
    loading: 'Loading the FUOTA image list…',
    list_error: 'Could not load the image list from the FUOTA project.',
    retry: 'Try again',
    version: 'Version',
    softdevice: 'SoftDevice',
    tested: 'OTA update bench-tested, seed flash unconfirmed',
    untested: 'built, untested',
    sd_h: 'Check the SoftDevice first',
    sd: 'The image must match the SoftDevice in your bootloader, and the browser cannot read that. Double-press reset (or use "Enter DFU mode") so the board shows up as a USB drive, open INFO_UF2.TXT on it and look at the SoftDevice line. It must say {sd}. If it shows another version, do not flash: update the bootloader first.',
    sd_confirm: 'INFO_UF2.TXT on my board says SoftDevice S140 {sd}',
    dfu: 'Enter DFU mode',
    dfu_done: 'DFU mode active',
    flash: 'Flash over USB',
    fetching: 'Downloading the image…',
    checking: 'Checking SHA-256 and package…',
    flashing: 'Flashing… do not unplug the board.',
    done: 'Done. The board restarts with MeshCore FUOTA; set it up as below.',
    again: 'Flash again',
    err_title: 'Not flashed',
    err_fetch: 'The image could not be downloaded.',
    err_sha256: 'The SHA-256 of the download does not match the FUOTA list, so it was not flashed.',
    err_manifest: 'The download is not a readable DFU package, so it was not flashed.',
    err_not_app_only: 'The package contains a bootloader or SoftDevice. This page only flashes the application, so it was not flashed.',
    err_softdevice: 'The package asks for another SoftDevice than the list says, so it was not flashed.',
    download_zip: 'DFU zip',
    download_uf2: 'UF2 file',
    no_serial: 'This browser has no Web Serial (use Chrome or Edge on a desktop computer). Instead: download the UF2 file, double-press reset so the board shows up as a USB drive, and drag the file onto that drive.',
    after_h: 'After flashing',
    after: 'A fresh FUOTA node has no admin password and no forced radio settings. Over the USB console (or USB Setup), set at least:',
    after_check: 'Then check the radio settings and transmit power:',
    back_h: 'Back to stock or DMC firmware',
    back: 'Type this in the USB console: the board opens its bootloader drive, and you flash any other firmware from the flasher or drop a UF2 file on the drive.',
    rxps_h: 'Optional: RX power saving',
    rxps: 'On SX1262 and LR1110 radios only, and off by default:',
    bugs_h: 'Bugs and questions',
    bugs: 'Report problems with this firmware to its author, not to DMC: the DMC community cannot fix it. The release notes prefer the Telegram thread; a GitHub issue (needs a GitHub account) or Discord also works. Copy output as text, not as a screenshot, and include the board and file name, what happened and when, and the output of:',
    site: 'Project site',
    changelog: 'Changelog',
    issues: 'GitHub issue',
    telegram: 'Telegram thread',
    to_flasher: 'DMC flasher',
    attribution: 'Text facts from {attr}, CC BY 4.0. The images and the image list are loaded from the project when you use this page.',
  },
  nl: {
    lead: 'Repeaterfirmware van derden voor nRF52840-boards die latere updates via LoRa krijgt. Niet van DMC.',
    badge: 'Firmware van derden',
    what_h: 'Wat het is',
    what: 'MeshCore FUOTA is MeshCore 1.19.0-repeaterfirmware van Marcel Verdult. Draait een node het eenmaal, dan komen latere firmware-updates via LoRa binnen van naburige seed-nodes, zodat je niet meer voor elke update een USB-kabel nodig hebt. De updates verspreiden zich met het Trickle-algoritme (RFC 6206).',
    seed: 'Deze pagina biedt alleen het seed-pakket aan, zoals het project zelf doet voor nieuwe nodes: een seed-node haalt updates op en biedt ze ook aan zijn buren aan en stuurt ze door.',
    notdmc_h: 'Geen DMC-firmware',
    notdmc: 'Dit is geen DMC-firmware. Het heeft geen van de DMC-repeatertoevoegingen: geen pakketfilter, geen dc.gate of region gating, geen DMC-MQTT- of fleetopdrachten. De panelen daarvoor in USB Setup blijven verborgen op een FUOTA-node, en de DMC-handleidingen en filtersjablonen gelden er niet voor.',
    status_h: 'Status: alfa',
    status: 'De firmware is in alfa, in veldtest. Volgens de release notes van v1.19.0-fuota6 is de update via de lucht op de werkbank getest met FakeTec en SenseCAP P1: een node met 1.18.0-fuota5 ontving de 1.19-update via LoRa. Het 1.19-basispakket is op een FakeTec geflasht. Het flashen van deze seed-images is nog niet op een apparaat bevestigd, en de andere boards zijn gebouwd maar niet getest. Op de werkbank duurde een overdracht ongeveer 4 uur per ontvangende node; standaard past een node een update 7 dagen nadat hij hem volledig heeft ontvangen toe.',
    closed: 'De firmware is closed source: alleen documentatie en releasebestanden zijn openbaar.',
    flash_h: 'Flashen',
    board: 'Board',
    choose: 'Kies je board',
    loading: 'De FUOTA-imagelijst laden…',
    list_error: 'De imagelijst van het FUOTA-project kon niet geladen worden.',
    retry: 'Opnieuw proberen',
    version: 'Versie',
    softdevice: 'SoftDevice',
    tested: 'OTA-update op de werkbank getest, seed-flash onbevestigd',
    untested: 'gebouwd, niet getest',
    sd_h: 'Controleer eerst de SoftDevice',
    sd: 'Het image moet passen bij de SoftDevice in je bootloader, en de browser kan die niet uitlezen. Druk twee keer snel op reset (of gebruik "DFU-modus starten") zodat het board als USB-schijf verschijnt, open INFO_UF2.TXT erop en kijk naar de regel SoftDevice. Daar moet {sd} staan. Staat er een andere versie, flash dan niet: werk eerst de bootloader bij.',
    sd_confirm: 'INFO_UF2.TXT op mijn board zegt SoftDevice S140 {sd}',
    dfu: 'DFU-modus starten',
    dfu_done: 'DFU-modus actief',
    flash: 'Flashen via USB',
    fetching: 'Image downloaden…',
    checking: 'SHA-256 en pakket controleren…',
    flashing: 'Flashen… haal het board niet los.',
    done: 'Klaar. Het board start opnieuw met MeshCore FUOTA; stel het in zoals hieronder.',
    again: 'Opnieuw flashen',
    err_title: 'Niet geflasht',
    err_fetch: 'Het image kon niet gedownload worden.',
    err_sha256: 'De SHA-256 van de download klopt niet met de FUOTA-lijst, dus er is niet geflasht.',
    err_manifest: 'De download is geen leesbaar DFU-pakket, dus er is niet geflasht.',
    err_not_app_only: 'Het pakket bevat een bootloader of SoftDevice. Deze pagina flasht alleen de applicatie, dus er is niet geflasht.',
    err_softdevice: 'Het pakket vraagt om een andere SoftDevice dan de lijst zegt, dus er is niet geflasht.',
    download_zip: 'DFU-zip',
    download_uf2: 'UF2-bestand',
    no_serial: 'Deze browser heeft geen Web Serial (gebruik Chrome of Edge op een computer). In plaats daarvan: download het UF2-bestand, druk twee keer snel op reset zodat het board als USB-schijf verschijnt, en sleep het bestand naar die schijf.',
    after_h: 'Na het flashen',
    after: 'Een verse FUOTA-node heeft geen beheerderswachtwoord en geen opgelegde radio-instellingen. Stel via de USB-console (of USB Setup) minstens in:',
    after_check: 'Controleer daarna de radio-instellingen en het zendvermogen:',
    back_h: 'Terug naar standaard- of DMC-firmware',
    back: 'Typ dit in de USB-console: het board opent zijn bootloaderschijf, en je flasht andere firmware met de flasher of zet een UF2-bestand op de schijf.',
    rxps_h: 'Optioneel: RX-energiebesparing',
    rxps: 'Alleen op SX1262- en LR1110-radio\'s, en standaard uit:',
    bugs_h: 'Bugs en vragen',
    bugs: 'Meld problemen met deze firmware bij de maker, niet bij DMC: de DMC-community kan hem niet repareren. De release notes hebben de Telegram-thread het liefst; een GitHub-issue (daarvoor heb je een GitHub-account nodig) of Discord kan ook. Kopieer uitvoer als tekst, niet als screenshot, en stuur mee: het board en de bestandsnaam, wat er gebeurde en wanneer, en de uitvoer van:',
    site: 'Projectsite',
    changelog: 'Changelog',
    issues: 'GitHub-issue',
    telegram: 'Telegram-thread',
    to_flasher: 'DMC-flasher',
    attribution: 'Feiten uit {attr}, CC BY 4.0. De images en de imagelijst worden van het project geladen als je deze pagina gebruikt.',
  },
  de: {
    lead: 'Repeater-Firmware von Dritten für nRF52840-Boards, die spätere Updates über LoRa erhält. Nicht von DMC.',
    badge: 'Firmware von Dritten',
    what_h: 'Was es ist',
    what: 'MeshCore FUOTA ist MeshCore-1.19.0-Repeater-Firmware von Marcel Verdult. Läuft sie einmal auf einem Node, kommen spätere Firmware-Updates über LoRa von benachbarten Seed-Nodes, sodass du nicht mehr für jedes Update ein USB-Kabel brauchst. Die Updates verbreiten sich mit dem Trickle-Algorithmus (RFC 6206).',
    seed: 'Diese Seite bietet nur das Seed-Paket an, wie das Projekt selbst für neue Nodes: Ein Seed-Node holt Updates und bietet sie auch seinen Nachbarn an und leitet sie weiter.',
    notdmc_h: 'Keine DMC-Firmware',
    notdmc: 'Das ist keine DMC-Firmware. Sie hat keine der DMC-Repeater-Erweiterungen: keinen Paketfilter, kein dc.gate oder Region Gating, keine DMC-MQTT- oder Fleet-Befehle. Die Panels dafür in USB Setup bleiben auf einem FUOTA-Node ausgeblendet, und die DMC-Anleitungen und Filtervorlagen gelten dafür nicht.',
    status_h: 'Status: Alpha',
    status: 'Die Firmware ist in der Alpha, im Feldtest. Laut den Release Notes von v1.19.0-fuota6 ist das Update über Funk auf dem Labortisch mit FakeTec und SenseCAP P1 getestet: Ein Node mit 1.18.0-fuota5 hat das 1.19-Update über LoRa empfangen. Das 1.19-Basispaket wurde auf einem FakeTec geflasht. Das Flashen dieser Seed-Images ist noch auf keinem Gerät bestätigt, und die anderen Boards sind gebaut, aber ungetestet. Auf dem Labortisch dauerte eine Übertragung etwa 4 Stunden pro empfangendem Node; ab Werk spielt ein Node ein Update 7 Tage nach dem vollständigen Empfang ein.',
    closed: 'Die Firmware ist Closed Source: Nur Dokumentation und Release-Dateien sind öffentlich.',
    flash_h: 'Flashen',
    board: 'Board',
    choose: 'Wähle dein Board',
    loading: 'FUOTA-Image-Liste wird geladen…',
    list_error: 'Die Image-Liste des FUOTA-Projekts konnte nicht geladen werden.',
    retry: 'Erneut versuchen',
    version: 'Version',
    softdevice: 'SoftDevice',
    tested: 'OTA-Update auf dem Labortisch getestet, Seed-Flash unbestätigt',
    untested: 'gebaut, ungetestet',
    sd_h: 'Zuerst das SoftDevice prüfen',
    sd: 'Das Image muss zum SoftDevice in deinem Bootloader passen, und der Browser kann das nicht auslesen. Drücke zweimal schnell Reset (oder nutze "DFU-Modus starten"), damit das Board als USB-Laufwerk erscheint, öffne darauf INFO_UF2.TXT und sieh dir die Zeile SoftDevice an. Dort muss {sd} stehen. Steht dort eine andere Version, flashe nicht: Aktualisiere zuerst den Bootloader.',
    sd_confirm: 'INFO_UF2.TXT auf meinem Board sagt SoftDevice S140 {sd}',
    dfu: 'DFU-Modus starten',
    dfu_done: 'DFU-Modus aktiv',
    flash: 'Per USB flashen',
    fetching: 'Image wird heruntergeladen…',
    checking: 'SHA-256 und Paket werden geprüft…',
    flashing: 'Flashen… Board nicht abziehen.',
    done: 'Fertig. Das Board startet mit MeshCore FUOTA neu; richte es wie unten ein.',
    again: 'Erneut flashen',
    err_title: 'Nicht geflasht',
    err_fetch: 'Das Image konnte nicht heruntergeladen werden.',
    err_sha256: 'Die SHA-256 des Downloads stimmt nicht mit der FUOTA-Liste überein, daher wurde nicht geflasht.',
    err_manifest: 'Der Download ist kein lesbares DFU-Paket, daher wurde nicht geflasht.',
    err_not_app_only: 'Das Paket enthält einen Bootloader oder ein SoftDevice. Diese Seite flasht nur die Anwendung, daher wurde nicht geflasht.',
    err_softdevice: 'Das Paket verlangt ein anderes SoftDevice als die Liste angibt, daher wurde nicht geflasht.',
    download_zip: 'DFU-Zip',
    download_uf2: 'UF2-Datei',
    no_serial: 'Dieser Browser hat kein Web Serial (nutze Chrome oder Edge auf einem Computer). Stattdessen: Lade die UF2-Datei herunter, drücke zweimal schnell Reset, damit das Board als USB-Laufwerk erscheint, und ziehe die Datei auf dieses Laufwerk.',
    after_h: 'Nach dem Flashen',
    after: 'Ein frischer FUOTA-Node hat kein Admin-Passwort und keine vorgegebenen Funkeinstellungen. Stelle über die USB-Konsole (oder USB Setup) mindestens ein:',
    after_check: 'Prüfe danach die Funkeinstellungen und die Sendeleistung:',
    back_h: 'Zurück zu Standard- oder DMC-Firmware',
    back: 'Tippe das in die USB-Konsole: Das Board öffnet sein Bootloader-Laufwerk, und du flashst andere Firmware mit dem Flasher oder legst eine UF2-Datei auf das Laufwerk.',
    rxps_h: 'Optional: RX-Stromsparen',
    rxps: 'Nur auf SX1262- und LR1110-Funkchips, und standardmäßig aus:',
    bugs_h: 'Fehler und Fragen',
    bugs: 'Melde Probleme mit dieser Firmware ihrem Autor, nicht DMC: Die DMC-Community kann sie nicht reparieren. Laut den Release Notes am liebsten im Telegram-Thread; ein GitHub-Issue (dafür brauchst du ein GitHub-Konto) oder Discord geht auch. Kopiere Ausgaben als Text, nicht als Screenshot, und schick mit: Board und Dateiname, was passiert ist und wann, und die Ausgaben von:',
    site: 'Projektseite',
    changelog: 'Changelog',
    issues: 'GitHub-Issue',
    telegram: 'Telegram-Thread',
    to_flasher: 'DMC-Flasher',
    attribution: 'Fakten aus {attr}, CC BY 4.0. Die Images und die Image-Liste werden beim Benutzen dieser Seite vom Projekt geladen.',
  },
})

type Phase = 'idle' | 'fetching' | 'checking' | 'flashing' | 'done' | 'error'

const PROBLEM_KEY: Record<ZipProblem, 'err_sha256' | 'err_manifest' | 'err_not_app_only' | 'err_softdevice'> = {
  sha256: 'err_sha256',
  manifest: 'err_manifest',
  not_app_only: 'err_not_app_only',
  softdevice: 'err_softdevice',
}

function Ext({ href, children }: { href: string; children: string }) {
  return <a className="btn btn-sm" href={href} target="_blank" rel="noopener noreferrer">{children}</a>
}

function Commands({ lines }: { lines: string[] }) {
  return <pre className="output-box"><code>{lines.join('\n')}</code></pre>
}

export default function FuotaPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const flasher = useFlasher()

  const [images, setImages] = useState<FuotaImage[] | null>(null)
  const [listError, setListError] = useState(false)
  const [board, setBoard] = useState('')
  const [sdOk, setSdOk] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState('')

  function loadList() {
    setListError(false)
    setImages(null)
    fetchFuotaList().then(setImages, () => setListError(true))
  }
  useEffect(loadList, [])

  const img = images?.find(i => i.board === board) ?? null
  const busy = phase === 'fetching' || phase === 'checking' || phase === 'flashing'

  function pick(next: string) {
    setBoard(next)
    setSdOk(false)
    setPhase('idle')
    setError('')
  }

  async function handleFlash() {
    if (!img || !sdOk) return
    setError('')
    setPhase('fetching')
    let data: ArrayBuffer
    try {
      const resp = await fetch(fuotaZipUrl(img))
      if (!resp.ok) throw new Error(String(resp.status))
      data = await resp.arrayBuffer()
    } catch {
      setError(c.err_fetch)
      setPhase('error')
      return
    }
    setPhase('checking')
    const problem = await checkFuotaZip(data, img)
    if (problem) {
      setError(c[PROBLEM_KEY[problem]])
      setPhase('error')
      return
    }
    setPhase('flashing')
    const ok = await flasher.flashZip(new Blob([data], { type: 'application/zip' }))
    setPhase(ok ? 'done' : 'error')
  }

  function again() {
    flasher.reset()
    setPhase('idle')
    setError('')
  }

  const sd = img ? `S140 ${img.softdevice}` : ''

  return (
    <PageLayout>
      <PageHead
        lead={c.lead}
        actions={<>
          <Ext href={FUOTA_SITE}>{c.site}</Ext>
          <Ext href={FUOTA_CHANGELOG}>{c.changelog}</Ext>
          <Link className="btn btn-sm" to="/flasher">{c.to_flasher}</Link>
        </>}
      />

      <div className="panel">
        <SectionHeading id="what" className="panel-legend">{c.what_h}</SectionHeading>
        <p><span className="badge warn">{c.badge}</span></p>
        <p>{c.what}</p>
        <p>{c.seed}</p>
        <p>{c.closed}</p>
      </div>

      <div className="note warn" role="note">
        <SectionHeading id="not-dmc" level={3}>{c.notdmc_h}</SectionHeading>
        <p>{c.notdmc}</p>
      </div>

      <div className="note warn" role="note">
        <SectionHeading id="status" level={3}>{c.status_h}</SectionHeading>
        <p>{c.status}</p>
      </div>

      <div className="panel">
        <SectionHeading id="flash" className="panel-legend">{c.flash_h}</SectionHeading>
        {!images && !listError && <p className="muted">{c.loading}</p>}
        {listError && (
          <div className="note danger">
            {c.list_error}{' '}
            <button className="btn" onClick={loadList}>{c.retry}</button>
          </div>
        )}
        {images && (
          <div className="field-group">
            <label htmlFor="fuota-board">{c.board}</label>
            <select id="fuota-board" value={board} onChange={e => pick(e.target.value)} disabled={busy}>
              <option value="" disabled>{c.choose}</option>
              {images.map(i => (
                <option key={i.board} value={i.board}>
                  {i.name} ({i.otaTested ? c.tested : c.untested})
                </option>
              ))}
            </select>
          </div>
        )}

        {img && (
          <>
            <p className="hint-text">
              {c.version}: <code>{img.version}</code> · {c.softdevice}: <code>{sd}</code> · {img.otaTested ? c.tested : c.untested}
            </p>

            <h3>{c.sd_h}</h3>
            <p>{c.sd.replace('{sd}', sd)}</p>
            <label className="check-row">
              <input type="checkbox" checked={sdOk} onChange={e => setSdOk(e.target.checked)} disabled={busy} />
              {c.sd_confirm.replace('{sd}', img.softdevice)}
            </label>

            {!flasher.supported && <div className="note warn">{c.no_serial}</div>}

            <div className="action-bar mt-5">
              <button className="btn" onClick={flasher.dfuMode} disabled={!flasher.supported || busy}>
                {flasher.dfuComplete ? `✓ ${c.dfu_done}` : c.dfu}
              </button>
              <button
                className="btn btn-primary"
                onClick={handleFlash}
                disabled={!flasher.supported || !sdOk || busy}
              >
                ⚡ {c.flash}
              </button>
              <a className="btn" href={fuotaZipUrl(img)} download>⬇ {c.download_zip}</a>
              {img.uf2 && <a className="btn" href={img.uf2} target="_blank" rel="noopener noreferrer">⬇ {c.download_uf2}</a>}
            </div>

            {busy && (
              <div className="mt-5" aria-live="polite">
                <p className="hint-text">{phase === 'fetching' ? c.fetching : phase === 'checking' ? c.checking : c.flashing}</p>
                {phase === 'flashing' && (
                  <div className="flash-progress-bar">
                    <div className="flash-progress-bar-fill" style={{ width: `${flasher.percent}%` }} />
                  </div>
                )}
              </div>
            )}
            {phase === 'done' && (
              <div className="mt-5" aria-live="polite">
                <h3 className="text-success">✓ {c.done}</h3>
                <button className="btn" onClick={again}>{c.again}</button>
              </div>
            )}
            {phase === 'error' && (
              <div className="note danger mt-5" role="alert">
                <strong>{c.err_title}</strong>
                <p>{error || flasher.error}</p>
                <button className="btn mt-5" onClick={again}>{c.retry}</button>
              </div>
            )}
          </>
        )}
      </div>

      <div className="panel">
        <SectionHeading id="after" className="panel-legend">{c.after_h}</SectionHeading>
        <p>{c.after}</p>
        <Commands lines={['password <new admin password>', 'set name <name>', 'region default <region>']} />
        <p>{c.after_check}</p>
        <Commands lines={['get radio', 'get tx']} />
      </div>

      <div className="panel">
        <SectionHeading id="back" className="panel-legend">{c.back_h}</SectionHeading>
        <Commands lines={['fuota uf2']} />
        <p>{c.back}</p>
      </div>

      <div className="panel">
        <SectionHeading id="rxps" className="panel-legend">{c.rxps_h}</SectionHeading>
        <p>{c.rxps}</p>
        <Commands lines={['set radio.rxps balanced']} />
      </div>

      <div className="panel">
        <SectionHeading id="bugs" className="panel-legend">{c.bugs_h}</SectionHeading>
        <p>{c.bugs}</p>
        <Commands lines={['ver', 'fuota status', 'get radio']} />
        <div className="action-bar">
          <Ext href={FUOTA_TELEGRAM}>{c.telegram}</Ext>
          <Ext href={FUOTA_ISSUES}>{c.issues}</Ext>
          <Ext href={FUOTA_DISCORD}>Discord</Ext>
          <Ext href={FUOTA_CHANGELOG}>{c.changelog}</Ext>
        </div>
      </div>

      <p className="device-page-footer">{c.attribution.replace('{attr}', FUOTA_ATTRIBUTION)}</p>
    </PageLayout>
  )
}
