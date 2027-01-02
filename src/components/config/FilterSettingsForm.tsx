import { defineCopy, pickCopy } from '../../locales'
import { useState } from 'react'
import {
  PAYLOAD_TYPES, cloneFilterSettings, isValidBlockedChannel, isValidPathPrefix, ALL_FILTER_FEATURES,
  FILTER_RATE_SECS_MAX,
  FILTER_CHANNEL_MAX, FILTER_RULE_MAX, FILTER_WATCH_MAX,
  FILTER_SENDER_LEN, FILTER_TEXT_LEN, FILTER_ADVERT_MAX_HOURS, FILTER_AGE_MAX_MINS,
  FILTER_ALLOW_MAX, FILTER_SNR_MIN, FILTER_SNR_MAX, FILTER_WHITELIST_MAX,
  normalizeWhitelistEntry, isWhitelistHashByte,
  FILTER_ADVERT_SKEW_MAX, FILTER_FLOW_BURST_MAX, FILTER_FLOW_SECS_MAX, FILTER_FLOW_ACL_MAX, FLOW_CLASSES,
  FILTER_WHITELIST_LIMIT_MAX, FILTER_PATH_FIRST_MAX, FILTER_KEY_MAX, FILTER_KEY_MAX_DIGITS,
  FILTER_SWEEP_TARGETS_MAX, FILTER_DEAD_REQUESTS_MAX, FILTER_GUARD_MINS_MAX, FILTER_AIR_LIMIT_MAX, filterPathMax,
  FILTER_FORGED_MAX, FILTER_FORGED_RUN_MIN, FILTER_FORGED_RUN_MAX, FORGED_HOPS_NL, splitForgedHops,
  isValidKeyPrefix,
  isValidWatchKey, isValidPrivateWatchName, isValidAllowSender, isValidAllowChannel, isPrivateWatch, normalizeSnr,
  type FilterSettings, type FilterFeatures, type FilterListKind, type FilterRule, type AdvertCache, type AirMeter, type KeyRule,
} from '../../lib/config/filterCommands'
import { useLang } from '../../hooks/useLang'
import FilterEchoField from './FilterEcho'

interface Props {
  value: FilterSettings
  onChange: (next: FilterSettings) => void
  /** Features the connected firmware supports; omit for the generator (all features). */
  features?: FilterFeatures
  /** The advert window's cache fill as the node reported it. */
  advertCache?: AdvertCache | null
  /** The airtime per neighbour as the node reported it. */
  airMeter?: AirMeter | null
}

const copy = defineCopy('filterSettings', {
  en: {
    enable: 'Enable packet filter',
    dryrun: 'Dry-run: count drops but keep forwarding',
    minHash: 'Min path-hash bytes (1–3)',
    malformed: 'Check Public messages (timestamp, empty, invalid UTF-8)',
    blocked: 'Blocked channels',
    hashOnly: 'Hash only',
    hashOnlyTitle: 'Block every channel with the same hash byte',
    hashOnlyHint: 'A blocked channel matches by its key. "Hash only" blocks every channel that shares its hash byte (about 1 in 256). Firmware without this option would block a channel named "hash" instead: it needs a DMC dev build from 1 December 2026 or newer.',
    none: 'None',
    clipped: 'The whole list could not be read, so it can only be changed with commands.',
    clippedRates: 'The node could not send the whole table. The rate limits in the empty fields can only be changed with commands.',
    channelPlaceholder: '#channel or Public',
    add: 'Add',
    advanced: 'Advanced – per payload type',
    colType: 'Type',
    colHops: 'Max hops (0–64)',
    colRate: 'Rate limit',
    colWindow: 'Window (s)',
    colSoft: 'Soft cutoff (0 = off)',
    remove: 'Remove {ch}',
    advertHours: 'Advert window per origin (hours, 0 = off)',
    ageMins: 'Message age limit (minutes, 0 = off)',
    ageHint: 'Applies to the past and the future. Needs a set clock on the repeater; inactive until then.',
    rules: 'Paths, senders & text rules',
    paths: 'Blocked path prefixes',
    pathPlaceholder: 'hex, e.g. A1B2',
    watch: 'Watched #channels (Public is always read)',
    watchPlaceholder: '#channel',
    senders: 'Sender rules',
    texts: 'Text rules',
    senderPlaceholder: 'Name or Prefix*',
    textPlaceholder: 'word or ^start',
    colPattern: 'Pattern',
    colSecs: 'Throttle (s, 0 = block)',
    colProb: 'Applies to (%)',
    rulesHint: 'Rules are checked top to bottom; the first rule that decides drops the message.',
    cEnable: 'Enable receive filter',
    cNotice: 'Companion receive filter: malformed, too old and blocked-path messages are dropped; sender and text rules only hide a message from the app, it is still repeated when repeat is on.',
    cMalformed: 'Drop malformed group text (bad timestamp, empty, invalid UTF-8) on every channel',
    cAgeHint: 'Needs a set clock on the companion (the app usually sets it); inactive until then.',
    cRulesHint: 'Rules are checked top to bottom; the first rule that decides hides the message.',
    snr: 'Min SNR to relay a flood (dB, -30 to 20, empty = off)',
    snrHint: 'Quarter-dB steps. A repeater at the edge of the mesh may be the only one that hears a weak node: try it in dry-run first.',
    loop: 'Loop check: drop floods that went round a loop of repeaters',
    loopHint: 'Drops a flood whose path holds the same repeater twice. Only 2- and 3-byte path hashes are checked; 1-byte hashes collide too often to show a loop.',
    advertTime: 'Advert time check: drop replayed and future-stamped adverts',
    advertSkew: 'Max minutes ahead (1–10080)',
    advertTimeHint: 'Drops an advert not newer than the last one relayed from its origin, or stamped further ahead than this. The "ahead" half needs a set clock on the repeater.',
    multipart: 'Multipart check: MULTIPART must also meet the hop limits of the type it carries',
    colUnscoped: 'Un-scoped max hops (empty = off)',
    flow: 'Per-flow limits: a token bucket per conversation',
    flowDirect: 'Also limit direct-routed packets',
    flowAcl: 'ACL contact multiplier (1–16)',
    flowClass: 'Class',
    flowBurst: 'Burst (0 = class off)',
    flowSecs: 'Refill (s, 1–3600)',
    flowHint: 'req = requests and responses, conv = direct messages and paths, group = group text per channel and first hop, anon = logins. Checked before the per-type rate limits; try it in dry-run first.',
    whitelistEnable: 'Channel whitelist: relay group messages only on the listed channels',
    whitelist: 'Whitelisted channels',
    whitelistPlaceholder: '#channel, Public or hash byte (5A)',
    whitelistHashTitle: 'Let every channel with the same hash byte through',
    whitelistHint: 'With the whitelist on and not empty, group text and group data are relayed only on a listed channel; Public too only when listed. A hash byte (for a private channel) always matches on the byte alone. The blocked channels are checked first. An empty whitelist has no effect.',
    advertCache: 'Cache: {n} of {m} origins this window',
    privateTitle: 'Private channel (by key)',
    privateName: 'Name',
    privateKey: 'Key (32 or 64 hex)',
    privateAdd: 'Add private channel',
    privateHint: 'The key goes to the node on Save and is never shown again. It is stored on the node like a companion stores its channel keys; it is not in a backup or a shared file.',
    privateMark: 'key',
    allows: 'Allow exceptions',
    allowSender: 'Sender pattern',
    allowChannel: 'Channel (empty = any)',
    allowHint: 'An exception lets a sender past every sender and text rule, on one channel or all. Rate limits, the age limit and channel blocking still apply.',
    patternHint: 'Patterns: [a-z] or [^0-9] one character from a set, x{2,4} a count, .{0,6} any characters, a|b either, $ at the end of a text rule, \\s a space (dev build from 12 December 2026), \\c the character c literally.',
    liteNote: 'This radio runs a small-flash (STM32) build. It leaves out the per-flow limits, login sweep and dead-target hold, channel whitelist, advert time check, un-scoped hop limits, multipart check, watch list, allow exceptions, first-hops path matching, full-key rules, the made-up hops list and the airtime gate per neighbour, so they are not shown here. Everything else works as on other repeaters.',
    whitelistLimit: 'Daily limit for unlisted channels (group packets a day, 0 = off)',
    whitelistLimitHour: 'Daily check (UTC hour, 0–23)',
    whitelistLimitHint: 'Lets an unlisted channel send this many group packets a day. One that goes over stays blocked until the day after the next check. Channels are counted by hash byte, so channels that share one share the budget. Needs the whitelist on and not empty.',
    pathFirst: 'Match the path prefixes against',
    pathFirstAny: 'every hop',
    pathFirst1: 'the first hop only',
    pathFirstN: 'the first {n} hops only',
    pathFirstHint: 'The first hops are the repeaters where a packet entered the mesh. Matching only those drops traffic from an area without hitting traffic that just passes through it. The sender writes the start of the path, so this cuts down a nuisance; it is no proof of origin.',
    sweepTargets: 'Login sweep: nodes one key may log in to (0 = off, 1–8)',
    sweepMins: 'Sweep window (minutes, 1–1440)',
    deadRequests: 'Dead targets: requests without a reply before the flow is held (0 = off, 1–50)',
    deadMins: 'Hold: one request per (minutes, 1–1440)',
    guardHint: 'The sweep check stops one key logging in to node after node; nodes on the access list are exempt. The dead-target hold lets a flooded request flow that gets no reply through once per hold time.',
    keys: 'Full-key rules (adverts and logins)',
    keyPlaceholder: 'key prefix, 8–16 hex',
    keySecs: 'Throttle (s, 0 = block)',
    keysHint: 'Matches the start of the full public key an advert or login carries, so it hits one node, not everyone that shares its hash byte. The longest matching prefix decides. Checked before every other rule, also for direct-routed logins.',
    airGate: 'Airtime gate: stop relaying channel messages and adverts from a neighbour over the airtime limit',
    airLimit: 'Airtime limit (% of an hour, 0 = auto: the legal limit)',
    airHeard: 'Past hour: {list}',
    airNone: 'Past hour: no neighbours heard yet',
    airOver: 'over',
    airNoLimit: 'This frequency has no legal limit, so the gate does nothing until you set one.',
    airHint: 'The repeater measures how long each neighbour transmits. Direct messages, logins and channels on an active whitelist still pass. A busy, well-placed repeater mostly sends other people\'s traffic, and a message dropped here is not relayed when it arrives another way: watch the numbers for a few days first.',
    forged: 'Made-up hops (channel floods)',
    forgedPlaceholder: 'hop hashes, e.g. 011E,01C8',
    forgedRun: 'Hops from the start that must all be listed (2–8, default 3)',
    forgedBad: 'Not a hash of 4 or 6 hex digits: {list}. Nothing was added.',
    forgedFull: 'That is more than the {n} hashes that fit. Nothing was added.',
    forgedNl: 'Add the list for the Dutch spam generator ({n})',
    forgedHint: 'Drops a channel message or channel data when its first hops are all on this list: a spam generator puts hops it never took in front of its path. These are real repeaters, so a sender whose traffic really starts at that many of them in a row is dropped too. A lower number of hops catches more genuine messages. Try it in dry-run first, and take out the hashes that real routes near you start with. Paths with 1-byte hops never match.',
  },
  nl: {
    enable: 'Pakketfilter inschakelen',
    dryrun: 'Dry-run: drops tellen maar wel doorsturen',
    minHash: 'Min. path-hash bytes (1–3)',
    malformed: 'Public-berichten controleren (tijdstempel, leeg, ongeldige UTF-8)',
    blocked: 'Geblokkeerde kanalen',
    hashOnly: 'Alleen hash',
    hashOnlyTitle: 'Blokkeer elk kanaal met dezelfde hash-byte',
    hashOnlyHint: 'Een geblokkeerd kanaal wordt herkend aan zijn sleutel. "Alleen hash" blokkeert elk kanaal met dezelfde hash-byte (ongeveer 1 op 256). Firmware zonder deze optie zou een kanaal met de naam "hash" blokkeren: er is een DMC-dev-build van 1 december 2026 of nieuwer nodig.',
    none: 'Geen',
    clipped: 'De hele lijst kon niet gelezen worden; hij is daarom alleen met opdrachten te wijzigen.',
    clippedRates: 'De node kon niet de hele tabel sturen. De snelheidslimieten in de lege velden zijn alleen met opdrachten te wijzigen.',
    channelPlaceholder: '#kanaal of Public',
    add: 'Toevoegen',
    advanced: 'Geavanceerd – per payload-type',
    colType: 'Type',
    colHops: 'Max. hops (0–64)',
    colRate: 'Snelheidslimiet',
    colWindow: 'Venster (s)',
    colSoft: 'Zachte grens (0 = uit)',
    remove: '{ch} verwijderen',
    advertHours: 'Advertentievenster per afzender (uren, 0 = uit)',
    ageMins: 'Maximale berichtleeftijd (minuten, 0 = uit)',
    ageHint: 'Geldt voor verleden en toekomst. Werkt pas als de klok van de repeater is ingesteld.',
    rules: 'Paden, afzenders & tekstregels',
    paths: 'Geblokkeerde pad-prefixen',
    pathPlaceholder: 'hex, bijv. A1B2',
    watch: 'Gevolgde #kanalen (Public wordt altijd gelezen)',
    watchPlaceholder: '#kanaal',
    senders: 'Afzenderregels',
    texts: 'Tekstregels',
    senderPlaceholder: 'Naam of Prefix*',
    textPlaceholder: 'woord of ^begin',
    colPattern: 'Patroon',
    colSecs: 'Afremmen (s, 0 = blokkeren)',
    colProb: 'Geldt voor (%)',
    rulesHint: 'Regels worden van boven naar beneden gecontroleerd; de eerste regel die beslist, laat het bericht vallen.',
    cEnable: 'Ontvangstfilter inschakelen',
    cNotice: 'Ontvangstfilter van de companion: onjuiste, te oude en via een geblokkeerd pad ontvangen berichten vallen weg; afzender- en tekstregels verbergen een bericht alleen in de app, met repeat aan wordt het nog steeds doorgestuurd.',
    cMalformed: 'Onjuiste groepstekst (foute tijdstempel, leeg, ongeldige UTF-8) op elk kanaal laten vallen',
    cAgeHint: 'Werkt pas als de klok van de companion is ingesteld (meestal door de app).',
    cRulesHint: 'Regels worden van boven naar beneden gecontroleerd; de eerste regel die beslist, verbergt het bericht.',
    snr: 'Min. SNR om een flood door te sturen (dB, -30 tot 20, leeg = uit)',
    snrHint: 'In stappen van een kwart dB. Een repeater aan de rand van de mesh is soms de enige die een zwakke node hoort: probeer het eerst in dry-run.',
    loop: 'Loopcontrole: floods weggooien die een rondje over repeaters hebben gemaakt',
    loopHint: 'Gooit een flood weg waarvan het pad dezelfde repeater twee keer bevat. Alleen paden met 2- en 3-byte hashes worden gecontroleerd; 1-byte hashes botsen te vaak om een loop aan te tonen.',
    advertTime: 'Advertentietijd-controle: herhaalde en vooruit gedateerde advertenties weggooien',
    advertSkew: 'Max. minuten vooruit (1–10080)',
    advertTimeHint: 'Gooit een advertentie weg die niet nieuwer is dan de laatste die van dezelfde afzender is doorgestuurd, of verder vooruit gedateerd dan dit. Het "vooruit"-deel vraagt een ingestelde klok op de repeater.',
    multipart: 'Multipart-controle: MULTIPART moet ook voldoen aan de hop-limieten van het type dat het draagt',
    colUnscoped: 'Max. hops zonder scope (leeg = uit)',
    flow: 'Limieten per gesprek: een tokenemmer per gesprek',
    flowDirect: 'Ook direct gerouteerde pakketten begrenzen',
    flowAcl: 'Vermenigvuldiger voor ACL-contacten (1–16)',
    flowClass: 'Klasse',
    flowBurst: 'Burst (0 = klasse uit)',
    flowSecs: 'Bijvullen (s, 1–3600)',
    flowHint: 'req = verzoeken en antwoorden, conv = directe berichten en paden, group = groepstekst per kanaal en eerste hop, anon = logins. Wordt vóór de snelheidslimieten per type gecontroleerd; probeer het eerst in dry-run.',
    whitelistEnable: 'Kanaal-whitelist: groepsberichten alleen op de vermelde kanalen doorsturen',
    whitelist: 'Kanalen op de whitelist',
    whitelistPlaceholder: '#kanaal, Public of hash-byte (5A)',
    whitelistHashTitle: 'Elk kanaal met dezelfde hash-byte doorlaten',
    whitelistHint: 'Met de whitelist aan en niet leeg worden groepstekst en groepsdata alleen op een vermeld kanaal doorgestuurd; ook Public alleen als het erop staat. Een hash-byte (voor een privékanaal) matcht altijd alleen op de byte. De geblokkeerde kanalen gaan voor. Een lege whitelist doet niets.',
    advertCache: 'Cache: {n} van {m} afzenders dit venster',
    privateTitle: 'Privékanaal (met sleutel)',
    privateName: 'Naam',
    privateKey: 'Sleutel (32 of 64 hex)',
    privateAdd: 'Privékanaal toevoegen',
    privateHint: 'De sleutel gaat bij Opslaan naar de node en wordt nooit meer getoond. De node bewaart hem zoals een companion zijn kanaalsleutels; hij zit niet in een back-up of gedeeld bestand.',
    privateMark: 'sleutel',
    allows: 'Uitzonderingen',
    allowSender: 'Afzenderpatroon',
    allowChannel: 'Kanaal (leeg = alle)',
    allowHint: 'Een uitzondering laat een afzender langs alle afzender- en tekstregels, op één kanaal of alle. Snelheidslimieten, de leeftijdsgrens en kanaalblokkades gelden nog wel.',
    patternHint: 'Patronen: [a-z] of [^0-9] één teken uit een set, x{2,4} een aantal, .{0,6} willekeurige tekens, a|b het een of het ander, $ aan het eind van een tekstregel, \\s een spatie (dev-build vanaf 12 december 2026), \\c het teken c letterlijk.',
    liteNote: 'Deze radio draait een build voor weinig flash (STM32). Die laat de limieten per gesprek, login-sweep en dood-doelblokkade, kanaal-whitelist, advertentietijd-controle, hop-limieten zonder scope, multipart-controle, volglijst, uitzonderingen, eerste-hops-padmatching, volledige-sleutelregels, de lijst met verzonnen hops en de zendtijdlimiet per buur weg, dus die staan hier niet. Al het andere werkt zoals op andere repeaters.',
    whitelistLimit: 'Daglimiet voor kanalen buiten de whitelist (groepspakketten per dag, 0 = uit)',
    whitelistLimitHour: 'Dagelijkse controle (UTC-uur, 0–23)',
    whitelistLimitHint: 'Laat een kanaal dat niet op de whitelist staat zoveel groepspakketten per dag sturen. Een kanaal dat erover gaat, blijft geblokkeerd tot de dag na de volgende controle. Kanalen worden per hash-byte geteld, dus kanalen met dezelfde byte delen het budget. Werkt alleen met de whitelist aan en niet leeg.',
    pathFirst: 'Pad-prefixen vergelijken met',
    pathFirstAny: 'elke hop',
    pathFirst1: 'alleen de eerste hop',
    pathFirstN: 'alleen de eerste {n} hops',
    pathFirstHint: 'De eerste hops zijn de repeaters waar een pakket de mesh binnenkwam. Alleen die vergelijken laat verkeer uit een gebied vallen zonder verkeer te raken dat er alleen doorheen gaat. De afzender schrijft het begin van het pad, dus dit vermindert overlast; het bewijst geen herkomst.',
    sweepTargets: 'Login-sweep: nodes waarop één sleutel mag inloggen (0 = uit, 1–8)',
    sweepMins: 'Sweep-venster (minuten, 1–1440)',
    deadRequests: 'Dode doelen: verzoeken zonder antwoord voordat de stroom wordt vastgehouden (0 = uit, 1–50)',
    deadMins: 'Vasthouden: één verzoek per (minuten, 1–1440)',
    guardHint: 'De sweep-controle voorkomt dat één sleutel op node na node inlogt; nodes op de toegangslijst tellen niet mee. De dood-doelblokkade laat een geflood verzoek zonder antwoord nog één keer per vasthoudtijd door.',
    keys: 'Volledige-sleutelregels (advertenties en logins)',
    keyPlaceholder: 'sleutelprefix, 8–16 hex',
    keySecs: 'Afremmen (s, 0 = blokkeren)',
    keysHint: 'Vergelijkt het begin van de volledige publieke sleutel in een advertentie of login, dus het raakt één node en niet iedereen met dezelfde hash-byte. Het langste passende prefix beslist. Wordt vóór alle andere regels gecontroleerd, ook voor direct gerouteerde logins.',
    airGate: 'Zendtijdlimiet per buur: kanaalberichten en advertenties van een buur boven de limiet niet doorsturen',
    airLimit: 'Zendtijdlimiet (% van een uur, 0 = auto: de wettelijke limiet)',
    airHeard: 'Afgelopen uur: {list}',
    airNone: 'Afgelopen uur: nog geen buren gehoord',
    airOver: 'erboven',
    airNoLimit: 'Voor deze frequentie is er geen wettelijke limiet; zonder eigen limiet doet dit niets.',
    airHint: 'De repeater meet hoe lang elke buur zendt. Directe berichten, logins en kanalen op een actieve whitelist gaan er nog door. Een drukke, goed geplaatste repeater zendt vooral verkeer van anderen, en een bericht dat hier wegvalt, wordt ook niet doorgestuurd als het via een andere weg binnenkomt: kijk eerst een paar dagen naar de cijfers.',
    forged: 'Verzonnen hops (kanaalfloods)',
    forgedPlaceholder: 'hop-hashes, bijv. 011E,01C8',
    forgedRun: 'Aantal hops vanaf het begin dat op de lijst moet staan (2–8, standaard 3)',
    forgedBad: 'Geen hash van 4 of 6 hex-tekens: {list}. Er is niets toegevoegd.',
    forgedFull: 'Dat zijn er meer dan de {n} hashes die passen. Er is niets toegevoegd.',
    forgedNl: 'Lijst voor de Nederlandse spamgenerator toevoegen ({n})',
    forgedHint: 'Laat een kanaalbericht of kanaaldata vallen als de eerste hops allemaal op deze lijst staan: een spamgenerator zet hops voor zijn pad die hij nooit heeft genomen. Het zijn hashes van echte repeaters, dus een afzender van wie het verkeer echt bij zoveel van deze repeaters op rij begint, valt ook weg. Een lager aantal hops raakt meer echte berichten. Probeer het eerst in dry-run en haal de hashes weg waarmee echte routes bij jou in de buurt beginnen. Paden met 1-byte hops worden nooit geraakt.',
  },
  de: {
    enable: 'Paketfilter aktivieren',
    dryrun: 'Dry-run: Drops zählen, aber weiterleiten',
    minHash: 'Min. Path-Hash-Bytes (1–3)',
    malformed: 'Public-Nachrichten prüfen (Zeitstempel, leer, ungültiges UTF-8)',
    blocked: 'Blockierte Kanäle',
    hashOnly: 'Nur Hash',
    hashOnlyTitle: 'Jeden Kanal mit demselben Hash-Byte blockieren',
    hashOnlyHint: 'Ein blockierter Kanal wird an seinem Schlüssel erkannt. "Nur Hash" blockiert jeden Kanal mit demselben Hash-Byte (etwa 1 von 256). Firmware ohne diese Option würde stattdessen einen Kanal namens "hash" blockieren: nötig ist ein DMC-Dev-Build vom 1. Dezember 2026 oder neuer.',
    none: 'Keine',
    clipped: 'Die Liste konnte nicht vollständig gelesen werden; sie lässt sich daher nur mit Befehlen ändern.',
    clippedRates: 'Der Node konnte nicht die ganze Tabelle senden. Die Ratenlimits in den leeren Feldern lassen sich nur mit Befehlen ändern.',
    channelPlaceholder: '#Kanal oder Public',
    add: 'Hinzufügen',
    advanced: 'Erweitert – pro Payload-Typ',
    colType: 'Typ',
    colHops: 'Max. Hops (0–64)',
    colRate: 'Ratenlimit',
    colWindow: 'Fenster (s)',
    colSoft: 'Weiche Grenze (0 = aus)',
    remove: '{ch} entfernen',
    advertHours: 'Advert-Fenster pro Absender (Stunden, 0 = aus)',
    ageMins: 'Maximales Nachrichtenalter (Minuten, 0 = aus)',
    ageHint: 'Gilt für Vergangenheit und Zukunft. Wirkt erst, wenn die Uhr des Repeaters gestellt ist.',
    rules: 'Pfade, Absender- & Textregeln',
    paths: 'Blockierte Pfad-Präfixe',
    pathPlaceholder: 'Hex, z. B. A1B2',
    watch: 'Beobachtete #Kanäle (Public wird immer gelesen)',
    watchPlaceholder: '#Kanal',
    senders: 'Absenderregeln',
    texts: 'Textregeln',
    senderPlaceholder: 'Name oder Präfix*',
    textPlaceholder: 'Wort oder ^Anfang',
    colPattern: 'Muster',
    colSecs: 'Drosseln (s, 0 = blockieren)',
    colProb: 'Gilt für (%)',
    rulesHint: 'Regeln werden von oben nach unten geprüft; die erste Regel, die entscheidet, verwirft die Nachricht.',
    cEnable: 'Empfangsfilter aktivieren',
    cNotice: 'Empfangsfilter des Companions: fehlerhafte, zu alte und über einen blockierten Pfad empfangene Nachrichten werden verworfen; Absender- und Textregeln blenden eine Nachricht nur in der App aus, mit repeat an wird sie weiterhin weitergeleitet.',
    cMalformed: 'Fehlerhaften Gruppentext (falscher Zeitstempel, leer, ungültiges UTF-8) auf jedem Kanal verwerfen',
    cAgeHint: 'Wirkt erst, wenn die Uhr des Companions gestellt ist (meist durch die App).',
    cRulesHint: 'Regeln werden von oben nach unten geprüft; die erste Regel, die entscheidet, blendet die Nachricht aus.',
    snr: 'Min. SNR zum Weiterleiten eines Floods (dB, -30 bis 20, leer = aus)',
    snrHint: 'In Viertel-dB-Schritten. Ein Repeater am Rand des Mesh ist manchmal der einzige, der einen schwachen Node hört: erst im Dry-Run testen.',
    loop: 'Schleifenprüfung: Floods verwerfen, die eine Schleife über Repeater gelaufen sind',
    loopHint: 'Verwirft einen Flood, dessen Pfad denselben Repeater zweimal enthält. Nur Pfade mit 2- und 3-Byte-Hashes werden geprüft; 1-Byte-Hashes kollidieren zu oft, um eine Schleife zu zeigen.',
    advertTime: 'Advert-Zeitprüfung: wiederholte und vordatierte Adverts verwerfen',
    advertSkew: 'Max. Minuten voraus (1–10080)',
    advertTimeHint: 'Verwirft ein Advert, das nicht neuer ist als das letzte weitergeleitete desselben Absenders oder weiter vordatiert ist als dies. Der "voraus"-Teil braucht eine gestellte Uhr am Repeater.',
    multipart: 'Multipart-Prüfung: MULTIPART muss auch die Hop-Limits des getragenen Typs einhalten',
    colUnscoped: 'Max. Hops ohne Scope (leer = aus)',
    flow: 'Limits pro Fluss: ein Token-Bucket pro Gespräch',
    flowDirect: 'Auch direkt geroutete Pakete begrenzen',
    flowAcl: 'Multiplikator für ACL-Kontakte (1–16)',
    flowClass: 'Klasse',
    flowBurst: 'Burst (0 = Klasse aus)',
    flowSecs: 'Auffüllen (s, 1–3600)',
    flowHint: 'req = Anfragen und Antworten, conv = Direktnachrichten und Pfade, group = Gruppentext pro Kanal und erstem Hop, anon = Logins. Wird vor den Ratenlimits pro Typ geprüft; erst im Dry-run testen.',
    whitelistEnable: 'Kanal-Whitelist: Gruppennachrichten nur auf den gelisteten Kanälen weiterleiten',
    whitelist: 'Kanäle auf der Whitelist',
    whitelistPlaceholder: '#kanal, Public oder Hash-Byte (5A)',
    whitelistHashTitle: 'Jeden Kanal mit demselben Hash-Byte durchlassen',
    whitelistHint: 'Mit eingeschalteter, nicht leerer Whitelist werden Gruppentext und Gruppendaten nur auf einem gelisteten Kanal weitergeleitet; auch Public nur, wenn gelistet. Ein Hash-Byte (für einen privaten Kanal) passt immer nur über das Byte. Die blockierten Kanäle werden zuerst geprüft. Eine leere Whitelist hat keine Wirkung.',
    advertCache: 'Cache: {n} von {m} Absendern in diesem Fenster',
    privateTitle: 'Privater Kanal (per Schlüssel)',
    privateName: 'Name',
    privateKey: 'Schlüssel (32 oder 64 Hex)',
    privateAdd: 'Privaten Kanal hinzufügen',
    privateHint: 'Der Schlüssel geht beim Speichern an den Node und wird nie wieder angezeigt. Der Node speichert ihn wie ein Companion seine Kanalschlüssel; er ist nicht im Backup oder in einer geteilten Datei.',
    privateMark: 'Schlüssel',
    allows: 'Ausnahmen',
    allowSender: 'Absendermuster',
    allowChannel: 'Kanal (leer = alle)',
    allowHint: 'Eine Ausnahme lässt einen Absender an allen Absender- und Textregeln vorbei, auf einem Kanal oder allen. Ratenlimits, die Altersgrenze und Kanalsperren gelten weiter.',
    patternHint: 'Muster: [a-z] oder [^0-9] ein Zeichen aus einer Menge, x{2,4} eine Anzahl, .{0,6} beliebige Zeichen, a|b das eine oder andere, $ am Ende einer Textregel, \\s ein Leerzeichen (Dev-Build ab 12. Dezember 2026), \\c das Zeichen c wörtlich.',
    liteNote: 'Dieses Funkgerät läuft mit einem Build für wenig Flash (STM32). Es lässt die Limits pro Fluss, Login-Sweep und Dead-Target-Sperre, Kanal-Whitelist, Advert-Zeitprüfung, Hop-Limits ohne Scope, Multipart-Prüfung, Beobachtungsliste, Ausnahmen, Erste-Hops-Pfadabgleich, Vollschlüssel-Regeln, die Liste erfundener Hops und die Sendezeit-Sperre pro Nachbar weg, daher fehlen sie hier. Alles andere funktioniert wie auf anderen Repeatern.',
    whitelistLimit: 'Tageslimit für Kanäle außerhalb der Whitelist (Gruppenpakete pro Tag, 0 = aus)',
    whitelistLimitHour: 'Tägliche Prüfung (UTC-Stunde, 0–23)',
    whitelistLimitHint: 'Lässt einen nicht gelisteten Kanal so viele Gruppenpakete pro Tag senden. Ein Kanal, der darüber geht, bleibt bis zum Tag nach der nächsten Prüfung gesperrt. Kanäle werden per Hash-Byte gezählt, Kanäle mit demselben Byte teilen sich das Budget. Wirkt nur mit eingeschalteter, nicht leerer Whitelist.',
    pathFirst: 'Pfad-Präfixe vergleichen mit',
    pathFirstAny: 'jedem Hop',
    pathFirst1: 'nur dem ersten Hop',
    pathFirstN: 'nur den ersten {n} Hops',
    pathFirstHint: 'Die ersten Hops sind die Repeater, über die ein Paket ins Mesh kam. Nur diese zu vergleichen verwirft Verkehr aus einem Gebiet, ohne Verkehr zu treffen, der nur hindurchläuft. Der Absender schreibt den Anfang des Pfads, daher mindert das Störungen; es beweist keine Herkunft.',
    sweepTargets: 'Login-Sweep: Nodes, bei denen sich ein Schlüssel anmelden darf (0 = aus, 1–8)',
    sweepMins: 'Sweep-Fenster (Minuten, 1–1440)',
    deadRequests: 'Tote Ziele: Anfragen ohne Antwort, bevor der Fluss gehalten wird (0 = aus, 1–50)',
    deadMins: 'Halten: eine Anfrage pro (Minuten, 1–1440)',
    guardHint: 'Die Sweep-Prüfung verhindert, dass sich ein Schlüssel bei Node um Node anmeldet; Nodes auf der Zugriffsliste sind ausgenommen. Die Dead-Target-Sperre lässt einen gefluteten Anfragefluss ohne Antwort einmal pro Haltezeit durch.',
    keys: 'Vollschlüssel-Regeln (Adverts und Logins)',
    keyPlaceholder: 'Schlüsselpräfix, 8–16 Hex',
    keySecs: 'Drosseln (s, 0 = blockieren)',
    keysHint: 'Vergleicht den Anfang des vollen öffentlichen Schlüssels in einem Advert oder Login und trifft so einen Node, nicht alle mit demselben Hash-Byte. Das längste passende Präfix entscheidet. Wird vor allen anderen Regeln geprüft, auch bei direkt gerouteten Logins.',
    airGate: 'Sendezeit-Sperre: Kanalnachrichten und Adverts eines Nachbarn über dem Limit nicht weiterleiten',
    airLimit: 'Sendezeit-Limit (% einer Stunde, 0 = auto: das gesetzliche Limit)',
    airHeard: 'Letzte Stunde: {list}',
    airNone: 'Letzte Stunde: noch keine Nachbarn gehört',
    airOver: 'darüber',
    airNoLimit: 'Für diese Frequenz gibt es kein gesetzliches Limit; ohne eigenes Limit bewirkt die Sperre nichts.',
    airHint: 'Der Repeater misst, wie lange jeder Nachbar sendet. Direktnachrichten, Logins und Kanäle auf einer aktiven Whitelist kommen weiter durch. Ein gut gelegener, viel genutzter Repeater sendet vor allem fremden Verkehr, und eine hier verworfene Nachricht wird auch nicht weitergeleitet, wenn sie auf anderem Weg ankommt: erst ein paar Tage die Werte beobachten.',
    forged: 'Erfundene Hops (Kanal-Floods)',
    forgedPlaceholder: 'Hop-Hashes, z. B. 011E,01C8',
    forgedRun: 'Anzahl der ersten Hops, die alle auf der Liste stehen müssen (2–8, Standard 3)',
    forgedBad: 'Kein Hash aus 4 oder 6 Hex-Ziffern: {list}. Nichts wurde hinzugefügt.',
    forgedFull: 'Das sind mehr als die {n} Hashes, die passen. Nichts wurde hinzugefügt.',
    forgedNl: 'Liste für den niederländischen Spam-Generator hinzufügen ({n})',
    forgedHint: 'Verwirft eine Kanalnachricht oder Kanaldaten, wenn die ersten Hops alle auf dieser Liste stehen: Ein Spam-Generator setzt Hops vor seinen Pfad, die er nie genommen hat. Es sind Hashes echter Repeater, daher wird auch ein Absender verworfen, dessen Verkehr wirklich bei so vielen davon hintereinander beginnt. Eine kleinere Anzahl Hops trifft mehr echte Nachrichten. Erst im Dry-Run testen und die Hashes entfernen, mit denen echte Routen in deiner Nähe beginnen. Pfade mit 1-Byte-Hops sind nie betroffen.',
  },
} as const)

type Copy = (typeof copy)[keyof typeof copy]

function clampInt(v: string, min: number, max: number): number {
  const n = Math.round(Number(v))
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

/** `(3/16)` behind a list's name; `(3+/16)` when the node has entries that were not read. */
function count(n: number, max: number, clipped: boolean | undefined): string {
  return `(${n}${clipped ? '+' : ''}/${max})`
}

/** Why a list is locked: the node's reply had no room for all of it. */
function ClippedNote({ c, clipped }: { c: Copy; clipped: boolean | undefined }) {
  return clipped ? <p className="note" role="note">{c.clipped}</p> : null
}

/** Removable chips plus an add box; `normalize` returns null to reject the input. */
function ChipList({ label, items, max, placeholder, c, normalize, onChange, flag, clipped, display = it => it }: {
  label: string
  items: string[]
  max: number
  placeholder: string
  c: Copy
  normalize: (raw: string) => string | null
  onChange: (next: string[]) => void
  /** Optional on/off switch per chip. */
  flag?: { label: string; title: string; items: string[]; toggle: (item: string) => void }
  /** The node could not send the whole list: show it, but do not edit it. */
  clipped?: boolean
  /** How a chip shows its item. */
  display?: (item: string) => string
}) {
  const [input, setInput] = useState('')
  function add() {
    const v = normalize(input.trim())
    if (v === null || items.length >= max) return
    if (!items.includes(v)) onChange([...items, v])
    setInput('')
  }
  return (
    <div className="field-group mt-5">
      <label>{label} {count(items.length, max, clipped)}</label>
      <ClippedNote c={c} clipped={clipped} />
      <div className="filter-channel-list">
        {items.length === 0 && <span className="field-hint">{c.none}</span>}
        {items.map(it => (
          <span key={it} className="filter-channel-chip">
            <span>{display(it)}</span>
            {flag && (
              <button
                type="button" className="chip-flag" title={flag.title} disabled={clipped}
                aria-label={`${it}: ${flag.label}`} aria-pressed={flag.items.includes(it)}
                onClick={() => flag.toggle(it)}
              >{flag.label}</button>
            )}
            <button
              type="button" className="chip-remove" aria-label={c.remove.replace('{ch}', it)} disabled={clipped}
              onClick={() => onChange(items.filter(x => x !== it))}
            >×</button>
          </span>
        ))}
      </div>
      <div className="filter-channel-add">
        <input
          value={input}
          disabled={clipped}
          onChange={e => setInput(e.target.value)}
          placeholder={placeholder}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
        />
        <button type="button" className="btn" onClick={add} disabled={clipped || items.length >= max}>
          {c.add}
        </button>
      </div>
    </div>
  )
}

/** Ordered sender/text rule editor: pattern, throttle seconds, dosing percentage. */
function RuleTable({ label, rules, maxLen, placeholder, c, clipped, onChange }: {
  label: string
  rules: FilterRule[]
  maxLen: number
  placeholder: string
  c: Copy
  clipped?: boolean
  onChange: (next: FilterRule[]) => void
}) {
  const [input, setInput] = useState('')
  function add() {
    const p = input.trim()
    // The device splits a command on spaces.
    if (!p || /\s/.test(p) || p.length > maxLen || rules.length >= FILTER_RULE_MAX) return
    if (!rules.some(r => r.pattern === p)) onChange([...rules, { pattern: p, secs: 0, prob: 100 }])
    setInput('')
  }
  function patchRule(i: number, r: Partial<FilterRule>) {
    onChange(rules.map((x, j) => (j === i ? { ...x, ...r } : x)))
  }
  return (
    <div className="field-group mt-5">
      <label>{label} {count(rules.length, FILTER_RULE_MAX, clipped)}</label>
      <ClippedNote c={c} clipped={clipped} />
      {rules.length === 0 ? (
        <span className="field-hint">{c.none}</span>
      ) : (
        <table className="filter-type-table" aria-label={label}>
          <thead>
            <tr><th>{c.colPattern}</th><th>{c.colSecs}</th><th>{c.colProb}</th><th /></tr>
          </thead>
          <tbody>
            {rules.map((r, i) => (
              <tr key={r.pattern}>
                <td><code>{r.pattern}</code></td>
                <td>
                  <input
                    type="number" min={0} max={65535} value={r.secs} disabled={clipped}
                    onChange={e => patchRule(i, { secs: clampInt(e.target.value, 0, 65535) })}
                  />
                </td>
                <td>
                  <input
                    type="number" min={1} max={100} value={r.prob} disabled={clipped}
                    onChange={e => patchRule(i, { prob: clampInt(e.target.value, 1, 100) })}
                  />
                </td>
                <td>
                  <button
                    type="button" className="chip-remove" aria-label={c.remove.replace('{ch}', r.pattern)} disabled={clipped}
                    onClick={() => onChange(rules.filter((_, j) => j !== i))}
                  >×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="filter-channel-add">
        <input
          value={input}
          disabled={clipped}
          maxLength={maxLen}
          onChange={e => setInput(e.target.value)}
          placeholder={placeholder}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
        />
        <button type="button" className="btn" onClick={add} disabled={clipped || rules.length >= FILTER_RULE_MAX}>
          {c.add}
        </button>
      </div>
    </div>
  )
}

/** Full-key rules: a public key prefix and a throttle (0 = block). */
function KeyRuleTable({ c, rules, clipped, onChange }: {
  c: Copy
  rules: KeyRule[]
  clipped?: boolean
  onChange: (next: KeyRule[]) => void
}) {
  const [input, setInput] = useState('')
  function add() {
    const p = input.trim().toUpperCase()
    if (!isValidKeyPrefix(p) || rules.length >= FILTER_KEY_MAX) return
    if (!rules.some(r => r.prefix === p)) onChange([...rules, { prefix: p, secs: 0 }])
    setInput('')
  }
  return (
    <div className="field-group mt-5">
      <label>{c.keys} {count(rules.length, FILTER_KEY_MAX, clipped)}</label>
      <ClippedNote c={c} clipped={clipped} />
      {rules.length === 0 ? (
        <span className="field-hint">{c.none}</span>
      ) : (
        <table className="filter-type-table" aria-label={c.keys}>
          <thead>
            <tr><th>{c.colPattern}</th><th>{c.keySecs}</th><th /></tr>
          </thead>
          <tbody>
            {rules.map((r, i) => (
              <tr key={r.prefix}>
                <td><code>{r.prefix}</code></td>
                <td>
                  <input
                    type="number" min={0} max={65535} value={r.secs} aria-label={`${r.prefix} ${c.keySecs}`} disabled={clipped}
                    onChange={e => onChange(rules.map((x, j) => (j === i ? { ...x, secs: clampInt(e.target.value, 0, 65535) } : x)))}
                  />
                </td>
                <td>
                  <button
                    type="button" className="chip-remove" aria-label={c.remove.replace('{ch}', r.prefix)} disabled={clipped}
                    onClick={() => onChange(rules.filter((_, j) => j !== i))}
                  >×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <div className="filter-channel-add">
        <input
          value={input} maxLength={FILTER_KEY_MAX_DIGITS} spellCheck={false}
          aria-label={c.keyPlaceholder} placeholder={c.keyPlaceholder} disabled={clipped}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
        />
        <button type="button" className="btn" onClick={add} disabled={clipped || rules.length >= FILTER_KEY_MAX}>{c.add}</button>
      </div>
      <span className="field-hint">{c.keysHint}</span>
    </div>
  )
}

/** Made-up hop hashes: one input takes a whole pasted list, all or nothing as in the firmware. */
function ForgedHops({ c, hops, run, clipped, onHops, onRun }: {
  c: Copy
  hops: string[]
  run: number
  /** Locks the list; the run is a setting of its own. */
  clipped?: boolean
  onHops: (next: string[]) => void
  onRun: (next: number) => void
}) {
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  function merge(more: readonly string[]): boolean {
    const next = [...new Set([...hops, ...more])]
    if (next.length > FILTER_FORGED_MAX) {
      setError(c.forgedFull.replace('{n}', String(FILTER_FORGED_MAX)))
      return false
    }
    setError('')
    if (next.length > hops.length) onHops(next)
    return true
  }
  function add() {
    const { hops: more, bad } = splitForgedHops(input)
    if (bad.length > 0) setError(c.forgedBad.replace('{list}', bad.slice(0, 5).join(', ')))
    else if (merge(more)) setInput('')
  }
  return (
    <div className="field-group mt-5">
      <label>{c.forged} {count(hops.length, FILTER_FORGED_MAX, clipped)}</label>
      <ClippedNote c={c} clipped={clipped} />
      <div className="filter-channel-list">
        {hops.length === 0 && <span className="field-hint">{c.none}</span>}
        {hops.map(h => (
          <span key={h} className="filter-channel-chip">
            <span>{h}</span>
            <button
              type="button" className="chip-remove" aria-label={c.remove.replace('{ch}', h)} disabled={clipped}
              onClick={() => onHops(hops.filter(x => x !== h))}
            >×</button>
          </span>
        ))}
      </div>
      <div className="filter-channel-add">
        <input
          value={input} spellCheck={false} aria-label={c.forgedPlaceholder} placeholder={c.forgedPlaceholder}
          disabled={clipped}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
        />
        <button type="button" className="btn" onClick={add} disabled={clipped || hops.length >= FILTER_FORGED_MAX}>{c.add}</button>
      </div>
      {error && <p className="note" role="alert">{error}</p>}
      <div>
        <button
          type="button" className="btn mt-5" disabled={clipped || FORGED_HOPS_NL.every(h => hops.includes(h))}
          onClick={() => merge(FORGED_HOPS_NL)}
        >{c.forgedNl.replace('{n}', String(FORGED_HOPS_NL.length))}</button>
      </div>
      <label htmlFor="filter-forged-run" className="mt-5">{c.forgedRun}</label>
      <input
        id="filter-forged-run" type="number" min={FILTER_FORGED_RUN_MIN} max={FILTER_FORGED_RUN_MAX} value={run}
        onChange={e => onRun(clampInt(e.target.value, FILTER_FORGED_RUN_MIN, FILTER_FORGED_RUN_MAX))}
      />
      <span className="field-hint">{c.forgedHint}</span>
    </div>
  )
}

/** Private watch channel: a name and its key, added to the watch list on Save. */
function PrivateWatchAdd({ c, disabled, onAdd }: {
  c: Copy
  disabled: boolean
  onAdd: (name: string, key: string) => void
}) {
  const [name, setName] = useState('')
  const [key, setKey] = useState('')
  const ok = isValidPrivateWatchName(name.trim()) && isValidWatchKey(key.trim())
  return (
    <div className="field-group mt-5">
      <label>{c.privateTitle}</label>
      <div className="filter-channel-add">
        <input aria-label={c.privateName} placeholder={c.privateName} value={name} onChange={e => setName(e.target.value)} />
        <input
          aria-label={c.privateKey} placeholder={c.privateKey} type="password" autoComplete="off" spellCheck={false}
          value={key} onChange={e => setKey(e.target.value)}
        />
        <button
          type="button" className="btn" disabled={disabled || !ok}
          onClick={() => { onAdd(name.trim(), key.trim().toLowerCase()); setName(''); setKey('') }}
        >
          {c.privateAdd}
        </button>
      </div>
      <span className="field-hint">{c.privateHint}</span>
    </div>
  )
}

/** Allow exceptions: sender pattern plus an optional channel. */
function AllowList({ c, value, clipped, onChange }: {
  c: Copy
  clipped?: boolean
  value: FilterSettings['allows']
  onChange: (next: FilterSettings['allows']) => void
}) {
  const [sender, setSender] = useState('')
  const [channel, setChannel] = useState('')
  const label = (a: { sender: string; channel: string }) => `${a.sender}@${a.channel || 'any'}`
  function add() {
    const a = { sender: sender.trim(), channel: channel.trim() }
    if (!isValidAllowSender(a.sender) || !isValidAllowChannel(a.channel) || value.length >= FILTER_ALLOW_MAX) return
    if (!value.some(x => label(x) === label(a))) onChange([...value, a])
    setSender('')
    setChannel('')
  }
  return (
    <div className="field-group mt-5">
      <label>{c.allows} {count(value.length, FILTER_ALLOW_MAX, clipped)}</label>
      <ClippedNote c={c} clipped={clipped} />
      <div className="filter-channel-list">
        {value.length === 0 && <span className="field-hint">{c.none}</span>}
        {value.map(a => (
          <span key={label(a)} className="filter-channel-chip">
            <span>{label(a)}</span>
            <button
              type="button" className="chip-remove" aria-label={c.remove.replace('{ch}', label(a))} disabled={clipped}
              onClick={() => onChange(value.filter(x => label(x) !== label(a)))}
            >×</button>
          </span>
        ))}
      </div>
      <div className="filter-channel-add">
        <input
          aria-label={c.allowSender} placeholder={c.allowSender} maxLength={FILTER_SENDER_LEN} disabled={clipped}
          value={sender} onChange={e => setSender(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
        />
        <input
          aria-label={c.allowChannel} placeholder={c.allowChannel} disabled={clipped}
          value={channel} onChange={e => setChannel(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
        />
        <button type="button" className="btn" onClick={add} disabled={clipped || value.length >= FILTER_ALLOW_MAX}>{c.add}</button>
      </div>
      <span className="field-hint">{c.allowHint}</span>
    </div>
  )
}

export default function FilterSettingsForm({ value, onChange, features = ALL_FILTER_FEATURES, advertCache, airMeter }: Props) {
  const { lang, t } = useLang()
  const c = pickCopy(copy, lang)
  const [advancedOpen, setAdvancedOpen] = useState(false)
  const [rulesOpen, setRulesOpen] = useState(false)
  const hasRuleSection = features.path || features.rules || ((features.key || features.forged) && !features.companion)
  // The companion filter has no hash, channel, per-type or watch settings.
  const repeater = !features.companion
  const clipped = (kind: FilterListKind) => value.clipped?.includes(kind) ?? false

  function patch(mutate: (s: FilterSettings) => void) {
    const next = cloneFilterSettings(value)
    mutate(next)
    onChange(next)
  }

  const malformedBox = (
    <input
      type="checkbox"
      checked={value.malformed}
      onChange={e => patch(s => { s.malformed = e.target.checked })}
    />
  )

  return (
    <div className="filter-form">
      <label className="check-row">
        <input
          type="checkbox"
          checked={value.enabled}
          onChange={e => patch(s => { s.enabled = e.target.checked })}
        />
        {repeater ? c.enable : c.cEnable}
      </label>
      {!repeater && <p className="field-hint">{c.cNotice}</p>}
      {repeater && features.lite && <p className="note" role="note">{c.liteNote}</p>}
      {features.dryrun && (
        <label className="check-row">
          <input
            type="checkbox"
            checked={value.dryrun}
            onChange={e => patch(s => { s.dryrun = e.target.checked })}
          />
          {c.dryrun}
        </label>
      )}

      {repeater ? (
        <div className="field-row mt-5">
          <div className="field-group">
            <label htmlFor="filter-min-hash">{c.minHash}</label>
            <input
              id="filter-min-hash"
              type="number" min={1} max={3}
              value={value.minHashBytes}
              onChange={e => patch(s => { s.minHashBytes = clampInt(e.target.value, 1, 3) })}
            />
          </div>
          <div className="field-group">
            <label className="check-row mt-170">
              {malformedBox}
              {c.malformed}
            </label>
          </div>
        </div>
      ) : (
        <label className="check-row">
          {malformedBox}
          {c.cMalformed}
        </label>
      )}

      {(features.advert || features.age) && (
        <div className="field-row mt-5">
          {features.advert && (
            <div className="field-group">
              <label htmlFor="filter-advert-hours">{c.advertHours}</label>
              <input
                id="filter-advert-hours"
                type="number" min={0} max={FILTER_ADVERT_MAX_HOURS}
                value={value.advertHours}
                onChange={e => patch(s => { s.advertHours = clampInt(e.target.value, 0, FILTER_ADVERT_MAX_HOURS) })}
              />
              {advertCache && (
                <span className="field-hint">
                  {c.advertCache.replace('{n}', String(advertCache.used)).replace('{m}', String(advertCache.capacity))}
                </span>
              )}
            </div>
          )}
          {features.age && (
            <div className="field-group">
              <label htmlFor="filter-age-mins">{c.ageMins}</label>
              <input
                id="filter-age-mins"
                type="number" min={0} max={FILTER_AGE_MAX_MINS}
                value={value.ageMins}
                onChange={e => patch(s => { s.ageMins = clampInt(e.target.value, 0, FILTER_AGE_MAX_MINS) })}
              />
              <span className="field-hint">{repeater ? c.ageHint : c.cAgeHint}</span>
            </div>
          )}
        </div>
      )}

      {features.echo && <FilterEchoField value={value.echoMins} onChange={mins => patch(s => { s.echoMins = mins })} />}

      {repeater && features.unscoped && (
        <div className="field-row mt-5">
          <div className="field-group">
            <label className="check-row">
              <input
                type="checkbox"
                checked={value.advertTime}
                onChange={e => patch(s => { s.advertTime = e.target.checked })}
              />
              {c.advertTime}
            </label>
            <span className="field-hint">{c.advertTimeHint}</span>
          </div>
          <div className="field-group">
            <label htmlFor="filter-advert-skew">{c.advertSkew}</label>
            <input
              id="filter-advert-skew"
              type="number" min={1} max={FILTER_ADVERT_SKEW_MAX}
              value={value.advertSkewMins}
              onChange={e => patch(s => { s.advertSkewMins = clampInt(e.target.value, 1, FILTER_ADVERT_SKEW_MAX) })}
            />
          </div>
        </div>
      )}

      {repeater && features.snr && (
        <div className="field-group mt-5">
          <label htmlFor="filter-snr">{c.snr}</label>
          <input
            id="filter-snr" type="number" min={FILTER_SNR_MIN} max={FILTER_SNR_MAX} step={0.25}
            value={value.snrMin ?? ''}
            onChange={e => patch(s => { s.snrMin = e.target.value === '' ? null : normalizeSnr(Number(e.target.value)) })}
          />
          <span className="field-hint">{c.snrHint}</span>
        </div>
      )}

      {repeater && (
        <ChipList
          label={c.blocked} items={value.channels} max={FILTER_CHANNEL_MAX} clipped={clipped('channels')}
          placeholder={c.channelPlaceholder} c={c}
          // The device splits CLI args on spaces, refuses names over 31 bytes (older
          // firmware cut them off), and takes only Public or a #name: reject the rest here.
          normalize={v => (isValidBlockedChannel(v) ? v : null)}
          onChange={channels => patch(s => {
            s.channels = channels
            s.hashOnly = s.hashOnly.filter(ch => channels.includes(ch))
          })}
          flag={features.channelHash ? {
            label: c.hashOnly,
            title: c.hashOnlyTitle,
            items: value.hashOnly ?? [],
            toggle: ch => patch(s => {
              s.hashOnly = s.hashOnly.includes(ch) ? s.hashOnly.filter(x => x !== ch) : [...s.hashOnly, ch]
            }),
          } : undefined}
        />
      )}
      {repeater && features.channelHash && value.channels.length > 0 && (
        <p className="field-hint">{c.hashOnlyHint}</p>
      )}

      {repeater && features.whitelist && (
        <>
          <label className="check-row mt-5">
            <input
              type="checkbox"
              checked={value.whitelistEnabled}
              onChange={e => patch(s => { s.whitelistEnabled = e.target.checked })}
            />
            {c.whitelistEnable}
          </label>
          <ChipList
            label={c.whitelist} items={value.whitelist} max={FILTER_WHITELIST_MAX} clipped={clipped('whitelist')}
            placeholder={c.whitelistPlaceholder} c={c}
            normalize={normalizeWhitelistEntry}
            onChange={whitelist => patch(s => {
              s.whitelist = whitelist
              s.whitelistHashOnly = s.whitelistHashOnly.filter(ch => whitelist.includes(ch))
            })}
            flag={{
              label: c.hashOnly,
              title: c.whitelistHashTitle,
              // A hash byte matches on the byte alone; it shows the flag as set.
              items: value.whitelist.filter(ch => isWhitelistHashByte(ch) || value.whitelistHashOnly.includes(ch)),
              toggle: ch => patch(s => {
                if (isWhitelistHashByte(ch)) return
                s.whitelistHashOnly = s.whitelistHashOnly.includes(ch)
                  ? s.whitelistHashOnly.filter(x => x !== ch) : [...s.whitelistHashOnly, ch]
              }),
            }}
          />
          <p className="field-hint">{c.whitelistHint}</p>
          {features.whitelistLimit && (
            <div className="field-row">
              <div className="field-group">
                <label htmlFor="filter-wl-limit">{c.whitelistLimit}</label>
                <input
                  id="filter-wl-limit" type="number" min={0} max={FILTER_WHITELIST_LIMIT_MAX}
                  value={value.whitelistLimit}
                  onChange={e => patch(s => { s.whitelistLimit = clampInt(e.target.value, 0, FILTER_WHITELIST_LIMIT_MAX) })}
                />
              </div>
              <div className="field-group">
                <label htmlFor="filter-wl-hour">{c.whitelistLimitHour}</label>
                <input
                  id="filter-wl-hour" type="number" min={0} max={23}
                  value={value.whitelistLimitHour ?? ''}
                  onChange={e => patch(s => { s.whitelistLimitHour = clampInt(e.target.value, 0, 23) })}
                />
              </div>
            </div>
          )}
          {features.whitelistLimit && <p className="field-hint">{c.whitelistLimitHint}</p>}
        </>
      )}

      {repeater && features.loop && (
        <div className="field-group mt-5">
          <label className="check-row">
            <input
              type="checkbox"
              checked={value.loopCheck}
              onChange={e => patch(s => { s.loopCheck = e.target.checked })}
            />
            {c.loop}
          </label>
          <span className="field-hint">{c.loopHint}</span>
        </div>
      )}

      {repeater && features.air && (
        <div className="field-group mt-5">
          <label className="check-row">
            <input
              type="checkbox"
              checked={value.airGate}
              onChange={e => patch(s => { s.airGate = e.target.checked })}
            />
            {c.airGate}
          </label>
          <label htmlFor="filter-air-limit">{c.airLimit}</label>
          <input
            id="filter-air-limit" type="number" min={0} max={FILTER_AIR_LIMIT_MAX}
            value={value.airLimit}
            onChange={e => patch(s => { s.airLimit = clampInt(e.target.value, 0, FILTER_AIR_LIMIT_MAX) })}
          />
          {airMeter && (
            <span className="field-hint">
              {airMeter.neighbours.length === 0 ? c.airNone : c.airHeard.replace('{list}', airMeter.neighbours
                .map(n => `${n.id} ${n.percent.toFixed(1)}%${n.over ? ` (${c.airOver})` : ''}`).join(', '))}
            </span>
          )}
          {airMeter?.limit === null && value.airGate && value.airLimit === 0 && <p className="note">{c.airNoLimit}</p>}
          <span className="field-hint">{c.airHint}</span>
        </div>
      )}

      {repeater && features.unscoped && (
        <label className="check-row mt-5">
          <input
            type="checkbox"
            checked={value.multipart}
            onChange={e => patch(s => { s.multipart = e.target.checked })}
          />
          {c.multipart}
        </label>
      )}

      {repeater && features.flow && (
        <div className="field-group mt-5">
          <label className="check-row">
            <input
              type="checkbox"
              checked={value.flow.enabled}
              onChange={e => patch(s => { s.flow.enabled = e.target.checked })}
            />
            {c.flow}
          </label>
          <div className="field-row">
            <label className="check-row">
              <input
                type="checkbox"
                checked={value.flow.direct}
                onChange={e => patch(s => { s.flow.direct = e.target.checked })}
              />
              {c.flowDirect}
            </label>
            <div className="field-group">
              <label htmlFor="filter-flow-acl">{c.flowAcl}</label>
              <input
                id="filter-flow-acl" type="number" min={1} max={FILTER_FLOW_ACL_MAX}
                value={value.flow.acl}
                onChange={e => patch(s => { s.flow.acl = clampInt(e.target.value, 1, FILTER_FLOW_ACL_MAX) })}
              />
            </div>
          </div>
          <table className="filter-type-table" aria-label={c.flow}>
            <thead>
              <tr><th>{c.flowClass}</th><th>{c.flowBurst}</th><th>{c.flowSecs}</th></tr>
            </thead>
            <tbody>
              {FLOW_CLASSES.map(k => (
                <tr key={k}>
                  <td><code>{k}</code></td>
                  <td>
                    <input
                      type="number" min={0} max={FILTER_FLOW_BURST_MAX} aria-label={`${k} ${c.flowBurst}`}
                      value={value.flow.classes[k].burst}
                      onChange={e => patch(s => { s.flow.classes[k].burst = clampInt(e.target.value, 0, FILTER_FLOW_BURST_MAX) })}
                    />
                  </td>
                  <td>
                    <input
                      type="number" min={1} max={FILTER_FLOW_SECS_MAX} aria-label={`${k} ${c.flowSecs}`}
                      value={value.flow.classes[k].secs}
                      onChange={e => patch(s => { s.flow.classes[k].secs = clampInt(e.target.value, 1, FILTER_FLOW_SECS_MAX) })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <span className="field-hint">{c.flowHint}</span>
          {features.guard && (
            <>
              <div className="field-row">
                <div className="field-group">
                  <label htmlFor="filter-sweep">{c.sweepTargets}</label>
                  <input
                    id="filter-sweep" type="number" min={0} max={FILTER_SWEEP_TARGETS_MAX}
                    value={value.flow.sweepTargets}
                    onChange={e => patch(s => { s.flow.sweepTargets = clampInt(e.target.value, 0, FILTER_SWEEP_TARGETS_MAX) })}
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="filter-sweep-mins">{c.sweepMins}</label>
                  <input
                    id="filter-sweep-mins" type="number" min={1} max={FILTER_GUARD_MINS_MAX}
                    value={value.flow.sweepMins}
                    onChange={e => patch(s => { s.flow.sweepMins = clampInt(e.target.value, 1, FILTER_GUARD_MINS_MAX) })}
                  />
                </div>
              </div>
              <div className="field-row">
                <div className="field-group">
                  <label htmlFor="filter-dead">{c.deadRequests}</label>
                  <input
                    id="filter-dead" type="number" min={0} max={FILTER_DEAD_REQUESTS_MAX}
                    value={value.flow.deadRequests}
                    onChange={e => patch(s => { s.flow.deadRequests = clampInt(e.target.value, 0, FILTER_DEAD_REQUESTS_MAX) })}
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="filter-dead-mins">{c.deadMins}</label>
                  <input
                    id="filter-dead-mins" type="number" min={1} max={FILTER_GUARD_MINS_MAX}
                    value={value.flow.deadMins}
                    onChange={e => patch(s => { s.flow.deadMins = clampInt(e.target.value, 1, FILTER_GUARD_MINS_MAX) })}
                  />
                </div>
              </div>
              <span className="field-hint">{c.guardHint}</span>
            </>
          )}
        </div>
      )}

      {repeater && (
        <button
          type="button" className="btn mt-6"
          aria-expanded={advancedOpen}
          onClick={() => setAdvancedOpen(o => !o)}
        >
          {advancedOpen ? '▲' : '▼'} {c.advanced}
        </button>
      )}

      {repeater && advancedOpen && value.perType.some(p => p.rateUnread) && (
        <p className="note" role="note">{c.clippedRates}</p>
      )}
      {repeater && advancedOpen && (
        <table className="filter-type-table" aria-label={t('filter_type_table')}>
          <thead>
            <tr>
              <th>{c.colType}</th><th>{c.colHops}</th><th>{c.colRate}</th><th>{c.colWindow}</th>
              {features.soft && <th>{c.colSoft}</th>}
              {features.unscoped && <th>{c.colUnscoped}</th>}
            </tr>
          </thead>
          <tbody>
            {PAYLOAD_TYPES.map(pt => (
              <tr key={pt.index}>
                <td><code>{String(pt.index).padStart(2, '0')}</code> {pt.name}</td>
                <td>
                  <input
                    type="number" min={0} max={64}
                    value={value.perType[pt.index].hops}
                    onChange={e => patch(s => { s.perType[pt.index].hops = clampInt(e.target.value, 0, 64) })}
                  />
                </td>
                <td>
                  <input
                    type="number" min={0}
                    value={value.perType[pt.index].rateUnread ? '' : value.perType[pt.index].rateLimit}
                    disabled={value.perType[pt.index].rateUnread}
                    onChange={e => patch(s => {
                      const p = s.perType[pt.index]
                      p.rateLimit = clampInt(e.target.value, 0, 65535)
                      // The firmware rejects a soft cutoff at or above the limit.
                      if (p.soft >= p.rateLimit) p.soft = 0
                    })}
                  />
                </td>
                <td>
                  <input
                    type="number" min={0} max={FILTER_RATE_SECS_MAX}
                    value={value.perType[pt.index].rateUnread ? '' : value.perType[pt.index].rateSecs}
                    disabled={value.perType[pt.index].rateUnread}
                    onChange={e => patch(s => { s.perType[pt.index].rateSecs = clampInt(e.target.value, 0, FILTER_RATE_SECS_MAX) })}
                  />
                </td>
                {features.soft && (
                  <td>
                    <input
                      type="number" min={0} max={Math.max(0, value.perType[pt.index].rateLimit - 1)}
                      value={value.perType[pt.index].rateUnread ? '' : value.perType[pt.index].soft}
                    disabled={value.perType[pt.index].rateUnread}
                      onChange={e => patch(s => {
                        const p = s.perType[pt.index]
                        p.soft = clampInt(e.target.value, 0, Math.max(0, p.rateLimit - 1))
                      })}
                    />
                  </td>
                )}
                {features.unscoped && (
                  <td>
                    <input
                      type="number" min={0} max={64} aria-label={`${pt.name} ${c.colUnscoped}`}
                      value={value.unscopedHops[pt.index] ?? ''}
                      onChange={e => patch(s => {
                        s.unscopedHops[pt.index] = e.target.value === '' ? null : clampInt(e.target.value, 0, 64)
                      })}
                    />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {hasRuleSection && (
        <button
          type="button" className={`btn mt-6${repeater ? ' ml-5' : ''}`}
          aria-expanded={rulesOpen}
          onClick={() => setRulesOpen(o => !o)}
        >
          {rulesOpen ? '▲' : '▼'} {c.rules}
        </button>
      )}

      {hasRuleSection && rulesOpen && (
        <div>
          {features.path && (
            <ChipList
              label={c.paths} items={value.paths} max={filterPathMax(features)} clipped={clipped('paths')}
              placeholder={c.pathPlaceholder} c={c}
              normalize={v => (isValidPathPrefix(v) ? v.toUpperCase() : null)}
              onChange={paths => patch(s => { s.paths = paths })}
            />
          )}
          {features.path && repeater && features.pathFirst && (
            <div className="field-group">
              <label htmlFor="filter-path-first">{c.pathFirst}</label>
              <select
                id="filter-path-first" value={value.pathFirst}
                onChange={e => patch(s => { s.pathFirst = clampInt(e.target.value, 0, FILTER_PATH_FIRST_MAX) })}
              >
                <option value={0}>{c.pathFirstAny}</option>
                {Array.from({ length: FILTER_PATH_FIRST_MAX }, (_, i) => i + 1).map(n => (
                  <option key={n} value={n}>{n === 1 ? c.pathFirst1 : c.pathFirstN.replace('{n}', String(n))}</option>
                ))}
              </select>
              <span className="field-hint">{c.pathFirstHint}</span>
            </div>
          )}
          {repeater && features.key && (
            <KeyRuleTable c={c} rules={value.keyRules} clipped={clipped('keys')} onChange={keyRules => patch(s => { s.keyRules = keyRules })} />
          )}
          {repeater && features.forged && (
            <ForgedHops
              c={c} hops={value.forgedHops} run={value.forgedRun} clipped={clipped('forged')}
              onHops={forgedHops => patch(s => { s.forgedHops = forgedHops })}
              onRun={forgedRun => patch(s => { s.forgedRun = forgedRun })}
            />
          )}
          {features.rules && (
            <>
              {repeater && features.watch && (
                <ChipList
                  label={c.watch} items={value.watch} max={FILTER_WATCH_MAX} clipped={clipped('watch')}
                  placeholder={c.watchPlaceholder} c={c}
                  normalize={v => (/^#\S+$/.test(v) && v.length < 32 ? v : null)}
                  onChange={watch => patch(s => {
                    s.watch = watch
                    for (const k of Object.keys(s.watchKeys)) if (!watch.includes(k)) delete s.watchKeys[k]
                  })}
                  display={w => (isPrivateWatch(w) ? `${w} (${c.privateMark})` : w)}
                />
              )}
              {repeater && features.allow && features.watch && (
                <PrivateWatchAdd
                  c={c}
                  disabled={clipped('watch') || value.watch.length >= FILTER_WATCH_MAX}
                  onAdd={(name, key) => patch(s => {
                    if (!s.watch.includes(name)) s.watch.push(name)
                    s.watchKeys[name] = key
                  })}
                />
              )}
              <p className="field-hint mt-5">{repeater ? c.rulesHint : c.cRulesHint}</p>
              {features.allow && <p className="field-hint">{c.patternHint}</p>}
              <RuleTable
                label={c.senders} rules={value.senders} maxLen={FILTER_SENDER_LEN} clipped={clipped('senders')}
                placeholder={c.senderPlaceholder} c={c}
                onChange={senders => patch(s => { s.senders = senders })}
              />
              <RuleTable
                label={c.texts} rules={value.texts} maxLen={FILTER_TEXT_LEN} clipped={clipped('texts')}
                placeholder={c.textPlaceholder} c={c}
                onChange={texts => patch(s => { s.texts = texts })}
              />
              {repeater && features.allow && (
                <AllowList c={c} value={value.allows} clipped={clipped('allows')} onChange={allows => patch(s => { s.allows = allows })} />
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
