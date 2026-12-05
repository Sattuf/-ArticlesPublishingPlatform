// "Makalelerim" sayfası: yazarın kendi makalelerini durumlarıyla listeler, düzenleme ve silme sağlar.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { fetchArticles, deleteArticle } from '../../store/slices/articlesSlice'
import { Edit, Trash2, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import { ArticleStatus, ArticleStatusColors } from '../../constants/articleStatus'
import Pagination from '../../components/Common/Pagination'
import { localeOf } from '../../i18n'

const PAGE_SIZE = 20

function MyArticlesPage() {
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const { articles, loading, totalCount } = useSelector((state) => state.articles)
  const { user } = useSelector((state) => state.auth)
  const [page, setPage] = useState(1)
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)

  // Sayfa değiştiğinde yalnızca bu yazarın makalelerini getir
  useEffect(() => {
    if (user?.userId) {
      dispatch(fetchArticles({ authorId: user.userId, page, pageSize: PAGE_SIZE }))
    }
  }, [dispatch, user?.userId, page])

  const handleDelete = async (id) => {
    if (window.confirm(t('myArticles.confirmDelete'))) {
      const result = await dispatch(deleteArticle(id))
      if (deleteArticle.fulfilled.match(result)) {
        toast.success(t('myArticles.deleted'))
      } else {
        toast.error(result.payload || t('myArticles.deleteFailed'))
      }
    }
  }

  // Durum rozeti için metin ve renk
  const getStatusBadge = (status) => ({
    text: t(`status.${status}`, { defaultValue: t('status.unknown') }),
    class: ArticleStatusColors[status] || 'bg-gray-100 text-gray-700',
  })

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">{t('common.loading')}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800">{t('myArticles.title')}</h1>
        <Link
          to="/dashboard/editor"
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 flex items-center gap-2"
        >
          <span>+</span>
          {t('myArticles.newArticle')}
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('myArticles.colTitle')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('myArticles.colStatus')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('myArticles.colViews')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('myArticles.colDate')}</th>
              <th className="px-6 py-3 text-start text-sm font-medium text-gray-700">{t('myArticles.colActions')}</th>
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
                    {new Date(article.createdAt).toLocaleDateString(localeOf(i18n.language))}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {article.status === ArticleStatus.Published && (
                        <Link
                          to={`/article/${article.slug}`}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                          title={t('common.view')}
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      )}
                      <Link
                        to={`/dashboard/editor/${article.id}`}
                        className="p-2 text-green-600 hover:bg-green-50 rounded"
                        title={t('common.edit')}
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(article.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        title={t('common.delete')}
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
          <div className="text-center py-12 text-gray-500">{t('myArticles.empty')}</div>
        )}
      </div>

      <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
    </div>
  )
}

export default MyArticlesPage
