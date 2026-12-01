// A card for one tool or page of the menu: icon, the menu label, the one-line sub from the same data.
import { useLang } from '../../hooks/useLang'
import { ICONS, say, type NavChild } from '../../shell/nav'
import { NavAnchor, StrokeIcon } from '../layout/shellParts'

export default function ToolCard({ item }: { item: NavChild }) {
  const { lang } = useLang()
  return (
    <NavAnchor item={item} className="tool-card">
      <StrokeIcon className="tool-icon" paths={(item.icon && ICONS[item.icon]) || ''} />
      <span className="tool-name">{say(item.label, lang)}</span>
      {item.sub && <span className="tool-desc">{say(item.sub, lang)}</span>}
    </NavAnchor>
  )
}
