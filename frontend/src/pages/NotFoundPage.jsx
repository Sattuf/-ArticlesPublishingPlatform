// 404 sayfası: eşleşmeyen tüm adresler için gösterilir
import { Link } from 'react-router-dom'
import { Home } from 'lucide-react'
import { useTranslation } from 'react-i18next'

function NotFoundPage() {
  const { t } = useTranslation()
  return (
    <div className="text-center py-20">
      <h1 className="text-6xl font-bold text-gray-800 mb-4">404</h1>
      <p className="text-xl text-gray-600 mb-8">{t('notFound.message')}</p>
      <Link
        to="/"
        className="inline-flex items-center gap-2 bg-primary-600 text-white px-6 py-3 rounded-lg hover:bg-primary-700"
      >
        <Home className="w-5 h-5" />
        {t('notFound.backHome')}
      </Link>
    </div>
  )
}

export default NotFoundPage
