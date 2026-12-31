import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { defineCopy, pickCopy } from '../locales'
import type { Lang } from '../i18n'
import type { PageSection } from '../lib/siteSearch'
import { useLang } from '../hooks/useLang'
import {
  LIMIT_PCT, LIMIT_S, MESSAGE_AIR_S, ORDINARY_S, PHOTOS_THAT_FIT, PHOTO_AIR_S, PHOTO_MESSAGES, PHOTO_PARTS, PUBLIC_HOUR_AIR_S,
  busyPct, cleanPct, ownPct, photosPerHour, type PartKind,
} from '../lib/photoLoad'
import Bullets from '../components/page/Bullets'
import CodeBlock from '../components/page/CodeBlock'
import OnThisPage from '../components/page/OnThisPage'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import ChannelLane from '../components/photoLoad/ChannelLane'
import LoadPlot from '../components/photoLoad/LoadPlot'
import PhotoMesh from '../components/photoLoad/PhotoMesh'
import WhenSeen from '../components/photoLoad/WhenSeen'

/** The rules of public/filter-templates/meshwave-photos.json. */
export const COMMANDS = String.raw`filter text add ^MW1[A-Za-z0-9_-]{10,}
filter text add ^\[MESH[A-Z]{3,8}:
filter on`

const SOURCES = [
  ['EU MeshCore Analyzer', 'https://meshcore-analyzer.eu'],
  ['MeshWave', 'https://meshwave.io'],
  ['MeshTrax', 'https://github.com/venamartin/meshtrax/pull/368'],
  ['MeshCore Open TAK', 'https://github.com/ahalekelly/meshcore-open-tak'],
  ['CEPT ERC/REC 70-03', 'https://docdb.cept.org/document/845'],
] as const

const copy = defineCopy('photoLoad', {
  en: {
    lead: 'One photo from the MeshWave app costs the mesh as much as 96 ordinary messages. Send one yourself and see what it does.',
    try_h: 'Send a photo',
    try: 'MeshWave cuts a photo into text messages and sends them over the Public channel. Every repeater in reach relays every piece.',
    mesh_label: 'Animated mesh of 30 repeaters. The ring around a repeater shows how much of its hourly transmit time is used: blue for ordinary traffic, red for photos.',
    send_photo: 'Send one photo', send_message: 'Send one message', send_eight: 'Send eight photos', reset: 'Start over',
    t_sent: 'Transmissions, all repeaters', t_air: 'Airtime used, all repeaters', t_limit: 'Hourly limit used, per repeater', minutes: 'min',
    try_note: 'The ring is the transmit time that a repeater has for one hour: 6 minutes. Blue is what ordinary traffic already uses, red is photos. This is a simplified mesh, sped up: in reality one photo takes about 100 seconds.',
    photo_h: 'What is in a photo',
    photo_take: 'Three quarters of the photo is not picture.',
    photo: 'This is one real photo of 192 by 192 pixels, heard on the air on 30 December 2026. It left the phone as 52 messages. We rebuilt the structure of the file from the pieces, without looking at the picture.',
    parts_label: '52 messages: 1 announcement, 37 with hidden data and 14 with the picture.',
    n_messages: '{n} messages', one_message: '1 message',
    hidden: 'Hidden data: details that the phone adds, and a colour profile. Nobody sees it.',
    picture: 'The picture itself: 1.2 of the 4.8 kB.',
    announcement: 'The announcement that a photo is coming.',
    photo_after: 'Without the hidden data the photo would take about 74% less airtime. That data can also hold details about the phone and the photo, and it goes out to everyone on Public.',
    air_h: 'Compared with ordinary messages',
    air_take: 'One photo outweighs two hours of Dutch Public chat.',
    air: 'Transmit time for each repeater that relays it, at the Dutch radio settings (SF7):',
    a_message: 'One average message', a_hour: 'All Dutch Public messages in one hour', a_photo: 'One MeshWave photo',
    air_after: 'Dutch Public: 882 messages in 23 hours, up to the evening of 31 December 2026.',
    duty_h: 'The 10% limit',
    duty_take: 'Every transmitter gets 6 minutes per hour. Eight photos use them up.',
    duty: 'In Europe, MeshCore uses the band from 869.4 to 869.65 MHz. A radio there may transmit 10% of the time (the duty cycle). This is the hour of a busy repeater:',
    duty_label: 'The 360 seconds of one hour: 82 seconds for ordinary traffic, eight photos of 33 seconds, and 11 seconds left.',
    d_ordinary: 'Ordinary traffic', d_photo: 'One photo', d_left: 'Left',
    duty_items: [
      'DMC firmware sets the limit by itself, from the frequency. At the limit the repeater stays silent until it has time again. Everything waits, including messages and logins, and what waits too long can get lost.',
      'Standard MeshCore starts at 50%, and the owner has to set 10%. If not, the photos push the repeater over the legal limit, and its owner is responsible.',
      'The limit also counts for the radio of the sender. One photo uses 9% of its hour.',
      '10% is not free space. All repeaters share one frequency: when each of them sends eight photos an hour, the channel is busy 40% of the time, and more than half of the packets overlap another one.',
    ],
    duty_check: 'Check it on your repeater with "get dutycycle". To set it: "set dutycycle auto" on DMC firmware, "set dutycycle 10" on standard MeshCore.',
    load_h: 'If more people do this',
    load_take: 'Three photos an hour double the load on a busy repeater.',
    load: 'Choose how many people send photos. The numbers are for a repeater that relays a lot of traffic, in the four busiest hours of the evening. We assume that half of the day\'s photos are sent then.',
    people: 'People who send photos', per_day: 'Photos per person per day', reach: 'Share that reaches this repeater',
    say_none: 'Without photos the channel is {busy}% busy, and the repeater transmits {own}% of the time.',
    say_busy: '{n} photos an hour. The channel is {busy}% busy, {times} times as much as now.',
    say_full: '{n} photos an hour. The channel is completely full: this does not fit.',
    say_ok: 'The repeater transmits {own}% of the time; the limit is 10%.',
    say_over: 'The repeater would need {own}% transmit time, and only 10% is allowed.',
    plot_label: 'Line chart: how busy the channel is, and the transmit time of the repeater, against photos per hour. The table has the same numbers.',
    p_axis: 'Photos per hour through this repeater', busy: 'Channel busy', own: 'Own transmit time', p_limit: 'Limit 10%',
    lane_h: 'One minute on the channel',
    lane: 'Simulated, and sped up. Every bar is a packet: blue is ordinary traffic, red is photos. Packets that overlap can destroy each other and are drawn hollow.',
    lane_label: 'Simulated packets on the channel at the chosen load. Overlapping packets are drawn hollow.',
    table: 'Show the numbers', c_photos: 'Photos per hour', c_clean: 'Packets without overlap', now: '0 (now)', over: 'over the limit',
    better_h: 'It can be done with far less',
    better: 'Messages on the shared mesh for one photo:',
    b_trax: '2 to 6, and through repeaters by default one photo per 30 minutes',
    b_tak: '0: photos use a second frequency beside the mesh',
    makers_h: 'What we ask of the makers of MeshWave',
    makers: [
      'Take the hidden data out of every photo.',
      'Keep photos off the Public channel, and do not let a whole region relay them.',
      'Limit how often a phone can send one.',
      'Use a registered data type, so that repeater owners can choose.',
    ],
    users_h: 'What you can do as a MeshWave user',
    users: [
      'Send photos over the internet: the app can do that, and it does not use the mesh.',
      'Keep using it for text. Ordinary messages from MeshWave are like those from any other app.',
      'Remember that anyone who hears a photo on Public can keep it.',
    ],
    block_h: 'Stop these photos on your repeater',
    block: 'A repeater with DMC firmware v1.19.0.1 or newer can drop the photo messages with two text rules. Ordinary messages get through. Use the template "Block MeshWave photos", or these commands:',
    templates: 'Packet filter templates',
    block_items: [
      'Start with "filter dryrun on": it counts what would be dropped, and drops nothing.',
      'Was the filter off? Then "filter on" also starts its default hop and rate limits.',
      'In 10,496 Public messages the first rule matched 29, and all of them looked like pieces of a photo. Call signs such as MW1ABC get through.',
      'The rules work on Public and on channels that the repeater can read. The repeater stops relaying the photo, but it still hears the sender.',
    ],
    method_h: 'How we got these numbers',
    measured_h: 'Measured',
    measured: [
      'The photo: the EU MeshCore Analyzer heard 25 of its 52 messages. Its header gives the size (4,806 bytes) and the number of blocks (26). Some pieces were relayed by 62 repeaters.',
      'Traffic now: 108 relaying observers at SF7 on 868 MHz, many of them in the Netherlands and Germany, on 31 December 2026. Medians: channel 11.4% busy, 2.3% own transmit time, 2.8 copies heard of each packet.',
    ],
    calculated_h: 'Calculated',
    calculated: [
      'Airtime with the LoRa formula at SF7, 62.5 kHz and CR5: 0.65 s for a piece of a photo, 0.35 s for an average message.',
      'Each photo counts once for sending and 2.8 times for hearing.',
      'The limit of 10% is from the European recommendation for this band. A radio that listens first and changes frequency may do more, but MeshCore stays on one frequency.',
    ],
    unknown_h: 'What we do not know',
    unknown: [
      'We measured one photo. Other phones and larger photos can differ, up or down.',
      'At 100% reach the calculator shows the worst case. Regions and hop limits reduce it, and a radio often still receives the stronger of two packets.',
      'Repeated pieces, voice messages and team messages are not included.',
    ],
    sources: 'Sources', disclaimer: 'DutchMeshCore is not affiliated with MeshWave.',
  },
  nl: {
    lead: 'Eén foto van de app MeshWave kost het mesh evenveel als 96 gewone berichten. Verstuur er zelf een en zie wat er gebeurt.',
    try_h: 'Verstuur een foto',
    try: 'MeshWave knipt een foto in tekstberichten en stuurt die via het Public-kanaal. Elke repeater binnen bereik geeft elk stukje door.',
    mesh_label: 'Animatie van een mesh met 30 repeaters. De ring om een repeater toont hoeveel van zijn zendtijd per uur is gebruikt: blauw voor gewoon verkeer, rood voor foto\'s.',
    send_photo: 'Verstuur één foto', send_message: 'Verstuur één bericht', send_eight: 'Verstuur acht foto\'s', reset: 'Opnieuw',
    t_sent: 'Keer verzonden, alle repeaters', t_air: 'Zendtijd, alle repeaters', t_limit: 'Uurlimiet gebruikt, per repeater', minutes: 'min',
    try_note: 'De ring is de zendtijd die een repeater per uur heeft: 6 minuten. Blauw is wat gewoon verkeer al gebruikt, rood is foto\'s. Dit is een vereenvoudigd mesh, versneld: in het echt duurt één foto ongeveer 100 seconden.',
    photo_h: 'Wat er in een foto zit',
    photo_take: 'Driekwart van de foto is geen beeld.',
    photo: 'Dit is één echte foto van 192 bij 192 pixels, op 30 december 2026 in de lucht gehoord. Hij verliet de telefoon als 52 berichten. We hebben de opbouw van het bestand uit de stukjes afgeleid, zonder de foto te bekijken.',
    parts_label: '52 berichten: 1 aankondiging, 37 met verborgen gegevens en 14 met het beeld.',
    n_messages: '{n} berichten', one_message: '1 bericht',
    hidden: 'Verborgen gegevens: details die de telefoon toevoegt, en een kleurprofiel. Niemand ziet ze.',
    picture: 'Het beeld zelf: 1,2 van de 4,8 kB.',
    announcement: 'De aankondiging dat er een foto komt.',
    photo_after: 'Zonder de verborgen gegevens zou de foto ongeveer 74% minder zendtijd kosten. Er kunnen ook details over de telefoon en de foto in staan, en die gaan naar iedereen op Public.',
    air_h: 'Vergeleken met gewone berichten',
    air_take: 'Eén foto weegt zwaarder dan twee uur chatten op het Nederlandse Public.',
    air: 'Zendtijd voor elke repeater die het doorgeeft, met de Nederlandse radio-instellingen (SF7):',
    a_message: 'Eén gemiddeld bericht', a_hour: 'Alle Nederlandse Public-berichten in één uur', a_photo: 'Eén MeshWave-foto',
    air_after: 'Nederlands Public: 882 berichten in 23 uur, tot de avond van 31 december 2026.',
    duty_h: 'De limiet van 10%',
    duty_take: 'Elke zender krijgt 6 minuten per uur. Acht foto\'s maken die op.',
    duty: 'In Europa gebruikt MeshCore de band van 869,4 tot 869,65 MHz. Een radio mag daar 10% van de tijd zenden (de duty cycle). Dit is het uur van een drukke repeater:',
    duty_label: 'De 360 seconden van één uur: 82 seconden voor gewoon verkeer, acht foto\'s van 33 seconden, en 11 seconden over.',
    d_ordinary: 'Gewoon verkeer', d_photo: 'Eén foto', d_left: 'Over',
    duty_items: [
      'DMC-firmware stelt de limiet zelf in, op basis van de frequentie. Bij de limiet zwijgt de repeater tot hij weer tijd heeft. Alles wacht dan, ook berichten en logins, en wat te lang wacht kan verloren gaan.',
      'De gewone MeshCore begint op 50%, en de eigenaar moet zelf 10% instellen. Doet die dat niet, dan duwen de foto\'s de repeater over de wettelijke limiet, en is de eigenaar verantwoordelijk.',
      'De limiet geldt ook voor de radio van de afzender. Eén foto kost 9% van zijn uur.',
      '10% is geen vrije ruimte. Alle repeaters delen één frequentie: als ze elk acht foto\'s per uur doorgeven, is het kanaal 40% van de tijd bezet, en overlapt meer dan de helft van de pakketten een ander pakket.',
    ],
    duty_check: 'Controleer het op je repeater met "get dutycycle". Instellen doe je met "set dutycycle auto" op DMC-firmware, of "set dutycycle 10" op de gewone MeshCore.',
    load_h: 'Als meer mensen dit doen',
    load_take: 'Drie foto\'s per uur verdubbelen de belasting van een drukke repeater.',
    load: 'Kies hoeveel mensen foto\'s versturen. De getallen gelden voor een repeater die veel verkeer doorgeeft, in de vier drukste uren van de avond. We gaan ervan uit dat dan de helft van de foto\'s van die dag wordt verstuurd.',
    people: 'Mensen die foto\'s versturen', per_day: 'Foto\'s per persoon per dag', reach: 'Deel dat deze repeater bereikt',
    say_none: 'Zonder foto\'s is het kanaal {busy}% van de tijd bezet, en zendt de repeater {own}% van de tijd.',
    say_busy: '{n} foto\'s per uur. Het kanaal is {busy}% van de tijd bezet, {times} keer zoveel als nu.',
    say_full: '{n} foto\'s per uur. Het kanaal is helemaal vol: dit past niet.',
    say_ok: 'De repeater zendt {own}% van de tijd; de limiet is 10%.',
    say_over: 'De repeater zou {own}% zendtijd nodig hebben, en er mag maar 10%.',
    plot_label: 'Lijngrafiek: hoe bezet het kanaal is en hoeveel de repeater zendt, tegen het aantal foto\'s per uur. De tabel heeft dezelfde getallen.',
    p_axis: 'Foto\'s per uur via deze repeater', busy: 'Kanaal bezet', own: 'Eigen zendtijd', p_limit: 'Limiet 10%',
    lane_h: 'Eén minuut op het kanaal',
    lane: 'Gesimuleerd, en versneld. Elk balkje is een pakket: blauw is gewoon verkeer, rood is foto\'s. Pakketten die overlappen kunnen elkaar onleesbaar maken en zijn hol getekend.',
    lane_label: 'Gesimuleerde pakketten op het kanaal bij de gekozen belasting. Overlappende pakketten zijn hol getekend.',
    table: 'Toon de getallen', c_photos: 'Foto\'s per uur', c_clean: 'Pakketten zonder overlap', now: '0 (nu)', over: 'boven de limiet',
    better_h: 'Het kan met veel minder',
    better: 'Berichten op het gedeelde mesh voor één foto:',
    b_trax: '2 tot 6, en via repeaters standaard één foto per 30 minuten',
    b_tak: '0: foto\'s gaan via een tweede frequentie naast het mesh',
    makers_h: 'Wat we de makers van MeshWave vragen',
    makers: [
      'Haal de verborgen gegevens uit elke foto.',
      'Houd foto\'s van het Public-kanaal, en laat niet een hele regio ze doorgeven.',
      'Beperk hoe vaak een telefoon er een kan versturen.',
      'Gebruik een geregistreerd datatype, zodat eigenaren van repeaters kunnen kiezen.',
    ],
    users_h: 'Wat je zelf kunt doen als MeshWave-gebruiker',
    users: [
      'Verstuur foto\'s via internet: dat kan de app, en het gebruikt het mesh niet.',
      'Gebruik de app gerust voor tekst. Gewone berichten van MeshWave zijn net als die van elke andere app.',
      'Bedenk dat iedereen die een foto op Public hoort, hem kan bewaren.',
    ],
    block_h: 'Stop deze foto\'s op je repeater',
    block: 'Een repeater met DMC-firmware v1.19.0.1 of nieuwer kan de fotoberichten weggooien met twee tekstregels. Gewone berichten komen erdoor. Gebruik het sjabloon "MeshWave-foto\'s blokkeren", of deze commando\'s:',
    templates: 'Pakketfiltersjablonen',
    block_items: [
      'Begin met "filter dryrun on": dat telt wat er weggegooid zou worden, en gooit niets weg.',
      'Stond het filter uit? Dan start "filter on" ook de standaardlimieten voor hops en aantallen.',
      'Van 10.496 Public-berichten vond de eerste regel er 29, en die zagen er allemaal uit als stukjes van een foto. Roepnamen zoals MW1ABC komen erdoor.',
      'De regels werken op Public en op kanalen die de repeater kan lezen. De repeater geeft de foto niet meer door, maar hoort de afzender nog wel.',
    ],
    method_h: 'Hoe we aan deze getallen komen',
    measured_h: 'Gemeten',
    measured: [
      'De foto: de EU MeshCore Analyzer hoorde 25 van de 52 berichten. In de kop staan de grootte (4.806 bytes) en het aantal blokken (26). Sommige stukjes zijn door 62 repeaters doorgegeven.',
      'Het verkeer nu: 108 doorgevende observers op SF7 en 868 MHz, veel daarvan in Nederland en Duitsland, op 31 december 2026. Medianen: kanaal 11,4% bezet, 2,3% eigen zendtijd, elk pakket 2,8 keer gehoord.',
    ],
    calculated_h: 'Berekend',
    calculated: [
      'Zendtijd met de LoRa-formule bij SF7, 62,5 kHz en CR5: 0,65 s voor een stukje foto, 0,35 s voor een gemiddeld bericht.',
      'Elke foto telt één keer voor zenden en 2,8 keer voor horen.',
      'De limiet van 10% komt uit de Europese aanbeveling voor deze band. Een radio die eerst luistert en van frequentie wisselt mag meer, maar MeshCore blijft op één frequentie.',
    ],
    unknown_h: 'Wat we niet weten',
    unknown: [
      'We hebben één foto gemeten. Andere telefoons en grotere foto\'s kunnen afwijken, naar boven of naar beneden.',
      'Bij 100% bereik toont de rekenhulp het slechtste geval. Regio\'s en hoplimieten maken het minder, en een radio ontvangt vaak nog wel het sterkste van twee pakketten.',
      'Herhaalde stukjes, spraakberichten en teamberichten zijn niet meegeteld.',
    ],
    sources: 'Bronnen', disclaimer: 'DutchMeshCore is niet verbonden aan MeshWave.',
  },
  de: {
    lead: 'Ein Foto aus der App MeshWave kostet das Mesh so viel wie 96 gewöhnliche Nachrichten. Sende selbst eins und sieh, was passiert.',
    try_h: 'Sende ein Foto',
    try: 'MeshWave zerlegt ein Foto in Textnachrichten und sendet sie über den Public-Kanal. Jeder Repeater in Reichweite gibt jedes Stück weiter.',
    mesh_label: 'Animation eines Mesh mit 30 Repeatern. Der Ring um einen Repeater zeigt, wie viel seiner Sendezeit pro Stunde verbraucht ist: blau für gewöhnlichen Verkehr, rot für Fotos.',
    send_photo: 'Ein Foto senden', send_message: 'Eine Nachricht senden', send_eight: 'Acht Fotos senden', reset: 'Neu starten',
    t_sent: 'Aussendungen, alle Repeater', t_air: 'Sendezeit, alle Repeater', t_limit: 'Stundenlimit verbraucht, pro Repeater', minutes: 'min',
    try_note: 'Der Ring ist die Sendezeit, die ein Repeater pro Stunde hat: 6 Minuten. Blau ist, was gewöhnlicher Verkehr schon verbraucht, rot sind Fotos. Das ist ein vereinfachtes Mesh, beschleunigt: In Wirklichkeit dauert ein Foto etwa 100 Sekunden.',
    photo_h: 'Was in einem Foto steckt',
    photo_take: 'Drei Viertel des Fotos sind kein Bild.',
    photo: 'Das ist ein echtes Foto mit 192 mal 192 Pixeln, am 30. Dezember 2026 über Funk gehört. Es verließ das Handy als 52 Nachrichten. Wir haben den Aufbau der Datei aus den Stücken abgeleitet, ohne das Bild anzusehen.',
    parts_label: '52 Nachrichten: 1 Ankündigung, 37 mit versteckten Daten und 14 mit dem Bild.',
    n_messages: '{n} Nachrichten', one_message: '1 Nachricht',
    hidden: 'Versteckte Daten: Angaben, die das Handy hinzufügt, und ein Farbprofil. Niemand sieht sie.',
    picture: 'Das Bild selbst: 1,2 der 4,8 kB.',
    announcement: 'Die Ankündigung, dass ein Foto kommt.',
    photo_after: 'Ohne die versteckten Daten würde das Foto etwa 74% weniger Sendezeit kosten. Darin können auch Angaben über das Handy und das Foto stehen, und die gehen an alle auf Public.',
    air_h: 'Verglichen mit gewöhnlichen Nachrichten',
    air_take: 'Ein Foto wiegt schwerer als zwei Stunden Chat auf dem niederländischen Public.',
    air: 'Sendezeit für jeden Repeater, der es weitergibt, mit den niederländischen Funkeinstellungen (SF7):',
    a_message: 'Eine durchschnittliche Nachricht', a_hour: 'Alle niederländischen Public-Nachrichten in einer Stunde', a_photo: 'Ein MeshWave-Foto',
    air_after: 'Niederländisches Public: 882 Nachrichten in 23 Stunden, bis zum Abend des 31. Dezember 2026.',
    duty_h: 'Das Limit von 10%',
    duty_take: 'Jeder Sender bekommt 6 Minuten pro Stunde. Acht Fotos brauchen sie auf.',
    duty: 'In Europa nutzt MeshCore das Band von 869,4 bis 869,65 MHz. Ein Funkgerät darf dort 10% der Zeit senden (der Duty Cycle). Das ist die Stunde eines stark genutzten Repeaters:',
    duty_label: 'Die 360 Sekunden einer Stunde: 82 Sekunden für gewöhnlichen Verkehr, acht Fotos zu je 33 Sekunden, und 11 Sekunden übrig.',
    d_ordinary: 'Gewöhnlicher Verkehr', d_photo: 'Ein Foto', d_left: 'Übrig',
    duty_items: [
      'DMC-Firmware stellt das Limit selbst ein, anhand der Frequenz. Am Limit schweigt der Repeater, bis er wieder Zeit hat. Alles wartet, auch Nachrichten und Logins, und was zu lange wartet, kann verloren gehen.',
      'Das normale MeshCore beginnt bei 50%, und der Besitzer muss selbst 10% einstellen. Sonst drücken die Fotos den Repeater über das gesetzliche Limit, und der Besitzer ist verantwortlich.',
      'Das Limit gilt auch für das Funkgerät des Absenders. Ein Foto kostet 9% seiner Stunde.',
      '10% sind kein freier Platz. Alle Repeater teilen sich eine Frequenz: Wenn jeder acht Fotos pro Stunde weitergibt, ist der Kanal 40% der Zeit belegt, und mehr als die Hälfte der Pakete überlappt ein anderes.',
    ],
    duty_check: 'Prüfe es auf deinem Repeater mit "get dutycycle". Einstellen: "set dutycycle auto" mit DMC-Firmware, "set dutycycle 10" mit dem normalen MeshCore.',
    load_h: 'Wenn mehr Leute das tun',
    load_take: 'Drei Fotos pro Stunde verdoppeln die Last eines stark genutzten Repeaters.',
    load: 'Wähle, wie viele Leute Fotos senden. Die Zahlen gelten für einen Repeater, der viel Verkehr weitergibt, in den vier verkehrsreichsten Stunden des Abends. Wir nehmen an, dass dann die Hälfte der Fotos des Tages gesendet wird.',
    people: 'Leute, die Fotos senden', per_day: 'Fotos pro Person pro Tag', reach: 'Anteil, der diesen Repeater erreicht',
    say_none: 'Ohne Fotos ist der Kanal {busy}% der Zeit belegt, und der Repeater sendet {own}% der Zeit.',
    say_busy: '{n} Fotos pro Stunde. Der Kanal ist {busy}% der Zeit belegt, {times}-mal so viel wie jetzt.',
    say_full: '{n} Fotos pro Stunde. Der Kanal ist ganz voll: Das passt nicht.',
    say_ok: 'Der Repeater sendet {own}% der Zeit; das Limit ist 10%.',
    say_over: 'Der Repeater bräuchte {own}% Sendezeit, und erlaubt sind nur 10%.',
    plot_label: 'Liniendiagramm: wie belegt der Kanal ist und wie viel der Repeater sendet, je nach Fotos pro Stunde. Die Tabelle hat dieselben Zahlen.',
    p_axis: 'Fotos pro Stunde über diesen Repeater', busy: 'Kanal belegt', own: 'Eigene Sendezeit', p_limit: 'Limit 10%',
    lane_h: 'Eine Minute auf dem Kanal',
    lane: 'Simuliert, und beschleunigt. Jeder Balken ist ein Paket: Blau ist gewöhnlicher Verkehr, Rot sind Fotos. Pakete, die sich überlappen, können sich gegenseitig zerstören und sind hohl gezeichnet.',
    lane_label: 'Simulierte Pakete auf dem Kanal bei der gewählten Last. Überlappende Pakete sind hohl gezeichnet.',
    table: 'Zahlen zeigen', c_photos: 'Fotos pro Stunde', c_clean: 'Pakete ohne Überlappung', now: '0 (jetzt)', over: 'über dem Limit',
    better_h: 'Es geht mit viel weniger',
    better: 'Nachrichten auf dem gemeinsamen Mesh für ein Foto:',
    b_trax: '2 bis 6, und über Repeater standardmäßig ein Foto pro 30 Minuten',
    b_tak: '0: Fotos nutzen eine zweite Frequenz neben dem Mesh',
    makers_h: 'Worum wir die Macher von MeshWave bitten',
    makers: [
      'Entfernt die versteckten Daten aus jedem Foto.',
      'Haltet Fotos vom Public-Kanal fern, und lasst sie nicht von einer ganzen Region weitergeben.',
      'Begrenzt, wie oft ein Handy eins senden kann.',
      'Nutzt einen registrierten Datentyp, damit Besitzer von Repeatern wählen können.',
    ],
    users_h: 'Was du als MeshWave-Nutzer tun kannst',
    users: [
      'Sende Fotos über das Internet: Das kann die App, und es belastet das Mesh nicht.',
      'Nutze die App gern für Text. Gewöhnliche Nachrichten von MeshWave sind wie die jeder anderen App.',
      'Denk daran, dass jeder, der ein Foto auf Public hört, es behalten kann.',
    ],
    block_h: 'Stoppe diese Fotos auf deinem Repeater',
    block: 'Ein Repeater mit DMC-Firmware v1.19.0.1 oder neuer kann die Fotonachrichten mit zwei Textregeln verwerfen. Gewöhnliche Nachrichten kommen durch. Nimm die Vorlage "MeshWave-Fotos blockieren", oder diese Befehle:',
    templates: 'Paketfiltervorlagen',
    block_items: [
      'Beginne mit "filter dryrun on": Das zählt, was verworfen würde, und verwirft nichts.',
      'War der Filter aus? Dann startet "filter on" auch seine Standardlimits für Hops und Mengen.',
      'Von 10.496 Public-Nachrichten traf die erste Regel 29, und alle sahen aus wie Stücke eines Fotos. Rufzeichen wie MW1ABC kommen durch.',
      'Die Regeln wirken auf Public und auf Kanälen, die der Repeater lesen kann. Der Repeater gibt das Foto nicht mehr weiter, hört den Absender aber noch.',
    ],
    method_h: 'Wie wir auf diese Zahlen kommen',
    measured_h: 'Gemessen',
    measured: [
      'Das Foto: Der EU MeshCore Analyzer hörte 25 der 52 Nachrichten. Im Kopf stehen die Größe (4.806 Bytes) und die Zahl der Blöcke (26). Manche Stücke wurden von 62 Repeatern weitergegeben.',
      'Der Verkehr jetzt: 108 weitergebende Observer mit SF7 auf 868 MHz, viele davon in den Niederlanden und Deutschland, am 31. Dezember 2026. Mediane: Kanal 11,4% belegt, 2,3% eigene Sendezeit, jedes Paket 2,8-mal gehört.',
    ],
    calculated_h: 'Berechnet',
    calculated: [
      'Sendezeit mit der LoRa-Formel bei SF7, 62,5 kHz und CR5: 0,65 s für ein Stück Foto, 0,35 s für eine durchschnittliche Nachricht.',
      'Jedes Foto zählt einmal fürs Senden und 2,8-mal fürs Hören.',
      'Das Limit von 10% stammt aus der europäischen Empfehlung für dieses Band. Ein Funkgerät, das zuerst zuhört und die Frequenz wechselt, darf mehr, aber MeshCore bleibt auf einer Frequenz.',
    ],
    unknown_h: 'Was wir nicht wissen',
    unknown: [
      'Wir haben ein Foto gemessen. Andere Handys und größere Fotos können abweichen, nach oben oder unten.',
      'Bei 100% Reichweite zeigt der Rechner den schlimmsten Fall. Regionen und Hop-Limits verringern ihn, und ein Funkgerät empfängt oft noch das stärkere von zwei Paketen.',
      'Wiederholte Stücke, Sprachnachrichten und Teamnachrichten sind nicht mitgezählt.',
    ],
    sources: 'Quellen', disclaimer: 'DutchMeshCore ist nicht mit MeshWave verbunden.',
  },
} as const)

/** The sections of the page: language-independent ids, titles in the chosen language (also used by the search). */
const SECTION_KEYS = [
  ['try', 'try_h'], ['photo', 'photo_h'], ['airtime', 'air_h'], ['duty-cycle', 'duty_h'], ['load', 'load_h'],
  ['better', 'better_h'], ['block', 'block_h'], ['method', 'method_h'],
] as const

export function pageSections(lang: Lang): PageSection[] {
  const c = pickCopy(copy, lang)
  return SECTION_KEYS.map(([id, key]) => ({ id, title: c[key] }))
}

const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{${key}}`, value), text)

/** Horizontal bars with their value in words. The photo we measured is red. */
function Bars({ rows }: { rows: { name: string; value: number; text: string; photo?: boolean }[] }) {
  const max = Math.max(...rows.map(r => r.value))
  return (
    <ul className="pl-bars">
      {rows.map(({ name, value, text, photo }) => (
        <li key={name}>
          <span><strong>{name}</strong><span>{text}</span></span>
          <i className={photo ? 'pl-photo' : 'pl-ordinary'} style={{ width: `${value / max * 100}%` }} />
        </li>
      ))}
    </ul>
  )
}

function Slider({ label, value, text, min, max, step, onChange }: {
  label: string; value: number; text: string; min: number; max: number; step: number; onChange: (value: number) => void
}) {
  const id = useId()
  return (
    <div className="pl-slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>{text}</output>
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-valuetext={text} onChange={e => onChange(+e.target.value)} />
    </div>
  )
}

export default function PhotoLoadPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const [people, setPeople] = useState(50)
  const [perDay, setPerDay] = useState(1)
  const [reach, setReach] = useState(100)

  const num = (n: number, digits = 0) => n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits })
  const photos = photosPerHour(people, perDay, reach)
  const busy = busyPct(photos)
  const own = ownPct(photos)
  const values = { n: num(photos, photos < 10 ? 1 : 0), busy: num(busy), own: num(own, own < 10 ? 1 : 0), times: num(busy / busyPct(0), 1) }
  const say = photos === 0
    ? c.say_none
    : `${busy < 100 ? c.say_busy : c.say_full} ${own > LIMIT_PCT ? c.say_over : c.say_ok}`

  const count = (kind: PartKind) => PHOTO_PARTS.filter(p => p === kind).length
  const left = LIMIT_S - ORDINARY_S - PHOTOS_THAT_FIT * PHOTO_AIR_S
  const share = (seconds: number) => ({ flexGrow: seconds })

  const body = {
    try: <>
      <p>{c.try}</p>
      <PhotoMesh c={c} lang={lang} />
      <p className="pl-small">{c.try_note}</p>
    </>,
    photo: <>
      <p className="pl-take">{c.photo_take}</p>
      <p>{c.photo}</p>
      <WhenSeen className="pl-parts" label={c.parts_label}>
        {PHOTO_PARTS.map((kind, i) => <i key={i} className={`pl-part-${kind}`} style={{ animationDelay: `${i * 40}ms` }} />)}
      </WhenSeen>
      <dl className="pl-key">
        {(['hidden', 'picture', 'announcement'] as const).map(kind => (
          <div key={kind}>
            <dt><i className={`pl-part-${kind}`} />{count(kind) === 1 ? c.one_message : fill(c.n_messages, { n: String(count(kind)) })}</dt>
            <dd>{c[kind]}</dd>
          </div>
        ))}
      </dl>
      <p>{c.photo_after}</p>
    </>,
    airtime: <>
      <p className="pl-take">{c.air_take}</p>
      <p>{c.air}</p>
      <Bars rows={[
        { name: c.a_message, value: MESSAGE_AIR_S, text: `${num(MESSAGE_AIR_S, 2)} s` },
        { name: c.a_hour, value: PUBLIC_HOUR_AIR_S, text: `${num(PUBLIC_HOUR_AIR_S)} s` },
        { name: c.a_photo, value: PHOTO_AIR_S, text: `${num(PHOTO_AIR_S)} s`, photo: true },
      ]} />
      <p className="pl-small">{c.air_after}</p>
    </>,
    'duty-cycle': <>
      <p className="pl-take">{c.duty_take}</p>
      <p>{c.duty}</p>
      <WhenSeen className="pl-hour" label={c.duty_label}>
        <i className="pl-ordinary" style={share(ORDINARY_S)} />
        {Array.from({ length: PHOTOS_THAT_FIT }, (_, i) => (
          <i key={i} className="pl-photo" style={{ ...share(PHOTO_AIR_S), animationDelay: `${300 + i * 220}ms` }} />
        ))}
        <i className="pl-left" style={share(left)} />
      </WhenSeen>
      <ul className="pl-legend">
        <li><i className="pl-ordinary" />{c.d_ordinary}: {num(ORDINARY_S)} s</li>
        <li><i className="pl-photo" />{c.d_photo}: {num(PHOTO_AIR_S)} s</li>
        <li><i className="pl-left" />{c.d_left}: {num(left)} s</li>
      </ul>
      <Bullets items={c.duty_items} />
      <p>{c.duty_check}</p>
    </>,
    load: <>
      <p className="pl-take">{c.load_take}</p>
      <p>{c.load}</p>
      <div className="pl-calc">
        <div>
          <Slider label={c.people} value={people} text={num(people)} min={0} max={200} step={5} onChange={setPeople} />
          <Slider label={c.per_day} value={perDay} text={num(perDay, perDay % 1 ? 1 : 0)} min={.5} max={5} step={.5} onChange={setPerDay} />
          <Slider label={c.reach} value={reach} text={`${reach}%`} min={10} max={100} step={5} onChange={setReach} />
          <p className="pl-say" aria-live="polite">{fill(say, values)}</p>
        </div>
        <LoadPlot photos={photos} c={c} />
      </div>
      <h3>{c.lane_h}</h3>
      <p className="pl-small">{c.lane}</p>
      <ChannelLane photos={photos} label={c.lane_label} />
      <details>
        <summary>{c.table}</summary>
        <div className="pl-scroll">
          <table className="filter-type-table">
            <thead><tr><th>{c.c_photos}</th><th>{c.own}</th><th>{c.busy}</th><th>{c.c_clean}</th></tr></thead>
            <tbody>
              {[0, 1, 3, 5, 8, 10].map(n => (
                <tr key={n}>
                  <td>{n || c.now}</td>
                  <td>{num(ownPct(n), 1)}%{ownPct(n) > LIMIT_PCT && <strong> ({c.over})</strong>}</td>
                  <td>{num(busyPct(n))}%</td>
                  <td>{num(cleanPct(n))}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </>,
    better: <>
      <p>{c.better}</p>
      <Bars rows={[
        { name: 'MeshWave', value: PHOTO_MESSAGES, text: String(PHOTO_MESSAGES), photo: true },
        { name: 'MeshTrax', value: 6, text: c.b_trax },
        { name: 'MeshCore Open TAK', value: 0, text: c.b_tak },
      ]} />
      <div className="pl-columns">
        <div><h3>{c.makers_h}</h3><Bullets items={c.makers} /></div>
        <div><h3>{c.users_h}</h3><Bullets items={c.users} /></div>
      </div>
    </>,
    block: <>
      <p>{c.block}</p>
      <CodeBlock code={COMMANDS} />
      <div className="gs-links"><Link className="btn btn-sm" to="/filter-templates">{c.templates} →</Link></div>
      <Bullets items={c.block_items} />
    </>,
    method: <>
      <div className="pl-columns">
        <div><h3>{c.measured_h}</h3><Bullets items={c.measured} /></div>
        <div><h3>{c.calculated_h}</h3><Bullets items={c.calculated} /></div>
        <div><h3>{c.unknown_h}</h3><Bullets items={c.unknown} /></div>
      </div>
      <p className="pl-small">
        {c.sources}: {SOURCES.map(([name, href], i) => <span key={href}>{i > 0 && ', '}<a href={href} target="_blank" rel="noopener noreferrer">{name}</a></span>)}. {c.disclaimer}
      </p>
    </>,
  }

  return (
    <PageLayout className="photo-load">
      <PageHead lead={c.lead} />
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
