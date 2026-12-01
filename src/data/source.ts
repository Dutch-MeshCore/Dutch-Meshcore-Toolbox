/**
 * Every fact in src/data/ says where it was read and when, so a stale one can be found and
 * re-checked. When you change a record, re-read its source and update `lastChecked`.
 */
export interface Sourced {
  /** Where the fact was read: a URL, or a file in a named repository at a tag. */
  source: string
  /** ISO date (YYYY-MM-DD) of the last time the fact was compared with its source. */
  lastChecked: string
}

export type Fact<T> = Sourced & { value: T }
