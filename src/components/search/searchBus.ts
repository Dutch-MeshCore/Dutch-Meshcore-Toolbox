// One place to ask for the command palette: the search field on the home and 404 pages, and the
// keyboard shortcuts, all call this; the palette (mounted once in ShellLayout) listens.
export const SEARCH_EVENT = 'toolbox:search'

export function openSearch(): void {
  window.dispatchEvent(new Event(SEARCH_EVENT))
}
