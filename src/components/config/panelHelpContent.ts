import type { BaseLang } from '../../i18n'
import { defineCopy } from '../../locales'

export type PanelHelpId =
  | 'location' | 'access' | 'room' | 'radio' | 'advert' | 'owner'
  | 'advanced' | 'filter' | 'region' | 'regionGating' | 'batteryGate'
  | 'meshClock' | 'power' | 'radio2' | 'fleet' | 'mqtt' | 'hardware'

export const PANEL_HELP_IDS: readonly PanelHelpId[] = [
  'location', 'access', 'room', 'radio', 'advert', 'owner',
  'advanced', 'filter', 'region', 'regionGating', 'batteryGate',
  'meshClock', 'power', 'radio2', 'fleet', 'mqtt', 'hardware',
]

export interface HelpField {
  label: string
  body: string
}

export interface HelpContent {
  title: string
  intro: string
  fields: HelpField[]
}

export const PANEL_HELP: Record<PanelHelpId, Record<BaseLang, HelpContent>> = {
  location: {
    nl: {
      title: 'Naam & Locatie',
      intro: 'Stelt de weergavenaam van de node in en de locatie die in adverts wordt uitgezonden. De naam is zichtbaar voor iedereen op het netwerk.',
      fields: [
        { label: 'Naam', body: 'De publieke naam van de node op het netwerk. De byteteller toont het verbruik; de limiet wordt kleiner zodra je een locatie instelt, omdat coordinaten mee in de advert passen.' },
        { label: 'Breedtegraad', body: 'Noord-zuidcoordinaat in decimale graden. Laat op 0 staan als je geen locatie wilt uitzenden.' },
        { label: 'Lengtegraad', body: 'Oost-westcoordinaat in decimale graden. Laat op 0 staan als je geen locatie wilt uitzenden.' },
        { label: 'Kies op kaart', body: 'Opent een kaart om de locatie aan te wijzen in plaats van coordinaten te typen. Vult breedte- en lengtegraad automatisch in.' },
      ],
    },
    en: {
      title: 'Name & Location',
      intro: 'Sets the display name of the node and the location broadcast in its adverts. The name is visible to everyone on the network.',
      fields: [
        { label: 'Name', body: 'The public name of the node on the network. The byte counter shows usage; the limit shrinks once you set a location, because the coordinates travel in the advert too.' },
        { label: 'Latitude', body: 'North-south coordinate in decimal degrees. Leave at 0 if you do not want to broadcast a location.' },
        { label: 'Longitude', body: 'East-west coordinate in decimal degrees. Leave at 0 if you do not want to broadcast a location.' },
        { label: 'Pick on map', body: 'Opens a map to point at the location instead of typing coordinates. Fills in latitude and longitude automatically.' },
      ],
    },
    de: {
      title: 'Name & Standort',
      intro: 'Legt den Anzeigenamen des Nodes und den in seinen Adverts gesendeten Standort fest. Der Name ist für alle im Netzwerk sichtbar.',
      fields: [
        { label: 'Name', body: 'Der öffentliche Name des Nodes im Netzwerk. Der Byte-Zähler zeigt die Auslastung; das Limit sinkt, sobald du einen Standort setzt, da die Koordinaten mit im Advert reisen.' },
        { label: 'Breitengrad', body: 'Nord-Süd-Koordinate in Dezimalgrad. Auf 0 lassen, wenn du keinen Standort senden möchtest.' },
        { label: 'Längengrad', body: 'Ost-West-Koordinate in Dezimalgrad. Auf 0 lassen, wenn du keinen Standort senden möchtest.' },
        { label: 'Auf Karte wählen', body: 'Öffnet eine Karte, um den Standort anzuzeigen, statt Koordinaten zu tippen. Füllt Breiten- und Längengrad automatisch aus.' },
      ],
    },
  },

  access: {
    nl: {
      title: 'Toegang',
      intro: 'Regelt wie het apparaat op afstand mag uitlezen of beheren. Gasten kunnen alleen-lezen meekijken; beheerders kunnen instellingen wijzigen.',
      fields: [
        { label: 'Alleen-lezen toegang toestaan', body: 'Alleen room server: laat clients zonder juist wachtwoord als gast meelezen. Heeft op een repeater geen effect.' },
        { label: 'Gastwachtwoord', body: 'Repeater: wachtwoord voor gasttoegang (alleen-lezen); leeg = iedereen kan zonder wachtwoord als gast inloggen. Room server: het roomwachtwoord, dat lees- en schrijftoegang geeft. Maximaal 15 tekens.' },
        { label: 'Alleen-lezen-wachtwoord', body: 'Repeater en sensor, vanaf v1.19: wachtwoord voor alleen-lezen-logins. Wie zo inlogt krijgt telemetrie maar wordt niet in de toegangslijst bewaard; op een sensor krijgt hij de locatie niet. Leeg = alleen-lezen-logins uit. Moet verschillen van het beheerders- en gastwachtwoord, anders weigert de firmware het. Maximaal 15 tekens.' },
        { label: 'Beheerderswachtwoord', body: 'Wachtwoord voor volledige beheertoegang. Laat leeg om het huidige wachtwoord te behouden; wissen op het apparaat gebeurt niet automatisch.' },
      ],
    },
    en: {
      title: 'Access',
      intro: 'Controls who may read or manage the device remotely. Guests get read-only visibility; admins can change settings.',
      fields: [
        { label: 'Allow read-only access', body: 'Room server only: lets clients without a correct password read along as guest. No effect on a repeater.' },
        { label: 'Guest password', body: 'Repeater: password for guest (read-only) access; blank = anyone can log in as guest without a password. Room server: the room password, which grants read-write access. Up to 15 characters.' },
        { label: 'Read-only password', body: 'Repeater and sensor, v1.19 and later: password for read-only logins. Such a login gets telemetry but is not saved to the access list; on a sensor it does not get the location. Blank = read-only logins off. Must differ from the admin and guest passwords, or the firmware refuses it. Up to 15 characters.' },
        { label: 'Admin password', body: 'Password for full management access. Leave blank to keep the current one; it is not cleared automatically.' },
      ],
    },
    de: {
      title: 'Zugriff',
      intro: 'Legt fest, wer das Gerät aus der Ferne lesen oder verwalten darf. Gäste sehen nur lesend; Admins können Einstellungen ändern.',
      fields: [
        { label: 'Nur-Lese-Zugriff erlauben', body: 'Nur Room-Server: lässt Clients ohne korrektes Passwort als Gast mitlesen. Auf einem Repeater ohne Wirkung.' },
        { label: 'Gast-Passwort', body: 'Repeater: Passwort für den Gastzugriff (nur lesend); leer = jeder kann sich ohne Passwort als Gast anmelden. Room-Server: das Raumpasswort, das Lese- und Schreibzugriff gibt. Maximal 15 Zeichen.' },
        { label: 'Nur-Lese-Passwort', body: 'Repeater und Sensor, ab v1.19: Passwort für Nur-Lese-Logins. Ein solcher Login erhält Telemetrie, wird aber nicht in der Zugriffsliste gespeichert; auf einem Sensor erhält er den Standort nicht. Leer = Nur-Lese-Logins aus. Muss sich vom Admin- und Gast-Passwort unterscheiden, sonst lehnt die Firmware es ab. Maximal 15 Zeichen.' },
        { label: 'Admin-Passwort', body: 'Passwort für den vollen Verwaltungszugriff. Leer lassen, um das aktuelle zu behalten; es wird nicht automatisch gelöscht.' },
      ],
    },
  },

  room: {
    nl: {
      title: 'Room server instellingen',
      intro: 'Instellingen die alleen gelden wanneer de node als room server draait. Een room server bewaart berichten zodat clients ze later kunnen ophalen.',
      fields: [
        { label: 'Herhalen inschakelen', body: 'Laat de room server ook als repeater werken en pakketten doorsturen naar de rest van het mesh. Uit: de server ontvangt alleen lokaal en herhaalt niets. Vanaf v1.18 weigert een room server set repeat on; je kunt herhalen dan alleen nog uitzetten.' },
      ],
    },
    en: {
      title: 'Room server settings',
      intro: 'Settings that apply only when the node runs as a room server. A room server stores messages so clients can fetch them later.',
      fields: [
        { label: 'Enable repeat', body: 'Lets the room server also act as a repeater and forward packets on to the rest of the mesh. Off: the server only receives locally and repeats nothing. Since v1.18 a room server refuses set repeat on, so repeat can only be turned off.' },
      ],
    },
    de: {
      title: 'Room-Server-Einstellungen',
      intro: 'Einstellungen, die nur gelten, wenn der Node als Room-Server läuft. Ein Room-Server speichert Nachrichten, damit Clients sie später abrufen können.',
      fields: [
        { label: 'Weiterleiten aktivieren', body: 'Lässt den Room-Server auch als Repeater arbeiten und Pakete an den Rest des Mesh weiterleiten. Aus: der Server empfängt nur lokal und wiederholt nichts. Seit v1.18 lehnt ein Room-Server set repeat on ab; Weiterleiten lässt sich dann nur noch ausschalten.' },
      ],
    },
  },

  radio: {
    nl: {
      title: 'Radio-instellingen',
      intro: 'Bepaalt de LoRa-parameters van de radio. Alle nodes die met elkaar praten moeten dezelfde frequentie, bandbreedte en spreading factor gebruiken. De coding rate mag verschillen: de ontvanger leest die uit het pakket.',
      fields: [
        { label: 'Preset', body: 'Kiest een kant-en-klare set radio-instellingen voor jouw regio. Selecteren vult frequentie, bandbreedte, SF en coding rate in.' },
        { label: 'Frequentie (MHz)', body: 'Draaggolffrequentie. Moet binnen de voor jouw regio toegestane band vallen en gelijk zijn aan die van je buren.' },
        { label: 'Bandbreedte (kHz)', body: 'Kanaalbreedte. Breder is sneller maar minder gevoelig; smaller reikt verder maar is trager.' },
        { label: 'Spreading Factor', body: 'SF5 tot SF12. Hoger reikt verder en is robuuster, maar is trager en gebruikt meer zendtijd.' },
        { label: 'Coding Rate', body: 'Foutcorrectie (4/5 tot 4/8). Hoger is robuuster tegen storing maar trager.' },
        { label: 'TX-vermogen', body: 'Zendvermogen in dBm. Hoger bereik, maar blijf binnen de wettelijke limiet voor jouw band.' },
        { label: 'Duty cycle % (AF)', body: 'Begrenst hoeveel procent van de tijd de node mag zenden. De onderliggende AF-waarde wordt hieruit berekend; respecteer de regelgeving voor jouw band.' },
      ],
    },
    en: {
      title: 'Radio settings',
      intro: 'Sets the radio LoRa parameters. Every node that talks to each other must share the same frequency, bandwidth and spreading factor. The coding rate may differ: the receiver reads it from the packet.',
      fields: [
        { label: 'Preset', body: 'Picks a ready-made set of radio settings for your region. Selecting one fills in frequency, bandwidth, SF and coding rate.' },
        { label: 'Frequency (MHz)', body: 'Carrier frequency. Must fall in the band allowed for your region and match your neighbours.' },
        { label: 'Bandwidth (kHz)', body: 'Channel width. Wider is faster but less sensitive; narrower reaches further but is slower.' },
        { label: 'Spreading Factor', body: 'SF5 to SF12. Higher reaches further and is more robust, but is slower and uses more airtime.' },
        { label: 'Coding Rate', body: 'Forward error correction (4/5 to 4/8). Higher is more robust against interference but slower.' },
        { label: 'TX Power', body: 'Transmit power in dBm. More range, but stay within the legal limit for your band.' },
        { label: 'Duty cycle % (AF)', body: 'Caps the percentage of time the node may transmit. The underlying AF value is derived from this; respect the regulations for your band.' },
      ],
    },
    de: {
      title: 'Funkeinstellungen',
      intro: 'Legt die LoRa-Parameter des Funkmoduls fest. Alle Nodes, die miteinander kommunizieren, müssen dieselbe Frequenz, Bandbreite und denselben Spreading Factor verwenden. Die Coding Rate darf abweichen: Der Empfänger liest sie aus dem Paket.',
      fields: [
        { label: 'Preset', body: 'Wählt einen fertigen Satz Funkeinstellungen für deine Region. Die Auswahl füllt Frequenz, Bandbreite, SF und Coding Rate aus.' },
        { label: 'Frequenz (MHz)', body: 'Trägerfrequenz. Muss im für deine Region erlaubten Band liegen und mit deinen Nachbarn übereinstimmen.' },
        { label: 'Bandbreite (kHz)', body: 'Kanalbreite. Breiter ist schneller, aber weniger empfindlich; schmaler reicht weiter, ist aber langsamer.' },
        { label: 'Spreading Factor', body: 'SF5 bis SF12. Höher reicht weiter und ist robuster, aber langsamer und benötigt mehr Sendezeit.' },
        { label: 'Coding Rate', body: 'Vorwärtsfehlerkorrektur (4/5 bis 4/8). Höher ist robuster gegen Störungen, aber langsamer.' },
        { label: 'TX-Leistung', body: 'Sendeleistung in dBm. Mehr Reichweite, aber bleibe innerhalb des gesetzlichen Limits für dein Band.' },
        { label: 'Duty Cycle % (AF)', body: 'Begrenzt den Zeitanteil, in dem der Node senden darf. Der zugrunde liegende AF-Wert wird daraus berechnet; beachte die Vorschriften für dein Band.' },
      ],
    },
  },

  advert: {
    nl: {
      title: 'Adverteren',
      intro: 'Bepaalt hoe vaak de node zichzelf aankondigt op het netwerk. Adverts laten andere nodes weten dat deze node bestaat en waar routes naartoe lopen.',
      fields: [
        { label: 'Advert-interval (min)', body: 'Hoe vaak de node een zero-hop-advert aan zijn directe buren stuurt: 60-240 minuten, 0 = uit.' },
        { label: 'Flood-advert-interval (H)', body: 'Hoe vaak de node een flood-advert door het hele mesh stuurt: 3-168 uur, 0 = uit. Standaard en het aanbevolen minimum in Nederland: 47 uur. Vaker kost het hele mesh zendtijd.' },
        { label: 'Flood max (hops)', body: 'Maximaal aantal hops voor alle flood-pakketten (0-64, standaard 64). Adverts hebben een eigen limiet: flood max advert (standaard 8).' },
      ],
    },
    en: {
      title: 'Advertising',
      intro: 'Controls how often the node announces itself on the network. Adverts let other nodes know this node exists and where routes to it lead.',
      fields: [
        { label: 'Advert interval (min)', body: 'How often the node sends a zero-hop advert to its direct neighbours: 60-240 minutes, 0 = off.' },
        { label: 'Flood advert interval (H)', body: 'How often the node sends a flood advert across the whole mesh: 3-168 hours, 0 = off. Default, and the recommended minimum in the Netherlands: 47 hours. More often costs the whole mesh airtime.' },
        { label: 'Flood max (hops)', body: 'Maximum hops for all flood packets (0-64, default 64). Adverts have their own limit: flood max advert (default 8).' },
      ],
    },
    de: {
      title: 'Bekanntmachung',
      intro: 'Legt fest, wie oft sich der Node im Netzwerk ankündigt. Adverts teilen anderen Nodes mit, dass dieser Node existiert und wohin Routen zu ihm führen.',
      fields: [
        { label: 'Advert-Intervall (Min)', body: 'Wie oft der Node ein Zero-Hop-Advert an seine direkten Nachbarn sendet: 60-240 Minuten, 0 = aus.' },
        { label: 'Flood-Advert-Intervall (H)', body: 'Wie oft der Node ein Flood-Advert durch das gesamte Mesh sendet: 3-168 Stunden, 0 = aus. Standard und empfohlenes Minimum in den Niederlanden: 47 Stunden. Häufiger kostet das ganze Mesh Sendezeit.' },
        { label: 'Flood max (Hops)', body: 'Maximale Hops für alle Flood-Pakete (0-64, Standard 64). Adverts haben ein eigenes Limit: flood max advert (Standard 8).' },
      ],
    },
  },

  owner: {
    nl: {
      title: 'Eigenaarsinformatie',
      intro: 'Vrije tekst over de eigenaar van de node, plus de publieke sleutel die de node identificeert. De eigenaarsinformatie is zichtbaar voor anderen.',
      fields: [
        { label: 'Eigenaarsinformatie', body: 'Vrije tekst, bijvoorbeeld naam en plaats. Een verticale streep ( | ) wordt op het apparaat een nieuwe regel. De byteteller bewaakt de limiet van 119 bytes. Een app krijgt versie, naam en deze tekst in één antwoord van hoogstens 163 bytes. Past dat niet, dan laten nieuwere DMC-builds het einde van de tekst weg.' },
        { label: 'Publieke sleutel', body: 'De unieke identiteit van de node. Met de knop Vanity kun je een sleutel genereren die met een gekozen reeks tekens begint.' },
      ],
    },
    en: {
      title: 'Owner info',
      intro: 'Free text about the owner of the node, plus the public key that identifies it. The owner info is visible to others.',
      fields: [
        { label: 'Owner info', body: 'Free text, for example name and city. A vertical bar ( | ) becomes a new line on the device. The byte counter guards the 119-byte limit. An app gets the version, name and this text in one answer of at most 163 bytes. If that does not fit, newer DMC builds leave out the end of the text.' },
        { label: 'Public key', body: 'The unique identity of the node. The Vanity button lets you generate a key that starts with a chosen run of characters.' },
      ],
    },
    de: {
      title: 'Eigentümerinformationen',
      intro: 'Freier Text über den Eigentümer des Nodes sowie der öffentliche Schlüssel, der ihn identifiziert. Die Eigentümerinformationen sind für andere sichtbar.',
      fields: [
        { label: 'Eigentümerinformationen', body: 'Freier Text, zum Beispiel Name und Ort. Ein senkrechter Strich ( | ) wird auf dem Gerät zu einer neuen Zeile. Der Byte-Zähler überwacht das Limit von 119 Bytes. Eine App bekommt Version, Name und diesen Text in einer Antwort von höchstens 163 Bytes. Passt das nicht, lassen neuere DMC-Builds das Ende des Textes weg.' },
        { label: 'Öffentlicher Schlüssel', body: 'Die eindeutige Identität des Nodes. Mit der Schaltfläche Vanity kannst du einen Schlüssel erzeugen, der mit einer gewählten Zeichenfolge beginnt.' },
      ],
    },
  },

  advanced: {
    nl: {
      title: 'Geavanceerde instellingen',
      intro: 'Fijnafstelling van timing en radiogedrag. De standaardwaarden werken voor de meeste nodes; wijzig deze alleen als je weet wat het effect is.',
      fields: [
        { label: 'RX-vertraging (s)', body: 'RX-vertragingsbasis (een factor van 0-20, 0 = uit): houdt zwak ontvangen flood-pakketten even vast, zodat sterkere kopieën voorgaan.' },
        { label: 'TX-vertraging (s)', body: 'TX-vertragingsfactor (0-2): spreidt de zendmomenten van repeaters die hetzelfde flood-pakket doorsturen.' },
        { label: 'Directe TX-vertraging (s)', body: 'TX-vertragingsfactor (0-2) voor direct geadresseerde pakketten.' },
        { label: 'Int.-drempel', body: 'Interferentiedrempel: hoe druk de band moet zijn voordat de node zendtijd uitstelt.' },
        { label: 'AGC-resetinterval (s)', body: 'Hoe vaak de automatische versterkingsregeling wordt teruggezet, in seconden.' },
        { label: 'Multi-ACKs', body: 'Regelt hoe meervoudige bevestigingen worden afgehandeld. Laat op de standaard staan tenzij geadviseerd.' },
        { label: 'Path hash-modus', body: 'Grootte van de path-hash waarmee de node zelf verstuurt: 0 = 1 byte, 1 = 2 bytes, 2 = 3 bytes. Geen invloed op wat hij doorstuurt.' },
        { label: 'Lusdetectie', body: 'Detecteert en stopt pakketten die in een lus rondgaan. Strict is het strengst.' },
        { label: 'Flood max unscoped (hops)', body: 'Maximale hops voor flood-pakketten zonder scope. Begrenst hoe ver ze reizen.' },
        { label: 'Flood max advert (hops)', body: 'Maximale hops specifiek voor flood-adverts, los van gewone floods.' },
        { label: 'Channel Activity Detection (CAD)', body: 'Luistert of de band vrij is voordat de node zendt. Vermindert botsingen, kost iets meer stroom.' },
        { label: 'Versterkte RX-gain', body: 'Verhoogt de ontvangstgevoeligheid van de radio. Kan zwakke signalen beter oppikken, maar ook meer ruis.' },
        { label: 'ADC-multiplier', body: 'Kalibratiefactor voor de accumeting. 0 gebruikt de standaard van het board.' },
      ],
    },
    en: {
      title: 'Advanced settings',
      intro: 'Fine-tuning of timing and radio behaviour. The defaults work for most nodes; change these only if you understand the effect.',
      fields: [
        { label: 'RX delay (s)', body: 'RX delay base (a factor of 0-20, 0 = off): holds weakly received flood packets for a moment, so stronger copies go first.' },
        { label: 'TX delay (s)', body: 'TX delay factor (0-2): staggers the transmit moments of repeaters forwarding the same flood packet.' },
        { label: 'Direct TX delay (s)', body: 'TX delay factor (0-2) for directly addressed packets.' },
        { label: 'Int. threshold', body: 'Interference threshold: how busy the band must be before the node holds off airtime.' },
        { label: 'AGC reset interval (s)', body: 'How often the automatic gain control is reset, in seconds.' },
        { label: 'Multi ACKs', body: 'Controls how multiple acknowledgements are handled. Leave at the default unless advised.' },
        { label: 'Path hash mode', body: 'Path hash size the node uses when sending its own packets: 0 = 1 byte, 1 = 2 bytes, 2 = 3 bytes. Does not affect what it forwards.' },
        { label: 'Loop detect', body: 'Detects and stops packets circling in a loop. Strict is the most aggressive.' },
        { label: 'Flood max unscoped (hops)', body: 'Maximum hops for flood packets without a scope. Bounds how far they travel.' },
        { label: 'Flood max advert (hops)', body: 'Maximum hops specifically for flood adverts, separate from ordinary floods.' },
        { label: 'Channel Activity Detection (CAD)', body: 'Listens whether the band is clear before the node transmits. Reduces collisions at a small power cost.' },
        { label: 'Boosted RX gain', body: 'Raises the receive sensitivity of the radio. Can pick up weak signals better, but also more noise.' },
        { label: 'ADC multiplier', body: 'Calibration factor for the battery reading. 0 uses the board default.' },
      ],
    },
    de: {
      title: 'Erweiterte Einstellungen',
      intro: 'Feinabstimmung von Timing und Funkverhalten. Die Standardwerte passen für die meisten Nodes; ändere sie nur, wenn du die Wirkung verstehst.',
      fields: [
        { label: 'RX-Verzögerung (s)', body: 'RX-Verzögerungsbasis (ein Faktor von 0-20, 0 = aus): hält schwach empfangene Flood-Pakete kurz zurück, damit stärkere Kopien Vorrang haben.' },
        { label: 'TX-Verzögerung (s)', body: 'TX-Verzögerungsfaktor (0-2): verteilt die Sendezeitpunkte von Repeatern, die dasselbe Flood-Paket weiterleiten.' },
        { label: 'Direkte TX-Verzögerung (s)', body: 'TX-Verzögerungsfaktor (0-2) für direkt adressierte Pakete.' },
        { label: 'Int.-Schwelle', body: 'Interferenzschwelle: wie stark das Band belegt sein muss, bevor der Node Sendezeit zurückstellt.' },
        { label: 'AGC-Reset-Intervall (s)', body: 'Wie oft die automatische Verstärkungsregelung zurückgesetzt wird, in Sekunden.' },
        { label: 'Multi-ACKs', body: 'Steuert, wie mehrfache Bestätigungen behandelt werden. Auf dem Standard lassen, sofern nicht anders empfohlen.' },
        { label: 'Path-Hash-Modus', body: 'Größe des Path-Hash beim eigenen Senden: 0 = 1 Byte, 1 = 2 Bytes, 2 = 3 Bytes. Beeinflusst nicht, was der Node weiterleitet.' },
        { label: 'Schleifenerkennung', body: 'Erkennt und stoppt Pakete, die in einer Schleife kreisen. Strict ist am strengsten.' },
        { label: 'Flood max unscoped (Hops)', body: 'Maximale Hops für Flood-Pakete ohne Scope. Begrenzt, wie weit sie reisen.' },
        { label: 'Flood max advert (Hops)', body: 'Maximale Hops speziell für Flood-Adverts, getrennt von gewöhnlichen Floods.' },
        { label: 'Channel Activity Detection (CAD)', body: 'Prüft, ob das Band frei ist, bevor der Node sendet. Reduziert Kollisionen bei etwas höherem Stromverbrauch.' },
        { label: 'Verstärkte RX-Verstärkung', body: 'Erhöht die Empfangsempfindlichkeit des Funkmoduls. Kann schwache Signale besser aufnehmen, aber auch mehr Rauschen.' },
        { label: 'ADC-Multiplikator', body: 'Kalibrierungsfaktor für die Akku-Messung. 0 verwendet den Standard des Boards.' },
      ],
    },
  },

  filter: {
    nl: {
      title: 'Pakketfilter',
      intro: 'Alleen op aangepaste DMC-firmware. Bepaalt welke pakketten de node doorstuurt. Welke opties je ziet, hangt af van wat de firmware ondersteunt. Alleen flood-pakketten: direct gerouteerde pakketten en pakketten van of naar bekende ACL-contacten gaan er altijd langs. Standaard uit.',
      fields: [
        { label: 'Pakketfilter inschakelen', body: 'Zet het filter aan of uit. Uit: de node stuurt alles door wat hij normaal ook zou doorsturen.' },
        { label: 'Dry-run', body: 'Telt elke drop maar stuurt wel door, om een instelling eerst uit te proberen.' },
        { label: 'Min. path-hash bytes', body: 'Pakketten met een kleinere path-hash worden niet doorgestuurd. 2 of 3 blokkeert alle pakketten zonder multibyte-paden.' },
        { label: 'Public-berichten controleren', body: 'Laat berichten op het Public-kanaal vallen met een foute tijdstempel of structuur, lege tekst of ongeldige UTF-8.' },
        { label: 'Advertentievenster en berichtleeftijd', body: 'Hoogstens één flood-advert per afzender per venster (0-720 uur, 0 = uit); groepsteksten met een tijdstempel van meer dan N minuten (1-10080) in het verleden of de toekomst vallen af. Vereist DMC v1.18.0.1.' },
        { label: 'Geblokkeerde kanalen', body: 'Kanalen die de node nooit doorstuurt (maximaal 16, naam maximaal 31 tekens). Builds vanaf v1.19.0 herkennen een kanaal aan zijn sleutel (oudere builds altijd aan de hash-byte); met "Alleen hash" vallen alle kanalen met dezelfde hash-byte weg. Alleen groepsteksten; de node ontvangt ze nog wel.' },
        { label: 'Per payload-type', body: 'Maximaal aantal hops en een snelheidslimiet per pakkettype. Daarnaast tot 8 pad-prefixen, 8 afzender- en 8 tekstregels en 4 gevolgde kanalen (vanaf DMC v1.18.0.1).' },
        { label: 'Filter terugzetten naar standaard', body: 'Zet alle filterinstellingen terug naar de firmwarestandaard.' },
      ],
    },
    en: {
      title: 'Packet Filter',
      intro: 'Custom DMC firmware only. Controls which packets the node forwards. Which options you see depends on what the firmware supports. Flood packets only: direct-routed packets and packets to or from known ACL contacts always bypass it. Off by default.',
      fields: [
        { label: 'Enable packet filter', body: 'Turns the filter on or off. Off: the node forwards everything it normally would.' },
        { label: 'Dry-run', body: 'Counts every drop but keeps forwarding, to try a setting out first.' },
        { label: 'Min path-hash bytes', body: 'Packets with a smaller path hash are not forwarded. 2 or 3 blocks all packets without multibyte paths.' },
        { label: 'Check Public messages', body: 'Drops Public-channel messages with a bad timestamp or structure, empty text or invalid UTF-8.' },
        { label: 'Advert window and message age', body: 'At most one flood advert per origin per window (0-720 hours, 0 = off); group texts stamped more than N minutes (1-10080) in the past or the future are dropped. Needs DMC v1.18.0.1.' },
        { label: 'Blocked channels', body: 'Channels the node never forwards (up to 16, names up to 31 characters). Builds from v1.19.0 match a channel by its key (older builds always by the hash byte); "Hash only" drops every channel with the same hash byte. Group texts only; the node still receives them.' },
        { label: 'Per payload type', body: 'Maximum hops and a rate limit per packet type. Also up to 8 path prefixes, 8 sender and 8 text rules and 4 watched channels (since DMC v1.18.0.1).' },
        { label: 'Reset filter to defaults', body: 'Resets all filter settings to the firmware defaults.' },
      ],
    },
    de: {
      title: 'Paketfilter',
      intro: 'Nur bei angepasster DMC-Firmware. Bestimmt, welche Pakete der Node weiterleitet. Welche Optionen du siehst, hängt davon ab, was die Firmware unterstützt. Nur Flood-Pakete: direkt geroutete Pakete und Pakete von oder an bekannte ACL-Kontakte umgehen ihn immer. Standardmäßig aus.',
      fields: [
        { label: 'Paketfilter aktivieren', body: 'Schaltet den Filter ein oder aus. Aus: der Node leitet alles weiter, was er normalerweise weiterleiten würde.' },
        { label: 'Dry-run', body: 'Zählt jeden Drop, leitet aber weiter, um eine Einstellung zuerst zu testen.' },
        { label: 'Min. Path-Hash-Bytes', body: 'Pakete mit kleinerem Path-Hash werden nicht weitergeleitet. 2 oder 3 blockiert alle Pakete ohne Multibyte-Pfade.' },
        { label: 'Public-Nachrichten prüfen', body: 'Verwirft Nachrichten auf dem Public-Kanal mit falschem Zeitstempel oder falscher Struktur, leerem Text oder ungültigem UTF-8.' },
        { label: 'Advert-Fenster und Nachrichtenalter', body: 'Höchstens ein Flood-Advert pro Absender und Fenster (0-720 Stunden, 0 = aus); Gruppentexte mit einem Zeitstempel von mehr als N Minuten (1-10080) in der Vergangenheit oder Zukunft werden verworfen. Braucht DMC v1.18.0.1.' },
        { label: 'Blockierte Kanäle', body: 'Kanäle, die der Node nie weiterleitet (bis zu 16, Namen bis 31 Zeichen). Builds ab v1.19.0 erkennen einen Kanal an seinem Schlüssel (ältere Builds immer am Hash-Byte); mit "Nur Hash" werden alle Kanäle mit demselben Hash-Byte verworfen. Nur Gruppentexte; der Node empfängt sie weiterhin.' },
        { label: 'Pro Payload-Typ', body: 'Maximale Hops und ein Ratenlimit pro Pakettyp. Dazu bis zu 8 Pfad-Präfixe, 8 Absender- und 8 Textregeln und 4 beobachtete Kanäle (ab DMC v1.18.0.1).' },
        { label: 'Filter auf Standard zurücksetzen', body: 'Setzt alle Filtereinstellungen auf die Firmware-Standardwerte zurück.' },
      ],
    },
  },

  region: {
    nl: {
      title: 'Regio',
      intro: 'Regio-instellingen bepalen onder welke scope de node opereert. Ze bakenen af welk verkeer bij welke regio hoort.',
      fields: [
        { label: 'Regiovlaggen', body: 'Per regio (en * voor verkeer zonder regio): of de node flood-verkeer doorstuurt. Thuis = de eigen regio van de node, standaard = de scope voor zijn eigen verkeer.' },
      ],
    },
    en: {
      title: 'Region',
      intro: 'Region settings define the scope under which the node operates. They delimit which traffic belongs to which region.',
      fields: [
        { label: 'Region flags', body: 'Per region (and * for traffic without a region): whether the node forwards floods. Home = the node\'s own region, default = the scope for its own traffic.' },
      ],
    },
    de: {
      title: 'Regionen',
      intro: 'Regionseinstellungen legen den Bereich fest, in dem der Node arbeitet. Sie grenzen ab, welcher Verkehr zu welcher Region gehört.',
      fields: [
        { label: 'Regionsflags', body: 'Je Region (und * für Verkehr ohne Region): ob der Node Flood-Verkehr weiterleitet. Heimat = die eigene Region des Nodes, Standard = der Scope für seinen eigenen Verkehr.' },
      ],
    },
  },

  regionGating: {
    nl: {
      title: 'Regiogating',
      intro: 'DMC-repeaterfirmware met duty-cycle-regiogating (v1.18.0.1 en nieuwer: gewone, PacketLog- en MQTT-build). Als de repeater een groot deel van de tijd zendt, laat hij flood-verkeer tussen regio\'s vallen, van de buitenste laag naar binnen. De binnenste regio en de thuisregio blijven altijd open, en het gaten wordt nooit opgeslagen.',
      fields: [
        { label: 'dc.gate inschakelen', body: 'Zet duty-cycle-regiogating aan (standaard uit). Een repeater zonder benoemde regio\'s gate nooit.' },
        { label: 'Drempel', body: 'Echte TX-duty-cycle: het deel van de kloktijd dat de repeater de afgelopen 60 s zond. Niet de duty-cycle-limiet (set dutycycle), die per uur geldt. Op een 1%-subband is 1-2 beter. Standaard 5 (builds van vóór v1.19.0.1: 35). Kom je van een oudere build, controleer de waarde dan: een opgeslagen 35 blijft staan. Zet hem op 5.' },
        { label: 'Hysterese', body: 'Herstelmarge in procentpunten: regio\'s gaan weer open zodra de duty-cycle onder drempel min hysterese zakt (standaard 2, dus onder 3%). Voorkomt schommelen. Houd hem lager dan de drempel, anders gaan dichtgezette regio\'s nooit meer open. Kom je van een build van vóór v1.19.0.1, zet hem dan op 2: de oude opgeslagen waarde 10 blijft bewaard.' },
      ],
    },
    en: {
      title: 'Region gating',
      intro: 'DMC repeater firmware with duty-cycle region gating (v1.18.0.1 and newer: plain, PacketLog and MQTT build). When the repeater is transmitting a large share of the time, it sheds inter-region flood traffic from the outermost layer inward. The innermost region and the home region always stay open, and the gate is never saved.',
      fields: [
        { label: 'Enable dc.gate', body: 'Turns duty-cycle region gating on (off by default). A repeater with no named regions never gates.' },
        { label: 'Threshold', body: 'True TX duty cycle: the share of wall-clock time the repeater spent transmitting over the last 60 s. Not the duty-cycle limit (set dutycycle), which applies per hour. On a 1% sub-band 1-2 is better. Default 5 (builds before v1.19.0.1: 35). Coming from an older build, check the value: a stored 35 is kept. Set it to 5.' },
        { label: 'Hysteresis', body: 'Recovery margin in percentage points: regions re-open once the duty cycle drops below threshold minus hysteresis (default 2, so below 3%). Prevents flapping. Keep it below the threshold, or gated regions never re-open. Coming from a build before v1.19.0.1, set it to 2: the old stored value of 10 is kept.' },
      ],
    },
    de: {
      title: 'Regionen-Gating',
      intro: 'DMC-Repeater-Firmware mit Duty-Cycle-Regionen-Gating (v1.18.0.1 und neuer: normaler, PacketLog- und MQTT-Build). Sendet der Repeater einen großen Teil der Zeit, verwirft er Flood-Verkehr zwischen Regionen, von der äußersten Ebene nach innen. Die innerste Region und die Heimatregion bleiben immer offen, und das Gating wird nie gespeichert.',
      fields: [
        { label: 'dc.gate aktivieren', body: 'Schaltet das Duty-Cycle-Regionen-Gating ein (standardmäßig aus). Ein Repeater ohne benannte Regionen gated nie.' },
        { label: 'Schwelle', body: 'Echter TX-Duty-Cycle: der Anteil der Uhrzeit, in dem der Repeater in den letzten 60 s gesendet hat. Nicht das Duty-Cycle-Limit (set dutycycle), das pro Stunde gilt. Auf einem 1-%-Subband ist 1-2 besser. Standard 5 (Builds vor v1.19.0.1: 35). Kommst du von einem älteren Build, prüfe den Wert: eine gespeicherte 35 bleibt erhalten. Stelle sie auf 5.' },
        { label: 'Hysterese', body: 'Erholungsspanne in Prozentpunkten: Regionen öffnen wieder, sobald der Duty-Cycle unter Schwelle minus Hysterese fällt (Standard 2, also unter 3 %). Verhindert Flattern. Halte sie kleiner als die Schwelle, sonst öffnen gesperrte Regionen nie wieder. Kommst du von einem Build vor v1.19.0.1, stelle sie auf 2: der alte gespeicherte Wert 10 bleibt erhalten.' },
      ],
    },
  },

  batteryGate: {
    nl: {
      title: 'Batterijpoort',
      intro: 'DMC-repeaterfirmware met batterijpoort (bat.gate). Zakt de batterij onder de afschakelspanning, dan stopt de repeater met het doorsturen van verkeer van andere nodes, maar hij blijft bereikbaar: adverts, beheerlogins, CLI, status en telemetrie werken gewoon. Hij gaat vanzelf weer door zodra de batterij op of boven de hervatspanning zit. Een wisseling vraagt een minuut aan metingen voorbij de grens, dus een korte dip tijdens zenden telt niet.',
      fields: [
        { label: 'Batterijpoort inschakelen', body: 'Zet de batterijpoort aan (standaard uit). Uit gedraagt de repeater zich precies als zonder deze functie.' },
        { label: 'Afschakelen (mV)', body: 'Onder deze spanning stopt het doorsturen. Minimaal 2000 en lager dan hervatten. Standaard 3400.' },
        { label: 'Hervatten (mV)', body: 'Op of boven deze spanning gaat het doorsturen weer door. Hoger dan afschakelen en maximaal 30000. Standaard 3600. De toolbox stuurt de twee waarden in de juiste volgorde, zodat de firmware nooit een ongeldig paar ziet.' },
        { label: 'Live status', body: 'Toont of de repeater doorstuurt of is gestopt, de laatste batterijspanning, hoe lang hij al in die toestand is, hoe vaak hij is gestopt en hoeveel pakketten hij heeft tegengehouden. Geen batterijmeting betekent dat het board zijn batterij niet kan meten: dan stopt hij nooit.' },
      ],
    },
    en: {
      title: 'Battery gate',
      intro: 'DMC repeater firmware with the battery gate (bat.gate). When the battery drops below the cut-off voltage, the repeater stops relaying other nodes\' traffic but stays reachable: adverts, admin logins, CLI, status and telemetry keep working. It resumes by itself once the battery is at or above the resume voltage. A change takes a minute of readings past the threshold, so a short sag while transmitting does not count.',
      fields: [
        { label: 'Enable battery gate', body: 'Turns the battery gate on (off by default). When off, the repeater behaves exactly as without this feature.' },
        { label: 'Cut-off (mV)', body: 'Below this voltage relaying stops. At least 2000 and lower than resume. Default 3400.' },
        { label: 'Resume (mV)', body: 'At or above this voltage relaying resumes. Higher than cut-off and at most 30000. Default 3600. The toolbox sends the two values in the right order, so the firmware never sees an invalid pair.' },
        { label: 'Live status', body: 'Shows whether the repeater is forwarding or suspended, the last battery voltage, how long it has been in that state, how often it suspended and how many packets it held back. No battery reading means the board cannot measure its battery: it then never suspends.' },
      ],
    },
    de: {
      title: 'Batteriesperre',
      intro: 'DMC-Repeater-Firmware mit Batteriesperre (bat.gate). Fällt die Batterie unter die Abschaltspannung, leitet der Repeater keinen Verkehr anderer Nodes mehr weiter, bleibt aber erreichbar: Adverts, Admin-Logins, CLI, Status und Telemetrie funktionieren weiter. Er setzt von selbst fort, sobald die Batterie auf oder über der Fortsetzungsspannung liegt. Ein Wechsel braucht eine Minute an Messungen jenseits der Schwelle, ein kurzer Einbruch beim Senden zählt also nicht.',
      fields: [
        { label: 'Batteriesperre aktivieren', body: 'Schaltet die Batteriesperre ein (standardmäßig aus). Aus verhält sich der Repeater genau wie ohne diese Funktion.' },
        { label: 'Abschalten (mV)', body: 'Unter dieser Spannung stoppt das Weiterleiten. Mindestens 2000 und niedriger als Fortsetzen. Standard 3400.' },
        { label: 'Fortsetzen (mV)', body: 'Auf oder über dieser Spannung wird wieder weitergeleitet. Höher als Abschalten und höchstens 30000. Standard 3600. Die Toolbox sendet die beiden Werte in der richtigen Reihenfolge, damit die Firmware nie ein ungültiges Paar sieht.' },
        { label: 'Live-Status', body: 'Zeigt, ob der Repeater weiterleitet oder gesperrt ist, die letzte Batteriespannung, wie lange er schon in diesem Zustand ist, wie oft er gesperrt hat und wie viele Pakete er zurückgehalten hat. Keine Batteriemessung heißt, dass das Board seine Batterie nicht messen kann: dann sperrt es nie.' },
      ],
    },
  },

  meshClock: {
    nl: {
      title: 'Mesh-klok',
      intro: 'DMC-repeaterfirmware met mesh-kloksync (clock mesh). Een repeater zonder GPS, NTP of klok met batterij zet zijn klok gelijk met de tijdstempels in ondertekende adverts die hij hoort. Standaard uit. Een klok die al goed stond, door een beheerder, door GPS of (op een observer) door NTP is gezet, wordt nooit overschreven: de status toont dan stand-by.',
      fields: [
        { label: 'Klok gelijkzetten met ondertekende adverts', body: 'Zet mesh-kloksync aan. Uit gedraagt de repeater zich precies als zonder deze functie. Zet hem uit en weer aan om opnieuw te laten kijken na een stand-by.' },
        { label: 'Quorum', body: 'Hoeveel verschillende nodes het eens moeten zijn (3-16, standaard 5). Ze moeten ook meer dan de helft van alle metingen zijn. Een quorum van 5 wordt op een gewone mesh binnen een paar uur gehaald.' },
        { label: 'Venster', body: 'Hoe ver (in seconden) de tijden rond de mediaan mogen liggen om als eens te tellen (10-3600, standaard 300).' },
        { label: 'Verlooptijd meting', body: 'Na zoveel minuten valt een meting uit de verzameling (10-1440, standaard 360).' },
        { label: 'Live status', body: 'Toont of de node wacht of al is gelijkgezet, hoeveel bronnen er zijn, de laatste sync met zijn stap en de klok van de node. De node meldt quorum, venster en verlooptijd alleen terwijl sync loopt.' },
      ],
    },
    en: {
      title: 'Mesh clock',
      intro: 'DMC repeater firmware with mesh clock sync (clock mesh). A repeater without GPS, NTP or a battery-backed clock sets its clock from the timestamps in the signed adverts it hears. Off by default. A clock that was already set, set by an admin, by GPS or (on an observer) by NTP is never overridden: the status then shows standby.',
      fields: [
        { label: 'Set the clock from signed adverts', body: 'Turns mesh clock sync on. When off, the repeater behaves exactly as without this feature. Turn it off and on again to have it look again after a standby.' },
        { label: 'Quorum', body: 'How many distinct nodes must agree (3-16, default 5). They must also be more than half of all samples. A quorum of 5 is reached within a few hours on a typical mesh.' },
        { label: 'Window', body: 'How far (in seconds) the times may lie around the median to count as agreeing (10-3600, default 300).' },
        { label: 'Sample timeout', body: 'After this many minutes a sample drops out of the batch (10-1440, default 360).' },
        { label: 'Live status', body: 'Shows whether the node is waiting or synced, how many sources it has, the last sync with its step and the node clock. The node only reports quorum, window and timeout while sync is running.' },
      ],
    },
    de: {
      title: 'Mesh-Uhr',
      intro: 'DMC-Repeater-Firmware mit Mesh-Uhrsync (clock mesh). Ein Repeater ohne GPS, NTP oder gepufferte Uhr stellt seine Uhr nach den Zeitstempeln in signierten Adverts, die er hört. Standardmäßig aus. Eine Uhr, die schon gestellt war, von einem Admin, per GPS oder (auf einem Observer) per NTP gestellt wurde, wird nie überschrieben: der Status zeigt dann Standby.',
      fields: [
        { label: 'Uhr aus signierten Adverts stellen', body: 'Schaltet den Mesh-Uhrsync ein. Aus verhält sich der Repeater genau wie ohne diese Funktion. Aus- und wieder einschalten, damit er nach einem Standby erneut schaut.' },
        { label: 'Quorum', body: 'Wie viele verschiedene Nodes übereinstimmen müssen (3-16, Standard 5). Sie müssen auch mehr als die Hälfte aller Messungen sein. Ein Quorum von 5 wird in einem üblichen Mesh in ein paar Stunden erreicht.' },
        { label: 'Fenster', body: 'Wie weit (in Sekunden) die Zeiten um den Median liegen dürfen, um als übereinstimmend zu gelten (10-3600, Standard 300).' },
        { label: 'Verfall einer Messung', body: 'Nach so vielen Minuten fällt eine Messung aus der Sammlung (10-1440, Standard 360).' },
        { label: 'Live-Status', body: 'Zeigt, ob der Node wartet oder gestellt ist, wie viele Quellen er hat, den letzten Sync mit seinem Schritt und die Uhr des Nodes. Quorum, Fenster und Verfall meldet der Node nur, solange der Sync läuft.' },
      ],
    },
  },

  power: {
    nl: {
      title: 'Stroom (ontvangen en CPU)',
      intro: 'Stroombesparing voor DMC-firmware. Elke instelling verschijnt alleen als de node hem ondersteunt, en werkt direct.',
      fields: [
        { label: 'Stroombesparing bij ontvangen (radio.rxps)', body: 'De radio slaapt tussen korte luistervensters, berekend uit SF, bandbreedte en preamble zodat een preamble altijd wordt opgevangen. Alleen SX1262, SX1268 en LLCC68. Uit, of 1 (meeste marge) tot 3 (meeste besparing). Vanaf SF9 is er weinig of geen ruimte om te slapen.' },
        { label: 'Ontvangst-dutycycle lezen', body: 'Toont hoeveel procent van de tijd de radio luistert en hoe lang hij luistert en slaapt, of dat het niveau inactief is omdat de preamble te kort is.' },
        { label: 'CPU-klok (cpu.freq)', body: 'Alleen ESP32: standaard van de firmware, 80, 160 of 240 MHz (240 niet op ESP32-C3, C6 en H2; observer-builds weigeren 80). Een lagere klok bespaart stroom. Wordt direct en bij elke start toegepast.' },
      ],
    },
    en: {
      title: 'Power (receive and CPU)',
      intro: 'Power saving for DMC firmware. Each setting only appears when the node supports it, and applies right away.',
      fields: [
        { label: 'Receive power save (radio.rxps)', body: 'The radio sleeps between short listen windows, computed from SF, bandwidth and preamble so a preamble is always caught. SX1262, SX1268 and LLCC68 only. Off, or 1 (most margin) to 3 (most saving). At SF9 and above there is little or no room to sleep.' },
        { label: 'Read receive duty cycle', body: 'Shows the share of time the radio listens and how long it listens and sleeps, or that the level is inactive because the preamble is too short.' },
        { label: 'CPU clock (cpu.freq)', body: 'ESP32 only: firmware default, 80, 160 or 240 MHz (240 not on ESP32-C3, C6 and H2; observer builds refuse 80). A lower clock saves power. Applies right away and at every boot.' },
      ],
    },
    de: {
      title: 'Strom (Empfang und CPU)',
      intro: 'Stromsparen für DMC-Firmware. Jede Einstellung erscheint nur, wenn der Node sie unterstützt, und gilt sofort.',
      fields: [
        { label: 'Stromsparen beim Empfang (radio.rxps)', body: 'Das Funkmodul schläft zwischen kurzen Hörfenstern, berechnet aus SF, Bandbreite und Präambel, damit eine Präambel immer erkannt wird. Nur SX1262, SX1268 und LLCC68. Aus, oder 1 (meiste Reserve) bis 3 (meiste Ersparnis). Ab SF9 bleibt wenig oder kein Raum zum Schlafen.' },
        { label: 'Empfangs-Duty-Cycle lesen', body: 'Zeigt, welchen Anteil der Zeit das Funkmodul hört und wie lange es hört und schläft, oder dass die Stufe inaktiv ist, weil die Präambel zu kurz ist.' },
        { label: 'CPU-Takt (cpu.freq)', body: 'Nur ESP32: Standard der Firmware, 80, 160 oder 240 MHz (240 nicht auf ESP32-C3, C6 und H2; Observer-Builds lehnen 80 ab). Ein niedrigerer Takt spart Strom. Gilt sofort und bei jedem Start.' },
      ],
    },
  },

  radio2: {
    nl: {
      title: 'Tweede preset (radio2)',
      intro: 'DMC-repeaterfirmware met radio2: een repeater met één LoRa-chip bezoekt in korte, geplande vensters een tweede preset om daar te luisteren en, naar keuze, adverts en groepskanalen tussen de twee netwerken door te geven (bijvoorbeeld aan een landsgrens). De gewone preset blijft thuis. Standaard uit. DM\'s, ACK\'s, padantwoorden en traces gaan nooit over. Het is geen brug: met één radio hoort hij de tweede preset alleen tijdens zijn vensters (zo\'n 5% van de tijd), dus adverts komen meestal over maar losse kanaalberichten meestal niet.',
      fields: [
        { label: 'Tweede preset bezoeken', body: 'Zet radio2 aan. Kan pas als de tweede preset is ingesteld. Tijdens een venster hoort de repeater zijn thuispreset niet (5% van de tijd met de standaardwaarden): niet gebruiken op een backbone-hop.' },
        { label: 'Tweede preset', body: 'Frequentie (150-2500 MHz), bandbreedte, spreading factor (5-12) en coding rate (5-8) van het andere netwerk.' },
        { label: 'Periode, venster, wachten', body: 'Elke periode (10-3600 s, standaard 60) gaat de radio één venster (500-60000 ms, standaard 3000, maximaal een kwart van de periode) naar de tweede preset, maar alleen als thuis stil is; hij wacht daar tot "wachten" ms op (standaard 2000) en slaat het venster anders over.' },
        { label: 'Pakket-TTL', body: 'Hoe lang een pakket op de tweede preset mag wachten (0-7200 s, 0 = twee periodes). De node meldt de effectieve waarde.' },
        { label: 'Zenden, oversteken, richting', body: 'Zenden uit = alleen luisteren op de tweede preset. "Wat mag oversteken" kiest geen, adverts, groepskanalen of beide; "richting" in (tweede naar thuis), uit (thuis naar tweede) of beide.' },
        { label: 'Status en statistieken', body: 'Status toont de toestand, tijd tot het volgende venster, de wachtrij, vensters gedaan/overgeslagen/afgebroken en weggegooide pakketten; WARN betekent dat het venster korter is dan twee keer het langste pakket op de tweede preset. Statistieken tonen ontvangst, verzending en zendtijd per preset en wat er overstak.' },
      ],
    },
    en: {
      title: 'Second preset (radio2)',
      intro: 'DMC repeater firmware with radio2: a repeater with one LoRa chip visits a second preset in short, scheduled windows to listen there and, by policy, to carry adverts and group channels between the two networks (for example at a border). The normal preset stays home. Off by default. DMs, ACKs, path returns and traces never cross. It is not a bridge: with one radio it hears the second preset only during its windows (about 5% of the time), so adverts usually get across but one-off channel messages mostly do not.',
      fields: [
        { label: 'Visit the second preset', body: 'Turns radio2 on. Needs the second preset first. During a window the repeater cannot hear its home preset (5% of the time with the defaults): do not use it on a backbone hop.' },
        { label: 'Second preset', body: 'Frequency (150-2500 MHz), bandwidth, spreading factor (5-12) and coding rate (5-8) of the other network.' },
        { label: 'Period, window, wait', body: 'Every period (10-3600 s, default 60) the radio spends one window (500-60000 ms, default 3000, at most a quarter of the period) on the second preset, but only when home is quiet; it waits up to "wait" ms for that (default 2000) and skips the window otherwise.' },
        { label: 'Packet TTL', body: 'How long a packet may wait for the second preset (0-7200 s, 0 = two periods). The node reports the effective value.' },
        { label: 'Transmit, cross, direction', body: 'Transmit off = listen only on the second preset. "What may cross" picks none, adverts, group channels or both; "direction" in (second to home), out (home to second) or both.' },
        { label: 'Status and statistics', body: 'Status shows the state, time to the next window, the queue, windows run/skipped/cut and dropped packets; WARN means the window is shorter than twice the longest packet on the second preset. Statistics show receive, transmit and airtime per preset and what crossed.' },
      ],
    },
    de: {
      title: 'Zweites Preset (radio2)',
      intro: 'DMC-Repeater-Firmware mit radio2: ein Repeater mit einem LoRa-Chip besucht in kurzen, geplanten Fenstern ein zweites Preset, um dort zu hören und, je nach Einstellung, Adverts und Gruppenkanäle zwischen den beiden Netzen zu übertragen (zum Beispiel an einer Grenze). Das normale Preset bleibt daheim. Standardmäßig aus. DMs, ACKs, Pfadantworten und Traces gehen nie über. Es ist keine Brücke: mit einem Funkmodul hört er das zweite Preset nur während seiner Fenster (etwa 5% der Zeit), daher kommen Adverts meist durch, einzelne Kanalnachrichten meist nicht.',
      fields: [
        { label: 'Zweites Preset besuchen', body: 'Schaltet radio2 ein. Geht erst, wenn das zweite Preset gesetzt ist. Während eines Fensters hört der Repeater sein Heimpreset nicht (5% der Zeit mit den Standardwerten): nicht auf einem Backbone-Hop verwenden.' },
        { label: 'Zweites Preset', body: 'Frequenz (150-2500 MHz), Bandbreite, Spreading Factor (5-12) und Coding Rate (5-8) des anderen Netzes.' },
        { label: 'Periode, Fenster, Warten', body: 'Jede Periode (10-3600 s, Standard 60) verbringt das Funkmodul ein Fenster (500-60000 ms, Standard 3000, höchstens ein Viertel der Periode) auf dem zweiten Preset, aber nur wenn daheim Ruhe ist; es wartet bis zu "Warten" ms darauf (Standard 2000) und überspringt das Fenster sonst.' },
        { label: 'Paket-TTL', body: 'Wie lange ein Paket auf das zweite Preset warten darf (0-7200 s, 0 = zwei Perioden). Der Node meldet den wirksamen Wert.' },
        { label: 'Senden, Übergehen, Richtung', body: 'Senden aus = auf dem zweiten Preset nur hören. "Was übergehen darf" wählt nichts, Adverts, Gruppenkanäle oder beides; "Richtung" rein (zweites nach Hause), raus (Heim zum zweiten) oder beide.' },
        { label: 'Status und Statistik', body: 'Status zeigt den Zustand, die Zeit bis zum nächsten Fenster, die Warteschlange, gelaufene/übersprungene/abgebrochene Fenster und verworfene Pakete; WARN heißt, das Fenster ist kürzer als zweimal das längste Paket auf dem zweiten Preset. Die Statistik zeigt Empfang, Senden und Sendezeit pro Preset und was übergegangen ist.' },
      ],
    },
  },

  fleet: {
    nl: {
      title: 'Fleet-jobs',
      intro: 'DMC-repeaterfirmware met fleet-jobs: één ondertekend bericht op een privé fleet-kanaal voert een kort CLI-script uit op veel repeaters tegelijk. De repeater controleert de handtekening met de beheersleutels die hij bij aanmelding kreeg, kijkt of de job voor hem is (tags) en voert hem één keer uit. Standaard uit. Deze instellingen gaan direct naar de node, niet met Opslaan, en zitten niet in een back-up.',
      fields: [
        { label: 'Aanzetten / uitzetten', body: 'Fleet-jobs aan of uit. Aanzetten kan pas als er een kanaal is ingesteld. Uit negeert de repeater al het fleet-verkeer.' },
        { label: 'Fleet-kanaal', body: '#naam (de sleutel volgt uit de naam) of een geheim van 32/64 hex-tekens. Alleen lokaal of via een beheerlogin, nooit via een fleet-job. De node laat het geheim nooit meer zien.' },
        { label: 'Sleutelplaatsen', body: 'Twee publieke beheersleutels (hex of base64), elk met een niveau: read, config, admin of keys. Gebruik plaats 0 voor de dagelijkse sleutel en plaats 1 voor een herstelsleutel met niveau keys die offline blijft. Een sleutel vervangen wist zijn jobgeschiedenis.' },
        { label: 'Tags', body: 'Tot 8 tags (a-z 0-9 . _ -, samen 48 tekens) waarmee een job deze node kan kiezen, bijvoorbeeld nl-ut,solar.' },
        { label: 'Hoogste niveau', body: 'Het hoogste niveau dat deze node van welke sleutel dan ook accepteert (standaard config). Alleen lokaal of via een beheerlogin.' },
        { label: 'Ack-spreiding', body: 'Willekeurige wachttijd in seconden voor een ack (0-600, standaard 30), zodat niet alle nodes tegelijk antwoorden.' },
        { label: 'Tellers', body: 'rx ontvangen, bad onleesbaar of onbekende sleutel, nt niet bedoeld voor deze node, dup al uitgevoerd, st verouderd, sig foute handtekening, dn geweigerd, ex verlopen, rv/re limiet bereikt, by bezig, run uitgevoerd, fail met fout, ack acks verstuurd, sup acks onderdrukt.' },
      ],
    },
    en: {
      title: 'Fleet jobs',
      intro: 'DMC repeater firmware with fleet jobs: one signed message on a private fleet channel runs a short CLI script on many repeaters at once. The repeater checks the signature against the admin keys it was given at enrolment, checks that the job is meant for it (tags) and runs it once. Off by default. These settings are sent to the node right away, not with Save, and are not part of a backup.',
      fields: [
        { label: 'Switch on / off', body: 'Fleet jobs on or off. Switching on needs a channel first. When off, the repeater ignores all fleet traffic.' },
        { label: 'Fleet channel', body: '#name (the key is derived from the name) or a 32/64 hex secret. Local or admin login only, never from a fleet job. The node never shows the secret again.' },
        { label: 'Key slots', body: 'Two admin public keys (hex or base64), each with a level: read, config, admin or keys. Use slot 0 for the daily key and slot 1 for a recovery key with level keys that stays offline. Replacing a key resets its job history.' },
        { label: 'Tags', body: 'Up to 8 tags (a-z 0-9 . _ -, 48 characters in all) that a job can target this node by, e.g. nl-ut,solar.' },
        { label: 'Highest level', body: 'The highest level this node accepts from any key (default config). Local or admin login only.' },
        { label: 'Ack spread', body: 'Random delay in seconds before an ack (0-600, default 30), so nodes do not all answer at once.' },
        { label: 'Counters', body: 'rx received, bad malformed or unknown key, nt not targeted, dup already ran, st stale, sig bad signature, dn denied, ex expired, rv/re budget hit, by busy, run jobs run, fail with an error, ack acks sent, sup acks suppressed.' },
      ],
    },
    de: {
      title: 'Fleet-Jobs',
      intro: 'DMC-Repeater-Firmware mit Fleet-Jobs: eine signierte Nachricht auf einem privaten Fleet-Kanal führt ein kurzes CLI-Skript auf vielen Repeatern zugleich aus. Der Repeater prüft die Signatur mit den Admin-Schlüsseln aus der Anmeldung, prüft, ob der Job für ihn ist (Tags), und führt ihn einmal aus. Standardmäßig aus. Diese Einstellungen gehen sofort an den Node, nicht mit Speichern, und sind nicht im Backup.',
      fields: [
        { label: 'Ein- / Ausschalten', body: 'Fleet-Jobs ein oder aus. Einschalten geht erst mit einem Kanal. Aus ignoriert der Repeater jeden Fleet-Verkehr.' },
        { label: 'Fleet-Kanal', body: '#name (der Schlüssel folgt aus dem Namen) oder ein Geheimnis aus 32/64 Hex-Zeichen. Nur lokal oder per Admin-Login, nie per Fleet-Job. Der Node zeigt das Geheimnis nie wieder.' },
        { label: 'Schlüsselplätze', body: 'Zwei öffentliche Admin-Schlüssel (Hex oder Base64), jeder mit einer Stufe: read, config, admin oder keys. Platz 0 für den Alltagsschlüssel, Platz 1 für einen Wiederherstellungsschlüssel mit Stufe keys, der offline bleibt. Einen Schlüssel ersetzen löscht seinen Job-Verlauf.' },
        { label: 'Tags', body: 'Bis zu 8 Tags (a-z 0-9 . _ -, zusammen 48 Zeichen), über die ein Job diesen Node wählen kann, z. B. nl-ut,solar.' },
        { label: 'Höchste Stufe', body: 'Die höchste Stufe, die dieser Node von irgendeinem Schlüssel annimmt (Standard config). Nur lokal oder per Admin-Login.' },
        { label: 'Ack-Streuung', body: 'Zufällige Wartezeit in Sekunden vor einem Ack (0-600, Standard 30), damit nicht alle Nodes zugleich antworten.' },
        { label: 'Zähler', body: 'rx empfangen, bad fehlerhaft oder unbekannter Schlüssel, nt nicht adressiert, dup schon gelaufen, st veraltet, sig falsche Signatur, dn abgelehnt, ex abgelaufen, rv/re Budget erreicht, by beschäftigt, run gelaufen, fail mit Fehler, ack Acks gesendet, sup Acks unterdrückt.' },
      ],
    },
  },

  mqtt: {
    nl: {
      title: 'DMC MQTT-instellingen',
      intro: 'Alleen op MQTT-capabele firmware. Laat de node ontvangen verkeer en status naar een MQTT-broker uploaden, zodat het op kaarten en dashboards zichtbaar wordt. Elke veldgroep heeft ook eigen inline-uitleg.',
      fields: [
        { label: 'Pakkettypefilter', body: 'Selecteert welke pakkettypes worden geupload. Vink alleen de types aan die je wilt delen.' },
        { label: 'Statuspublicatie', body: 'Publiceert periodiek de status van de node. Uit te lezen met get mqtt.status (msgs: on/off).' },
        { label: 'Buurtabellen', body: 'Publiceert tabellen van naburige nodes. Boards met PSRAM, plus enkele ESP32-S3-boards zonder (zoals Heltec V3/WSL3 en RAK3112). Standaard auto: alleen naar brokers waarvan de preset erom vraagt. Stel ook het publicatie-interval in.' },
        { label: 'WiFi', body: 'SSID en wachtwoord voor de netwerkverbinding, plus power save. Wijzigen van SSID of wachtwoord vraagt een herstart.' },
        { label: 'Tijdzone', body: 'De tijdzone geldt alleen voor de weergave; gepubliceerde tijdstempels zijn altijd UTC. De NTP-server zet de klok.' },
        { label: 'Broker-slots', body: 'Tot 6 broker-configuraties (zonder PSRAM 3, waarvan 2 tegelijk actief) met server, poort, inloggegevens, topic-template en token per slot.' },
        { label: 'Regio-override', body: 'Regio (scope) waarin storingsmeldingen over het mesh worden verstuurd. Leeg = de standaardscope van de node.' },
      ],
    },
    en: {
      title: 'DMC MQTT settings',
      intro: 'MQTT-capable firmware only. Lets the node upload received traffic and status to an MQTT broker, so it shows up on maps and dashboards. Each group of settings also carries its own inline hints.',
      fields: [
        { label: 'Packet-type filter', body: 'Selects which packet types are uploaded. Tick only the types you want to share.' },
        { label: 'Status publishing', body: 'Publishes the node status periodically. Readable with get mqtt.status (msgs: on/off).' },
        { label: 'Neighbor tables', body: 'Publishes tables of neighbouring nodes. PSRAM boards, plus some ESP32-S3 boards without (such as Heltec V3/WSL3 and RAK3112). Default auto: only to brokers whose preset asks for it. Also set the publish interval.' },
        { label: 'WiFi', body: 'SSID and password for the network connection, plus power save. Changing SSID or password needs a reboot.' },
        { label: 'Timezone', body: 'The timezone only affects the display; published timestamps are always UTC. The NTP server sets the clock.' },
        { label: 'Broker slots', body: 'Up to 6 broker configurations (3 without PSRAM, 2 of them active at a time) with server, port, credentials, topic template and token per slot.' },
        { label: 'Region override', body: 'Region (scope) used when sending fault alerts over the mesh. Blank = the node\'s default scope.' },
      ],
    },
    de: {
      title: 'DMC-MQTT-Einstellungen',
      intro: 'Nur bei MQTT-fähiger Firmware. Lässt den Node empfangenen Verkehr und Status an einen MQTT-Broker senden, sodass er auf Karten und Dashboards erscheint. Jede Gruppe von Einstellungen trägt zusätzlich eigene Inline-Hinweise.',
      fields: [
        { label: 'Pakettyp-Filter', body: 'Wählt aus, welche Pakettypen hochgeladen werden. Hake nur die Typen an, die du teilen möchtest.' },
        { label: 'Statusveröffentlichung', body: 'Veröffentlicht den Node-Status periodisch. Auslesbar mit get mqtt.status (msgs: on/off).' },
        { label: 'Nachbartabellen', body: 'Veröffentlicht Tabellen benachbarter Nodes. Boards mit PSRAM, dazu einige ESP32-S3-Boards ohne (etwa Heltec V3/WSL3 und RAK3112). Standard auto: nur an Broker, deren Preset es verlangt. Lege auch das Veröffentlichungsintervall fest.' },
        { label: 'WLAN', body: 'SSID und Passwort für die Netzwerkverbindung sowie Power Save. Das Ändern von SSID oder Passwort erfordert einen Neustart.' },
        { label: 'Zeitzone', body: 'Die Zeitzone betrifft nur die Anzeige; veröffentlichte Zeitstempel sind immer UTC. Der NTP-Server stellt die Uhr.' },
        { label: 'Broker-Slots', body: 'Bis zu 6 Broker-Konfigurationen (ohne PSRAM 3, davon 2 gleichzeitig aktiv) mit Server, Port, Zugangsdaten, Topic-Vorlage und Token pro Slot.' },
        { label: 'Regions-Override', body: 'Region (Scope), in der Störungsmeldungen über das Mesh gesendet werden. Leer = Standard-Scope des Nodes.' },
      ],
    },
  },

  hardware: {
    nl: {
      title: 'Seriele bridge & hardware',
      intro: 'Hardwarespecifieke opties voor pakketbridging en versterking. Alleen relevant als je board de betreffende functie ondersteunt.',
      fields: [
        { label: 'Pakketbridge', body: 'Stuurt pakketten door via een seriele of ESP-NOW-verbinding. Het bridgetype ligt vast in de firmware; stel de vertraging, de bron, de RS232-baudrate en (voor ESP-NOW) kanaal en geheime sleutel in.' },
        { label: 'Externe FEM-gain', body: 'Instellingen voor een externe front-end module die het radiosignaal versterkt.' },
        { label: 'LR2021 side-detectoren', body: 'Extra spreading factors die de LR2021-radio parallel bewaakt, komma-gescheiden (bijv. 9,11).' },
      ],
    },
    en: {
      title: 'Serial bridge & hardware',
      intro: 'Hardware-specific options for packet bridging and amplification. Only relevant if your board supports the feature in question.',
      fields: [
        { label: 'Packet bridge', body: 'Forwards packets over a serial or ESP-NOW link. The bridge type is fixed in the firmware; set the delay, source, RS232 baud rate and (for ESP-NOW) channel and secret.' },
        { label: 'External FEM gain', body: 'Settings for an external front-end module that amplifies the radio signal.' },
        { label: 'LR2021 side detectors', body: 'Extra spreading factors the LR2021 radio watches in parallel, comma-separated (e.g. 9,11).' },
      ],
    },
    de: {
      title: 'Serielle Bridge & Hardware',
      intro: 'Hardwarespezifische Optionen für Paket-Bridging und Verstärkung. Nur relevant, wenn dein Board die jeweilige Funktion unterstützt.',
      fields: [
        { label: 'Paket-Bridge', body: 'Leitet Pakete über eine serielle oder ESP-NOW-Verbindung weiter. Der Bridge-Typ ist in der Firmware festgelegt; lege Verzögerung, Quelle, RS232-Baudrate und (für ESP-NOW) Kanal und geheimen Schlüssel fest.' },
        { label: 'Externe FEM-Verstärkung', body: 'Einstellungen für ein externes Front-End-Modul, das das Funksignal verstärkt.' },
        { label: 'LR2021-Seitendetektoren', body: 'Zusätzliche Spreading Factors, die das LR2021-Funkmodul parallel überwacht, kommagetrennt (z. B. 9,11).' },
      ],
    },
  },
}

for (const [id, copy] of Object.entries(PANEL_HELP)) defineCopy(`panelHelp.${id}`, copy)
