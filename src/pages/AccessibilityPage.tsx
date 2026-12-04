// Accessibility: what the toolbox does for keyboard and screen reader users, and where to report a problem.
// The display settings themselves (text size, font, text spacing, motion, contrast, link underlines) live in
// the accessibility dialog behind the header button (src/components/a11y/); this page opens the same dialog.
import { useLang } from '../hooks/useLang'
import PageHead from '../components/page/PageHead'
import PageLayout from '../components/page/PageLayout'
import SectionHeading from '../components/page/SectionHeading'
import { a11yCopy } from '../components/a11y/a11yCopy'
import { openA11yDialog } from '../components/a11y/a11yBus'
import { pickCopy } from '../locales'

const ISSUES = 'https://github.com/Dutch-MeshCore/Dutch-Meshcore-Toolbox/issues'

export default function AccessibilityPage() {
  const { lang } = useLang()
  const c = pickCopy(a11yCopy, lang)

  return (
    <PageLayout className="a11y-page">
      <PageHead lead={c.intro} />

      <div className="panel">
        <SectionHeading id="display" className="panel-legend">{c.settings}</SectionHeading>
        <p>{c.pageNote}</p>
        <button type="button" className="btn btn-primary btn-sm" aria-haspopup="dialog" onClick={openA11yDialog}>{c.open}</button>
      </div>

      <div className="panel">
        <SectionHeading id="does" className="panel-legend">{c.doesH}</SectionHeading>
        <ul className="a11y-list">{c.does.map((line) => <li key={line}>{line}</li>)}</ul>
      </div>

      <div className="panel">
        <SectionHeading id="problem" className="panel-legend">{c.problemH}</SectionHeading>
        <p>{c.problem}</p>
        <a className="btn btn-sm" href={ISSUES} target="_blank" rel="noopener">{c.problemLink} ↗</a>
      </div>
    </PageLayout>
  )
}
