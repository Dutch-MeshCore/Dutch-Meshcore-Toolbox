// The command tables of a help dialog: a title per group and a table of command and explanation,
// with the text in nl, en and de kept as data next to the page instead of as inline language checks.
import { Fragment } from 'react'
import type { BaseLang, Lang } from '../../i18n'
import { sayLabel } from '../../locales'

/** nl, en and de; a machine-translated language finds the English text in its locale file's labels. */
export type Texts = Record<BaseLang, string>

export interface HelpRow {
  cmd: string
  /** A second command shown after a slash ("filter on / filter off"). */
  also?: string
  repeaterOnly?: boolean
  text: Texts
}

export interface HelpGroup {
  title?: string | Texts
  rows: HelpRow[]
}

interface HelpCmdTablesProps {
  groups: HelpGroup[]
  lang: Lang
  /** The tag shown on a row that only exists on repeaters. */
  repeaterOnlyLabel?: string
}

export default function HelpCmdTables({ groups, lang, repeaterOnlyLabel }: HelpCmdTablesProps) {
  return (
    <>
      {groups.map((g, i) => (
        <Fragment key={i}>
          {g.title !== undefined && <p className="help-section-title">{typeof g.title === 'string' ? g.title : sayLabel(g.title, lang)}</p>}
          {g.rows.length > 0 && (
            <table className="help-cmd-table">
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.cmd}>
                    <td>
                      <code>{r.cmd}</code>
                      {r.also && <> / <code>{r.also}</code></>}
                      {r.repeaterOnly && repeaterOnlyLabel && <> <span className="wiki-note-tag">{repeaterOnlyLabel}</span></>}
                    </td>
                    <td>{sayLabel(r.text, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Fragment>
      ))}
    </>
  )
}
