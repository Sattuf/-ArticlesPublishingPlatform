// Yazar kontrol paneli: makale, kitap ve yapay zekâ araçlarına kısayollar.
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BookMarked, FileText, Layers, PenTool, Sparkles, BarChart3 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const CARDS: { to: string; title: string; text: string; icon: LucideIcon; color: string }[] = [
  { to: '/dashboard/editor', title: 'myArticles.newArticle', text: 'dashboard.newHint', icon: PenTool, color: 'bg-primary-100 text-primary-600' },
  { to: '/dashboard/articles', title: 'myArticles.title', text: 'dashboard.myHint', icon: FileText, color: 'bg-green-100 text-green-600' },
  { to: '/dashboard/books', title: 'dashboard.myBooks', text: 'dashboard.myBooksHint', icon: BookMarked, color: 'bg-amber-100 text-amber-600' },
  { to: '/ai-studio', title: 'dashboard.aiStudio', text: 'dashboard.aiStudioHint', icon: Sparkles, color: 'bg-purple-100 text-purple-600' },
  { to: '/dashboard/series', title: 'dashboard.series', text: 'dashboard.seriesHint', icon: Layers, color: 'bg-sky-100 text-sky-600' },
  { to: '/dashboard/ai-analytics', title: 'dashboard.analytics', text: 'dashboard.analyticsHint', icon: BarChart3, color: 'bg-rose-100 text-rose-600' },
]

function DashboardPage() {
  const { t } = useTranslation()
  return (
    <div>
      <h1 className="mb-8 text-3xl font-bold text-gray-800">{t('nav.dashboard')}</h1>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {CARDS.map(({ to, title, text, icon: Icon, color }) => (
          <Link key={to} to={to} className="rounded-lg bg-white p-6 shadow-md transition-shadow hover:shadow-lg">
            <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-lg ${color}`}>
              <Icon className="h-6 w-6" />
            </div>
            <h2 className="mb-2 text-xl font-bold text-gray-800">{t(title)}</h2>
            <p className="text-gray-600">{t(text)}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default DashboardPage
