import { defineCopy, defineLabels, pickCopy } from '../locales'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import CopyButton from '../components/page/CopyButton'
import HelpCmdTables, { type HelpGroup } from '../components/page/HelpCmdTables'
import { useToast } from '../hooks/useToast'
import Toast from '../components/ui/Toast'
import FilterSettingsForm from '../components/config/FilterSettingsForm'
import FilterShareControls from '../components/config/FilterShareControls'
import {
  buildFilterCommands, defaultFilterSettings, PAYLOAD_TYPES,
  ALL_FILTER_FEATURES, COMPANION_FILTER_FEATURES,
} from '../lib/config/filterCommands'

const copy = defineCopy('filterCli', {
  nl: {
    sub: 'Stel het pakketfilter in en krijg kant-en-klare CLI-opdrachten voor je repeater.',
    bannerTitle: 'Aangepaste DMC-firmware',
    bannerSub: 'Het pakketfilter is alleen beschikbaar in de aangepaste DutchMeshCore-repeaterfirmware.',
    intro: 'De opdrachten gaan ervan uit dat het filter op de standaardwaarden staat. Voer eerst "filter reset" uit als je twijfelt.',
    output: 'Gegenereerde opdrachten',
    copyAll: 'Alles kopiëren',
    empty: 'Pas instellingen aan om opdrachten te genereren.',
    help: 'Commandoreferentie', footer: 'Repeater Pakketfilter CLI - 2026',
    howto: 'Hoe het werkt',
    target: 'Firmware',
    targetRepeater: 'DMC-repeater',
    targetCompanion: 'Companion (DMC, Meshcomod)',
    companionIntro: 'Het ontvangstfilter van de DMC Companion Filter- en Companion Observer-firmware (vanaf v1.18.0.1) en van de Meshcomod (EV Fork)-companion (pre-release). Plak de opdrachten in de opdrachtregel van de app; hops, rate, kanalen, hash en de volglijst bestaan daar niet.',
    repeaterOnly: 'alleen repeater',
    templates: 'Filtersjablonen',
    mostUsed: 'Meest gebruikte commando\'s',
  },
  en: {
    sub: 'Configure the packet filter and get ready-to-paste CLI commands for your repeater.',
    bannerTitle: 'Custom DMC firmware',
    bannerSub: 'The packet filter is only available in the custom DutchMeshCore repeater firmware.',
    intro: 'The commands assume the filter is at its default settings. Run "filter reset" first if unsure.',
    output: 'Generated commands',
    copyAll: 'Copy all',
    empty: 'Adjust settings to generate commands.',
    help: 'Command reference', footer: 'Repeater Packet-Filter CLI - 2026',
    howto: 'How it works',
    target: 'Firmware',
    targetRepeater: 'DMC repeater',
    targetCompanion: 'Companion (DMC, Meshcomod)',
    companionIntro: 'The receive filter of the DMC Companion Filter and Companion Observer firmware (from v1.18.0.1) and of the Meshcomod (EV Fork) companion (pre-release). Paste the commands into the app\'s command line; hops, rate, channels, hash and the watch list do not exist there.',
    repeaterOnly: 'repeater only',
    templates: 'Filter templates',
    mostUsed: 'Most used commands',
  },
  de: {
    sub: 'Konfiguriere den Paketfilter und erhalte fertige CLI-Befehle für deinen repeater.',
    bannerTitle: 'Angepasste DMC-firmware',
    bannerSub: 'Der Paketfilter ist nur in der angepassten DutchMeshCore-Repeater-Firmware verfügbar.',
    intro: 'Die Befehle setzen voraus, dass der Filter auf den Standardwerten steht. Führe im Zweifel zuerst "filter reset" aus.',
    output: 'Generierte Befehle',
    copyAll: 'Alles kopieren',
    empty: 'Passe die Einstellungen an, um Befehle zu generieren.',
    help: 'Befehlsreferenz', footer: 'Repeater Paketfilter-CLI - 2026',
    howto: 'Wie es funktioniert',
    target: 'Firmware',
    targetRepeater: 'DMC-Repeater',
    targetCompanion: 'Companion (DMC, Meshcomod)',
    companionIntro: 'Der Empfangsfilter der DMC-Companion-Filter- und Companion-Observer-Firmware (ab v1.18.0.1) und des Meshcomod (EV Fork)-Companions (Pre-Release). Füge die Befehle in die Befehlszeile der App ein; Hops, Rate, Kanäle, Hash und die Beobachtungsliste gibt es dort nicht.',
    repeaterOnly: 'nur Repeater',
    templates: 'Filtervorlagen',
    mostUsed: 'Meistgenutzte Befehle',
  },
})

/** The command reference of the help dialog. The last group is the payload type list. */
const HELP_GROUPS: HelpGroup[] = defineLabels([
  {
    rows: [
      { cmd: 'filter on', also: 'filter off', text: { nl: 'Filter in-/uitschakelen.', en: 'Enable/disable the filter.', de: 'Filter aktivieren/deaktivieren.' } },
      { cmd: 'filter reset', text: { nl: 'Terug naar de standaard: zet het filter uit en wist alle regels en lijsten.', en: 'Back to the defaults: turns the filter off and deletes all rules and lists.', de: 'Zurück zum Standard: schaltet den Filter aus und löscht alle Regeln und Listen.' } },
      { cmd: 'filter hops <type> <0–64>', repeaterOnly: true, text: { nl: 'Max. hops per payload-type.', en: 'Max hops per payload type.', de: 'Max. Hops pro Payload-Typ.' } },
      { cmd: 'filter rate <type> <limit> <secs> [soft]', repeaterOnly: true, text: { nl: 'Snelheidslimiet per type; optionele zachte grens laat vanaf daar willekeurig vallen.', en: 'Rate limit per type; optional soft cutoff drops probabilistically from there.', de: 'Ratenlimit pro Typ; optionale weiche Grenze verwirft ab dort zufällig.' } },
      { cmd: 'filter channel add [hash]|remove <#name|Public>', repeaterOnly: true, text: { nl: 'Blokkeer GRP_TXT-kanaal (vanaf 18 december 2026 ook GRP_DATA); met hash alleen op de hash-byte (vanaf v1.19.0).', en: 'Block a GRP_TXT channel (GRP_DATA too from 18 December 2026); with hash on the hash byte alone (from v1.19.0).', de: 'GRP_TXT-Kanal blockieren (ab 18. Dezember 2026 auch GRP_DATA); mit hash nur anhand des Hash-Bytes (ab v1.19.0).' } },
      { cmd: 'filter whitelist on|off', repeaterOnly: true, text: { nl: 'Groepstekst en groepsdata alleen op kanalen van de whitelist doorsturen; een lege lijst doet niets (dev-build vanaf 18 december 2026).', en: 'Relay group text and group data only on whitelisted channels; an empty list has no effect (dev build from 18 December 2026).', de: 'Gruppentext und Gruppendaten nur auf Kanälen der Whitelist weiterleiten; eine leere Liste wirkt nicht (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter whitelist add [hash]|remove <#name|Public|hex byte>', repeaterOnly: true, text: { nl: 'Kanaal op de whitelist zetten of eraf halen; een hash-byte (5A of 0x5a) voor een privékanaal, max. 16 (dev-build vanaf 18 december 2026).', en: 'Add or remove a whitelisted channel; a hash byte (5A or 0x5a) for a private channel, max 16 (dev build from 18 December 2026).', de: 'Kanal zur Whitelist hinzufügen oder entfernen; ein Hash-Byte (5A oder 0x5a) für einen privaten Kanal, max. 16 (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter whitelist limit <1–9999>|off', also: 'filter whitelist limit hour <0–23>', repeaterOnly: true, text: { nl: 'Kanalen buiten de whitelist zoveel groepspakketten per dag laten sturen; daarboven geblokkeerd tot na de volgende controle (dev-build vanaf 18 december 2026).', en: 'Let channels not on the whitelist send this many group packets a day; over it they stay blocked until after the next check (dev build from 18 December 2026).', de: 'Kanäle außerhalb der Whitelist so viele Gruppenpakete pro Tag senden lassen; darüber bleiben sie bis nach der nächsten Prüfung gesperrt (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter hash <1–3>', repeaterOnly: true, text: { nl: 'Min. path-hash bytes.', en: 'Min path-hash bytes.', de: 'Min. Pfad-Hash-Bytes.' } },
      { cmd: 'filter malformed on|off', text: { nl: 'Berichten met een ongeldig tijdstempel, lege tekst of ongeldige UTF-8 laten vallen.', en: 'Drop messages with an invalid timestamp, empty text or invalid UTF-8.', de: 'Nachrichten mit ungültigem Zeitstempel, leerem Text oder ungültigem UTF-8 verwerfen.' } },
      { cmd: 'filter dryrun on|off', repeaterOnly: true, text: { nl: 'Drops alleen tellen, wel doorsturen.', en: 'Count drops but keep forwarding.', de: 'Drops nur zählen, weiterhin weiterleiten.' } },
      { cmd: 'filter advert <0–720>', repeaterOnly: true, text: { nl: 'Advertentie per afzender hooguit eens per N uur.', en: 'Each origin’s advert at most once per N hours.', de: 'Advert jedes Absenders höchstens einmal pro N Stunden.' } },
      { cmd: 'filter age <1–10080>|off', text: { nl: 'Groepsteksten laten vallen waarvan de tijdstempel meer dan N minuten afwijkt (Meshcomod t/m pre8: alleen oudere).', en: 'Drop group texts stamped more than N minutes off (Meshcomod up to pre8: only older ones).', de: 'Gruppentexte verwerfen, deren Zeitstempel mehr als N Minuten abweicht (Meshcomod bis pre8: nur ältere).' } },
      { cmd: 'filter echo <1–1440>|off', text: { nl: 'Alleen companion: een kanaalbericht verbergen dat in de laatste N minuten al met dezelfde afzender en tekst is getoond. Helpt alleen jou, niet de mesh, en kan echte berichten verbergen (dev-build vanaf januari 2027).', en: 'Companion only: hide a channel message already shown in the last N minutes with the same sender and text. Helps only you, not the mesh, and can hide real messages (dev build from January 2027).', de: 'Nur Companion: eine Kanalnachricht ausblenden, die in den letzten N Minuten schon mit demselben Absender und Text angezeigt wurde. Hilft nur dir, nicht dem Mesh, und kann echte Nachrichten ausblenden (Dev-Build ab Januar 2027).' } },
      { cmd: 'filter path add|remove <hex>', text: { nl: 'Pad-prefix van een repeater blokkeren.', en: 'Block a repeater’s path prefix.', de: 'Pfad-Präfix eines Repeaters blockieren.' } },
      { cmd: 'filter path first <1–3>|off', repeaterOnly: true, text: { nl: 'Pad-prefixen alleen met de eerste hops vergelijken, waar een pakket de mesh binnenkwam; de lijst houdt 16 prefixen (dev-build vanaf 18 december 2026).', en: 'Match the path prefixes against the first hops only, where a packet entered the mesh; the list holds 16 prefixes (dev build from 18 December 2026).', de: 'Pfad-Präfixe nur mit den ersten Hops vergleichen, über die ein Paket ins Mesh kam; die Liste fasst 16 Präfixe (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter key add <hex 8–16> [secs]', also: 'filter key remove <hex> | list [from] | clear', repeaterOnly: true, text: { nl: 'Advertenties en logins van één node blokkeren of afremmen op zijn volledige sleutel; vóór alle andere regels (dev-build vanaf 18 december 2026).', en: 'Block or throttle the adverts and logins of one node by its full key; checked before every other rule (dev build from 18 December 2026).', de: 'Adverts und Logins eines Nodes über seinen vollen Schlüssel blockieren oder drosseln; vor allen anderen Regeln geprüft (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter forged add <hash,hash,…>', also: 'filter forged remove <hash,…> | list [from] | clear | run <2–8>', repeaterOnly: true, text: { nl: 'Kanaalfloods niet doorsturen waarvan de eerste hops (standaard 3) allemaal op je lijst met verzonnen hops staan (dev-build vanaf 26 december 2026).', en: 'Do not relay channel floods whose first hops (3 by default) are all on your list of made-up hops (dev build from 26 December 2026).', de: 'Kanal-Floods nicht weiterleiten, deren erste Hops (standardmäßig 3) alle auf deiner Liste erfundener Hops stehen (Dev-Build ab 26. Dezember 2026).' } },
      { cmd: 'filter sender|text add <pattern> [secs] [prob]', text: { nl: 'Afzender of tekst blokkeren, afremmen of doseren.', en: 'Block, throttle or dose a sender or text.', de: 'Absender oder Text blockieren, drosseln oder dosieren.' } },
      { cmd: '[a-z]  x{n,m}  .{n,m}  a|b  $  \\c', text: { nl: 'Patroonsyntax voor afzender- en tekstregels: een set, een aantal, willekeurige tekens, het een of het ander, einde, een letterlijk teken (repeater vanaf v1.19.0.1; companion alleen in dev-builds).', en: 'Pattern syntax for sender and text rules: a set, a count, any characters, either, end, a literal character (repeater from v1.19.0.1; companion in dev builds only).', de: 'Mustersyntax für Absender- und Textregeln: eine Menge, eine Anzahl, beliebige Zeichen, das eine oder andere, Ende, ein wörtliches Zeichen (Repeater ab v1.19.0.1; Companion nur in Dev-Builds).' } },
      { cmd: '\\s', text: { nl: 'Een spatie in een patroon; de CLI splitst op spaties. Bijv. .{0,64}\\s = naam eindigt op een spatie. Op oudere builds is \\s een letterlijke s (vanaf v1.19.0.1).', en: 'A space in a pattern, since the CLI splits at spaces. E.g. .{0,64}\\s = name ends in a space. On older builds \\s is a literal s (from v1.19.0.1).', de: 'Ein Leerzeichen im Muster, da die CLI an Leerzeichen trennt. Z. B. .{0,64}\\s = Name endet auf ein Leerzeichen. Auf älteren Builds ist \\s ein wörtliches s (ab v1.19.0.1).' } },
      { cmd: 'filter watch add|remove <#name>', repeaterOnly: true, text: { nl: '#kanaal leesbaar maken voor de regels.', en: 'Let the rules read a #channel.', de: '#Kanal für die Regeln lesbar machen.' } },
      { cmd: 'filter watch add <name> <32|64 hex>', repeaterOnly: true, text: { nl: 'Privékanaal met sleutel leesbaar maken; de sleutel wordt nooit meer getoond (vanaf v1.19.0.1).', en: 'Let the rules read a private channel by its key; the key is never shown again (from v1.19.0.1).', de: 'Privaten Kanal per Schlüssel lesbar machen; der Schlüssel wird nie wieder angezeigt (ab v1.19.0.1).' } },
      { cmd: 'filter allow add|remove <sender> [channel]', repeaterOnly: true, text: { nl: 'Afzender langs alle afzender- en tekstregels laten, op één kanaal of alle (vanaf v1.19.0.1).', en: 'Let a sender past every sender and text rule, on one channel or all (from v1.19.0.1).', de: 'Absender an allen Absender- und Textregeln vorbeilassen, auf einem Kanal oder allen (ab v1.19.0.1).' } },
      { cmd: 'filter snr <-30–20>|off', repeaterOnly: true, text: { nl: 'Floods onder deze SNR (dB, kwart-dB-stappen) niet doorsturen (vanaf v1.19.0.1).', en: 'Do not relay floods heard below this SNR (dB, quarter-dB steps) (from v1.19.0.1).', de: 'Floods unter diesem SNR (dB, Viertel-dB-Schritte) nicht weiterleiten (ab v1.19.0.1).' } },
      { cmd: 'filter hops unscoped <type> <0–64>|off', repeaterOnly: true, text: { nl: 'Tweede hop-limiet voor floods zonder scope (dev-build vanaf 18 december 2026).', en: 'A second hop limit for un-scoped floods (dev build from 18 December 2026).', de: 'Zweites Hop-Limit für Floods ohne Scope (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter multipart on|off', repeaterOnly: true, text: { nl: 'MULTIPART moet ook de hop-limieten van het gedragen type halen (dev-build vanaf 18 december 2026).', en: 'MULTIPART must also meet the hop limits of the type it carries (dev build from 18 December 2026).', de: 'MULTIPART muss auch die Hop-Limits des getragenen Typs einhalten (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter advert time on|off|<1–10080>', repeaterOnly: true, text: { nl: 'Herhaalde en vooruit gedateerde advertenties weggooien; het getal is de toegestane voorsprong in minuten (dev-build vanaf 18 december 2026).', en: 'Drop replayed and future-stamped adverts; the number is the allowed skew in minutes (dev build from 18 December 2026).', de: 'Wiederholte und vordatierte Adverts verwerfen; die Zahl ist die erlaubte Toleranz in Minuten (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter flow on|off|clear', repeaterOnly: true, text: { nl: 'Een tokenemmer per gesprek, vóór de snelheidslimieten per type (dev-build vanaf 18 december 2026).', en: 'A token bucket per conversation, ahead of the per-type rate limits (dev build from 18 December 2026).', de: 'Ein Token-Bucket pro Gespräch, vor den Ratenlimits pro Typ (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter flow <req|conv|group|anon> <burst> <secs>', repeaterOnly: true, text: { nl: 'Emmer van een klasse: burst 0-255 (0 = uit), bijvullen in 1-3600 s.', en: 'One class\'s bucket: burst 0-255 (0 = off), refill in 1-3600 s.', de: 'Bucket einer Klasse: Burst 0-255 (0 = aus), Auffüllen in 1-3600 s.' } },
      { cmd: 'filter flow direct on|off', also: 'filter flow acl <1–16>', repeaterOnly: true, text: { nl: 'Ook direct-gerouteerde pakketten begrenzen; vermenigvuldiger voor ACL-contacten.', en: 'Also limit direct-routed packets; multiplier for ACL contacts.', de: 'Auch direkt geroutete Pakete begrenzen; Multiplikator für ACL-Kontakte.' } },
      { cmd: 'filter flow sweep <1–8> <1–1440>|off', repeaterOnly: true, text: { nl: 'Eén sleutel mag per venster op hoogstens zoveel nodes inloggen (dev-build vanaf 18 december 2026).', en: 'One key may log in to at most this many nodes per window (dev build from 18 December 2026).', de: 'Ein Schlüssel darf sich pro Fenster bei höchstens so vielen Nodes anmelden (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter flow dead <1–50> <1–1440>|off', repeaterOnly: true, text: { nl: 'Na zoveel geflood verzoeken zonder antwoord nog één per zoveel minuten doorlaten (dev-build vanaf 18 december 2026).', en: 'After this many flooded requests without a reply, let one through per this many minutes (dev build from 18 December 2026).', de: 'Nach so vielen gefluteten Anfragen ohne Antwort nur noch eine pro so vielen Minuten durchlassen (Dev-Build ab 18. Dezember 2026).' } },
      { cmd: 'filter air', also: 'filter air clear | filter stats air gate', repeaterOnly: true, text: { nl: 'Zendtijd per buur over het afgelopen uur, drukste eerst (dev-build vanaf 26 december 2026).', en: 'Airtime per neighbour over the past hour, busiest first (dev build from 26 December 2026).', de: 'Sendezeit pro Nachbar in der letzten Stunde, der aktivste zuerst (Dev-Build ab 26. Dezember 2026).' } },
      { cmd: 'filter air gate on|off', also: 'filter air limit <1–100|auto>', repeaterOnly: true, text: { nl: 'Kanaalverkeer en advertenties van een buur boven de zendtijdlimiet niet doorsturen; auto is de wettelijke limiet (dev-build vanaf 26 december 2026).', en: 'Do not relay channel traffic and adverts from a neighbour over the airtime limit; auto is the legal limit (dev build from 26 December 2026).', de: 'Kanalverkehr und Adverts eines Nachbarn über dem Sendezeit-Limit nicht weiterleiten; auto ist das gesetzliche Limit (Dev-Build ab 26. Dezember 2026).' } },
      { cmd: 'filter loop on|off', repeaterOnly: true, text: { nl: 'Floods met dezelfde repeater twee keer in een pad met 2-/3-byte hashes niet doorsturen (dev-build vanaf 18 december 2026).', en: 'Do not relay floods with the same repeater twice in a 2-/3-byte hash path (dev build from 18 December 2026).', de: 'Floods mit demselben Repeater zweimal in einem Pfad mit 2-/3-Byte-Hashes nicht weiterleiten (Dev-Build ab 18. Dezember 2026).' } },
    ],
  },
  {
    title: { nl: 'Payload-types', en: 'Payload types', de: 'Payload-Typen' },
    rows: [
    ],
  },
])

export default function FilterCliPage() {
  const { lang, t } = useLang()
  const c = pickCopy(copy, lang)
  const { toasts, toast } = useToast()
  const [settings, setSettings] = useState(defaultFilterSettings)
  const [helpOpen, setHelpOpen] = useState(false)
  const [target, setTarget] = useState<'repeater' | 'companion'>('repeater')
  const features = target === 'companion' ? COMPANION_FILTER_FEATURES : ALL_FILTER_FEATURES

  const commands = useMemo(
    () => buildFilterCommands(settings, defaultFilterSettings(), features),
    [settings, features],
  )

  const copyAllText = commands.join('\n')

  return (
    <>
      <PageLayout>
        <PageHead lead={c.sub} actions={<><Link className="btn btn-sm" to="/filter-commands">{c.mostUsed} →</Link><Link className="btn btn-sm" to="/filter-guide">{c.howto} →</Link><Link className="btn btn-sm" to="/filter-templates">{c.templates} →</Link></>} />
        <div className="fw-banner">
          <span className="fw-banner-icon">🇳🇱</span>
          <div className="fw-banner-text">
            <strong>{target === 'companion' ? 'DMC Companion, Meshcomod (EV Fork)' : c.bannerTitle}</strong>
            <p>{target === 'companion' ? c.companionIntro : c.bannerSub}</p>
          </div>
          <a href="https://dutchmeshcore.nl" target="_blank" rel="noopener noreferrer">dutchmeshcore.nl</a>
        </div>


        <div className="wiki-controls">
          <label className="wiki-control-label">{c.target}</label>
          <div className="tabs" role="tablist">
            {(['repeater', 'companion'] as const).map(id => (
              <button
                key={id}
                role="tab"
                aria-selected={target === id}
                onClick={() => setTarget(id)}
              >
                {id === 'repeater' ? c.targetRepeater : c.targetCompanion}
              </button>
            ))}
          </div>
        </div>

        <div className="note privacy-box"><span>ℹ</span><p>{c.intro}</p></div>

        <FilterSettingsForm value={settings} onChange={setSettings} features={features} />

        <FilterShareControls value={settings} onImport={setSettings} onToast={toast} />

        <div className="output-section">
          <div className="output-header">
            <SectionHeading id="commands" className="section-title">{c.output}</SectionHeading>
            <div className="output-actions">
              <button className="icon-btn" onClick={() => setHelpOpen(true)} title={c.help}>?</button>
              <CopyButton variant="primary" label={c.copyAll} text={copyAllText} disabled={commands.length === 0} />
            </div>
          </div>
          <div className="output-box">
            {commands.length === 0 ? (
              <p className="empty-msg">{c.empty}</p>
            ) : commands.map((line, index) => (
              <div key={index} className="cmd-line">
                <code>{line}</code>
                <CopyButton text={line} />
              </div>
            ))}
          </div>
        </div>

      </PageLayout>

      {helpOpen && (
        <div className="help-overlay open" role="dialog" aria-modal="true"
          onClick={e => { if (e.target === e.currentTarget) setHelpOpen(false) }}>
          <div className="help-dialog">
            <div className="help-dialog-head">
              <h3>{c.help}</h3>
              <button className="help-close-btn" onClick={() => setHelpOpen(false)} aria-label={t('close')}>×</button>
            </div>
            <div className="help-body">
              <HelpCmdTables groups={HELP_GROUPS} lang={lang} repeaterOnlyLabel={c.repeaterOnly} />
              <p>{PAYLOAD_TYPES.map(pt => `${String(pt.index).padStart(2, '0')}=${pt.name}`).join('  ')}</p>
</div>
          </div>
        </div>
      )}

      <Toast toasts={toasts} />
    </>
  )
}
