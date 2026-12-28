import { useState, useCallback, useEffect, useRef } from 'react'
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  createArticle,
  updateArticle,
  fetchArticleForEdit,
  updateDraft,
  clearDraft,
} from '../../store/slices/editorSlice'
import RichTextEditor from '../../components/Editor/RichTextEditor'
import AcademicAssistant from '../../components/Academic/AcademicAssistant'
import { htmlToText, textToHtml } from '../../components/Academic/textUtils'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { Save, Eye, FileText, BookOpen } from 'lucide-react'
import { ArticleStatus, ArticleVisibility } from '../../constants/articleStatus'
import { useTranslation } from 'react-i18next'

// Makale düzenleyici sayfası: yeni makale yazma veya mevcut makaleyi düzenleme,
// taslak olarak kaydetme ya da yayınlama.
function EditorPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const location = useLocation()
  // Yapay zekâ araçlarından gelen hazır içerik (varsa)
  const prefill = location.state?.prefill
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { draft, article, saving, loading, error } = useSelector((state) => state.editor)
  const { user } = useSelector((state) => state.auth)
  const draftRef = useRef(draft)
  draftRef.current = draft
  const [showPreview, setShowPreview] = useState(false)
  const [series, setSeries] = useState([])
  const [loadingSeries, setLoadingSeries] = useState(false)
  const [categories, setCategories] = useState([])

  // Yeni makale için temiz bir taslakla başla ya da düzenlenecek makaleyi yükle.
  // Sayfadan çıkarken tekrar temizlemek, eski makalenin bir sonraki "yeni makale"ye sızmasını önler.
  useEffect(() => {
    if (id) {
      dispatch(clearDraft())
      dispatch(fetchArticleForEdit(id))
    } else {
      dispatch(clearDraft())
      if (prefill) {
        dispatch(updateDraft(prefill))
      }
    }
    return () => {
      dispatch(clearDraft())
    }
  }, [id, dispatch, prefill])

  // Yalnızca adresteki kimlikle yüklenen makale düzenleniyor sayılır; diğer her durum yeni makaledir.
  const editingArticle = id && article && String(article.id) === String(id) ? article : null

  // Kategori listesini getir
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
      // Hata bildirimi gösterme, yalnızca kaydet
    } finally {
      setLoadingSeries(false)
    }
  }, [user?.userId])

  // Geçerli kullanıcının serilerini getir
  useEffect(() => {
    if (user?.userId) {
      fetchSeries()
    }
  }, [user, fetchSeries])

  // Makaleyi verilen durumla (taslak / yayında) kaydeder
  const handleSave = async (statusValue) => {
    const plainContent = (draft.content || '').replace(/<[^>]*>/g, '').trim()
    const hasMedia = /<(img|iframe|video)\b/i.test(draft.content || '')
    if (!draft.title.trim() || (!plainContent && !hasMedia)) {
      toast.error(t('editor.titleContentRequired'))
      return
    }

    const articleData = {
      title: draft.title,
      content: draft.content,
      excerpt: draft.excerpt,
      categoryId: draft.categoryId,
      tags: draft.tags,
      status: statusValue, // 0=Taslak, 1=İncelemede, 2=Yayında
      visibility: draft.visibility,
      isFeatured: draft.isFeatured,
      seriesId: draft.seriesId,
      seriesOrder: draft.seriesOrder,
    }

    let result
    if (editingArticle) {
      result = await dispatch(updateArticle({ id: editingArticle.id, articleData }))
    } else {
      result = await dispatch(createArticle(articleData))
    }

    if (createArticle.fulfilled.match(result) || updateArticle.fulfilled.match(result)) {
      const messages = {
        [ArticleStatus.Draft]: t('editor.savedDraft'),
        [ArticleStatus.UnderReview]: t('editor.sentForReview'),
        [ArticleStatus.Published]: t('editor.published'),
      }
      toast.success(messages[statusValue] || t('editor.saved'))
      dispatch(clearDraft())
      navigate('/dashboard/articles')
    } else {
      toast.error(result.payload || t('editor.saveFailed'))
    }
  }

  if (id && !loading && !editingArticle && error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error}</p>
        <Link to="/dashboard/articles" className="text-primary-600 hover:underline">{t('editor.backToMyArticles')}</Link>
      </div>
    )
  }

  if (loading || (id && !editingArticle)) {
    return <div className="text-center py-12">{t('common.loading')}</div>
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">
            {editingArticle ? t('editor.editTitle') : t('editor.newTitle')}
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <Eye className="w-5 h-5" />
              {showPreview ? t('editor.editor') : t('editor.preview')}
            </button>
            <button
              onClick={() => handleSave(ArticleStatus.Draft)}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              <FileText className="w-5 h-5" />
              {saving ? t('editor.saving') : t('editor.saveDraft')}
            </button>
            <button
              onClick={() => handleSave(ArticleStatus.Published)}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {saving ? t('editor.publishing') : t('editor.publish')}
            </button>
          </div>
        </div>

        {!showPreview ? (
          <div className="space-y-6">
            {/* Başlık */}
            <div>
              <label className="block text-gray-700 mb-2 font-medium">{t('editor.title')}</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => dispatch(updateDraft({ title: e.target.value }))}
                maxLength={200}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder={t('editor.titlePlaceholder')}
              />
            </div>

              {/* Kısa özet */}
              <div>
                <label className="block text-gray-700 mb-2 font-medium">{t('editor.excerpt')}</label>
                <textarea
                  value={draft.excerpt}
                  onChange={(e) => dispatch(updateDraft({ excerpt: e.target.value }))}
                  maxLength={500}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows="2"
                  placeholder={t('editor.excerptPlaceholder')}
                />
              </div>

              {/* Gelişmiş makale seçenekleri */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t pt-6">
                {/* Görünürlük */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">{t('editor.visibility')}</label>
                  <select
                    value={draft.visibility}
                    onChange={(e) => dispatch(updateDraft({ visibility: parseInt(e.target.value) }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value={ArticleVisibility.Public}>{t('editor.public')}</option>
                    <option value={ArticleVisibility.Private}>{t('editor.private')}</option>
                  </select>
                </div>

                {/* Kategori */}
                {categories.length > 0 && (
                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">{t('editor.category')}</label>
                    <select
                      value={draft.categoryId || ''}
                      onChange={(e) => dispatch(updateDraft({ categoryId: e.target.value ? parseInt(e.target.value) : null }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">{t('editor.noCategory')}</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Öne çıkarma (yalnızca yönetici) */}
                {user?.role === 'Admin' && (
                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">{t('editor.featured')}</label>
                    <div className="flex items-center h-full">
                      <input
                        type="checkbox"
                        checked={draft.isFeatured}
                        onChange={(e) => dispatch(updateDraft({ isFeatured: e.target.checked }))}
                        className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                      <span className="ms-2 text-gray-700">{t('editor.featureIt')}</span>
                    </div>
                  </div>
                )}

                {/* Makale serisi */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-gray-700 font-medium">{t('editor.series')}</label>
                    <Link
                      to="/dashboard/series"
                      className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                      title={t('editor.manageSeries')}
                    >
                      <BookOpen className="w-4 h-4" />
                      {t('editor.manage')}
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
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    disabled={loadingSeries}
                  >
                    <option value="">{t('editor.noSeries')}</option>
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
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder={t('editor.seriesOrder')}
                        min="1"
                        max="10"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {t('editor.seriesOrderHint')}
                      </p>
                    </div>
                  )}
                  {series.length === 0 && !loadingSeries && (
                    <p className="text-xs text-gray-500 mt-1">
                      {t('editor.noSeriesYet')} <Link to="/dashboard/series" className="text-primary-600 hover:underline">{t('editor.createSeries')}</Link>
                    </p>
                  )}
                </div>
              </div>

            {/* Etiketler */}
            <div>
              <label className="block text-gray-700 mb-2 font-medium">{t('editor.tags')}</label>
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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder={t('editor.tagsPlaceholder')}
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

            {/* İçerik */}
            <div>
              <label className="block text-gray-700 mb-2 font-medium">{t('editor.content')}</label>
              <RichTextEditor
                content={draft.content}
                onChange={(content) => dispatch(updateDraft({ content }))}
              />
              <p className="mt-2 text-sm text-gray-500">
                💡 {t('editor.hint')}
              </p>
            </div>

            {/* Akademik dil araçları (LLM) */}
            <AcademicAssistant
              tabs={['language', 'summary', 'concepts', 'quiz']}
              title={t('academic.writerTitle')}
              getSource={() => {
                const text = htmlToText(draftRef.current.content || '')
                return text ? { text } : null
              }}
              getText={() => htmlToText(draftRef.current.content || '')}
              onApply={(text) => {
                if (window.confirm(t('academic.editorApplyConfirm'))) {
                  dispatch(updateDraft({ content: textToHtml(text) }))
                }
              }}
            />
          </div>
        ) : (
          <div className="border border-gray-300 rounded-lg p-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-4">{draft.title || t('editor.untitled')}</h2>
            {draft.excerpt && <p className="text-gray-600 mb-6">{draft.excerpt}</p>}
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
              dir="auto"
              dangerouslySetInnerHTML={{ __html: draft.content }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default EditorPage
