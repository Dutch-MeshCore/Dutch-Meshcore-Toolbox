import { defineCopy, pickCopy, sayLabel } from '../locales'
import React from 'react'
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import Freshness from '../components/page/Freshness'
import { LINKS } from '../data/links'
import { PROJECTS, type CommunityProject } from '../data/projects'

const copy = defineCopy('connectedProjects', {
  nl: {
    subtitle: 'Projecten en analyzers die momenteel live data ontvangen van DutchMeshCore subscriber-data.',
    publicTitle: 'Projecten verbonden met de DutchMeshCore servers',
    privateTitle: 'Privéprojecten',
    privateNote: 'Er zijn ook enkele privéprojecten actief die nog niet openbaar gedeeld worden.',
    privateCard: 'Privéproject',
    privateCardDesc: 'Details worden nog niet gedeeld. Meer informatie volgt wanneer eventuele projecten publiek worden.',
    openWiki: 'Open wiki',
    openAnalyzer: 'Open analyzer',
    openWebsite: 'Open website',
    type_analyzer: 'Analyzer',
    type_app: 'App',
    type_map: 'Kaartvisualisatie',
    type_guide: 'Gids',
    type_wiki: 'Wiki',
    analyzerEuDesc: 'Uitgebreide MeshCore-analyzer voor het EU-netwerk: live kaart, packet-decoder, node-statistieken en kanaalactiviteit op basis van DutchMeshCore subscriber-data.',
    cornmeisterDesc: 'Live MQTT-analyzer voor DutchMeshCore-observer data. Toont ruwe pakketuitvoer en netwerkactiviteit in realtime.',
    kiekrDesc: 'Community toolbox voor MeshCore. De iOS- en Android-app koppelt via Bluetooth met MeshCore-compatible LoRa-radio\'s voor berichten en mesh-verkenning.',
    mcradarDesc: 'Dashboard met netwerkcijfers, zoals doorvoer en kanaalverkeer, op basis van DutchMeshCore subscriber-data.',
    meshwikiDesc: 'Nederlandse kennisbank voor MeshCore en mesh-netwerken, met een eigen analyser op basis van DutchMeshCore observer-data.',
    techspeeltuinDesc: 'Uitleg over MeshCore voor Dordrecht en de Drechtsteden: instellingen, regio\'s, antennes en een analyse van spam op het netwerk.',
    spamdetectorDesc: 'mc-spamdetector.nl detecteert en markeert spam op het MeshCore-netwerk op basis van DutchMeshCore subscriber-data.',
    dataNote: 'Al deze projecten ontvangen data van de DutchMeshCore MQTT subscriber. Wil je ook je eigen publieke project aansluiten? Dat kan! Er is voor het ontvangen van DMC-MQTT-verkeer wel een gratis subscriber-account vereist, en er zijn uiteraard wat voorwaarden; deze kun je inzien tijdens het',
    dataNoteLinkText: 'aanvraagproces',
    dataNote2: '(MQTT-data aanleveren kan zonder account!).',
  },
  en: {
    subtitle: 'Projects and analyzers currently receiving live data from the DutchMeshCore subscriber feed.',
    publicTitle: 'Projects connected to the DutchMeshCore servers',
    privateTitle: 'Private projects',
    privateNote: 'A number of private projects are also active but have not been publicly shared yet.',
    privateCard: 'Private project',
    privateCardDesc: 'Details are not yet shared. More information will follow when eventual projects go public.',
    openWiki: 'Open wiki',
    openAnalyzer: 'Open analyzer',
    openWebsite: 'Open website',
    type_analyzer: 'Analyzer',
    type_app: 'App',
    type_map: 'Map visualizer',
    type_guide: 'Guide',
    type_wiki: 'Wiki',
    analyzerEuDesc: 'Full-featured MeshCore analyzer for the EU network: live map, packet decoder, node stats and channel activity based on DutchMeshCore subscriber data.',
    cornmeisterDesc: 'Live MQTT analyzer for DutchMeshCore observer data. Displays raw packet output and network activity in real time.',
    kiekrDesc: 'Community toolbox for MeshCore. The iOS and Android app pairs over Bluetooth with MeshCore-compatible LoRa radios for messaging and mesh exploration.',
    mcradarDesc: 'Dashboard with network metrics, such as throughput and channel traffic, based on DutchMeshCore subscriber data.',
    meshwikiDesc: 'Dutch knowledge base for MeshCore and mesh networks, with its own analyser based on DutchMeshCore observer data.',
    techspeeltuinDesc: 'Guide to MeshCore for Dordrecht and the Drechtsteden: settings, regions, antennas and an analysis of spam on the network.',
    spamdetectorDesc: 'mc-spamdetector.nl detects and flags spam on the MeshCore network based on DutchMeshCore subscriber data.',
    dataNote: 'All these projects receive data from the DutchMeshCore MQTT subscriber. Want to connect your own public project too? You can! Receiving DMC-MQTT traffic does require a free subscriber account, and there are of course a few conditions, which you can review during the',
    dataNoteLinkText: 'application process',
    dataNote2: '(supplying MQTT data works without an account!).',
  },
  de: {
    subtitle: 'Projekte und Analyzer, die derzeit Live-Daten aus dem DutchMeshCore subscriber-Feed empfangen.',
    publicTitle: 'Projekte, die mit den DutchMeshCore-Servern verbunden sind',
    privateTitle: 'Private Projekte',
    privateNote: 'Es sind außerdem einige private Projekte aktiv, die aber noch nicht öffentlich geteilt wurden.',
    privateCard: 'Privates Projekt',
    privateCardDesc: 'Details werden noch nicht geteilt. Weitere Informationen folgen, sobald etwaige Projekte öffentlich werden.',
    openWiki: 'Wiki öffnen',
    openAnalyzer: 'Analyzer öffnen',
    openWebsite: 'Website öffnen',
    type_analyzer: 'Analyzer',
    type_app: 'App',
    type_map: 'Kartenvisualisierung',
    type_guide: 'Leitfaden',
    type_wiki: 'Wiki',
    analyzerEuDesc: 'Voll ausgestatteter MeshCore-Analyzer für das EU-Netz: Live-Karte, Paket-Decoder, Knoten-Statistiken und Kanalaktivität auf Basis von DutchMeshCore subscriber-Daten.',
    cornmeisterDesc: 'Live-MQTT-Analyzer für DutchMeshCore observer-Daten. Zeigt rohe Paketausgabe und Netzwerkaktivität in Echtzeit.',
    kiekrDesc: 'Community-Toolbox für MeshCore. Die iOS- und Android-App koppelt sich über Bluetooth mit MeshCore-kompatiblen LoRa-Funkgeräten für Nachrichten und Mesh-Erkundung.',
    mcradarDesc: 'Dashboard mit Netzkennzahlen wie Durchsatz und Kanalverkehr auf Basis von DutchMeshCore subscriber-Daten.',
    meshwikiDesc: 'Niederländische Wissensdatenbank für MeshCore und Mesh-Netze, mit eigenem Analyser auf Basis von DutchMeshCore observer-Daten.',
    techspeeltuinDesc: 'Leitfaden zu MeshCore für Dordrecht und die Drechtsteden: Einstellungen, Regionen, Antennen und eine Analyse von Spam im Netz.',
    spamdetectorDesc: 'mc-spamdetector.nl erkennt und markiert Spam im MeshCore-Netzwerk auf Basis von DutchMeshCore subscriber-Daten.',
    dataNote: 'Alle diese Projekte empfangen Daten vom DutchMeshCore MQTT subscriber. Möchtest du auch dein eigenes öffentliches Projekt anschließen? Das geht! Für den Empfang von DMC-MQTT-Verkehr ist zwar ein kostenloses subscriber-Konto erforderlich, und es gibt natürlich einige Bedingungen, die du während des',
    dataNoteLinkText: 'Antragsverfahrens',
    dataNote2: 'einsehen kannst (das Bereitstellen von MQTT-Daten ist ohne Konto möglich!).',
  },
})

type CopyKey = keyof typeof copy.en

interface BrokerLink {
  labelKey: CopyKey
  url: string
}

interface BrokerEntry {
  name: string
  url: string
  typeKey: 'type_analyzer' | 'type_app' | 'type_map' | 'type_guide'
  extraTags?: CopyKey[]
  /** Text from src/data/projects.ts; otherwise `descKey` names a text in `copy`. */
  desc?: CommunityProject['desc']
  descKey?: 'analyzerEuDesc' | 'cornmeisterDesc' | 'kiekrDesc' | 'mcradarDesc' | 'meshwikiDesc' | 'techspeeltuinDesc' | 'spamdetectorDesc'
  icon: string
  iconImg?: string
  iconImgTransparent?: boolean
  iconNode?: React.ReactNode
  primaryLabelKey?: CopyKey
  links?: BrokerLink[]
}

const PUBLIC_BROKERS: BrokerEntry[] = [
  {
    name: PROJECTS.cornmeister.name,
    url: PROJECTS.cornmeister.url,
    typeKey: 'type_analyzer',
    extraTags: ['type_map'],
    descKey: 'cornmeisterDesc',
    icon: '📡',
    iconNode: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="40" height="40">
        <defs>
          <linearGradient id="cornGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity={1} />
          </linearGradient>
        </defs>
        {/* Center circle */}
        <circle cx="50" cy="50" r="6" fill="url(#cornGrad)" />
        {/* Inner arcs */}
        <path d="M 57.5 37 A 15 15 0 0 1 57.5 63" fill="none" stroke="url(#cornGrad)" strokeWidth="5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.4;1;0.4" dur="1.5s" begin="0s" repeatCount="indefinite" />
        </path>
        <path d="M 42.5 37 A 15 15 0 0 0 42.5 63" fill="none" stroke="url(#cornGrad)" strokeWidth="5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.4;1;0.4" dur="1.5s" begin="0s" repeatCount="indefinite" />
        </path>
        {/* Middle arcs */}
        <path d="M 63.5 26.6 A 27 27 0 0 1 63.5 73.4" fill="none" stroke="url(#cornGrad)" strokeWidth="5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.4;1;0.4" dur="1.5s" begin="0.5s" repeatCount="indefinite" />
        </path>
        <path d="M 36.5 26.6 A 27 27 0 0 0 36.5 73.4" fill="none" stroke="url(#cornGrad)" strokeWidth="5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.4;1;0.4" dur="1.5s" begin="0.5s" repeatCount="indefinite" />
        </path>
        {/* Outer arcs */}
        <path d="M 69.5 16.2 A 39 39 0 0 1 69.5 83.8" fill="none" stroke="url(#cornGrad)" strokeWidth="5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.4;1;0.4" dur="1.5s" begin="1s" repeatCount="indefinite" />
        </path>
        <path d="M 30.5 16.2 A 39 39 0 0 0 30.5 83.8" fill="none" stroke="url(#cornGrad)" strokeWidth="5" strokeLinecap="round">
          <animate attributeName="opacity" values="0.4;1;0.4" dur="1.5s" begin="1s" repeatCount="indefinite" />
        </path>
      </svg>
    ),
  },
  {
    name: PROJECTS.kiekr.name,
    url: PROJECTS.kiekr.url,
    typeKey: 'type_app',
    descKey: 'kiekrDesc',
    icon: '📱',
    primaryLabelKey: 'openWebsite',
  },
  {
    name: PROJECTS.mcradar.name,
    url: PROJECTS.mcradar.url,
    typeKey: 'type_analyzer',
    extraTags: ['type_map'],
    descKey: 'mcradarDesc',
    icon: '🗺',
    iconNode: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="40" height="40">
        <defs>
          <linearGradient id="mcradarGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
            <stop offset="100%" stopColor="#1d4ed8" stopOpacity={1} />
          </linearGradient>
        </defs>
        <path d="M50 20 L80 70 L20 70 Z" fill="none" stroke="url(#mcradarGrad)" strokeWidth="6" strokeLinejoin="round" />
        <circle cx="50" cy="20" r="12" fill="url(#mcradarGrad)" />
        <circle cx="80" cy="70" r="12" fill="url(#mcradarGrad)" />
        <circle cx="20" cy="70" r="12" fill="url(#mcradarGrad)" />
        <circle cx="50" cy="20" r="18" fill="url(#mcradarGrad)" fillOpacity="0.2">
          <animate attributeName="r" values="12;22;12" dur="3s" repeatCount="indefinite" />
          <animate attributeName="fillOpacity" values="0.3;0;0.3" dur="3s" repeatCount="indefinite" />
        </circle>
      </svg>
    ),
  },
  {
    name: PROJECTS.meshwiki.name,
    url: PROJECTS.meshwiki.url,
    typeKey: 'type_analyzer',
    descKey: 'meshwikiDesc',
    icon: '📖',
    iconNode: (
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="40" height="40">
        <defs>
          <linearGradient id="meshwikiGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%">
              <animate attributeName="stop-color" values="#38bdf8;#7dd3fc;#38bdf8" dur="2.5s" repeatCount="indefinite" />
            </stop>
            <stop offset="100%">
              <animate attributeName="stop-color" values="#1d4ed8;#3b82f6;#1d4ed8" dur="2.5s" repeatCount="indefinite" />
            </stop>
          </linearGradient>
        </defs>
        {/* Mesh lines */}
        <g stroke="url(#meshwikiGrad)" strokeWidth="3" strokeLinecap="round" fill="none">
          {/* Outer octagon ring */}
          <line x1="50" y1="7"  x2="80" y2="20" />
          <line x1="80" y1="20" x2="93" y2="50" />
          <line x1="93" y1="50" x2="80" y2="80" />
          <line x1="80" y1="80" x2="50" y2="93" />
          <line x1="50" y1="93" x2="20" y2="80" />
          <line x1="20" y1="80" x2="7"  y2="50" />
          <line x1="7"  y1="50" x2="20" y2="20" />
          <line x1="20" y1="20" x2="50" y2="7"  />
          {/* W shape – left-peak → left-valley → center-peak → right-valley → right-peak */}
          <line x1="28" y1="28" x2="36" y2="62" />
          <line x1="36" y1="62" x2="50" y2="38" />
          <line x1="50" y1="38" x2="64" y2="62" />
          <line x1="64" y1="62" x2="72" y2="28" />
          {/* W triangulation */}
          <line x1="28" y1="28" x2="50" y2="38" />
          <line x1="50" y1="38" x2="72" y2="28" />
          {/* Top spoke from apex to W center peak */}
          <line x1="50" y1="7"  x2="50" y2="38" />
          {/* Outer ring to W peaks */}
          <line x1="50" y1="7"  x2="28" y2="28" />
          <line x1="50" y1="7"  x2="72" y2="28" />
          <line x1="20" y1="20" x2="28" y2="28" />
          <line x1="80" y1="20" x2="72" y2="28" />
          {/* Outer ring to W valleys */}
          <line x1="7"  y1="50" x2="36" y2="62" />
          <line x1="93" y1="50" x2="64" y2="62" />
          {/* Bottom closing node connections */}
          <line x1="36" y1="62" x2="50" y2="74" />
          <line x1="64" y1="62" x2="50" y2="74" />
          <line x1="20" y1="80" x2="50" y2="74" />
          <line x1="80" y1="80" x2="50" y2="74" />
          <line x1="50" y1="93" x2="50" y2="74" />
          {/* Side fills */}
          <line x1="7"  y1="50" x2="28" y2="28" />
          <line x1="93" y1="50" x2="72" y2="28" />
          <line x1="20" y1="80" x2="36" y2="62" />
          <line x1="80" y1="80" x2="64" y2="62" />
        </g>
        {/* W center peak – pulse first */}
        <circle cx="50" cy="38" r="5" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="5;7;5" dur="2.5s" begin="0s" repeatCount="indefinite" />
        </circle>
        {/* W outer peaks – pulse second */}
        <circle cx="28" cy="28" r="4.5" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4.5;6.5;4.5" dur="2.5s" begin="0.25s" repeatCount="indefinite" />
        </circle>
        <circle cx="72" cy="28" r="4.5" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4.5;6.5;4.5" dur="2.5s" begin="0.25s" repeatCount="indefinite" />
        </circle>
        {/* W valleys – pulse third */}
        <circle cx="36" cy="62" r="4.5" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4.5;6.5;4.5" dur="2.5s" begin="0.5s" repeatCount="indefinite" />
        </circle>
        <circle cx="64" cy="62" r="4.5" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4.5;6.5;4.5" dur="2.5s" begin="0.5s" repeatCount="indefinite" />
        </circle>
        {/* Bottom closing node */}
        <circle cx="50" cy="74" r="4.5" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4.5;6.5;4.5" dur="2.5s" begin="0.5s" repeatCount="indefinite" />
        </circle>
        {/* Outer ring – pulse last */}
        <circle cx="50" cy="7"  r="4" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4;6;4" dur="2.5s" begin="0.75s" repeatCount="indefinite" />
        </circle>
        <circle cx="80" cy="20" r="4" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4;6;4" dur="2.5s" begin="0.75s" repeatCount="indefinite" />
        </circle>
        <circle cx="93" cy="50" r="4" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4;6;4" dur="2.5s" begin="0.75s" repeatCount="indefinite" />
        </circle>
        <circle cx="80" cy="80" r="4" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4;6;4" dur="2.5s" begin="0.75s" repeatCount="indefinite" />
        </circle>
        <circle cx="50" cy="93" r="4" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4;6;4" dur="2.5s" begin="0.75s" repeatCount="indefinite" />
        </circle>
        <circle cx="20" cy="80" r="4" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4;6;4" dur="2.5s" begin="0.75s" repeatCount="indefinite" />
        </circle>
        <circle cx="7"  cy="50" r="4" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4;6;4" dur="2.5s" begin="0.75s" repeatCount="indefinite" />
        </circle>
        <circle cx="20" cy="20" r="4" fill="url(#meshwikiGrad)">
          <animate attributeName="r" values="4;6;4" dur="2.5s" begin="0.75s" repeatCount="indefinite" />
        </circle>
      </svg>
    ),
    extraTags: ['type_wiki'],
    links: [
      { labelKey: 'openWiki', url: PROJECTS.meshwiki.url },
      { labelKey: 'openAnalyzer', url: 'https://analyser.meshwiki.nl' },
    ],
  },
  {
    name: PROJECTS.techspeeltuin.name,
    url: PROJECTS.techspeeltuin.url,
    typeKey: 'type_analyzer',
    descKey: 'techspeeltuinDesc',
    icon: '🔧',
  },
  {
    name: PROJECTS.spamdetector.name,
    url: PROJECTS.spamdetector.url,
    typeKey: 'type_analyzer',
    descKey: 'spamdetectorDesc',
    icon: '🛡️',
    iconImg: '',
  },
  {
    name: PROJECTS.analyzerEu.name,
    url: PROJECTS.analyzerEu.url,
    typeKey: 'type_analyzer',
    extraTags: ['type_map'],
    descKey: 'analyzerEuDesc',
    icon: '🌐',
  },
  {
    name: PROJECTS.meshrank.name,
    url: PROJECTS.meshrank.url,
    typeKey: 'type_analyzer',
    desc: PROJECTS.meshrank.desc,
    icon: '📊',
  },
  {
    name: PROJECTS.digitalecloud.name,
    url: PROJECTS.digitalecloud.url,
    typeKey: 'type_analyzer',
    extraTags: ['type_map', 'type_guide'],
    desc: PROJECTS.digitalecloud.desc,
    icon: '📡',
    primaryLabelKey: 'openWebsite',
  },
  {
    name: PROJECTS.meshcoreInfo.name,
    url: PROJECTS.meshcoreInfo.url,
    typeKey: 'type_guide',
    desc: PROJECTS.meshcoreInfo.desc,
    icon: '📖',
    primaryLabelKey: 'openWebsite',
  },
]

const PRIVATE_COUNT = 1

export default function ConnectedProjectsPage() {
  const { lang } = useLang()
  const c = pickCopy(copy, lang)

  return (
    <>
      <PageLayout className="connected-projects-page">
        <PageHead lead={c.subtitle} />

        <section className="brokers-section">
          <h2 className="brokers-section-title">{c.publicTitle}</h2>
          <div className="broker-cards">
            {PUBLIC_BROKERS.map(b => (
              <div key={b.url} className="broker-card">
                <div className="broker-card-icon">
                  {b.iconNode
                    ? b.iconNode
                    : b.iconImg
                      ? <img src={b.iconImg} alt={b.name} className={`broker-card-icon-img${b.iconImgTransparent ? ' broker-card-icon-img--transparent' : ''}`} />
                      : b.icon}
                </div>
                <div className="broker-card-body">
                  <div className="broker-card-header">
                    <span className="broker-card-name">{b.name}</span>
                    <span className="broker-type-badge">{c[b.typeKey]}</span>
                    {b.extraTags?.map(tag => (
                      <span key={tag} className="broker-type-badge">{c[tag]}</span>
                    ))}
                  </div>
                  <p className="broker-card-desc">{(b.desc ? sayLabel(b.desc, lang) : b.descKey && c[b.descKey])}</p>
                  <div className="broker-card-actions">
                    {b.links ? (
                      b.links.map(link => (
                        <a
                          key={link.url}
                          href={link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="broker-visit-btn"
                        >
                          {c[link.labelKey]} ↗
                        </a>
                      ))
                    ) : (
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="broker-visit-btn"
                      >
                        {c[b.primaryLabelKey ?? 'openAnalyzer']} ↗
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="brokers-section">
          <h2 className="brokers-section-title">{c.privateTitle}</h2>
          <p className="brokers-private-note">{c.privateNote}</p>
          <div className="broker-cards">
            {Array.from({ length: PRIVATE_COUNT }).map((_, i) => (
              <div key={i} className="broker-card broker-card-private">
                <div className="broker-card-icon">🔒</div>
                <div className="broker-card-body">
                  <div className="broker-card-header">
                    <span className="broker-card-name">{c.privateCard}</span>
                    <span className="broker-type-badge broker-type-private">?</span>
                  </div>
                  <p className="broker-card-desc broker-card-desc-muted">{c.privateCardDesc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <p className="brokers-data-note">
          {c.dataNote}{' '}
          <a href={LINKS.portal.url} target="_blank" rel="noopener noreferrer">{c.dataNoteLinkText}</a>
          {' '}{c.dataNote2}
        </p>
        <Freshness facts={Object.values(PROJECTS)} />
      </PageLayout>
    </>
  )
}
