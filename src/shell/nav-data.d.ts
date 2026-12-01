// nav.toolbox.json is typed by hand (src/shell/nav.ts) rather than by inference from the file.
declare module '*/nav.toolbox.json' {
  const nav: import('./nav').Nav
  export default nav
}
