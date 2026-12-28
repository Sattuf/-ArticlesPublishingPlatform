// Alt bilgi: kısa tanıtım, bölüm bağlantıları ve mozaik şerit.
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Wordmark } from '../Brand/Quill'
import { Mosaic } from '../Brand/Mosaic'
import { useCurrentUser } from '../../store/hooks'
import { studioHome } from './navigation'

export default function Footer() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  return (
    <footer className="mt-16 bg-ink text-cream">
      <Mosaic seed="smk-footer" cols={16} rows={1} className="opacity-90" />
      <div className="mx-auto grid max-w-[90rem] gap-10 px-5 py-12 md:grid-cols-[2fr_1fr_1fr] md:px-10">
        <div className="max-w-md space-y-4">
          <Wordmark tone="light" />
          <p className="text-sm leading-relaxed text-cream/75">{t('nav.footerAbout')}</p>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-peach">{t('nav.footerExplore')}</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="text-cream/85 hover:text-peach" to="/">{t('nav.discover')}</Link></li>
            <li><Link className="text-cream/85 hover:text-peach" to="/search">{t('nav.articles')}</Link></li>
            <li><Link className="text-cream/85 hover:text-peach" to="/books">{t('nav.books')}</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-peach">{t('nav.footerPlatform')}</p>
          <ul className="space-y-2 text-sm">
            <li><Link className="text-cream/85 hover:text-peach" to={studioHome(user)}>{t('nav.studio')}</Link></li>
            <li><Link className="text-cream/85 hover:text-peach" to={user ? '/profile' : '/login'}>{user ? t('nav.profile') : t('nav.login')}</Link></li>
            <li><Link className="text-cream/85 hover:text-peach" to="/privacy">{t('nav.privacy')}</Link></li>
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
