// One quiet line above the page in a machine-translated language (MT_LANGS), as meshcore-info.eu does:
// the wording may be off, English is the source, and where to report a mistake.
import { useLang } from '../../hooks/useLang'
import { isBaseLang } from '../../i18n'
import { LINKS } from '../../data/links'

export default function MtNotice() {
  const { lang, t } = useLang()
  if (isBaseLang(lang)) return null
  return (
    <p className="container mt-notice" lang={lang}>
      {t('mt_notice')}{' '}
      <a href={`${LINKS.toolboxRepo.url}/issues/new`} target="_blank" rel="noopener noreferrer">{t('mt_report')}</a>
    </p>
  )
}
