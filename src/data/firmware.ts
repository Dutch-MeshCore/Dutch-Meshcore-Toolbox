import type { Fact } from './source'

/**
 * Firmware the Toolbox recommends. src/test/dataFacts.test.ts compares these with the
 * generated firmware lists, so a version that no list offers fails the tests.
 */
export const FIRMWARE = {
  recommended: {
    value: '1.18.0',
    source: 'https://blog.meshcore.io/2026/10/15/release-1-18-0',
    lastChecked: '2026-12-01',
  },
  /** Oldest version that supports the Dutch settings (default region scope, `region denyf *`). */
  minimum: {
    value: '1.15',
    source: 'https://settings.dutchmeshcore.nl/en/',
    lastChecked: '2026-12-01',
  },
  /**
   * Newest official release that was looked at when `recommended` was last reviewed. The
   * tests fail once the firmware list carries a newer one: review the recommendation, change
   * it or keep it, and move this up.
   */
  reviewedUpTo: {
    value: '1.18.0',
    source: 'https://github.com/meshcore-dev/MeshCore/releases',
    lastChecked: '2026-12-01',
  },
} as const satisfies Record<string, Fact<string>>
