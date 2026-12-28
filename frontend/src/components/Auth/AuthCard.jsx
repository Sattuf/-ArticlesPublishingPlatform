// E-posta doğrulama ve şifre sıfırlama sayfalarının ortak, tek sütunlu çerçevesi.
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { QuillMark, Wordmark } from '../Brand/Quill'
import LanguageSwitcher from '../Common/LanguageSwitcher'

function AuthCard({ title, subtitle, onBack, children }) {
  const { t } = useTranslation()

  return (
    <div className="min-h-screen flex items-center justify-center bg-sage px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" aria-label={t('nav.home')}>
            <Wordmark markColor="#14213C" />
          </Link>
          <LanguageSwitcher className="text-ink hover:bg-ink/10" />
        </div>
        <div className="bg-white shadow-large p-8 lg:p-12">
          <div className="text-center mb-8">
            <QuillMark className="mx-auto mb-6 h-16 w-12" color="#3F6B5E" />
            <h1 className="font-display text-3xl font-bold text-ink mb-3">{title}</h1>
            {subtitle && <p className="text-gray-600">{subtitle}</p>}
          </div>
          {children}
          <p className="mt-6 text-center">
            <Link to="/login" onClick={onBack} className="font-semibold text-primary-700 hover:underline">
              {t('auth.backToLogin')}
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default AuthCard
