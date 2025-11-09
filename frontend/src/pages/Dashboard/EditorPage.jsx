import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import {
  createArticle,
  updateArticle,
  fetchArticleForEdit,
  updateDraft,
  clearDraft,
} from '../../store/slices/editorSlice'
import RichTextEditor from '../../components/Editor/RichTextEditor'
import toast from 'react-hot-toast'
import { Save, Eye, Send, FileText } from 'lucide-react'
import { ArticleStatus } from '../../constants/articleStatus'

function EditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { draft, article, saving, loading } = useSelector((state) => state.editor)
  const [showPreview, setShowPreview] = useState(false)

  useEffect(() => {
    if (id) {
      dispatch(fetchArticleForEdit(id))
    } else {
      dispatch(clearDraft())
    }
  }, [id, dispatch])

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
    <div className="max-w-5xl mx-auto">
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
              onClick={() => handleSave(ArticleStatus.UnderReview)}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50"
            >
              <Send className="w-5 h-5" />
              {saving ? 'جاري الإرسال...' : 'إرسال للمراجعة'}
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
            </div>

            <div>
              <label className="block text-gray-700 mb-2 font-medium">المحتوى</label>
              <RichTextEditor
                content={draft.content}
                onChange={(content) => dispatch(updateDraft({ content }))}
              />
            </div>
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
