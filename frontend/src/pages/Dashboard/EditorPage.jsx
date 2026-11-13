import { useState, useCallback, useEffect, useRef } from 'react'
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
import AcademicAssistant from '../../components/Academic/AcademicAssistant'
import { htmlToText, textToHtml } from '../../components/Academic/textUtils'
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
  const draftRef = useRef(draft)
  draftRef.current = draft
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
      toast.error('يرجى إدخال العنوان والمحتوى')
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
        [ArticleStatus.Draft]: 'تم حفظ المقال كمسودة',
        [ArticleStatus.UnderReview]: 'تم إرسال المقال للمراجعة',
        [ArticleStatus.Published]: 'تم نشر المقال بنجاح',
      }
      toast.success(messages[statusValue] || 'تم حفظ المقال')

      // Navigate after a short delay to ensure toast is visible
      setTimeout(() => {
        navigate('/dashboard/articles')
      }, 500)
    } else {
      // Handle error
      toast.error(result.payload || 'حدث خطأ أثناء حفظ المقال')
    }
  }

  if (loading) {
    return <div className="text-center py-12">جاري التحميل...</div>
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold text-gray-800">
            {article ? 'تعديل المقال' : 'مقال جديد'}
          </h1>
          <div className="flex gap-2">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <Eye className="w-5 h-5" />
              {showPreview ? 'المحرر' : 'معاينة'}
            </button>
            <button
              onClick={() => handleSave(ArticleStatus.Draft)}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              <FileText className="w-5 h-5" />
              {saving ? 'جاري الحفظ...' : 'حفظ كمسودة'}
            </button>
            <button
              onClick={() => handleSave(ArticleStatus.Published)}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              {saving ? 'جاري النشر...' : 'نشر المقال'}
            </button>
          </div>
        </div>

        {!showPreview ? (
          <div className="space-y-6">
            {/* العنوان */}
            <div>
              <label className="block text-gray-700 mb-2 font-medium">العنوان</label>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => dispatch(updateDraft({ title: e.target.value }))}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="عنوان المقال..."
              />
            </div>

              {/* الملخص */}
              <div>
                <label className="block text-gray-700 mb-2 font-medium">ملخص (اختياري)</label>
                <textarea
                  value={draft.excerpt}
                  onChange={(e) => dispatch(updateDraft({ excerpt: e.target.value }))}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  rows="2"
                  placeholder="ملخص قصير للمقال..."
                />
              </div>

              {/* خيارات المقال المتقدمة */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t pt-6">
                {/* الرؤية */}
                <div>
                  <label className="block text-gray-700 mb-2 font-medium">رؤية المقال</label>
                  <select
                    value={draft.visibility}
                    onChange={(e) => dispatch(updateDraft({ visibility: parseInt(e.target.value) }))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  >
                    <option value={ArticleVisibility.Public}>عام (Public)</option>
                    <option value={ArticleVisibility.Private}>خاص (Private)</option>
                  </select>
                </div>

                {/* التصنيف */}
                {categories.length > 0 && (
                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">التصنيف</label>
                    <select
                      value={draft.categoryId || ''}
                      onChange={(e) => dispatch(updateDraft({ categoryId: e.target.value ? parseInt(e.target.value) : null }))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    >
                      <option value="">بدون تصنيف</option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* تمييز المقال */}
                {user?.role === 'Admin' && (
                  <div>
                    <label className="block text-gray-700 mb-2 font-medium">مقالة مميزة (نجمة)</label>
                    <div className="flex items-center h-full">
                      <input
                        type="checkbox"
                        checked={draft.isFeatured}
                        onChange={(e) => dispatch(updateDraft({ isFeatured: e.target.checked }))}
                        className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                      />
                      <span className="ml-2 text-gray-700">تمييز المقالة</span>
                    </div>
                  </div>
                )}

                {/* سلسلة المقالات */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-gray-700 font-medium">سلسلة المقالات (اختياري)</label>
                    <Link
                      to="/dashboard/series"
                      className="text-sm text-primary-600 hover:text-primary-700 flex items-center gap-1"
                      title="إدارة السلاسل"
                    >
                      <BookOpen className="w-4 h-4" />
                      إدارة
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
                    <option value="">لا توجد سلسلة</option>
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
                        placeholder="ترتيب المقالة في السلسلة (1-10)"
                        min="1"
                        max="10"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        حدد ترتيب هذه المقالة في السلسلة (1-10)
                      </p>
                    </div>
                  )}
                  {series.length === 0 && !loadingSeries && (
                    <p className="text-xs text-gray-500 mt-1">
                      لا توجد سلاسل. <Link to="/dashboard/series" className="text-primary-600 hover:underline">أنشئ سلسلة جديدة</Link>
                    </p>
                  )}
                </div>
              </div>

            {/* الوسوم */}
            <div>
              <label className="block text-gray-700 mb-2 font-medium">الوسوم (مفصولة بفاصلة)</label>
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
                placeholder="تقنية, برمجة, تطوير"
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
              <label className="block text-gray-700 mb-2 font-medium">المحتوى</label>
              <RichTextEditor
                content={draft.content}
                onChange={(content) => dispatch(updateDraft({ content }))}
              />
              <p className="mt-2 text-sm text-gray-500">
                💡 اكتب المحتوى أولاً، ثم استخدم أزرار الذكاء الاصطناعي أعلاه لتوليد العنوان والملخص والوسوم
              </p>
            </div>

            {/* Academic language tools (LLM) */}
            <AcademicAssistant
              tabs={['language', 'summary', 'concepts', 'quiz']}
              title="مساعد الكتابة الأكاديمية"
              getSource={() => {
                const text = htmlToText(draftRef.current.content || '')
                return text ? { text } : null
              }}
              getText={() => htmlToText(draftRef.current.content || '')}
              onApply={(text) => {
                if (window.confirm('سيُستبدل محتوى المقال بالنص الناتج (مع فقدان التنسيق). هل تريد المتابعة؟')) {
                  dispatch(updateDraft({ content: textToHtml(text) }))
                }
              }}
            />
          </div>
        ) : (
          <div className="border border-gray-300 rounded-lg p-6">
            <h2 className="text-3xl font-bold text-gray-800 mb-4">{draft.title || 'بدون عنوان'}</h2>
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
              dangerouslySetInnerHTML={{ __html: draft.content }}
            />
          </div>
        )}
      </div>
    </div>
  )
}

export default EditorPage
