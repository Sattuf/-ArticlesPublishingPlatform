import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchArticles, deleteArticle, updateArticleStatus } from '../../store/slices/articlesSlice'
import { Edit, Trash2, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { ArticleStatusLabels, ArticleStatusColors } from '../../constants/articleStatus'

function MyArticlesPage() {
  const dispatch = useDispatch()
  const { articles, loading } = useSelector((state) => state.articles)
  const { user } = useSelector((state) => state.auth)

  useEffect(() => {
    if (user) {
      dispatch(fetchArticles({ authorId: user.userId }))
    }
  }, [dispatch, user])

  const handleDelete = async (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المقال؟')) {
      const result = await dispatch(deleteArticle(id))
      if (deleteArticle.fulfilled.match(result)) {
        toast.success('تم حذف المقال')
      }
    }
  }

  const getStatusBadge = (status) => {
    return {
      text: ArticleStatusLabels[status] || 'غير معروف',
      class: ArticleStatusColors[status] || 'bg-gray-100 text-gray-700',
    }
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">جاري التحميل...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">مقالاتي</h1>
        <Link
          to="/dashboard/editor"
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 flex items-center gap-2"
        >
          <span>+</span>
          مقال جديد
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">العنوان</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">الحالة</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">المشاهدات</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">التاريخ</th>
              <th className="px-6 py-3 text-right text-sm font-medium text-gray-700">إجراءات</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {articles.map((article) => {
              const badge = getStatusBadge(article.status)
              return (
                <tr key={article.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-800">{article.title}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs ${badge.class}`}>
                      {badge.text}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{article.viewCount}</td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(article.createdAt).toLocaleDateString('ar-EG')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {article.status === 2 && (
                        <Link
                          to={`/article/${article.slug}`}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                          title="عرض"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      )}
                      <Link
                        to={`/dashboard/editor/${article.id}`}
                        className="p-2 text-green-600 hover:bg-green-50 rounded"
                        title="تعديل"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(article.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        title="حذف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {articles.length === 0 && (
          <div className="text-center py-12 text-gray-500">لا توجد مقالات</div>
        )}
      </div>
    </div>
  )
}

export default MyArticlesPage
