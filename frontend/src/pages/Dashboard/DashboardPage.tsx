import { Link } from 'react-router-dom'
import { BookMarked, FileText, Layers, PenTool, Sparkles, BarChart3 } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

const CARDS: { to: string; title: string; text: string; icon: LucideIcon; color: string }[] = [
  { to: '/dashboard/editor', title: 'مقال جديد', text: 'ابدأ بكتابة مقال أكاديمي جديد', icon: PenTool, color: 'bg-primary-100 text-primary-600' },
  { to: '/dashboard/articles', title: 'مقالاتي', text: 'إدارة مقالاتك المنشورة والمسودات', icon: FileText, color: 'bg-green-100 text-green-600' },
  { to: '/dashboard/books', title: 'كتبي', text: 'إنشاء الكتب وتنظيم فصولها ونشرها', icon: BookMarked, color: 'bg-amber-100 text-amber-600' },
  { to: '/ai-studio', title: 'استوديو الذكاء الاصطناعي', text: 'تلخيص، مفاهيم، أسئلة، تدقيق لغوي وإعادة صياغة', icon: Sparkles, color: 'bg-purple-100 text-purple-600' },
  { to: '/dashboard/series', title: 'السلاسل', text: 'تجميع المقالات المترابطة في سلسلة', icon: Layers, color: 'bg-sky-100 text-sky-600' },
  { to: '/dashboard/ai-analytics', title: 'تحليلات المحتوى', text: 'إحصاءات القراءة والتفاعل', icon: BarChart3, color: 'bg-rose-100 text-rose-600' },
]

function DashboardPage() {
  return (
    <div>
      <h1 className="mb-8 text-3xl font-bold text-gray-800">لوحة التحكم</h1>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {CARDS.map(({ to, title, text, icon: Icon, color }) => (
          <Link key={to} to={to} className="rounded-lg bg-white p-6 shadow-md transition-shadow hover:shadow-lg">
            <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-lg ${color}`}>
              <Icon className="h-6 w-6" />
            </div>
            <h2 className="mb-2 text-xl font-bold text-gray-800">{title}</h2>
            <p className="text-gray-600">{text}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default DashboardPage
