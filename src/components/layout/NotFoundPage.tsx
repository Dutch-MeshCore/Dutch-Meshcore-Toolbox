// Shown inside the shell for a route that does not exist: says so and links back to the tools.
import { Link, useLocation } from 'react-router-dom'
import { useLang } from '../../hooks/useLang'
import { NAV, routeOf, say } from '../../shell/nav'
import { SHELL_STRINGS } from '../../shell/strings'
import SearchField from '../search/SearchField'

export default function NotFoundPage() {
  const { pathname } = useLocation()
  const { lang } = useLang()
  const sections = NAV.primary.filter((p) => p.children?.some((c) => routeOf(c)))
  return (
    <div className="container not-found-page">
      <div className="page-head">
        <div className="eyebrow">404</div>
        <h1>{say(SHELL_STRINGS.notFoundTitle, lang)}</h1>
        <p>{say(SHELL_STRINGS.notFoundLead, lang)} <code>{pathname}</code></p>
        <div className="row">
          <Link className="btn btn-primary" to="/">{say(SHELL_STRINGS.notFoundHome, lang)}</Link>
        </div>
      </div>
      <SearchField />
      <h2>{say(SHELL_STRINGS.notFoundTools, lang)}</h2>
      <div className="not-found-groups">
        {sections.map((p) => (
          <nav className="not-found-group" key={p.id} aria-label={say(p.label, lang)}>
            <div className="eyebrow">{say(p.label, lang)}</div>
            <ul className="not-found-links">
              {(p.children ?? []).filter((c) => routeOf(c)).map((c) => (
                <li key={c.id}><Link to={routeOf(c) as string}>{say(c.label, lang)}</Link></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
    </div>
  )
}
