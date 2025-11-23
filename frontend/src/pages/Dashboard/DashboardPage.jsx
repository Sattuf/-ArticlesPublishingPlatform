import { Link } from 'react-router-dom'
import { PenTool, FileText } from 'lucide-react'

function DashboardPage() {

  return (
    <div>
      <h1 className="text-3xl font-bold text-gray-800 mb-8">لوحة التحكم</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <Link
          to="/dashboard/editor"
          className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center justify-center w-12 h-12 bg-primary-100 rounded-lg mb-4">
            <PenTool className="w-6 h-6 text-primary-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">مقال جديد</h2>
          <p className="text-gray-600">ابدأ بكتابة مقال جديد</p>
        </Link>

        <Link
          to="/dashboard/articles"
          className="bg-white p-6 rounded-lg shadow-md hover:shadow-lg transition-shadow"
        >
          <div className="flex items-center justify-center w-12 h-12 bg-green-100 rounded-lg mb-4">
            <FileText className="w-6 h-6 text-green-600" />
          </div>
          <h2 className="text-xl font-bold text-gray-800 mb-2">مقالاتي</h2>
          <p className="text-gray-600">إدارة مقالاتك المنشورة والمسودات</p>
        </Link>

      </div>
    </div>
  )
}

export default DashboardPage
