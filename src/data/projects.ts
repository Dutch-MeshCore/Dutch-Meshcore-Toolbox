import { defineLabels } from '../locales'
import type { Sourced } from './source'

export interface CommunityProject extends Sourced {
  name: string
  /** Short name for link lists; `name` when left out. */
  shortName?: string
  url: string
  /** Receives live data from the DutchMeshCore subscriber feed, directly or through another listed project. */
  dmcFeed: boolean
  /** Listed under "MeshCore Analyzers" on the home page. */
  homeAnalyzer: boolean
  /** What the site is. Entries without one have their text in ConnectedProjectsPage.tsx. */
  desc?: { nl: string; en: string; de: string }
}

// `source` is the page that was opened to check the entry. Which projects are listed, and
// their `dmcFeed`, are the owner's call: both were carried over as the pages had them, except
// where an entry says otherwise.
const project = (p: Omit<CommunityProject, 'source' | 'lastChecked'> & { source?: string; lastChecked?: string }): CommunityProject =>
  ({ ...p, source: p.source ?? p.url, lastChecked: p.lastChecked ?? '2026-12-01' })

export const PROJECTS = defineLabels(({
  cornmeister: project({ name: 'Cornmeister.nl', url: 'https://cornmeister.nl', dmcFeed: true, homeAnalyzer: true }),
  kiekr: project({ name: 'KiekR', url: 'https://kiekr.app/', dmcFeed: true, homeAnalyzer: false }),
  mcradar: project({ name: 'MC-Radar by woodwar.com', shortName: 'MC-Radar', url: 'https://mc-radar.woodwar.com/', dmcFeed: true, homeAnalyzer: true }),
  meshrank: project({
    name: 'MeshRank', url: 'https://meshrank.net', homeAnalyzer: false, lastChecked: '2026-12-02',
    // Has read access to the DutchMeshCore feed (owner, 2026-12-02). The text describes what the site showed that day.
    dmcFeed: true,
    desc: {
      nl: 'Live overzicht van MeshCore-kanaalberichten per regio, met bij elk bericht hoeveel observers en repeaters het zagen. Ook kanalen, regio\'s, ranglijsten en observers.',
      en: 'Live view of MeshCore channel messages per region, showing for each message how many observers and repeaters saw it. Also channels, regions, rankings and observers.',
      de: 'Live-Übersicht der MeshCore-Kanalnachrichten je Region, mit der Zahl der Observer und Repeater, die jede Nachricht gesehen haben. Dazu Kanäle, Regionen, Ranglisten und Observer.',
    },
  }),
  meshwiki: project({ name: 'MeshWiki.nl', url: 'https://meshwiki.nl', dmcFeed: true, homeAnalyzer: false }),
  techspeeltuin: project({ name: 'Techspeeltuin.nl', url: 'https://techspeeltuin.nl/meshcore', dmcFeed: true, homeAnalyzer: false }),
  spamdetector: project({ name: 'mc-spamdetector.nl', shortName: 'MC Spam Detector', url: 'https://mc-spamdetector.nl/', dmcFeed: true, homeAnalyzer: true }),
  analyzerEu: project({ name: 'MeshCore Analyzer EU', url: 'https://meshcore-analyzer.eu', dmcFeed: true, homeAnalyzer: true }),
  digitalecloud: project({
    name: 'DigitaleCloud.nl MeshCore', url: 'https://meshcore.digitalecloud.nl/', homeAnalyzer: false,
    // Its About page names the DutchMeshCore observers as a source of its figures and packets.
    dmcFeed: true, source: 'https://meshcore.digitalecloud.nl/over/',
    desc: {
      nl: 'Nederlandstalige MeshCore-site van DigitaleCloud.nl: uitleg, flashen en instellen, rekenhulpen, een kaart en een netwerk- en pakketanalyzer op basis van eigen ontvangers en de DutchMeshCore-observers.',
      en: 'Dutch-language MeshCore site by DigitaleCloud.nl: guides, flashing and setup, calculators, a map, and a network and packet analyzer based on its own receivers and the DutchMeshCore observers.',
      de: 'Niederländischsprachige MeshCore-Seite von DigitaleCloud.nl: Anleitungen, Flashen und Einrichten, Rechner, eine Karte sowie ein Netz- und Paket-Analyzer auf Basis eigener Empfänger und der DutchMeshCore-Observer.',
    },
  }),
  meshcoreInfo: project({
    name: 'meshcore-info.eu', url: 'https://meshcore-info.eu/', homeAnalyzer: false,
    // Indirectly: its live numbers come from meshcore-analyzer.eu (says the site), which receives
    // the DutchMeshCore feed (confirmed by the owner, 2026-12-01).
    dmcFeed: true,
    desc: {
      nl: 'Niet-commerciële, open-source communitygids voor MeshCore in Europa: aan de slag, apparaten, instellingen per gebied, lokale groepen en bijeenkomsten. De live cijfers, met DutchMeshCore-data, komen via meshcore-analyzer.eu.',
      en: 'Non-commercial, open-source community guide to MeshCore in Europe: getting started, devices, settings per area, local groups and meetings. Its live numbers, with DutchMeshCore data, come through meshcore-analyzer.eu.',
      de: 'Nichtkommerzieller, quelloffener Community-Leitfaden zu MeshCore in Europa: Einstieg, Geräte, Einstellungen je Gebiet, lokale Gruppen und Treffen. Die Live-Zahlen, mit DutchMeshCore-Daten, kommen über meshcore-analyzer.eu.',
    },
  }),
}) as const)

export type ProjectId = keyof typeof PROJECTS

/** Home page, "MeshCore Analyzers". */
export const HOME_ANALYZERS: readonly CommunityProject[] = Object.values(PROJECTS).filter(p => p.homeAnalyzer)
