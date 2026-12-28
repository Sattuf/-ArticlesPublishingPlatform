import { useTranslation } from 'react-i18next'
import { Languages } from 'lucide-react'
import { LANGUAGES } from '../../i18n'

// Türkçe ile Arapça arasında geçiş yapan düğme
function LanguageSwitcher({ className = '' }) {
  const { i18n } = useTranslation()
  const next = i18n.language === 'ar' ? 'tr' : 'ar'

  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(next)}
      className={`flex items-center gap-2 whitespace-nowrap px-3 py-2 rounded-lg text-gray-700 hover:bg-gray-100 font-medium transition-colors ${className}`}
      title={LANGUAGES[next].label}
    >
      <Languages className="w-5 h-5" />
      <span>{LANGUAGES[next].label}</span>
    </button>
  )
}

export default LanguageSwitcher
