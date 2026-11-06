import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchArticles, deleteArticle } from '../../store/slices/articlesSlice'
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
    if (window.confirm('Bu makaleyi silmek istediğinizden emin misiniz?')) {
      const result = await dispatch(deleteArticle(id))
      if (deleteArticle.fulfilled.match(result)) {
        toast.success('Makale silindi')
      }
    }
  }

  const getStatusBadge = (status) => {
    return {
      text: ArticleStatusLabels[status] || 'Bilinmiyor',
      class: ArticleStatusColors[status] || 'bg-paper text-ink',
    }
  }

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
        <p className="mt-4 text-ink-soft">Yükleniyor...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-ink">Makalelerim</h1>
        <Link
          to="/dashboard/editor"
          className="bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 flex items-center gap-2"
        >
          <span>+</span>
          Yeni makale
        </Link>
      </div>

      <div className="bg-surface rounded-lg shadow-md overflow-hidden">
        <table className="w-full">
          <thead className="bg-paper border-b">
            <tr>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">Başlık</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">Durum</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">Görüntülenme</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">Tarih</th>
              <th className="px-6 py-3 text-left text-sm font-medium text-ink">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {articles.map((article) => {
              const badge = getStatusBadge(article.status)
              return (
                <tr key={article.id} className="hover:bg-paper">
                  <td className="px-6 py-4">
                    <div className="font-medium text-ink">{article.title}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs ${badge.class}`}>
                      {badge.text}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-ink-soft">{article.viewCount}</td>
                  <td className="px-6 py-4 text-ink-soft">
                    {new Date(article.createdAt).toLocaleDateString('tr-TR')}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2">
                      {article.status === 2 && (
                        <Link
                          to={`/article/${article.slug}`}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                          title="Görüntüle"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                      )}
                      <Link
                        to={`/dashboard/editor/${article.id}`}
                        className="p-2 text-green-600 hover:bg-green-50 rounded"
                        title="Düzenle"
                      >
                        <Edit className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(article.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded"
                        title="Sil"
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
          <div className="text-center py-12 text-ink-soft">Makale yok</div>
        )}
      </div>
    </div>
  )
}

export default MyArticlesPage
