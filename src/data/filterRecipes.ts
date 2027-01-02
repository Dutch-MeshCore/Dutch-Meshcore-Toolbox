// The most used packet filter commands, by what you want to do, for the page #/filter-commands.
//
// `since` is the oldest DMC repeater release that has every command of the recipe as written. The
// patterns were run through the matcher of that release (examples/simple_repeater/SenderRules.h);
// v1.19.0 and older take the newer syntax as plain text without an error.
import { defineLabels } from '../locales'
import type { Texts } from '../components/page/HelpCmdTables'

export type Since = 'v1.17.1' | 'v1.18.0.1' | 'v1.19.0.1'

export interface Recipe {
  id: string
  title: Texts
  text: Texts
  code: string
  since: Since
  /** The command that takes it back. */
  undo?: string
}

export interface RecipeGroup {
  id: string
  title: Texts
  note?: Texts
  recipes: Recipe[]
}

export const RECIPE_GROUPS: RecipeGroup[] = defineLabels([
  {
    id: 'start',
    title: { nl: 'Veilig beginnen', en: 'Start safely', de: 'Sicher anfangen' },
    recipes: [
      {
        id: 'dry-run', since: 'v1.18.0.1',
        title: { nl: 'Eerst alleen tellen', en: 'Only count at first', de: 'Zuerst nur zählen' },
        text: {
          nl: 'Het filter telt wat het zou tegenhouden, maar stuurt alles nog door. Zo zie je zonder risico of een regel klopt.',
          en: 'The filter counts what it would stop, but still relays everything. That shows without risk whether a rule is right.',
          de: 'Der Filter zählt, was er aufhalten würde, leitet aber noch alles weiter. So siehst du ohne Risiko, ob eine Regel stimmt.',
        },
        code: 'filter dryrun on\nfilter on',
      },
      {
        id: 'for-real', since: 'v1.18.0.1',
        title: { nl: 'Echt gaan blokkeren', en: 'Start blocking', de: 'Wirklich blockieren' },
        text: {
          nl: 'Zien de tellers er goed uit? Dan zet je dry-run uit. Vergeet dit niet: zolang dry-run aanstaat, blokkeert het filter niets, ook niet na een herstart.',
          en: 'Do the counts look right? Then switch dry-run off. Do not forget this: while dry-run is on, the filter blocks nothing, also after a restart.',
          de: 'Sehen die Zähler gut aus? Dann schalte Dry-run aus. Vergiss das nicht: solange Dry-run an ist, blockiert der Filter nichts, auch nicht nach einem Neustart.',
        },
        code: 'filter dryrun off',
      },
      {
        id: 'basic', since: 'v1.18.0.1',
        title: { nl: 'Basisinstelling voor een gewone repeater', en: 'Basic settings for an ordinary repeater', de: 'Grundeinstellung für einen gewöhnlichen Repeater' },
        text: {
          nl: 'Gooit kapotte berichten op Public weg en laat hooguit 20 kanaalberichten en 20 directe berichten per minuut door. Filter on beperkt ook al het andere verkeer dat rondgaat: kanaalberichten tot 32 hops, de rest tot 8 hops, en per soort 5 pakketten per minuut (adverts 10). Is jouw repeater de enige verbinding voor een gebied? Begin dan met dry-run.',
          en: 'Drops broken messages on Public and lets through at most 20 channel messages and 20 direct messages a minute. Filter on also limits all other flooded traffic: channel messages to 32 hops, the rest to 8 hops, and 5 packets a minute of each kind (adverts 10). Is your repeater the only link for an area? Then start with dry-run.',
          de: 'Verwirft kaputte Nachrichten auf Public und lässt höchstens 20 Kanalnachrichten und 20 Direktnachrichten pro Minute durch. Filter on begrenzt auch allen anderen Flood-Verkehr: Kanalnachrichten bis 32 Hops, den Rest bis 8 Hops, und je Art 5 Pakete pro Minute (Adverts 10). Ist dein Repeater die einzige Verbindung für ein Gebiet? Dann fang mit Dry-run an.',
        },
        code: 'filter malformed on\nfilter rate 05 20 60\nfilter rate 02 20 60\nfilter hops 05 32\nfilter on',
      },
    ],
  },
  {
    id: 'sender',
    title: { nl: 'Eén afzender of tekst aanpakken', en: 'Deal with one sender or text', de: 'Einen Absender oder Text behandeln' },
    note: {
      nl: 'Deze regels werken alleen als het filter aanstaat. Zet het aan met filter on. Dat zet ook de standaardlimieten aan: zie de basisinstelling hierboven.',
      en: 'These rules only work while the filter is on. Switch it on with filter on. That also switches on the default limits: see the basic settings above.',
      de: 'Diese Regeln wirken nur, wenn der Filter an ist. Schalte ihn mit filter on ein. Das schaltet auch die Standardlimits ein: siehe die Grundeinstellung oben.',
    },
    recipes: [
      {
        id: 'block-sender', since: 'v1.18.0.1',
        title: { nl: 'Een bot blokkeren', en: 'Block a bot', de: 'Einen Bot blockieren' },
        text: {
          nl: 'Typ de naam precies zoals hij in het kanaal staat, met dezelfde hoofdletters.',
          en: 'Type the name exactly as it is in the channel, with the same capitals.',
          de: 'Schreib den Namen genau so, wie er im Kanal steht, mit denselben Großbuchstaben.',
        },
        code: 'filter sender add SpamBot',
        undo: 'filter sender remove SpamBot',
      },
      {
        id: 'name-start', since: 'v1.18.0.1',
        title: { nl: 'Alle namen die met iets beginnen', en: 'Every name that starts with something', de: 'Alle Namen, die mit etwas beginnen' },
        text: {
          nl: 'Een * aan het eind: dit pakt Bot1, Bot2 en Botje.',
          en: 'A * at the end: this takes Bot1, Bot2 and Botje.',
          de: 'Ein * am Ende: das trifft Bot1, Bot2 und Botje.',
        },
        code: 'filter sender add Bot*',
        undo: 'filter sender remove Bot*',
      },
      {
        id: 'name-space', since: 'v1.19.0.1',
        title: { nl: 'Een naam met een spatie', en: 'A name with a space', de: 'Ein Name mit Leerzeichen' },
        text: {
          nl: 'In een commando kan geen spatie in de naam staan. Schrijf daar \\s. Dit blokkeert "Jan Bot".',
          en: 'A command cannot have a space in the name. Write \\s there. This blocks "Jan Bot".',
          de: 'In einem Befehl kann kein Leerzeichen im Namen stehen. Schreib dort \\s. Das blockiert "Jan Bot".',
        },
        code: 'filter sender add Jan\\sBot',
        undo: 'filter sender remove Jan\\sBot',
      },
      {
        id: 'slow-sender', since: 'v1.18.0.1',
        title: { nl: 'Iemand afremmen in plaats van blokkeren', en: 'Slow someone down instead of blocking', de: 'Jemanden bremsen statt blockieren' },
        text: {
          nl: 'Het getal is in seconden: hier komt er hooguit één bericht per minuut van Bob door.',
          en: 'The number is in seconds: here at most one message a minute from Bob gets through.',
          de: 'Die Zahl ist in Sekunden: hier kommt höchstens eine Nachricht pro Minute von Bob durch.',
        },
        code: 'filter sender add Bob 60',
        undo: 'filter sender remove Bob',
      },
      {
        id: 'block-text', since: 'v1.18.0.1',
        title: { nl: 'Berichten met een bepaalde tekst', en: 'Messages with a certain text', de: 'Nachrichten mit einem bestimmten Text' },
        text: {
          nl: 'De tekst mag overal in het bericht staan. Met ^ ervoor telt alleen het begin: dit blokkeert berichten die met BEACON beginnen.',
          en: 'The text can be anywhere in the message. With ^ in front only the start counts: this blocks messages that begin with BEACON.',
          de: 'Der Text darf überall in der Nachricht stehen. Mit ^ davor zählt nur der Anfang: das blockiert Nachrichten, die mit BEACON beginnen.',
        },
        code: 'filter text add ^BEACON',
        undo: 'filter text remove ^BEACON',
      },
      {
        id: 'text-space', since: 'v1.19.0.1',
        title: { nl: 'Een tekst van meer woorden', en: 'A text of several words', de: 'Ein Text aus mehreren Wörtern' },
        text: {
          nl: 'Ook hier is \\s de spatie. Met | zet je meer teksten in één regel: dit blokkeert "koop nu" en "gratis".',
          en: 'Here too \\s is the space. With | one rule holds several texts: this blocks "koop nu" and "gratis".',
          de: 'Auch hier ist \\s das Leerzeichen. Mit | passen mehrere Texte in eine Regel: das blockiert "koop nu" und "gratis".',
        },
        code: 'filter text add koop\\snu|gratis',
        undo: 'filter text remove koop\\snu|gratis',
      },
      {
        id: 'watch', since: 'v1.18.0.1',
        title: { nl: 'Regels ook op een ander kanaal', en: 'Rules on another channel too', de: 'Regeln auch auf einem anderen Kanal' },
        text: {
          nl: 'Afzender- en tekstregels werken vanzelf alleen op Public. Zet een ander kanaal op de volglijst (hooguit 4), anders doet je regel daar niets.',
          en: 'Sender and text rules only work on Public by themselves. Put another channel on the watch list (at most 4), or your rule does nothing there.',
          de: 'Absender- und Textregeln wirken von sich aus nur auf Public. Setz einen anderen Kanal auf die Beobachtungsliste (höchstens 4), sonst tut deine Regel dort nichts.',
        },
        code: 'filter watch add #test',
        undo: 'filter watch remove #test',
      },
      {
        id: 'allow', since: 'v1.19.0.1',
        title: { nl: 'Iemand altijd doorlaten', en: 'Always let someone through', de: 'Jemanden immer durchlassen' },
        text: {
          nl: 'Deze afzender gaat langs al je afzender- en tekstregels.',
          en: 'This sender passes all your sender and text rules.',
          de: 'Dieser Absender kommt an allen deinen Absender- und Textregeln vorbei.',
        },
        code: 'filter allow add PA1XYZ',
        undo: 'filter allow remove PA1XYZ',
      },
    ],
  },
  {
    id: 'channel',
    title: { nl: 'Kanalen, adverts en repeaters', en: 'Channels, adverts and repeaters', de: 'Kanäle, Adverts und Repeater' },
    note: {
      nl: 'Deze regels werken alleen als het filter aanstaat. Zet het aan met filter on. Dat zet ook de standaardlimieten aan: zie de basisinstelling hierboven.',
      en: 'These rules only work while the filter is on. Switch it on with filter on. That also switches on the default limits: see the basic settings above.',
      de: 'Diese Regeln wirken nur, wenn der Filter an ist. Schalte ihn mit filter on ein. Das schaltet auch die Standardlimits ein: siehe die Grundeinstellung oben.',
    },
    recipes: [
      {
        id: 'mute-channel', since: 'v1.17.1',
        title: { nl: 'Een heel kanaal niet meer doorsturen', en: 'Stop relaying a whole channel', de: 'Einen ganzen Kanal nicht mehr weiterleiten' },
        text: {
          nl: 'Met het # ervoor.',
          en: 'With the # in front.',
          de: 'Mit dem # davor.',
        },
        code: 'filter channel add #bots',
        undo: 'filter channel remove #bots',
      },
      {
        id: 'old-messages', since: 'v1.18.0.1',
        title: { nl: 'Oude berichten die blijven rondgaan', en: 'Old messages that keep going round', de: 'Alte Nachrichten, die weiter kreisen' },
        text: {
          nl: 'Laat berichten vallen die meer dan 60 minuten oud zijn of meer dan 60 minuten in de toekomst liggen, op Public en op je volglijst. De klok van de repeater moet goed staan: controleer dat met clock.',
          en: 'Drops messages more than 60 minutes old, or stamped more than 60 minutes ahead, on Public and your watch list. The clock of the repeater must be right: check it with clock.',
          de: 'Verwirft Nachrichten, die älter als 60 Minuten sind oder mehr als 60 Minuten in der Zukunft liegen, auf Public und deiner Beobachtungsliste. Die Uhr des Repeaters muss stimmen: prüfe sie mit clock.',
        },
        code: 'filter age 60',
        undo: 'filter age off',
      },
      {
        id: 'adverts', since: 'v1.18.0.1',
        title: { nl: 'Minder adverts doorsturen', en: 'Relay fewer adverts', de: 'Weniger Adverts weiterleiten' },
        text: {
          nl: 'Van elke node gaat hooguit één advert per 24 uur door.',
          en: 'At most one advert per 24 hours from each node gets through.',
          de: 'Von jedem Node geht höchstens ein Advert pro 24 Stunden durch.',
        },
        code: 'filter advert 24',
        undo: 'filter advert 0',
      },
      {
        id: 'block-repeater', since: 'v1.18.0.1',
        title: { nl: 'Alles via één repeater blokkeren', en: 'Block everything through one repeater', de: 'Alles über einen Repeater blockieren' },
        text: {
          nl: 'Gebruik het begin van de sleutel van die repeater, liefst precies 4 tekens. Dat werkt op verkeer met 2 of 3 bytes per hop, niet op verkeer met 1 byte. Twee tekens werken overal, maar raken ook andere repeaters.',
          en: 'Use the start of the key of that repeater, preferably exactly 4 characters. That works on traffic with 2 or 3 bytes per hop, not on traffic with 1 byte. Two characters work everywhere, but hit other repeaters too.',
          de: 'Nimm den Anfang des Schlüssels dieses Repeaters, am besten genau 4 Zeichen. Das wirkt auf Verkehr mit 2 oder 3 Bytes pro Hop, nicht auf Verkehr mit 1 Byte. Zwei Zeichen wirken überall, treffen aber auch andere Repeater.',
        },
        code: 'filter path add A1B2',
        undo: 'filter path remove A1B2',
      },
    ],
  },
  {
    id: 'check',
    title: { nl: 'Controleren en terugdraaien', en: 'Check and undo', de: 'Prüfen und zurücknehmen' },
    recipes: [
      {
        id: 'status', since: 'v1.17.1',
        title: { nl: 'Staat het filter aan?', en: 'Is the filter on?', de: 'Ist der Filter an?' },
        text: {
          nl: 'Toont aan of uit, en hoeveel er is tegengehouden door hops, rate, kanaal, hash en malformed. Afzender- en tekstregels tellen hier niet mee: zie hieronder. Staat er (dry-run) achter, dan telt het filter alleen.',
          en: 'Shows on or off, and how much was stopped by hops, rate, channel, hash and malformed. Sender and text rules are not in these counts: see below. With (dry-run) behind it, the filter only counts.',
          de: 'Zeigt an oder aus und wie viel Hops, Rate, Kanal, Hash und Malformed aufgehalten haben. Absender- und Textregeln zählen hier nicht mit: siehe unten. Steht (dry-run) dahinter, zählt der Filter nur.',
        },
        code: 'filter',
      },
      {
        id: 'lists', since: 'v1.18.0.1',
        title: { nl: 'Mijn regels bekijken', en: 'See my rules', de: 'Meine Regeln ansehen' },
        text: {
          nl: 'Staat er .. achteraan, dan paste de lijst niet in het antwoord en zie je alleen het eerste deel.',
          en: 'With .. at the end the list did not fit the answer, and you only see the first part.',
          de: 'Steht .. am Ende, passte die Liste nicht in die Antwort, und du siehst nur den ersten Teil.',
        },
        code: 'filter sender list\nfilter text list\nfilter channel list',
      },
      {
        id: 'hits', since: 'v1.18.0.1',
        title: { nl: 'Hoe vaak raakte elke regel iets?', en: 'How often did each rule hit?', de: 'Wie oft hat jede Regel getroffen?' },
        text: {
          nl: 'Blijft een regel op 0 staan terwijl de spam doorgaat, dan staat het filter uit, klopt het patroon niet, of staat het kanaal niet op je volglijst.',
          en: 'If a rule stays at 0 while the spam goes on, the filter is off, the pattern is wrong, or the channel is not on your watch list.',
          de: 'Bleibt eine Regel bei 0, während der Spam weitergeht, ist der Filter aus, stimmt das Muster nicht oder der Kanal steht nicht auf deiner Beobachtungsliste.',
        },
        code: 'filter stats sender\nfilter stats text\nfilter stats channel',
      },
      {
        id: 'off', since: 'v1.17.1',
        title: { nl: 'Filter uit, regels bewaren', en: 'Filter off, keep the rules', de: 'Filter aus, Regeln behalten' },
        text: {
          nl: 'Alles gaat weer door. Met filter on staat het weer aan zoals het was.',
          en: 'Everything is relayed again. With filter on it is back as it was.',
          de: 'Alles wird wieder weitergeleitet. Mit filter on ist er wieder an wie vorher.',
        },
        code: 'filter off',
      },
      {
        id: 'reset', since: 'v1.17.1',
        title: { nl: 'Helemaal opnieuw beginnen', en: 'Start all over', de: 'Ganz neu anfangen' },
        text: {
          nl: 'Wist al je regels en zet het filter terug naar de standaard: uit. Dit kun je niet terugdraaien.',
          en: 'Erases all your rules and puts the filter back to its default: off. This cannot be undone.',
          de: 'Löscht alle deine Regeln und setzt den Filter auf den Standard zurück: aus. Das lässt sich nicht rückgängig machen.',
        },
        code: 'filter reset',
      },
    ],
  },
])

export interface SyntaxRow {
  write: string
  example: string
  since: Since
  text: Texts
}

export const SYNTAX: SyntaxRow[] = defineLabels([
  { write: '*', example: 'Bot*', since: 'v1.18.0.1', text: { nl: 'Alleen bij afzenders, aan het eind: de naam begint hiermee', en: 'Senders only, at the end: the name starts with this', de: 'Nur bei Absendern, am Ende: der Name beginnt damit' } },
  { write: '^', example: '^BEACON', since: 'v1.18.0.1', text: { nl: 'Alleen bij tekst, aan het begin: het bericht begint hiermee', en: 'Texts only, at the start: the message begins with this', de: 'Nur bei Text, am Anfang: die Nachricht beginnt damit' } },
  { write: '\\s', example: 'koop\\snu', since: 'v1.19.0.1', text: { nl: 'Een spatie', en: 'A space', de: 'Ein Leerzeichen' } },
  { write: 'a|b', example: '^ping$|^test$', since: 'v1.19.0.1', text: { nl: 'Het een of het ander', en: 'Either one', de: 'Das eine oder das andere' } },
  { write: '$', example: '!!!$', since: 'v1.19.0.1', text: { nl: 'Alleen bij tekst, aan het eind: het bericht eindigt hiermee', en: 'Texts only, at the end: the message ends with this', de: 'Nur bei Text, am Ende: die Nachricht endet damit' } },
  { write: '[0-9]', example: 'Bot[0-9]', since: 'v1.19.0.1', text: { nl: 'Eén teken uit deze reeks: Bot7 wel, Bot77 niet', en: 'One character from this range: Bot7 yes, Bot77 no', de: 'Ein Zeichen aus diesem Bereich: Bot7 ja, Bot77 nein' } },
  { write: '[^0-9]', example: 'Bot[^0-9]', since: 'v1.19.0.1', text: { nl: 'Eén teken dat hier niet in zit: BotX wel, Bot7 niet', en: 'One character not in this range: BotX yes, Bot7 no', de: 'Ein Zeichen, das nicht darin ist: BotX ja, Bot7 nein' } },
  { write: 'x{2,4}', example: 'Bot[0-9]{2,4}', since: 'v1.19.0.1', text: { nl: 'Het vorige teken 2 tot 4 keer: Bot12 tot en met Bot1234', en: 'The character before it 2 to 4 times: Bot12 up to Bot1234', de: 'Das Zeichen davor 2- bis 4-mal: Bot12 bis Bot1234' } },
  { write: '.{0,6}', example: '^BEACON.{0,6}#', since: 'v1.19.0.1', text: { nl: '0 tot 6 willekeurige tekens. Een punt zonder {} is gewoon een punt', en: '0 to 6 characters of any kind. A dot without {} is just a dot', de: '0 bis 6 beliebige Zeichen. Ein Punkt ohne {} ist einfach ein Punkt' } },
  { write: '\\', example: 'Bob\\*', since: 'v1.19.0.1', text: { nl: 'Het volgende teken letterlijk: hier de naam Bob*', en: 'The next character as it is: here the name Bob*', de: 'Das nächste Zeichen wörtlich: hier der Name Bob*' } },
])

export interface LimitRow {
  firmware: Texts
  syntax: Texts
  sender: string
  text: string
  rules: string
}

export const LIMITS: LimitRow[] = defineLabels([
  {
    firmware: { nl: 'v1.18.0.1 en v1.19.0', en: 'v1.18.0.1 and v1.19.0', de: 'v1.18.0.1 und v1.19.0' },
    syntax: { nl: 'Alleen * en ^', en: 'Only * and ^', de: 'Nur * und ^' },
    sender: '15', text: '23', rules: '8 + 8',
  },
  {
    firmware: { nl: 'v1.19.0.1 (stabiel)', en: 'v1.19.0.1 (stable)', de: 'v1.19.0.1 (stabil)' },
    syntax: { nl: 'Alles hierboven', en: 'Everything above', de: 'Alles oben' },
    sender: '15', text: '23', rules: '8 + 8',
  },
  {
    firmware: { nl: 'Dev-build vanaf 31 december 2026', en: 'Dev build from 31 December 2026', de: 'Dev-Build ab 31. Dezember 2026' },
    syntax: { nl: 'Alles hierboven', en: 'Everything above', de: 'Alles oben' },
    sender: '48', text: '64', rules: '64 + 64 (nRF52: 32 + 64)',
  },
  {
    firmware: { nl: 'Dezelfde dev-build op STM32', en: 'The same dev build on STM32', de: 'Derselbe Dev-Build auf STM32' },
    syntax: { nl: 'Alles hierboven', en: 'Everything above', de: 'Alles oben' },
    sender: '15', text: '23', rules: '8 + 8',
  },
])

export const ANSWERS: { answer: string; text: Texts }[] = defineLabels([
  { answer: 'Failed', text: { nl: 'De regel staat er al, de lijst is vol, of er is niets om weg te halen. Bekijk de lijst, bijvoorbeeld met filter sender list.', en: 'The rule is there already, the list is full, or there is nothing to remove. Look at the list, for example with filter sender list.', de: 'Die Regel gibt es schon, die Liste ist voll, oder es gibt nichts zu entfernen. Sieh dir die Liste an, zum Beispiel mit filter sender list.' } },
  { answer: 'error <pattern> max 23 chars', text: { nl: 'Te lang voor deze firmware. Gebruik een korter stuk van de tekst.', en: 'Too long for this firmware. Use a shorter part of the text.', de: 'Zu lang für diese Firmware. Nimm einen kürzeren Teil des Textes.' } },
  { answer: 'error bad <pattern> syntax', text: { nl: 'Er mist een haakje ] of }, of er staat niets naast een |.', en: 'A bracket ] or } is missing, or there is nothing next to a |.', de: 'Eine Klammer ] oder } fehlt, oder neben einem | steht nichts.' } },
  { answer: 'command error', text: { nl: 'Deze firmware kent het commando niet. Controleer de spelling, of werk je repeater bij.', en: 'This firmware does not know the command. Check the spelling, or update your repeater.', de: 'Diese Firmware kennt den Befehl nicht. Prüfe die Schreibweise oder aktualisiere deinen Repeater.' } },
  { answer: 'Unknown command', text: { nl: 'Op het commando filter: je repeater heeft geen DMC-firmware.', en: 'To the command filter: your repeater does not run DMC firmware.', de: 'Auf den Befehl filter: dein Repeater hat keine DMC-Firmware.' } },
])
