// The shell's own copy: page titles, the skip link and the 404 page. Menu labels live in nav.toolbox.json.
import type { Label } from './nav'

export const SITE_NAME = 'DutchMeshCore Toolbox'

export const SHELL_STRINGS = {
  skip: { nl: 'Naar de inhoud', en: 'Skip to content', de: 'Zum Inhalt' },
  notFoundTitle: { nl: 'Pagina niet gevonden', en: 'Page not found', de: 'Seite nicht gefunden' },
  notFoundLead: {
    nl: 'Dit adres bestaat niet (meer) in de toolbox:',
    en: 'This address does not exist (any more) in the toolbox:',
    de: 'Diese Adresse gibt es in der Toolbox nicht (mehr):',
  },
  notFoundHome: { nl: 'Naar de startpagina', en: 'Go to the home page', de: 'Zur Startseite' },
  notFoundTools: { nl: 'Of kies een tool', en: 'Or pick a tool', de: 'Oder wähle ein Tool' },
} satisfies Record<string, Label>

/** "Page name | DutchMeshCore Toolbox", or the site name alone for the home page. */
export function pageTitle(pageName: string | null): string {
  return pageName ? `${pageName} | ${SITE_NAME}` : SITE_NAME
}
