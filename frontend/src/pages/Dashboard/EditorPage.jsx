import { useState, useCallback, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  createArticle,
  updateArticle,
  fetchArticleForEdit,
  updateDraft,
  clearDraft,
} from '../../store/slices/editorSlice'
import RichTextEditor from '../../components/Editor/RichTextEditor'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { Save, Eye, FileText, BookOpen } from 'lucide-react'
import { ArticleStatus, ArticleVisibility } from '../../constants/articleStatus'

function EditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { draft, article, saving, loading } = useSelector((state) => state.editor)
  const { user } = useSelector((state) => state.auth)
  const [showPreview, setShowPreview] = useState(false)
  const [series, setSeries] = useState([])
  const [loadingSeries, setLoadingSeries] = useState(false)
  const [categories, setCategories] = useState([])

  useEffect(() => {
      if (id) {
        dispatch(fetchArticleForEdit(id))
      } else {
        dispatch(clearDraft())
      }
    }, [id, dispatch])

    // Update draft when article is loaded for editing
    useEffect(() => {
      if (article && id) {
        dispatch(updateDraft({
          visibility: article.visibility,
          isFeatured: article.isFeatured,
          seriesId: article.seriesInfo?.id || null,
          seriesOrder: article.seriesInfo?.order || null,
        }))
      }
    }, [article, id, dispatch])

  useEffect(() => {
    api.get('/categories')
      .then((response) => setCategories(response.data))
      .catch((error) => console.error('Error fetching categories:', error))
  }, [])

  const fetchSeries = useCallback(async () => {
    setLoadingSeries(true)
    try {
      const response = await api.get(`/series/author/${user.userId}`)
      setSeries(response.data)
    } catch (error) {
      console.error('Error fetching series:', error)
      // Don't show error toast, just log it
    } finally {
      setLoadingSeries(false)
    }
  }, [user?.userId])

  // Fetch series for the current user
  useEffect(() => {
    if (user?.userId) {
      fetchSeries()
    }
  }, [user, fetchSeries])

  const handleSave = async (statusValue) => {
    if (!draft.title || !draft.content) {
      toast.error('Lütfen başlık ve içerik girin')
      return
    }

    const articleData = {
      title: draft.title,
      content: draft.content,
      excerpt: draft.excerpt,
      categoryId: draft.categoryId,
      tags: draft.tags,
      status: statusValue, // 0=Draft, 1=UnderReview, 2=Published
      visibility: draft.visibility,
      isFeatured: draft.isFeatured,
      seriesId: draft.seriesId,
      seriesOrder: draft.seriesOrder,
    }

    let result
    if (article) {
      result = await dispatch(updateArticle({ id: article.id, articleData }))
    } else {
      result = await dispatch(createArticle(articleData))
    }

    if (createArticle.fulfilled.match(result) || updateArticle.fulfilled.match(result)) {
      const messages = {
        [ArticleStatus.Draft]: 'Makale taslak olarak kaydedildi',
        [ArticleStatus.UnderReview]: 'Makale incelemeye gönderildi',
        [ArticleStatus.Published]: 'Makale yayımlandı',
      }
      toast.success(messages[statusValue] || 'Makale kaydedildi')

      // Navigate after a short delay to ensure toast is visible
      setTimeout(() => {
        navigate('/dashboard/articles')
      }, 500)
    } else {
      // Handle error
      toast.error(result.payload || 'Makale kaydedilirken hata oluştu')
    }
  }

  if (loading) {
    return <div className="text-center py-12">Yükleniyor...</div>
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-surface rounded-lg shadow-md p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-ink">
            {article ? 'Makaleyi düzenle' : 'Yeni makale'}
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center gap-2 px-4 py-2 border border-line rounded-lg hover:bg-paper"
            >
              <Eye className="w-5 h-5" />
              {showPreview ? 'Düzenleyici' : 'Önizleme'}
            </button>
            <button
              onClick={() => handleSave(ArticleStatus.Draft)}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 border border-line text-ink rounded-lg hover:bg-paper disabled:opacity-50"
            >
              <FileText className="w-5 h-5" />
              {saving ? 'Kaydediliyor...' : 'Taslak olarak kaydet'}
            </button>
            <button
              onClick={() => handleSave(ArticleStatus.Published)}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {saving ? 'Yayımlanıyor...' : 'Makaleyi yayımla'}
            </button>
          </div>
        </div>

        {!showPreview ? (
          <div className="space-y-6">
            {/* العنوان */}
            <div>
              <label className="block text-ink mb-2 font-medium">Başlık</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => dispatch(updateDraft({ title: e.target.value }))}
                className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Makale başlığı..."
              />
            </div>

              {/* الملخص */}
              <div>
                <label className="block text-ink mb-2 font-medium">Özet (isteğe bağlı)</label>
                <textarea
                  value={draft.excerpt}
                  onChange={(e) => dispatch(updateDraft({ excerpt: e.target.value }))}
                  className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows="2"
                  placeholder="Makale için kısa özet..."
                />
              </div>

              {/* خيارات المقال المتقدمة */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t pt-6">
                {/* الرؤية */}
                <div>
                  <label className="block text-ink mb-2 font-medium">Görünürlük</label>
                  <select
                    value={draft.visibility}
                    onChange={(e) => dispatch(updateDraft({ visibility: parseInt(e.target.value) }))}
                    className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value={ArticleVisibility.Public}>Herkese açık</option>
                    <option value={ArticleVisibility.Private}>Özel</option>
                  </select>
                </div>

                {/* التصنيف */}
                {categories.length > 0 && (
                  <div>
                    <label className="block text-ink mb-2 font-medium">Kategori</label>
                    <select
                      value={draft.categoryId || ''}
                      onChange={(e) => dispatch(updateDraft({ categoryId: e.target.value ? parseInt(e.target.value) : null }))}
                      className="w-full px-4 py-2 border border-line rounded-lg"
                    >
                      <option value="">Kategorisiz</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* تمييز المقال */}
                {user?.role === 'Admin' && (
                  <div>
                    <label className="block text-ink mb-2 font-medium">Öne çıkan makale</label>
                    <div className="flex items-center h-full">
                      <input
                        type="checkbox"
                        checked={draft.isFeatured}
                        onChange={(e) => dispatch(updateDraft({ isFeatured: e.target.checked }))}
                        className="w-5 h-5 text-primary-600 border-line rounded focus:ring-primary-500"
                      />
                      <span className="mr-2 text-ink">Öne çıkar</span>
                    </div>
                  </div>
                )}

                {/* سلسلة المقالات */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-ink font-medium">Makale serisi (isteğe bağlı)</label>
                    <Link
                      to="/dashboard/series"
                      className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                      title="Serileri yönet"
                    >
                      <BookOpen className="w-4 h-4" />
                      Yönet
                    </Link>
                  </div>
                  <select
                    value={draft.seriesId || ''}
                    onChange={(e) => {
                      const seriesId = e.target.value ? parseInt(e.target.value) : null
                      dispatch(updateDraft({ 
                        seriesId,
                        seriesOrder: seriesId ? draft.seriesOrder : null
                      }))
                    }}
                    className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    disabled={loadingSeries}
                  >
                    <option value="">Seri yok</option>
                    {series.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                  {draft.seriesId && (
                    <div className="mt-2">
                      <input
                        type="number"
                        value={draft.seriesOrder || ''}
                        onChange={(e) => dispatch(updateDraft({ seriesOrder: parseInt(e.target.value) || null }))}
                        className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="Makalenin serideki sırası (1-10)"
                        min="1"
                        max="10"
                      />
                      <p className="text-xs text-ink-soft mt-1">
                        Bu makalenin serideki sırasını belirleyin (1-10)
                      </p>
                    </div>
                  )}
                  {series.length === 0 && !loadingSeries && (
                    <p className="text-xs text-ink-soft mt-1">
                      Seri yok. <Link to="/dashboard/series" className="text-primary-600 hover:underline">Yeni seri oluştur</Link>
                    </p>
                  )}
                </div>
              </div>

            {/* الوسوم */}
            <div>
              <label className="block text-ink mb-2 font-medium">Etiketler (virgülle ayırın)</label>
              <input
                type="text"
                value={draft.tags.join(', ')}
                onChange={(e) =>
                  dispatch(
                    updateDraft({
                      tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean),
                    })
                  )
                }
                className="w-full px-4 py-2 border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="teknoloji, yazılım, geliştirme"
              />
              {draft.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {draft.tags.map((tag, index) => (
                    <span key={index} className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* المحتوى */}
            <div>
              <label className="block text-ink mb-2 font-medium">İçerik</label>
              <RichTextEditor
                content={draft.content}
                onChange={(content) => dispatch(updateDraft({ content }))}
              />
              <p className="mt-2 text-sm text-ink-soft">
                💡 Önce içeriği yazın. Başlık, özet ve etiket önerileri için Yapay Zekâ Araçları sayfasını kullanabilirsiniz.
              </p>
            </div>
          </div>
        ) : (
          <div className="border border-line rounded-lg p-6">
            <h2 className="text-3xl font-bold text-ink mb-4">{draft.title || 'Başlıksız'}</h2>
            {draft.excerpt && <p className="text-ink-soft mb-6">{draft.excerpt}</p>}
            {draft.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-6">
                {draft.tags.map((tag, index) => (
                  <span
                    key={index}
                    className="bg-primary-100 text-primary-700 px-3 py-1 rounded-full text-sm"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
            <div
              className="prose max-w-none prose-img:rounded-lg prose-img:shadow-md prose-img:max-w-full prose-img:h-auto"
              dangerouslySetInnerHTML={{ __html: draft.content }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default EditorPage
