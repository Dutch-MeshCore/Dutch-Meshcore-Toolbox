import type { Sourced } from './source'

export interface ExternalLink extends Sourced {
  url: string
  label: string
}

const checked = (url: string, label: string, source = url): ExternalLink =>
  ({ url, label, source, lastChecked: '2026-12-01' })

/** External pages the Toolbox links to. `source` is the page itself unless noted. */
export const LINKS = {
  dmcSite: checked('https://dutchmeshcore.nl', 'DutchMeshCore'),
  dmcGithub: checked('https://github.com/Dutch-MeshCore', 'Dutch-MeshCore'),
  toolboxRepo: checked('https://github.com/Dutch-MeshCore/Dutch-Meshcore-Toolbox', 'Toolbox Repo'),
  firmwareRepo: checked('https://github.com/Dutch-MeshCore/MeshCore', 'Firmware Repo'),
  discord: checked('https://discord.dutchmeshcore.nl', 'Discord'),
  portal: checked('https://portal.dutchmeshcore.nl', 'DutchMeshCore Subscriber Portal'),
  settingsGuide: checked('https://settings.dutchmeshcore.nl', 'NL Mesh Settings'),
  meshwiki: checked('https://meshwiki.nl', 'MeshWiki'),
  sf7Switch: checked('https://meshwiki.nl/wiki/The_switch', 'SF8 → SF7 Switch'),
  regionList: checked('https://meshwiki.nl/wiki/Lijst_van_regio%27s', 'Scope / Region Guide'),
  meshcoreFlasher: checked('https://flasher.meshcore.io/', 'MeshCore Flasher', 'https://github.com/meshcore-dev/flasher.meshcore.io'),
} as const

/** Home page, "Useful links". */
export const REFERENCE_LINKS: readonly ExternalLink[] = [
  LINKS.sf7Switch, LINKS.regionList, LINKS.meshcoreFlasher, LINKS.toolboxRepo, LINKS.firmwareRepo,
]

/** Home page, "MeshCore Nederland Communities". */
export const COMMUNITY_LINKS: readonly ExternalLink[] = [LINKS.meshwiki, LINKS.discord]
