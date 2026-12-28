// Alt bilgi: kısa tanıtım, bölüm bağlantıları ve tepe geçişi.
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Wordmark } from '../Brand/Quill'
import { Hills } from '../Brand/Hills'
import { useCurrentUser } from '../../store/hooks'
import { canUseStudio } from './navigation'

export default function Footer() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  return (
    <footer className="mt-16 bg-ink text-cream">
      <Hills tone="toInk" className="-mb-px h-16 bg-paper md:h-24" />
      <div className="mx-auto grid max-w-[90rem] gap-10 px-5 py-12 md:grid-cols-[2fr_1fr_1fr] md:px-10">
        <div className="max-w-md space-y-4">
          <Wordmark tone="light" />
          <p className="text-sm leading-relaxed text-cream/75">{t('nav.footerAbout')}</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-sage">{t('nav.footerExplore')}</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="text-cream/85 hover:text-sage" to="/">{t('nav.discover')}</Link></li>
            <li><Link className="text-cream/85 hover:text-sage" to="/search">{t('nav.articles')}</Link></li>
            <li><Link className="text-cream/85 hover:text-sage" to="/books">{t('nav.books')}</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-sage">{t('nav.footerPlatform')}</p>
          <ul className="space-y-2 text-sm">
            {canUseStudio(user) && <li><Link className="text-cream/85 hover:text-sage" to="/dashboard">{t('nav.studio')}</Link></li>}
            <li><Link className="text-cream/85 hover:text-sage" to={user ? '/profile' : '/login'}>{user ? t('nav.profile') : t('nav.login')}</Link></li>
            <li><Link className="text-cream/85 hover:text-sage" to="/privacy">{t('nav.privacy')}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-[90rem] px-5 py-5 text-xs text-cream/55 md:px-10">
          © {new Date().getFullYear()} {t('nav.brand')}. {t('nav.rights')}
        </p>
      </div>
    </footer>
  )
}
