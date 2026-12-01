import type { Fact } from './source'

const PRESETS = 'https://api.meshcore.nz/api/v1/config'
const SETTINGS_GUIDE = 'https://settings.dutchmeshcore.nl/en/'
const OWNER_DECISION =
  'Product owner decision of 2026-10-01: DutchMeshCore-Consolidation docs/design/redesign/parity/guides.md'

/** The radio settings of the Dutch network. Limburg has a preset of its own ("Netherlands (Limburg)"). */
export const NL_RADIO = {
  /** Preset name, as the MeshCore app shows it. */
  preset: { value: 'Netherlands', source: OWNER_DECISION, lastChecked: '2026-12-01' },
  frequencyMHz: { value: '869.618', source: PRESETS, lastChecked: '2026-12-01' },
  bandwidthKHz: { value: '62.5', source: PRESETS, lastChecked: '2026-12-01' },
  spreadingFactor: { value: 7, source: PRESETS, lastChecked: '2026-12-01' },
  codingRate: { value: 5, source: PRESETS, lastChecked: '2026-12-01' },
  /** For weak links only: it makes your own transmissions sturdier, it does not improve reception. */
  codingRateWeakLink: { value: 8, source: SETTINGS_GUIDE, lastChecked: '2026-12-01' },
  /** Minimum time between flood adverts. */
  floodAdvertHours: { value: 47, source: OWNER_DECISION, lastChecked: '2026-12-01' },
} as const satisfies Record<string, Fact<string | number>>

/** Limburg uses its own preset: a node on the national one does not hear its neighbours there. */
export const NL_RADIO_LIMBURG = {
  preset: { value: 'Netherlands (Limburg)', source: PRESETS, lastChecked: '2026-12-01' },
  spreadingFactor: { value: 8, source: PRESETS, lastChecked: '2026-12-01' },
  codingRate: { value: 8, source: PRESETS, lastChecked: '2026-12-01' },
  /** Frequency and bandwidth are those of NL_RADIO. */
  pathHashBytes: { value: 2, source: PRESETS, lastChecked: '2026-12-01' },
} as const satisfies Record<string, Fact<string | number>>
