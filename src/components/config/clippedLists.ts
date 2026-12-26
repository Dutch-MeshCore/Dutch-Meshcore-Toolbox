// The text that tells which filter lists an import left alone, because the node or the
// file does not have them whole. Shared by the filter panel, the template import and the
// backup import of USB Setup.
import type { Lang } from '../../i18n'
import { defineCopy, pickCopy } from '../../locales'
import { PAYLOAD_TYPES, type FilterListKind, type SkippedLists } from '../../lib/config/filterCommands'

type ListNames = Record<FilterListKind | 'rates', string>

const copy = defineCopy('filterClipped', {
  en: {
    skipped: 'Skipped, because only part of the list could be read: {lists}. Change these with commands.',
    held: 'The whitelist was not switched on, because its list was skipped.',
    names: {
      channels: 'Blocked channels', whitelist: 'Whitelisted channels', paths: 'Blocked path prefixes',
      watch: 'Watched channels', senders: 'Sender rules', texts: 'Text rules', allows: 'Allow exceptions',
      keys: 'Full-key rules', forged: 'Made-up hops', rates: 'Rate limits',
    } as ListNames,
  },
  nl: {
    skipped: 'Overgeslagen, omdat maar een deel van de lijst gelezen kon worden: {lists}. Wijzig deze met opdrachten.',
    held: 'De whitelist is niet ingeschakeld, omdat de lijst is overgeslagen.',
    names: {
      channels: 'Geblokkeerde kanalen', whitelist: 'Kanalen op de whitelist', paths: 'Geblokkeerde pad-prefixen',
      watch: 'Gevolgde kanalen', senders: 'Afzenderregels', texts: 'Tekstregels', allows: 'Uitzonderingen',
      keys: 'Volledige-sleutelregels', forged: 'Verzonnen hops', rates: 'Snelheidslimieten',
    } as ListNames,
  },
  de: {
    skipped: 'Übersprungen, weil nur ein Teil der Liste gelesen werden konnte: {lists}. Ändere diese mit Befehlen.',
    held: 'Die Whitelist wurde nicht eingeschaltet, weil ihre Liste übersprungen wurde.',
    names: {
      channels: 'Blockierte Kanäle', whitelist: 'Kanäle auf der Whitelist', paths: 'Blockierte Pfad-Präfixe',
      watch: 'Beobachtete Kanäle', senders: 'Absenderregeln', texts: 'Textregeln', allows: 'Ausnahmen',
      keys: 'Vollschlüssel-Regeln', forged: 'Erfundene Hops', rates: 'Ratenlimits',
    } as ListNames,
  },
})

/** What an import skipped, in one or two sentences; '' when it skipped nothing. */
export function skippedText(skipped: SkippedLists, lang: Lang): string {
  const c = pickCopy(copy, lang)
  const lists: string[] = skipped.lists.map(k => c.names[k])
  if (skipped.rates.length > 0) lists.push(`${c.names.rates} (${skipped.rates.map(i => PAYLOAD_TYPES[i].name).join(', ')})`)
  if (lists.length === 0) return ''
  const text = c.skipped.replace('{lists}', () => lists.join(', '))
  return skipped.whitelistHeld ? `${text} ${c.held}` : text
}
