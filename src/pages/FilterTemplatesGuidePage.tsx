import { defineCopy, pickCopy } from '../locales'
import { Link } from 'react-router-dom'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import { REQUIRED_TEMPLATE_FIELDS } from '../lib/config/filterTemplates'

const REPO = 'https://github.com/Dutch-MeshCore/Dutch-Meshcore-Toolbox'

/** The example file shown on the page; the tests check it passes validateFilterTemplate. */
export const TEMPLATE_EXAMPLE = `{
  "$schema": "./schema.json",
  "type": "dmc-filter-template",
  "version": 1,
  "id": "my-hilltop",
  "name": { "en": "Hilltop", "nl": "Heuveltop", "de": "Hügel" },
  "description": { "en": "For a high repeater that hears a whole region." },
  "author": "PA1XYZ",
  "minFirmware": "v1.19.0.1-dev",
  "tags": ["hilltop"],
  "settings": {
    "enabled": true,
    "malformed": true,
    "advertHours": 24,
    "loopCheck": true,
    "perType": [null, null, null, null, { "rateLimit": 6, "rateSecs": 60 }]
  }
}`

const copy = defineCopy('filterTemplatesGuide', {
  en: {
    lead: 'How to add a ready-made filter template to the toolbox, so others can use it.',
    format_h: 'The file',
    format: 'A template is one JSON file in public/filter-templates/ in the toolbox repository. Its settings use the same model as the USB Setup filter panel and its shared filter files; any setting you leave out takes the firmware default. When the template is sent, the whole filter is set, so a setting you leave out is set back to its default on the radio.',
    fields_h: 'Required fields',
    fields: 'type is always "dmc-filter-template" and version is 1. id is lower-case words joined by dashes, and the file is named after it (busy-city.json has id "busy-city"). name and description are a string in English, or an object with en and optionally nl and de. author is your name or call sign. minFirmware is the oldest firmware the template is meant for, such as v1.19.0.1-dev. tags is a list of up to 8 lower-case words. settings must have enabled; everything else is optional. In perType, the list is indexed by payload type, and null keeps a type at its defaults. The full rules are in public/filter-templates/schema.json; point your editor at it for hints.',
    rules_h: 'What a template must not contain',
    rules: 'No private channel keys (watchKeys): a template in the repository is public. Only commands that exist in a merged DMC firmware: the test refuses a prefab template that needs a feature that is still in review, or one an STM32 repeater leaves out (whitelist, flow, watch, allow, key rules and the like), so a template works on every DMC repeater. A template about a rule the STM32 repeaters lack is possible: say so in its name and description, and add it to NOT_FOR_LITE in the test. No settings that only make sense for one radio, such as a path prefix of your own neighbour.',
    companion_h: 'A template for a companion',
    companion: 'Templates for the receive filter of a companion go in public/filter-templates/companion/, which has its own index.json. The file is the same, with "$schema": "../schema.json". Its settings can only have enabled, malformed, ageMins, paths, pathFirst, senders, texts, allows (without a channel), keyRules, forgedHops and forgedRun, with at most 8 of each kind of rule. A name rule can be 48 bytes and a text rule 64, but older firmware and STM32 keep only 15 and 23: say so in the description if yours are longer. The web page on a companion loads this folder by itself and adds the template to the rules of the user.',
    export_h: 'Start from a radio',
    export: 'The easiest way: set the filter on a repeater with USB Setup or the commands from Set up the packet filter, test it in dry-run, then open Filter templates, connect the radio and use "Save this radio\'s filter as a template". Fill in a name, your name and the firmware, and download. Open the file, write a clear description (what kind of repeater it is for, and what it drops), and keep only the settings that matter: delete lines that are at their default.',
    test_h: 'Test it locally',
    test: 'Put the file in public/filter-templates/ and add its file name to the templates list in public/filter-templates/index.json. Then run "npm run dev", open #/filter-templates and check that it shows, that "Show commands" lists what you expect, and that it imports to a radio. Run "npx vitest run src/test/filterTemplates.test.ts": it checks every file in the folder against the schema, that the index lists every file, that the id matches the file name, that there are no keys and that a dmc-dev build supports every command. Finish with "npm run test:run" and "npm run build".',
    pr_h: 'Open a pull request',
    pr: 'Fork the repository, add your file and the index line on a branch named like enhancement/main-template-my-hilltop, and open a pull request into main. Do not commit the docs/ folder: npm run build writes into it, and it is updated on deploy. Say in the description which repeaters you ran the template on and for how long, and paste a filter stats summary from dry-run if you have one.',
    review_h: 'What reviewers check',
    review: 'The tests pass. The name and description say who the template is for and what it drops, and match the settings. The limits are sensible for a whole region, not tuned to one radio, and nothing would cut off a repeater that is the only link for some nodes. A template that drops much should come with dry-run on, or say clearly to try it in dry-run first. Translations into Dutch and German are welcome but not required.',
    go: 'Filter templates',
    repo: 'Toolbox repository',
  },
  nl: {
    lead: 'Hoe je een kant-en-klaar filtersjabloon aan de toolbox toevoegt, zodat anderen het kunnen gebruiken.',
    format_h: 'Het bestand',
    format: 'Een sjabloon is één JSON-bestand in public/filter-templates/ in de toolbox-repository. De instellingen gebruiken hetzelfde model als het filterpaneel van USB Setup en zijn gedeelde filterbestanden; een instelling die je weglaat, krijgt de standaard van de firmware. Bij het versturen wordt het hele filter ingesteld, dus een instelling die je weglaat, gaat op de radio terug naar de standaard.',
    fields_h: 'Verplichte velden',
    fields: 'type is altijd "dmc-filter-template" en version is 1. id bestaat uit kleine letters en woorden met streepjes ertussen, en het bestand heet ernaar (busy-city.json heeft id "busy-city"). name en description zijn een Engelse tekst, of een object met en en eventueel nl en de. author is je naam of roepnaam. minFirmware is de oudste firmware waarvoor het sjabloon bedoeld is, zoals v1.19.0.1-dev. tags is een lijst van maximaal 8 woorden in kleine letters. settings moet enabled hebben; de rest is optioneel. In perType is de lijst geordend op pakkettype, en null laat een type op de standaard. De volledige regels staan in public/filter-templates/schema.json; wijs je editor ernaar voor hints.',
    rules_h: 'Wat er niet in een sjabloon mag',
    rules: 'Geen privékanaalsleutels (watchKeys): een sjabloon in de repository is openbaar. Alleen opdrachten die in samengevoegde DMC-firmware bestaan: de test weigert een sjabloon dat een functie nodig heeft die nog in review is, of een die een STM32-repeater weglaat (whitelist, flow, watch, allow, sleutelregels en dergelijke), zodat een sjabloon op elke DMC-repeater werkt. Een sjabloon over een regel die STM32-repeaters missen kan wel: vermeld dat in de naam en de beschrijving, en zet het in NOT_FOR_LITE in de test. Geen instellingen die maar voor één radio zinvol zijn, zoals een pad-prefix van je eigen buur.',
    companion_h: 'Een sjabloon voor een companion',
    companion: 'Sjablonen voor het ontvangstfilter van een companion komen in public/filter-templates/companion/, met een eigen index.json. Het bestand is hetzelfde, met "$schema": "../schema.json". De instellingen kunnen alleen enabled, malformed, ageMins, paths, pathFirst, senders, texts, allows (zonder kanaal), keyRules, forgedHops en forgedRun hebben, met hoogstens 8 van elke soort regel. Een naamregel kan 48 bytes zijn en een tekstregel 64, maar oudere firmware en STM32 houden er maar 15 en 23: zeg het in de beschrijving als die van jou langer zijn. De webpagina op een companion laadt deze map zelf en voegt het sjabloon toe aan de regels van de gebruiker.',
    export_h: 'Begin bij een radio',
    export: 'De makkelijkste weg: stel het filter in op een repeater met USB Setup of de opdrachten van Pakketfilter instellen, test het in dry-run, open dan Filtersjablonen, verbind de radio en gebruik "Het filter van deze radio als sjabloon bewaren". Vul een naam, je eigen naam en de firmware in en download. Open het bestand, schrijf een duidelijke beschrijving (voor wat voor repeater het is en wat het weggooit) en houd alleen de instellingen die ertoe doen: verwijder regels die op hun standaard staan.',
    test_h: 'Lokaal testen',
    test: 'Zet het bestand in public/filter-templates/ en voeg de bestandsnaam toe aan de templates-lijst in public/filter-templates/index.json. Draai dan "npm run dev", open #/filter-templates en controleer dat het verschijnt, dat "Opdrachten tonen" laat zien wat je verwacht en dat het naar een radio te importeren is. Draai "npx vitest run src/test/filterTemplates.test.ts": die controleert elk bestand in de map tegen het schema, dat de index elk bestand noemt, dat de id gelijk is aan de bestandsnaam, dat er geen sleutels in staan en dat een dmc-dev-build elke opdracht kent. Sluit af met "npm run test:run" en "npm run build".',
    pr_h: 'Een pull request openen',
    pr: 'Fork de repository, voeg je bestand en de regel in de index toe op een branch met een naam als enhancement/main-template-my-hilltop, en open een pull request naar main. Commit de map docs/ niet: npm run build schrijft erin, en hij wordt bij de deploy bijgewerkt. Vermeld in de beschrijving op welke repeaters je het sjabloon hebt gedraaid en hoe lang, en plak een samenvatting van filter stats uit dry-run als je die hebt.',
    review_h: 'Wat reviewers controleren',
    review: 'De tests slagen. De naam en beschrijving zeggen voor wie het sjabloon is en wat het weggooit, en kloppen met de instellingen. De limieten zijn redelijk voor een hele regio en niet afgestemd op één radio, en niets snijdt een repeater af die voor sommige nodes de enige verbinding is. Een sjabloon dat veel weggooit, komt met dry-run aan, of zegt duidelijk dat je het eerst in dry-run probeert. Vertalingen in het Nederlands en Duits zijn welkom maar niet verplicht.',
    go: 'Filtersjablonen',
    repo: 'Toolbox-repository',
  },
  de: {
    lead: 'Wie du der Toolbox eine fertige Filtervorlage hinzufügst, damit andere sie nutzen können.',
    format_h: 'Die Datei',
    format: 'Eine Vorlage ist eine JSON-Datei in public/filter-templates/ im Toolbox-Repository. Ihre Einstellungen nutzen dasselbe Modell wie das Filter-Panel im USB-Setup und seine geteilten Filterdateien; eine weggelassene Einstellung bekommt den Firmware-Standard. Beim Senden wird der ganze Filter gesetzt, eine weggelassene Einstellung geht auf dem Funkgerät also auf den Standard zurück.',
    fields_h: 'Pflichtfelder',
    fields: 'type ist immer "dmc-filter-template" und version ist 1. id besteht aus Kleinbuchstaben und Wörtern mit Bindestrichen, und die Datei heißt danach (busy-city.json hat die id "busy-city"). name und description sind ein englischer Text oder ein Objekt mit en und optional nl und de. author ist dein Name oder Rufzeichen. minFirmware ist die älteste Firmware, für die die Vorlage gedacht ist, etwa v1.19.0.1-dev. tags ist eine Liste von bis zu 8 kleingeschriebenen Wörtern. settings muss enabled enthalten; alles andere ist optional. In perType ist die Liste nach Pakettyp geordnet, und null lässt einen Typ beim Standard. Die vollständigen Regeln stehen in public/filter-templates/schema.json; richte deinen Editor darauf aus, um Hinweise zu bekommen.',
    rules_h: 'Was nicht in eine Vorlage gehört',
    rules: 'Keine privaten Kanalschlüssel (watchKeys): eine Vorlage im Repository ist öffentlich. Nur Befehle, die es in zusammengeführter DMC-Firmware gibt: der Test lehnt eine Vorlage ab, die eine Funktion braucht, die noch im Review ist oder die ein STM32-Repeater weglässt (Whitelist, Flow, Watch, Allow, Schlüsselregeln und ähnliche), damit eine Vorlage auf jedem DMC-Repeater funktioniert. Eine Vorlage zu einer Regel, die STM32-Repeatern fehlt, ist möglich: Nenne das im Namen und in der Beschreibung, und trage sie im Test in NOT_FOR_LITE ein. Keine Einstellungen, die nur für ein Funkgerät Sinn ergeben, etwa ein Pfad-Präfix deines eigenen Nachbarn.',
    companion_h: 'Eine Vorlage für einen Companion',
    companion: 'Vorlagen für den Empfangsfilter eines Companions kommen nach public/filter-templates/companion/, mit einer eigenen index.json. Die Datei ist dieselbe, mit "$schema": "../schema.json". Ihre Einstellungen können nur enabled, malformed, ageMins, paths, pathFirst, senders, texts, allows (ohne Kanal), keyRules, forgedHops und forgedRun enthalten, mit höchstens 8 von jeder Art Regel. Eine Namensregel darf 48 Bytes lang sein und eine Textregel 64, aber ältere Firmware und STM32 behalten nur 15 und 23: Sag es in der Beschreibung, wenn deine länger sind. Die Webseite auf einem Companion lädt diesen Ordner selbst und fügt die Vorlage den Regeln des Nutzers hinzu.',
    export_h: 'Von einem Funkgerät ausgehen',
    export: 'Am einfachsten: stelle den Filter auf einem Repeater mit dem USB-Setup oder den Befehlen von Paketfilter einstellen ein, teste ihn im Dry-run, öffne dann Filtervorlagen, verbinde das Funkgerät und nutze "Den Filter dieses Funkgeräts als Vorlage speichern". Name, deinen Namen und die Firmware ausfüllen und herunterladen. Öffne die Datei, schreib eine klare Beschreibung (für welche Art Repeater und was sie verwirft) und behalte nur die wichtigen Einstellungen: lösche Zeilen, die auf dem Standard stehen.',
    test_h: 'Lokal testen',
    test: 'Lege die Datei in public/filter-templates/ ab und füge ihren Dateinamen zur templates-Liste in public/filter-templates/index.json hinzu. Starte dann "npm run dev", öffne #/filter-templates und prüfe, dass sie erscheint, dass "Befehle zeigen" das Erwartete zeigt und dass sie sich auf ein Funkgerät importieren lässt. Führe "npx vitest run src/test/filterTemplates.test.ts" aus: er prüft jede Datei im Ordner gegen das Schema, dass der Index jede Datei nennt, dass die id dem Dateinamen entspricht, dass keine Schlüssel enthalten sind und dass ein dmc-dev-Build jeden Befehl kennt. Zum Schluss "npm run test:run" und "npm run build".',
    pr_h: 'Einen Pull Request öffnen',
    pr: 'Forke das Repository, füge deine Datei und die Zeile im Index auf einem Branch wie enhancement/main-template-my-hilltop hinzu und öffne einen Pull Request nach main. Committe den Ordner docs/ nicht: npm run build schreibt hinein, und er wird beim Deploy aktualisiert. Schreib in die Beschreibung, auf welchen Repeatern du die Vorlage wie lange betrieben hast, und füge eine Zusammenfassung von filter stats aus dem Dry-run ein, wenn du eine hast.',
    review_h: 'Was Reviewer prüfen',
    review: 'Die Tests laufen durch. Name und Beschreibung sagen, für wen die Vorlage ist und was sie verwirft, und passen zu den Einstellungen. Die Limits sind für eine ganze Region sinnvoll und nicht auf ein Funkgerät abgestimmt, und nichts schneidet einen Repeater ab, der für einige Nodes die einzige Verbindung ist. Eine Vorlage, die viel verwirft, kommt mit Dry-run an oder sagt klar, sie zuerst im Dry-run zu testen. Übersetzungen ins Niederländische und Deutsche sind willkommen, aber nicht nötig.',
    go: 'Filtervorlagen',
    repo: 'Toolbox-Repository',
  },
} as const)

const SECTIONS = ['format', 'fields', 'rules', 'companion', 'export', 'test', 'pr', 'review'] as const

export default function FilterTemplatesGuidePage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  return (
    <PageLayout>
      <PageHead
        lead={c.lead}
        actions={<>
          <Link className="btn btn-sm" to="/filter-templates">{c.go} →</Link>
          <a className="btn btn-sm" href={REPO} target="_blank" rel="noopener noreferrer">{c.repo}</a>
        </>}
      />
      {SECTIONS.map(id => (
        <div key={id} className="panel">
          <SectionHeading id={id} className="panel-legend">{c[`${id}_h`]}</SectionHeading>
          <p>{c[id]}</p>
          {id === 'fields' && <p><code>{REQUIRED_TEMPLATE_FIELDS.join(', ')}</code></p>}
          {id === 'format' && <pre className="output-box"><code>{TEMPLATE_EXAMPLE}</code></pre>}
        </div>
      ))}
    </PageLayout>
  )
}
