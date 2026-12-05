// Gizlilik politikası sayfası. Tüm metinler seçili dildeki "privacy" çeviri dosyasından gelir.
import { useTranslation } from 'react-i18next'
import { Shield, Lock, Eye, Database, UserCheck, FileText, AlertCircle } from 'lucide-react'

// Bölüm simgeleri ve çeviri anahtarları
const SECTIONS = [
  [Shield, 'protection'],
  [Database, 'collected'],
  [Lock, 'usage'],
  [Eye, 'visibility'],
  [UserCheck, 'rights'],
  [FileText, 'cookies'],
]

const DETAILS = ['encryption', 'contact', 'children', 'updates']

function PrivacyPage() {
  const { t } = useTranslation()
  const sharingItems = t('privacy.details.sharing.items', { returnObjects: true })

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4">
        {/* Başlık */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
            <Shield className="text-primary-600" size={32} />
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">{t('privacy.title')}</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">{t('privacy.subtitle')}</p>
          <p className="text-sm text-gray-500 mt-4">{t('privacy.lastUpdated')}</p>
        </div>

        {/* Giriş */}
        <div className="bg-primary-50 border-s-4 border-primary-600 rounded-xl p-6 mb-8">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-primary-600 flex-shrink-0 mt-1" size={24} />
            <div>
              <h3 className="font-bold text-gray-900 mb-2">{t('privacy.introTitle')}</h3>
              <p className="text-gray-700 leading-relaxed">{t('privacy.intro')}</p>
            </div>
          </div>
        </div>

        {/* Ana bölümler */}
        <div className="space-y-6 mb-12">
          {SECTIONS.map(([Icon, key]) => (
            <div key={key} className="bg-white rounded-2xl shadow-soft p-6 hover:shadow-medium transition-shadow duration-300">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Icon className="text-primary-600" size={24} />
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-gray-900 mb-3">{t(`privacy.sections.${key}.title`)}</h2>
                  <p className="text-gray-700 leading-relaxed">{t(`privacy.sections.${key}.content`)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Ek ayrıntılar */}
        <div className="bg-white rounded-2xl shadow-soft p-8 mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">{t('privacy.detailsTitle')}</h2>

          <div className="space-y-6">
            {DETAILS.slice(0, 2).map((key) => (
              <div key={key}>
                <h3 className="text-lg font-bold text-gray-900 mb-3">{t(`privacy.details.${key}.title`)}</h3>
                <p className="text-gray-700 leading-relaxed">{t(`privacy.details.${key}.content`)}</p>
              </div>
            ))}

            <div>
              <h3 className="text-lg font-bold text-gray-900 mb-3">{t('privacy.details.sharing.title')}</h3>
              <p className="text-gray-700 leading-relaxed">{t('privacy.details.sharing.content')}</p>
              <ul className="list-disc list-inside text-gray-700 mt-2 space-y-1 ms-4">
                {Array.isArray(sharingItems) && sharingItems.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>

            {DETAILS.slice(2).map((key) => (
              <div key={key}>
                <h3 className="text-lg font-bold text-gray-900 mb-3">{t(`privacy.details.${key}.title`)}</h3>
                <p className="text-gray-700 leading-relaxed">{t(`privacy.details.${key}.content`)}</p>
              </div>
            ))}
          </div>
        </div>

        {/* İletişim */}
        <div className="bg-gradient-to-br from-primary-600 to-accent-600 rounded-2xl p-8 text-white text-center">
          <h2 className="text-2xl font-bold mb-4">{t('privacy.questionsTitle')}</h2>
          <p className="text-white/90 mb-6 max-w-2xl mx-auto">{t('privacy.questionsText')}</p>
          <a
            href="mailto:sattufmuhammedhayr@gmail.com"
            className="inline-flex items-center gap-2 bg-white text-primary-600 hover:bg-gray-50 font-semibold px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200"
          >
            <FileText size={20} />
            <span>{t('privacy.contactUs')}</span>
          </a>
        </div>

        {/* Alt not */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>{t('privacy.footer')}</p>
        </div>
      </div>
    </div>
  )
}

export default PrivacyPage
