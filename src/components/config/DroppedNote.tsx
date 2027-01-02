// What a loaded filter file had that could not be used, entry by entry with the reason, and the
// message for a file that could not be read at all. Shared by the templates page and "Share settings".
import { defineCopy, pickCopy } from '../../locales'
import { useLang } from '../../hooks/useLang'
import type { Lang } from '../../i18n'
import type { DroppedEntry, FileError } from '../../lib/config/filterFile'

const copy = defineCopy('filterDropped', {
  en: {
    title: 'Left out of this file ({n}). The rest was loaded.',
    space: 'has a space. Write \\s where the space is (firmware v1.19.0.1 and later)',
    spaceName: 'has a space, which a command cannot take',
    long: 'is longer than {max} characters',
    full: 'does not fit: the toolbox handles at most {max} of these. Add it with a command if your firmware has room for more',
    double: 'is in the list twice',
    channel: 'is not a channel name: start it with #, or use Public',
    key: 'is a private channel, and its key is not in this file',
    hex: 'does not have the hex digits this list needs',
    unknown: 'is a setting this toolbox does not know',
    value: 'is not a possible value',
    valueUsed: 'is not a possible value; {used} is used instead',
    errJson: 'The file is not valid JSON. Check for a missing comma, quote or bracket.',
    errNewer: 'The file was made for a newer version of the toolbox. Reload this page and try again.',
    errEmpty: 'There are no filter settings in the file. They need at least "enabled": true or false.',
  },
  nl: {
    title: 'Weggelaten uit dit bestand ({n}). De rest is geladen.',
    space: 'bevat een spatie. Schrijf \\s op de plek van de spatie (firmware v1.19.0.1 en nieuwer)',
    spaceName: 'bevat een spatie, en die kan niet in een commando',
    long: 'is langer dan {max} tekens',
    full: 'past niet: de toolbox kan er hooguit {max} aan. Voeg hem met een commando toe als je firmware meer plaats heeft',
    double: 'staat twee keer in de lijst',
    channel: 'is geen kanaalnaam: begin met #, of gebruik Public',
    key: 'is een privékanaal, en de sleutel staat niet in dit bestand',
    hex: 'heeft niet de hex-cijfers die deze lijst nodig heeft',
    unknown: 'is een instelling die deze toolbox niet kent',
    value: 'is geen mogelijke waarde',
    valueUsed: 'is geen mogelijke waarde; in plaats daarvan wordt {used} gebruikt',
    errJson: 'Het bestand is geen geldige JSON. Kijk of er een komma, aanhalingsteken of haakje mist.',
    errNewer: 'Het bestand is gemaakt voor een nieuwere versie van de toolbox. Herlaad deze pagina en probeer het opnieuw.',
    errEmpty: 'Er staan geen filterinstellingen in het bestand. Er is minstens "enabled": true of false nodig.',
  },
  de: {
    title: 'Aus dieser Datei weggelassen ({n}). Der Rest wurde geladen.',
    space: 'enthält ein Leerzeichen. Schreib \\s an die Stelle des Leerzeichens (Firmware v1.19.0.1 und neuer)',
    spaceName: 'enthält ein Leerzeichen, das ein Befehl nicht annehmen kann',
    long: 'ist länger als {max} Zeichen',
    full: 'passt nicht: die Toolbox kann höchstens {max} davon. Füge ihn mit einem Befehl hinzu, wenn deine Firmware mehr Platz hat',
    double: 'steht zweimal in der Liste',
    channel: 'ist kein Kanalname: beginne mit # oder nimm Public',
    key: 'ist ein privater Kanal, und sein Schlüssel steht nicht in dieser Datei',
    hex: 'hat nicht die Hex-Ziffern, die diese Liste braucht',
    unknown: 'ist eine Einstellung, die diese Toolbox nicht kennt',
    value: 'ist kein möglicher Wert',
    valueUsed: 'ist kein möglicher Wert; stattdessen wird {used} verwendet',
    errJson: 'Die Datei ist kein gültiges JSON. Prüfe, ob ein Komma, Anführungszeichen oder eine Klammer fehlt.',
    errNewer: 'Die Datei wurde für eine neuere Version der Toolbox gemacht. Lade diese Seite neu und versuche es noch einmal.',
    errEmpty: 'In der Datei sind keine Filtereinstellungen. Sie brauchen mindestens "enabled": true oder false.',
  },
} as const)

const PATTERN_FIELDS = ['senders', 'texts', 'allows']

function reasonText(d: DroppedEntry, lang: Lang): string {
  const c = pickCopy(copy, lang)
  const t = d.reason === 'space' && !PATTERN_FIELDS.includes(d.field) ? c.spaceName
    : d.reason === 'value' && d.used !== undefined ? c.valueUsed
      : c[d.reason]
  return t.replace('{max}', String(d.max ?? '')).replace('{used}', () => d.used ?? '')
}

export function fileErrorText(error: FileError, lang: Lang): string {
  const c = pickCopy(copy, lang)
  return { json: c.errJson, newer: c.errNewer, empty: c.errEmpty }[error]
}

export default function DroppedNote({ dropped }: { dropped: DroppedEntry[] }) {
  const { lang } = useLang()
  if (dropped.length === 0) return null
  return (
    <div className="note mt-5" role="status">
      <p>{pickCopy(copy, lang).title.replace('{n}', String(dropped.length))}</p>
      <ul>
        {dropped.map((d, i) => (
          <li key={i}><code>{d.field}</code>: <code>{d.entry}</code> {reasonText(d, lang)}.</li>
        ))}
      </ul>
    </div>
  )
}
