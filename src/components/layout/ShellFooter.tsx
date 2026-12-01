// The footer of the shared DMC shell, from the same menu data as the header.
// Markup follows src/shell/navmodel.js (footerHTML).
import { useLang } from '../../hooks/useLang'
import { NAV, findItem, say, type NavItem } from '../../shell/nav'
import { BrandMark, NavAnchor } from './shellParts'

export default function ShellFooter() {
  const { lang } = useLang()
  const m = NAV.brand.mark
  // The brand name sits next to the mark, unless the mark already spells it.
  const markSpellsName = (m?.prefix ?? '') + (m?.text ?? '') + (m?.suffix ?? '') === NAV.brand.name
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <div className="footer-mark">
            <BrandMark />
            {!markSpellsName && <span className="brand-name">{NAV.brand.name}</span>}
          </div>
          <p><a href={NAV.disclaimer.href}>{say(NAV.disclaimer.label, lang)}</a></p>
          {(NAV.footerNote ?? []).map((line, i) => (
            <p key={i} className={i ? 'footer-note footer-fine' : 'footer-note'}>{say(line, lang)}</p>
          ))}
          {NAV.umbrella && (
            <p className="footer-umbrella">
              {`${say(NAV.umbrella.label, lang)}: `}
              <a className="ext" href={NAV.umbrella.href} target="_blank" rel="noopener">{NAV.umbrella.name}</a>
            </p>
          )}
        </div>
        {NAV.footer.map((col, i) => (
          <div className="footer-col" key={i}>
            <h2 className="footer-title">{say(col.title, lang)}</h2>
            <ul>
              {col.items.map((id) => {
                const item = findItem(id) as NavItem
                return <li key={id}><NavAnchor item={item}>{say(item.label, lang)}</NavAnchor></li>
              })}
            </ul>
          </div>
        ))}
      </div>
    </footer>
  )
}
