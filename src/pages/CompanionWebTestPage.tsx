import { useState } from 'react'
import { Link } from 'react-router-dom'
import { defineCopy, pickCopy } from '../locales'
import type { Lang } from '../i18n'
import type { PageSection } from '../lib/siteSearch'
import { useLang } from '../hooks/useLang'
import CodeBlock from '../components/page/CodeBlock'
import OnThisPage from '../components/page/OnThisPage'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'

const REPO = 'https://github.com/Dutch-MeshCore/MeshCore'
const RELEASE = `${REPO}/releases/tag/test-companion-web`
const MANUAL = `${REPO}/blob/dmc-dev-companion-web/docs/companion_web_client_reference.md`

/** The boards of the test release. `small`: no PSRAM, so fewer contacts and waiting messages. */
export const BOARDS: { name: string; file: string; tested?: boolean; small?: boolean }[] = [
  { name: 'Heltec V4', file: 'heltec_v4_companion_radio_web', tested: true },
  { name: 'Heltec Wireless Tracker V1 / V1.1', file: 'Heltec_Wireless_Tracker_companion_radio_web', tested: true, small: true },
  { name: 'Heltec V3', file: 'Heltec_v3_companion_radio_web', small: true },
  { name: 'Heltec V4 TFT', file: 'heltec_v4_tft_companion_radio_web' },
  { name: 'Heltec V4 R8', file: 'heltec_v4_r8_companion_radio_web' },
  { name: 'Heltec Wireless Stick Lite V3', file: 'Heltec_WSL3_companion_radio_web', small: true },
  { name: 'Heltec Wireless Tracker V2', file: 'heltec_tracker_v2_companion_radio_web', small: true },
  { name: 'Seeed XIAO ESP32S3 + Wio-SX1262', file: 'Xiao_S3_WIO_companion_radio_web' },
  { name: 'RAK3112', file: 'RAK_3112_companion_radio_web' },
  { name: 'LilyGo T-Beam Supreme (SX1262)', file: 'T_Beam_S3_Supreme_SX1262_companion_radio_web' },
  { name: 'LilyGo T-Beam 1W', file: 'LilyGo_TBeam_1W_companion_radio_web' },
  { name: 'LilyGo T-Deck', file: 'LilyGo_TDeck_companion_radio_web' },
  { name: 'Station G2', file: 'Station_G2_companion_radio_web' },
]

const copy = defineCopy('companionWebTest', {
  en: {
    lead: 'Test firmware for a companion radio with its own web page. What to expect, what to try and how to tell us.',
    download: 'Download the test release', manual: 'Manual',
    what_h: 'What it is',
    what: 'A DMC companion that you open in a browser: chat, contacts, map, repeaters, the message filter and all settings, in English, Dutch and German. Nothing to install and no internet needed. Bluetooth and Wi-Fi work at the same time.',
    try_h: 'Try it here',
    try: 'This is the page of the test firmware, with a made-up radio behind it. It runs in your browser: nothing is sent, and all nodes and messages are invented.',
    try_start: 'Start the demo', try_full: 'Open in its own tab',
    try_l: [
      'Send a message in #demo or to Anouk. You get an answer.',
      'Look at the spam in #demo. Then go to Settings, Message Filter, choose Known spam names and save. New spam stays away.',
      'Log in to the repeater Heuvel with any password, and look at its status and neighbours.',
      'Trace the route to Heuvel under Status, or open the graphs and the packets.',
    ],
    try_real: 'A real radio answers slower, and has the settings of your own board.',
    why_h: 'Why a web page',
    why: [
      'You do not have your phone, or no device with a MeshCore app: any laptop, tablet or borrowed phone with a browser will do.',
      'There is no Wi-Fi or internet at all: the radio can open its own network, and you chat over the mesh from the browser.',
      'You want a big screen and a keyboard, or two people on one radio.',
      'You want to change settings that the app does not have, such as the message filter, without a USB cable.',
    ],
    setups_h: 'Which setup suits you',
    s_when: 'You use it', s_do: 'Suggestion',
    setups: [
      ['On the road, with the app on your phone', 'Bluetooth on, Wi-Fi off: "set wifi.enabled 0" and restart. The page is then off too, and the battery lasts longer. Turning off only the page (on the screen, or "set web.enabled 0") closes the page, but Wi-Fi stays on.'],
      ['At home, with the page', 'Wi-Fi on, a web password, Bluetooth off. That leaves the most memory free.'],
      ['Without your own device', 'Open the page in the browser of any device in the same network. Set a web password first, and log out when you are done.'],
      ['Where there is no Wi-Fi', 'Let the radio open its own network: "set wifi.clear" and restart. The name, password and address are on the screen. Apps on port 5000 do not work on that network.'],
      ['Always on, with RTFM-EV or a script', 'Wi-Fi on, Bluetooth off, the app on port 5000. Keep the page as a second way in.'],
    ],
    setups_back: 'Wi-Fi on again: type "set wifi.enabled 1" over USB or in the command console of the app, and restart the radio.',
    what_note: 'This is a test version. Most boards have only been built and not run yet, so use a radio that you can reach with a USB cable.',
    boards_h: 'Boards',
    b_board: 'Board', b_tested: 'Tested', b_contacts: 'Contacts', b_queue: 'Waiting messages',
    yes: 'yes', no: 'not yet',
    boards: 'Waiting messages are the messages the radio keeps for an app that is away. Do you have more than 150 contacts on a board that keeps 150? Save them first.',
    apps_h: 'Which apps can connect',
    a_how: 'How', a_what: 'What', a_count: 'At once',
    apps: [
      ['Web page', 'A browser on a phone, tablet or computer in the same network: http:// and the address on the screen of the radio.', '2 browsers'],
      ['Bluetooth', 'The MeshCore app and other companion apps. Off at first: turn it on under Settings on the page, or on the screen of the radio.', '1 app'],
      ['Wi-Fi, TCP port 5000', 'Apps and scripts that connect over the network, such as RTFM-EV or the meshcore Python library. A second app takes the place of the first.', '1 app'],
      ['USB, 115200 baud', 'Text commands for the settings. An app cannot connect over USB with this version.', ''],
    ],
    apps_all: 'These work next to each other, and each one gets all messages.',
    install_h: 'Install',
    install: [
      'Save your settings, contacts and private key first.',
      'To update, use the .bin without "merged": it keeps your settings, contacts and channels. The -merged.bin is for a new installation.',
      'Station G2 and T-Beam 1W: other firmware often divides the storage of these boards in a different way. Only use the file without "merged" if the radio already runs the DMC companion for Wi-Fi. Otherwise use -merged.bin.',
      'No Wi-Fi set yet? The radio opens its own network, DMC-xxxx. Its name, password and address are on the screen. Join it, open http://192.168.4.1, enter your own Wi-Fi under Settings and restart the radio.',
      'New installation? Choose your country under Settings, Radio Settings. Nodes only hear each other on the same settings: most of the Netherlands uses SF7, Limburg SF8.',
      'A radio without a screen (XIAO, Wireless Stick Lite, RAK3112) shows those over USB when it starts. Its Bluetooth PIN is 123456 until you change it.',
      'Was your phone already paired with this radio? Let the phone forget it in the Bluetooth settings and pair again.',
    ],
    safe_h: 'Set a password',
    safe: 'The page has no password at first. Everybody in the same network can then read your messages, send as you, change the settings and save the private key of the radio. Set a password under Settings, Web Password, or only use it in a network that you trust. An app on port 5000 never needs a password, as with other Wi-Fi companions. The connection is not encrypted.',
    expect_h: 'What to expect',
    expect: [
      'The page opens in a few seconds and says "Connected" at the top.',
      'A third browser does not get in: "All browser places on this radio are in use". It tries again every 15 seconds.',
      'On a board without extra memory, a second browser can briefly show "The radio is busy". It tries again after 2 seconds.',
      'Turning Bluetooth off ends the connection at once, but its memory only comes back after a restart.',
      'After a restart the radio does not know the time until an app or the page connects. You can turn on time from the internet under Settings.',
      'The message filter is off at first. When it is on, a message that it blocks does not reach the page chats, Bluetooth or port 5000. An app that decodes the raw packets itself, such as RTFM-EV, can still show it.',
      'The filter is there for your own comfort: calmer chats, on this radio only. It does not take load off the mesh. Repeaters still pass the hidden messages on, and only filters on repeaters change that.',
      'The radio does not update itself, and "ota update" does not work in this version. New test files come on the download page.',
    ],
    test_h: 'What to test',
    test_new: 'First, on a board that says "not yet":',
    test_new_l: [
      'Does it start, and do the screen and the buttons work?',
      'Can you send and receive a message?',
      'Does the network DMC-xxxx work, and after that your own Wi-Fi?',
      'Does the page open on a phone and on a computer?',
      'Bluetooth on and the page open: does the app stay connected?',
      'Does GPS get a position, if the board has GPS? Is the battery value right?',
    ],
    test_all: 'Then, on every board:',
    test_all_l: [
      'Use the page, the phone app and an app on port 5000 together for a day. Does a message in one also show up in the others?',
      'Turn the filter on with your own rules or a template. Does it hide what you want, and nothing else?',
      'Lock your phone for ten minutes and open the page again. Does it connect by itself?',
      'Save the settings to a file and restore them.',
      'Restart the radio. Are your settings, contacts and channels still there?',
    ],
    signs_h: 'Signs that something is wrong',
    signs: [
      'The radio restarts by itself, or the page keeps losing the connection.',
      'A message is missing in one app but not in another, while the filter is off.',
      'The free memory in "get web.status" keeps going down during the day. The value after "lowest" may drop for a moment; below 10000 we want to know.',
      'The radio hears fewer packets than with your previous firmware.',
    ],
    report_h: 'Tell us',
    report: 'Also when everything works: then we can mark your board as tested. Copy this, fill it in and send it on Discord or as an issue on GitHub. The commands work in the console of the page.',
    report_no: 'Do not send your private key, your passwords or a file from Save and Restore. You may leave out the address of your radio.',
    template: `Board:
Version (command: ver, it has -web- in it):
Memory (command: get web.status):
Phone or computer, and browser:
Apps connected (page / Bluetooth / port 5000):
What works:
What does not work, and what I did just before:`,
    discord: 'Discord', issue: 'New issue on GitHub',
    back_h: 'Go back',
    back: 'Install the normal DMC companion or another companion firmware, again without "merged" if your board used that. The flasher has them.',
    flasher: 'Flasher',
  },
  nl: {
    lead: 'Testfirmware voor een companion-radio met een eigen webpagina. Wat je kunt verwachten, wat je kunt proberen en hoe je het ons laat weten.',
    download: 'Testversie downloaden', manual: 'Handleiding (Engels)',
    what_h: 'Wat het is',
    what: 'Een DMC-companion die je in een browser opent: chats, contacten, kaart, repeaters, het berichtenfilter en alle instellingen, in het Nederlands, Engels en Duits. Je hoeft niets te installeren en hebt geen internet nodig. Bluetooth en wifi werken tegelijk.',
    try_h: 'Probeer het hier',
    try: 'Dit is de pagina van de testfirmware, met een verzonnen radio erachter. Hij draait in je browser: er wordt niets verstuurd, en alle nodes en berichten zijn bedacht.',
    try_start: 'Demo starten', try_full: 'Openen in een eigen tabblad',
    try_l: [
      'Stuur een bericht in #demo of naar Anouk. Je krijgt antwoord.',
      'Bekijk de spam in #demo. Kies dan bij Instellingen, Berichtenfilter voor Bekende spamnamen en sla op. Nieuwe spam blijft weg.',
      'Log in op de repeater Heuvel met een willekeurig wachtwoord, en bekijk de status en de buren.',
      'Volg de route naar Heuvel bij Status, of open de grafieken en de pakketten.',
    ],
    try_real: 'Een echte radio antwoordt trager, en heeft de instellingen van je eigen bord.',
    why_h: 'Waarom een webpagina',
    why: [
      'Je hebt je telefoon niet bij je, of geen apparaat met een MeshCore-app: elke laptop, tablet of geleende telefoon met een browser is genoeg.',
      'Er is helemaal geen wifi of internet: de radio kan een eigen netwerk openen, en je chat via het mesh vanuit de browser.',
      'Je wilt een groot scherm en een toetsenbord, of met twee mensen op één radio.',
      'Je wilt instellingen wijzigen die de app niet heeft, zoals het berichtenfilter, zonder USB-kabel.',
    ],
    setups_h: 'Welke instelling past bij jou',
    s_when: 'Je gebruikt hem', s_do: 'Advies',
    setups: [
      ['Onderweg, met de app op je telefoon', 'Bluetooth aan, wifi uit: "set wifi.enabled 0" en herstarten. De pagina is dan ook uit, en de batterij gaat langer mee. Zet je alleen de pagina uit (op het scherm, of met "set web.enabled 0"), dan sluit de pagina maar blijft wifi aan.'],
      ['Thuis, met de pagina', 'Wifi aan, een webwachtwoord, Bluetooth uit. Zo blijft het meeste geheugen vrij.'],
      ['Zonder je eigen apparaat', 'Open de pagina in de browser van een willekeurig apparaat in hetzelfde netwerk. Stel eerst een webwachtwoord in, en log uit als je klaar bent.'],
      ['Waar geen wifi is', 'Laat de radio een eigen netwerk openen: "set wifi.clear" en herstarten. De naam, het wachtwoord en het adres staan op het scherm. Apps op poort 5000 werken niet op dat netwerk.'],
      ['Altijd aan, met RTFM-EV of een script', 'Wifi aan, Bluetooth uit, de app op poort 5000. Houd de pagina als tweede ingang.'],
    ],
    setups_back: 'Wifi weer aan: typ "set wifi.enabled 1" via USB of in de opdrachtconsole van de app, en herstart de radio.',
    what_note: 'Dit is een testversie. De meeste borden zijn alleen gebouwd en nog niet gebruikt. Neem dus een radio waar je met een USB-kabel bij kunt.',
    boards_h: 'Borden',
    b_board: 'Bord', b_tested: 'Getest', b_contacts: 'Contacten', b_queue: 'Wachtende berichten',
    yes: 'ja', no: 'nog niet',
    boards: 'Wachtende berichten zijn de berichten die de radio bewaart voor een app die even weg is. Heb je meer dan 150 contacten op een bord dat er 150 bewaart? Sla ze eerst op.',
    apps_h: 'Welke apps verbinding kunnen maken',
    a_how: 'Hoe', a_what: 'Wat', a_count: 'Tegelijk',
    apps: [
      ['Webpagina', 'Een browser op een telefoon, tablet of computer in hetzelfde netwerk: http:// en het adres op het scherm van de radio.', '2 browsers'],
      ['Bluetooth', 'De MeshCore-app en andere companion-apps. Staat eerst uit: zet het aan bij Instellingen op de pagina, of op het scherm van de radio.', '1 app'],
      ['Wifi, TCP-poort 5000', 'Apps en scripts die via het netwerk verbinden, zoals RTFM-EV of de Python-bibliotheek meshcore. Een tweede app neemt de plaats van de eerste in.', '1 app'],
      ['USB, 115200 baud', 'Tekstopdrachten voor de instellingen. Een app kan bij deze versie niet via USB verbinden.', ''],
    ],
    apps_all: 'Deze werken naast elkaar, en elke app krijgt alle berichten.',
    install_h: 'Installeren',
    install: [
      'Sla eerst je instellingen, contacten en privésleutel op.',
      'Gebruik voor een update de .bin zonder "merged": die behoudt je instellingen, contacten en kanalen. De -merged.bin is voor een nieuwe installatie.',
      'Station G2 en T-Beam 1W: andere firmware deelt de opslag van deze borden vaak anders in. Gebruik het bestand zonder "merged" alleen als de radio al de DMC-companion voor wifi draait. Gebruik anders de -merged.bin.',
      'Nog geen wifi ingesteld? De radio opent een eigen netwerk, DMC-xxxx. De naam, het wachtwoord en het adres staan op het scherm. Maak verbinding, open http://192.168.4.1, vul bij Instellingen je eigen wifi in en herstart de radio.',
      'Nieuwe installatie? Kies je land bij Instellingen, Radio-instellingen. Nodes horen elkaar alleen met dezelfde instellingen: het grootste deel van Nederland gebruikt SF7, Limburg SF8.',
      'Een radio zonder scherm (XIAO, Wireless Stick Lite, RAK3112) toont die gegevens via USB bij het opstarten. De Bluetooth-pincode is 123456 tot je hem wijzigt.',
      'Was je telefoon al gekoppeld met deze radio? Laat de telefoon hem vergeten in de Bluetooth-instellingen en koppel opnieuw.',
    ],
    safe_h: 'Stel een wachtwoord in',
    safe: 'De pagina heeft eerst geen wachtwoord. Iedereen in hetzelfde netwerk kan dan je berichten lezen, namens jou berichten sturen, de instellingen wijzigen en de privésleutel van de radio opslaan. Stel bij Instellingen een webwachtwoord in, of gebruik de pagina alleen in een netwerk dat je vertrouwt. Een app op poort 5000 heeft nooit een wachtwoord nodig, net als bij andere wifi-companions. De verbinding is niet versleuteld.',
    expect_h: 'Wat je kunt verwachten',
    expect: [
      'De pagina opent in een paar seconden en meldt bovenaan "Verbonden".',
      'Een derde browser komt er niet in: alle browserplaatsen op de radio zijn dan bezet. Hij probeert het elke 15 seconden opnieuw.',
      'Op een bord zonder extra geheugen kan een tweede browser even "The radio is busy" tonen. Na 2 seconden probeert hij het opnieuw.',
      'Bluetooth uitzetten verbreekt de verbinding meteen, maar het geheugen komt pas vrij na een herstart.',
      'Na een herstart weet de radio de tijd niet, tot een app of de pagina verbinding maakt. Bij Instellingen kun je de tijd van internet aanzetten.',
      'Het berichtenfilter staat eerst uit. Staat het aan, dan komt een bericht dat het tegenhoudt niet in de chats van de pagina, niet via Bluetooth en niet op poort 5000. Een app die zelf de ruwe pakketten leest, zoals RTFM-EV, kan het nog wel tonen.',
      'Het filter is er voor je eigen gemak: rustigere chats, alleen op deze radio. Het maakt het mesh niet rustiger. Repeaters sturen de verborgen berichten gewoon door, en alleen filters op repeaters veranderen dat.',
      'De radio werkt zichzelf niet bij, en "ota update" werkt niet in deze versie. Nieuwe testbestanden komen op de downloadpagina.',
    ],
    test_h: 'Wat je kunt testen',
    test_new: 'Eerst, op een bord met "nog niet":',
    test_new_l: [
      'Start de radio, en werken het scherm en de knoppen?',
      'Kun je een bericht sturen en ontvangen?',
      'Werkt het netwerk DMC-xxxx, en daarna je eigen wifi?',
      'Opent de pagina op een telefoon en op een computer?',
      'Bluetooth aan en de pagina open: blijft de app verbonden?',
      'Krijgt de gps een positie, als het bord gps heeft? Klopt de batterijwaarde?',
    ],
    test_all: 'Daarna, op elk bord:',
    test_all_l: [
      'Gebruik de pagina, de telefoon-app en een app op poort 5000 een dag samen. Verschijnt een bericht uit de ene app ook in de andere?',
      'Zet het filter aan met je eigen regels of een sjabloon. Verbergt het wat je wilt, en niets anders?',
      'Vergrendel je telefoon tien minuten en open de pagina weer. Verbindt hij vanzelf?',
      'Sla de instellingen op in een bestand en zet ze terug.',
      'Herstart de radio. Zijn je instellingen, contacten en kanalen er nog?',
    ],
    signs_h: 'Tekenen dat er iets mis is',
    signs: [
      'De radio herstart vanzelf, of de pagina verliest steeds de verbinding.',
      'Een bericht ontbreekt in de ene app maar niet in de andere, terwijl het filter uit staat.',
      'Het vrije geheugen in "get web.status" wordt in de loop van de dag steeds minder. De waarde na "lowest" mag even zakken; onder 10000 horen we het graag.',
      'De radio hoort minder pakketten dan met je vorige firmware.',
    ],
    report_h: 'Laat het ons weten',
    report: 'Ook als alles werkt: dan kunnen we jouw bord als getest aanmerken. Kopieer dit, vul het in en stuur het via Discord of als issue op GitHub. De opdrachten werken in de console van de pagina.',
    report_no: 'Stuur nooit je privésleutel, je wachtwoorden of een bestand van Opslaan en terugzetten. Het adres van je radio mag je weglaten.',
    template: `Bord:
Versie (opdracht: ver, met -web- erin):
Geheugen (opdracht: get web.status):
Telefoon of computer, en browser:
Verbonden apps (pagina / Bluetooth / poort 5000):
Wat werkt:
Wat niet werkt, en wat ik vlak daarvoor deed:`,
    discord: 'Discord', issue: 'Nieuw issue op GitHub',
    back_h: 'Terug naar gewone firmware',
    back: 'Installeer de gewone DMC-companion of andere companion-firmware, weer zonder "merged" als dat bij jouw bord kon. Je vindt ze in de flasher.',
    flasher: 'Flasher',
  },
  de: {
    lead: 'Testfirmware für einen Companion mit eigener Webseite. Was dich erwartet, was du ausprobieren kannst und wie du uns Bescheid gibst.',
    download: 'Testversion herunterladen', manual: 'Handbuch (Englisch)',
    what_h: 'Was es ist',
    what: 'Ein DMC-Companion, den du im Browser öffnest: Chats, Kontakte, Karte, Repeater, der Nachrichtenfilter und alle Einstellungen, auf Deutsch, Englisch und Niederländisch. Du musst nichts installieren und brauchst kein Internet. Bluetooth und WLAN laufen gleichzeitig.',
    try_h: 'Hier ausprobieren',
    try: 'Das ist die Seite der Testfirmware, mit einem erfundenen Funkgerät dahinter. Sie läuft in deinem Browser: Es wird nichts gesendet, und alle Nodes und Nachrichten sind ausgedacht.',
    try_start: 'Demo starten', try_full: 'In eigenem Tab öffnen',
    try_l: [
      'Schicke eine Nachricht in #demo oder an Anouk. Du bekommst eine Antwort.',
      'Sieh dir den Spam in #demo an. Wähle dann unter Einstellungen, Nachrichtenfilter die Option Bekannte Spamnamen und speichere. Neuer Spam bleibt weg.',
      'Melde dich mit einem beliebigen Passwort am Repeater Heuvel an und sieh dir Status und Nachbarn an.',
      'Verfolge unter Status den Weg zu Heuvel, oder öffne die Diagramme und die Pakete.',
    ],
    try_real: 'Ein echtes Funkgerät antwortet langsamer und hat die Einstellungen deines eigenen Boards.',
    why_h: 'Warum eine Webseite',
    why: [
      'Du hast dein Handy nicht dabei oder kein Gerät mit einer MeshCore-App: Jeder Laptop, jedes Tablet oder geliehene Handy mit einem Browser reicht.',
      'Es gibt gar kein WLAN oder Internet: Das Funkgerät kann ein eigenes Netz öffnen, und du chattest im Browser über das Mesh.',
      'Du möchtest einen großen Bildschirm und eine Tastatur, oder zu zweit an einem Funkgerät sein.',
      'Du möchtest Einstellungen ändern, die die App nicht hat, etwa den Nachrichtenfilter, ohne USB-Kabel.',
    ],
    setups_h: 'Welche Einstellung passt zu dir',
    s_when: 'Du nutzt es', s_do: 'Empfehlung',
    setups: [
      ['Unterwegs, mit der App auf dem Handy', 'Bluetooth an, WLAN aus: "set wifi.enabled 0" und neu starten. Die Seite ist dann auch aus, und der Akku hält länger. Schaltest du nur die Seite aus (am Bildschirm oder mit "set web.enabled 0"), schließt sie sich, aber das WLAN bleibt an.'],
      ['Zu Hause, mit der Seite', 'WLAN an, ein Web-Passwort, Bluetooth aus. So bleibt am meisten Speicher frei.'],
      ['Ohne eigenes Gerät', 'Öffne die Seite im Browser eines beliebigen Geräts im selben Netz. Setze vorher ein Web-Passwort, und melde dich ab, wenn du fertig bist.'],
      ['Wo es kein WLAN gibt', 'Lass das Funkgerät ein eigenes Netz öffnen: "set wifi.clear" und neu starten. Name, Passwort und Adresse stehen auf dem Bildschirm. Apps auf Port 5000 gehen in diesem Netz nicht.'],
      ['Immer an, mit RTFM-EV oder einem Skript', 'WLAN an, Bluetooth aus, die App auf Port 5000. Behalte die Seite als zweiten Zugang.'],
    ],
    setups_back: 'WLAN wieder an: Gib "set wifi.enabled 1" über USB oder in der Befehlskonsole der App ein und starte das Funkgerät neu.',
    what_note: 'Das ist eine Testversion. Die meisten Boards wurden nur gebaut und liefen noch nie. Nimm also ein Funkgerät, das du mit einem USB-Kabel erreichst.',
    boards_h: 'Boards',
    b_board: 'Board', b_tested: 'Getestet', b_contacts: 'Kontakte', b_queue: 'Wartende Nachrichten',
    yes: 'ja', no: 'noch nicht',
    boards: 'Wartende Nachrichten bewahrt das Funkgerät für eine App auf, die gerade weg ist. Hast du mehr als 150 Kontakte auf einem Board, das 150 behält? Speichere sie zuerst.',
    apps_h: 'Welche Apps sich verbinden können',
    a_how: 'Wie', a_what: 'Was', a_count: 'Gleichzeitig',
    apps: [
      ['Webseite', 'Ein Browser auf Handy, Tablet oder Computer im selben Netz: http:// und die Adresse auf dem Bildschirm des Funkgeräts.', '2 Browser'],
      ['Bluetooth', 'Die MeshCore-App und andere Companion-Apps. Zuerst aus: Schalte es auf der Seite unter Einstellungen oder am Bildschirm des Funkgeräts ein.', '1 App'],
      ['WLAN, TCP-Port 5000', 'Apps und Skripte, die sich über das Netz verbinden, etwa RTFM-EV oder die Python-Bibliothek meshcore. Eine zweite App nimmt den Platz der ersten ein.', '1 App'],
      ['USB, 115200 Baud', 'Textbefehle für die Einstellungen. Eine App kann sich bei dieser Version nicht über USB verbinden.', ''],
    ],
    apps_all: 'Sie laufen nebeneinander, und jede bekommt alle Nachrichten.',
    install_h: 'Installieren',
    install: [
      'Sichere zuerst deine Einstellungen, Kontakte und den privaten Schlüssel.',
      'Nimm für ein Update die .bin ohne "merged": Sie behält deine Einstellungen, Kontakte und Kanäle. Die -merged.bin ist für eine Neuinstallation.',
      'Station G2 und T-Beam 1W: Andere Firmware teilt den Speicher dieser Boards oft anders auf. Nimm die Datei ohne "merged" nur, wenn auf dem Funkgerät schon der DMC-Companion für WLAN läuft. Sonst nimm die -merged.bin.',
      'Noch kein WLAN eingestellt? Das Funkgerät öffnet ein eigenes Netz, DMC-xxxx. Name, Passwort und Adresse stehen auf dem Bildschirm. Verbinde dich, öffne http://192.168.4.1, trage unter Einstellungen dein eigenes WLAN ein und starte das Funkgerät neu.',
      'Neue Installation? Wähle dein Land unter Einstellungen, Funkeinstellungen. Nodes hören einander nur mit denselben Einstellungen: Der größte Teil der Niederlande nutzt SF7, Limburg SF8.',
      'Ein Funkgerät ohne Bildschirm (XIAO, Wireless Stick Lite, RAK3112) zeigt das beim Start über USB. Seine Bluetooth-PIN ist 123456, bis du sie änderst.',
      'War dein Handy schon mit diesem Funkgerät gekoppelt? Entferne es in den Bluetooth-Einstellungen des Handys und koppele neu.',
    ],
    safe_h: 'Setze ein Passwort',
    safe: 'Die Seite hat zuerst kein Passwort. Jeder im selben Netz kann dann deine Nachrichten lesen, in deinem Namen senden, die Einstellungen ändern und den privaten Schlüssel des Funkgeräts speichern. Setze unter Einstellungen ein Web-Passwort, oder nutze die Seite nur in einem Netz, dem du vertraust. Eine App auf Port 5000 braucht nie ein Passwort, wie bei anderen WLAN-Companions. Die Verbindung ist nicht verschlüsselt.',
    expect_h: 'Was dich erwartet',
    expect: [
      'Die Seite öffnet sich in ein paar Sekunden und meldet oben "Verbunden".',
      'Ein dritter Browser kommt nicht hinein: Alle Browserplätze des Funkgeräts sind dann belegt. Er versucht es alle 15 Sekunden erneut.',
      'Auf einem Board ohne zusätzlichen Speicher kann ein zweiter Browser kurz "The radio is busy" zeigen. Nach 2 Sekunden versucht er es erneut.',
      'Bluetooth ausschalten trennt die Verbindung sofort, aber der Speicher wird erst nach einem Neustart frei.',
      'Nach einem Neustart kennt das Funkgerät die Uhrzeit nicht, bis sich eine App oder die Seite verbindet. Unter Einstellungen kannst du die Zeit aus dem Internet einschalten.',
      'Der Nachrichtenfilter ist zuerst aus. Ist er an, kommt eine blockierte Nachricht nicht in die Chats der Seite, nicht über Bluetooth und nicht auf Port 5000. Eine App, die selbst die Rohpakete liest, etwa RTFM-EV, kann sie trotzdem zeigen.',
      'Der Filter ist für deinen eigenen Komfort da: ruhigere Chats, nur auf diesem Funkgerät. Er entlastet das Mesh nicht. Repeater leiten die ausgeblendeten Nachrichten weiter, und nur Filter auf Repeatern ändern das.',
      'Das Funkgerät aktualisiert sich nicht selbst, und "ota update" geht in dieser Version nicht. Neue Testdateien kommen auf die Download-Seite.',
    ],
    test_h: 'Was du testen kannst',
    test_new: 'Zuerst, auf einem Board mit "noch nicht":',
    test_new_l: [
      'Startet das Funkgerät, und gehen Bildschirm und Tasten?',
      'Kannst du eine Nachricht senden und empfangen?',
      'Geht das Netz DMC-xxxx, und danach dein eigenes WLAN?',
      'Öffnet sich die Seite auf einem Handy und auf einem Computer?',
      'Bluetooth an und die Seite offen: Bleibt die App verbunden?',
      'Bekommt das GPS eine Position, falls das Board GPS hat? Stimmt der Akkuwert?',
    ],
    test_all: 'Danach, auf jedem Board:',
    test_all_l: [
      'Nutze die Seite, die Handy-App und eine App auf Port 5000 einen Tag lang zusammen. Erscheint eine Nachricht aus der einen auch in den anderen?',
      'Schalte den Filter mit eigenen Regeln oder einer Vorlage ein. Blendet er aus, was du willst, und sonst nichts?',
      'Sperre dein Handy zehn Minuten und öffne die Seite wieder. Verbindet sie sich von selbst?',
      'Speichere die Einstellungen in eine Datei und stelle sie wieder her.',
      'Starte das Funkgerät neu. Sind Einstellungen, Kontakte und Kanäle noch da?',
    ],
    signs_h: 'Anzeichen, dass etwas nicht stimmt',
    signs: [
      'Das Funkgerät startet von selbst neu, oder die Seite verliert immer wieder die Verbindung.',
      'Eine Nachricht fehlt in einer App, aber nicht in einer anderen, obwohl der Filter aus ist.',
      'Der freie Speicher in "get web.status" wird im Lauf des Tages immer weniger. Der Wert nach "lowest" darf kurz sinken; unter 10000 möchten wir es wissen.',
      'Das Funkgerät hört weniger Pakete als mit deiner vorigen Firmware.',
    ],
    report_h: 'Sag uns Bescheid',
    report: 'Auch wenn alles läuft: Dann können wir dein Board als getestet markieren. Kopiere das, fülle es aus und schicke es über Discord oder als Issue auf GitHub. Die Befehle gehen in der Konsole der Seite.',
    report_no: 'Schicke nie deinen privaten Schlüssel, deine Passwörter oder eine Datei aus Sichern und Wiederherstellen. Die Adresse deines Funkgeräts kannst du weglassen.',
    template: `Board:
Version (Befehl: ver, mit -web- darin):
Speicher (Befehl: get web.status):
Handy oder Computer, und Browser:
Verbundene Apps (Seite / Bluetooth / Port 5000):
Was geht:
Was nicht geht, und was ich kurz davor getan habe:`,
    discord: 'Discord', issue: 'Neues Issue auf GitHub',
    back_h: 'Zurück zur normalen Firmware',
    back: 'Installiere den normalen DMC-Companion oder andere Companion-Firmware, wieder ohne "merged", wenn das bei deinem Board ging. Du findest sie im Flasher.',
    flasher: 'Flasher',
  },
} as const)

/** The sections of the page: language-independent ids, titles in the chosen language (also used by the search). */
const SECTION_KEYS = [
  ['what', 'what_h'], ['why', 'why_h'], ['try', 'try_h'], ['setups', 'setups_h'], ['boards', 'boards_h'], ['apps', 'apps_h'], ['password', 'safe_h'], ['install', 'install_h'],
  ['expect', 'expect_h'], ['test', 'test_h'], ['signs', 'signs_h'], ['report', 'report_h'], ['back', 'back_h'],
] as const

export function pageSections(lang: Lang): PageSection[] {
  const c = pickCopy(copy, lang)
  return SECTION_KEYS.map(([id, key]) => ({ id, title: c[key] }))
}

/** The page of the firmware with a made-up radio (public/companion-demo). It loads after a click, in a frame that cannot reach this site. */
function Demo({ c, lang }: { c: { try_h: string; try_start: string; try_full: string }; lang: Lang }) {
  const [open, setOpen] = useState(false)
  const src = `${import.meta.env.BASE_URL}companion-demo/index.html?lang=${['nl', 'de'].includes(lang) ? lang : 'en'}`
  return (
    <>
      {open && (
        <iframe
          className="companion-demo" src={src} title={c.try_h} allow="clipboard-write"
          sandbox="allow-scripts allow-forms allow-modals allow-downloads allow-popups"
        />
      )}
      <div className="gs-links">
        {!open && <button type="button" className="btn" onClick={() => setOpen(true)}>{c.try_start}</button>}
        <a className="btn btn-sm" href={src} target="_blank" rel="noopener noreferrer">{c.try_full}</a>
      </div>
    </>
  )
}

function Bullets({ items }: { items: readonly string[] }) {
  return <ul className="gs-tier-list">{items.map(text => <li key={text}>{text}</li>)}</ul>
}

export default function CompanionWebTestPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)
  const release = <a className="btn btn-sm" href={RELEASE} target="_blank" rel="noopener noreferrer">{c.download}</a>
  const body = {
    what: <><p>{c.what}</p><div className="note privacy-box"><span>ℹ</span><p>{c.what_note}</p></div></>,
    why: <Bullets items={c.why} />,
    try: <><p>{c.try}</p><Bullets items={c.try_l} /><Demo c={c} lang={lang} /><p className="mt-5">{c.try_real}</p></>,
    setups: <>
      <table className="filter-type-table">
        <thead><tr><th>{c.s_when}</th><th>{c.s_do}</th></tr></thead>
        <tbody>{c.setups.map(([when, advice]) => <tr key={when}><td>{when}</td><td>{advice}</td></tr>)}</tbody>
      </table>
      <p className="mt-5">{c.setups_back}</p>
    </>,
    boards: <>
      <table className="filter-type-table">
        <thead><tr><th>{c.b_board}</th><th>{c.b_tested}</th><th>{c.b_contacts}</th><th>{c.b_queue}</th></tr></thead>
        <tbody>
          {BOARDS.map(b => (
            <tr key={b.file}>
              <td>{b.name}</td><td>{b.tested ? c.yes : <strong>{c.no}</strong>}</td>
              <td>{b.small ? 150 : 350}</td><td>{b.small ? 32 : 256}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-5">{c.boards}</p>
    </>,
    apps: <>
      <table className="filter-type-table">
        <thead><tr><th>{c.a_how}</th><th>{c.a_what}</th><th>{c.a_count}</th></tr></thead>
        <tbody>{c.apps.map(([how, what, count]) => <tr key={how}><td>{how}</td><td>{what}</td><td>{count}</td></tr>)}</tbody>
      </table>
      <p className="mt-5">{c.apps_all}</p>
    </>,
    password: <p>{c.safe}</p>,
    install: <><Bullets items={c.install} />{release}</>,
    expect: <Bullets items={c.expect} />,
    test: <><p>{c.test_new}</p><Bullets items={c.test_new_l} /><p>{c.test_all}</p><Bullets items={c.test_all_l} /></>,
    signs: <Bullets items={c.signs} />,
    report: <>
      <p>{c.report}</p>
      <CodeBlock code={c.template} />
      <p>{c.report_no}</p>
      <div className="gs-links">
        <a className="btn btn-sm" href="https://discord.dutchmeshcore.nl/" target="_blank" rel="noopener noreferrer">{c.discord}</a>
        <a className="btn btn-sm" href={`${REPO}/issues/new`} target="_blank" rel="noopener noreferrer">{c.issue}</a>
      </div>
    </>,
    back: <><p>{c.back}</p><Link className="btn btn-sm" to="/flasher">{c.flasher} →</Link></>,
  }
  return (
    <PageLayout>
      <PageHead
        lead={c.lead}
        actions={<>
          {release}
          <a className="btn btn-sm" href={MANUAL} target="_blank" rel="noopener noreferrer">{c.manual}</a>
        </>}
      />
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
