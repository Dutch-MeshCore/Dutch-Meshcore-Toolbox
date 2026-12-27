// The texts that tell which filter lists an import left alone, because the node or the
// file does not have them whole, and which lists an export has only in part. Shared by the
// filter panel, the templates page and the backup import of USB Setup.
import type { Lang } from '../../i18n'
import { defineCopy, pickCopy } from '../../locales'
import { PAYLOAD_TYPES, type FilterListKind, type FilterSettings, type SkippedLists } from '../../lib/config/filterCommands'

type ListNames = Record<FilterListKind | 'rates', string>

const copy = defineCopy('filterClipped', {
  en: {
    skipped: 'Skipped, because only part of the list could be read: {lists}. Change these with commands.',
    held: 'The whitelist was not switched on, because its list was skipped.',
    rules: 'Sender rules, text rules and allow exceptions work together, so all three were left as they are.',
    off: 'The filter was not switched on, because that would start the old lists on the node. Check them first, then switch it on yourself.',
    partial: 'The radio could send only part of these lists, so the template does not have them whole: {lists}. An import skips them.',
    names: {
      channels: 'Blocked channels', whitelist: 'Whitelisted channels', paths: 'Blocked path prefixes',
      watch: 'Watched channels', senders: 'Sender rules', texts: 'Text rules', allows: 'Allow exceptions',
      keys: 'Full-key rules', forged: 'Made-up hops', rates: 'Rate limits',
    } as ListNames,
  },
  nl: {
    skipped: 'Overgeslagen, omdat maar een deel van de lijst gelezen kon worden: {lists}. Wijzig deze met opdrachten.',
    held: 'De whitelist is niet ingeschakeld, omdat de lijst is overgeslagen.',
    rules: 'Afzenderregels, tekstregels en uitzonderingen horen bij elkaar, dus alle drie zijn gelaten zoals ze waren.',
    off: 'Het filter is niet ingeschakeld, omdat dan de oude lijsten op de node gaan werken. Controleer die eerst en schakel het filter daarna zelf in.',
    partial: 'De radio kon maar een deel van deze lijsten sturen, dus het sjabloon bevat ze niet helemaal: {lists}. Bij een import worden ze overgeslagen.',
    names: {
      channels: 'Geblokkeerde kanalen', whitelist: 'Kanalen op de whitelist', paths: 'Geblokkeerde pad-prefixen',
      watch: 'Gevolgde kanalen', senders: 'Afzenderregels', texts: 'Tekstregels', allows: 'Uitzonderingen',
      keys: 'Volledige-sleutelregels', forged: 'Verzonnen hops', rates: 'Snelheidslimieten',
    } as ListNames,
  },
  de: {
    skipped: 'Übersprungen, weil nur ein Teil der Liste gelesen werden konnte: {lists}. Ändere diese mit Befehlen.',
    held: 'Die Whitelist wurde nicht eingeschaltet, weil ihre Liste übersprungen wurde.',
    rules: 'Absenderregeln, Textregeln und Ausnahmen gehören zusammen, daher blieben alle drei, wie sie waren.',
    off: 'Der Filter wurde nicht eingeschaltet, weil sonst die alten Listen auf dem Node wirksam würden. Prüfe sie zuerst und schalte den Filter dann selbst ein.',
    partial: 'Das Funkgerät konnte nur einen Teil dieser Listen senden, daher enthält die Vorlage sie nicht vollständig: {lists}. Ein Import überspringt sie.',
    names: {
      channels: 'Blockierte Kanäle', whitelist: 'Kanäle auf der Whitelist', paths: 'Blockierte Pfad-Präfixe',
      watch: 'Beobachtete Kanäle', senders: 'Absenderregeln', texts: 'Textregeln', allows: 'Ausnahmen',
      keys: 'Vollschlüssel-Regeln', forged: 'Erfundene Hops', rates: 'Ratenlimits',
    } as ListNames,
  },
})

function listNames(lists: FilterListKind[], rates: number[], names: ListNames): string {
  const out: string[] = lists.map(k => names[k])
  if (rates.length > 0) out.push(`${names.rates} (${rates.map(i => PAYLOAD_TYPES[i].name).join(', ')})`)
  return out.join(', ')
}

/** What an import skipped, and what it left alone because of that; '' when it skipped nothing. */
export function skippedText(skipped: SkippedLists, lang: Lang): string {
  const c = pickCopy(copy, lang)
  const lists = listNames(skipped.lists, skipped.rates, c.names)
  if (!lists) return ''
  return [
    c.skipped.replace('{lists}', () => lists),
    skipped.rulesHeld && c.rules,
    skipped.whitelistHeld && c.held,
    skipped.filterHeld && c.off,
  ].filter(Boolean).join(' ')
}

/** Which lists a template made from these settings has only in part; '' when it has all of them whole. */
export function partialExportText(s: FilterSettings, lang: Lang): string {
  const c = pickCopy(copy, lang)
  const lists = listNames(s.clipped ?? [], s.perType.flatMap((p, i) => (p.rateUnread ? [i] : [])), c.names)
  return lists && c.partial.replace('{lists}', () => lists)
}
