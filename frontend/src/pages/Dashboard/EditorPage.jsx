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
import aiService from '../../services/aiService'
import toast from 'react-hot-toast'
import { Save, Eye, FileText, Sparkles, Loader } from 'lucide-react'
import { ArticleStatus } from '../../constants/articleStatus'

function EditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { draft, article, saving, loading } = useSelector((state) => state.editor)
  const [showPreview, setShowPreview] = useState(false)
  const [generatingTitle, setGeneratingTitle] = useState(false)
  const [generatingSummary, setGeneratingSummary] = useState(false)
  const [generatingTags, setGeneratingTags] = useState(false)
  const [suggestedTitles, setSuggestedTitles] = useState([])
  const [showTitleSuggestions, setShowTitleSuggestions] = useState(false)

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

  const generateTitles = async () => {
    if (!draft.content || draft.content.length < 100) {
      toast.error('اكتب محتوى كافٍ أولاً (100 حرف على الأقل)');
      return;
    }
    
    setGeneratingTitle(true);
    try {
      const titles = await aiService.generateTitles(draft.content, 5);
      setSuggestedTitles(titles);
      setShowTitleSuggestions(true);
      toast.success('تم توليد 5 عناوين مقترحة!');
    } catch (error) {
      toast.error('حدث خطأ في توليد العناوين');
    } finally {
      setGeneratingTitle(false);
    }
  };

  const generateSummary = async () => {
    if (!draft.content || draft.content.length < 100) {
      toast.error('اكتب محتوى كافٍ أولاً (100 حرف على الأقل)');
      return;
    }
    
    setGeneratingSummary(true);
    try {
      const summary = await aiService.generateSummary(draft.content, 200);
      dispatch(updateDraft({ excerpt: summary }));
      toast.success('تم توليد الملخص تلقائياً!');
    } catch (error) {
      toast.error('حدث خطأ في توليد الملخص');
    } finally {
      setGeneratingSummary(false);
    }
  };

  const generateTags = async () => {
    if (!draft.content || draft.content.length < 100) {
      toast.error('اكتب محتوى كافٍ أولاً (100 حرف على الأقل)');
      return;
    }
    
    setGeneratingTags(true);
    try {
      const tags = await aiService.suggestTags(draft.content, 10);
      dispatch(updateDraft({ tags }));
      toast.success('تم اقتراح 10 وسوم!');
    } catch (error) {
      toast.error('حدث خطأ في اقتراح الوسوم');
    } finally {
      setGeneratingTags(false);
    }
  };

  const selectTitle = (title) => {
    dispatch(updateDraft({ title }));
    setShowTitleSuggestions(false);
    toast.success('تم اختيار العنوان!');
  };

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
