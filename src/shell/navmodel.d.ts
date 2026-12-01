// Types for the vendored navmodel.js (classic script, exposes globalThis.DMCNav).
// The app does not run it: the React shell renders the same markup. The tests load it to compare.
export {}

declare global {
  interface DMCNavContext {
    page?: string
    section?: string
    app?: string
    mode?: 'live' | 'mockup'
    lang?: string
    t?: (key: string) => string | null | undefined
  }
  interface DMCNavApi {
    esc(s: unknown): string
    findItem(nav: unknown, id: string): { id: string; href?: string }
    headerHTML(nav: unknown, ctx: DMCNavContext): string
    appRowHTML(nav: unknown, ctx: DMCNavContext): string
    drawerHTML(nav: unknown, ctx: DMCNavContext): string
    footerHTML(nav: unknown, ctx: DMCNavContext): string
  }
  var DMCNav: DMCNavApi
}
