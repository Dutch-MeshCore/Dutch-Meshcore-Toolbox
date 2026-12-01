import { useSyncExternalStore } from 'react'
import { getApplied, getMode, onPrefs, setMode, type Applied, type Mode } from '../shell/preferences'

/** The colour mode choice: follow the system, dark or light. */
export type Theme = Mode

/**
 * The shared shell's colour mode. `theme` is the choice, `applied` the theme in use after "system"
 * is resolved. The choice lives in the dmc-mode cookie (src/shell/prefs.js), shared with the sister sites.
 */
export function useTheme(): { theme: Theme; applied: Applied; setTheme: (t: Theme) => void } {
  const theme = useSyncExternalStore(onPrefs, getMode)
  const applied = useSyncExternalStore(onPrefs, getApplied)
  return { theme, applied, setTheme: setMode }
}
