// The texts that tell which filter lists an import left alone, because the node or the
// file does not have them whole, and which lists an export has only in part. Shared by the
// filter panel, the templates page and the backup import of USB Setup.
import type { Lang } from '../../i18n'
import { defineCopy, pickCopy } from '../../locales'
import { PAYLOAD_TYPES, type FilterListKind, type FilterSettings, type SkippedLists } from '../../lib/config/filterCommands'

type ListNames = Record<FilterListKind | 'rates', string>
/** The settings SkippedLists.kept can name that are not a list themselves. */
type KeptNames = Partial<Record<keyof FilterSettings, string>>

const copy = defineCopy('filterClipped', {
  en: {
    skipped: 'Skipped, because only part of the list could be read: {lists}. Change these with commands.',
    kept: 'Left unchanged, because a change could make a skipped list drop more: {settings}.',
    settings: {
      enabled: 'Filter on/off', dryrun: 'Dry-run', whitelistEnabled: 'Whitelist on/off', whitelistLimit: 'Whitelist limit',
      airGate: 'Airtime gate', pathFirst: 'First-hops matching', forgedRun: 'Made-up hops run', ageMins: 'Message age limit',
    } as KeptNames,
    partial: 'The radio could send only part of these lists, so the template does not have them whole: {lists}. An import skips them.',
    names: {
      channels: 'Blocked channels', whitelist: 'Whitelisted channels', paths: 'Blocked path prefixes',
      watch: 'Watched channels', senders: 'Sender rules', texts: 'Text rules', allows: 'Allow exceptions',
      keys: 'Full-key rules', forged: 'Made-up hops', rates: 'Rate limits',
    } as ListNames,
  },
  nl: {
    skipped: 'Overgeslagen, omdat maar een deel van de lijst gelezen kon worden: {lists}. Wijzig deze met opdrachten.',
    kept: 'Ongewijzigd gelaten, omdat een overgeslagen lijst anders meer kan tegenhouden: {settings}.',
    settings: {
      enabled: 'Filter aan/uit', dryrun: 'Dry-run', whitelistEnabled: 'Whitelist aan/uit', whitelistLimit: 'Whitelistlimiet',
      airGate: 'Zendtijdlimiet per buur', pathFirst: 'Alleen de eerste hops', forgedRun: 'Aantal verzonnen hops', ageMins: 'Berichtleeftijd',
    } as KeptNames,
    partial: 'De radio kon maar een deel van deze lijsten sturen, dus het sjabloon bevat ze niet helemaal: {lists}. Bij een import worden ze overgeslagen.',
    names: {
      channels: 'Geblokkeerde kanalen', whitelist: 'Kanalen op de whitelist', paths: 'Geblokkeerde pad-prefixen',
      watch: 'Gevolgde kanalen', senders: 'Afzenderregels', texts: 'Tekstregels', allows: 'Uitzonderingen',
      keys: 'Volledige-sleutelregels', forged: 'Verzonnen hops', rates: 'Snelheidslimieten',
    } as ListNames,
  },
  de: {
    skipped: 'Übersprungen, weil nur ein Teil der Liste gelesen werden konnte: {lists}. Ändere diese mit Befehlen.',
    kept: 'Unverändert gelassen, weil eine übersprungene Liste sonst mehr verwerfen könnte: {settings}.',
    settings: {
      enabled: 'Filter ein/aus', dryrun: 'Dry-run', whitelistEnabled: 'Whitelist ein/aus', whitelistLimit: 'Whitelist-Limit',
      airGate: 'Sendezeit-Sperre', pathFirst: 'Nur die ersten Hops', forgedRun: 'Anzahl erfundener Hops', ageMins: 'Nachrichtenalter',
    } as KeptNames,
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

/** The names of these lists, as the user knows them. */
export function listNamesText(lists: FilterListKind[], lang: Lang): string {
  return listNames(lists, [], pickCopy(copy, lang).names)
}

/** The settings that belong to another one, under whose name the user knows them. */
const PART_OF: Partial<Record<keyof FilterSettings, keyof FilterSettings | FilterListKind>> = {
  whitelistLimitHour: 'whitelistLimit', airLimit: 'airGate', watchKeys: 'watch',
}

/** What an import skipped, and what it left alone because of that; '' when it skipped nothing. */
export function skippedText(skipped: SkippedLists, lang: Lang): string {
  const c = pickCopy(copy, lang)
  const lists = listNames(skipped.lists, skipped.rates, c.names)
  if (!lists) return ''
  const names: Record<string, string | undefined> = { ...c.names, ...c.settings }
  const kept = [...new Set(skipped.kept.map(f => names[PART_OF[f] ?? f]))].join(', ')
  return c.skipped.replace('{lists}', () => lists) + (kept && ` ${c.kept.replace('{settings}', () => kept)}`)
}

/** Which lists a template made from these settings has only in part; '' when it has all of them whole. */
export function partialExportText(s: FilterSettings, lang: Lang): string {
  const c = pickCopy(copy, lang)
  const lists = listNames(s.clipped ?? [], s.perType.flatMap((p, i) => (p.rateUnread ? [i] : [])), c.names)
  return lists && c.partial.replace('{lists}', () => lists)
}
