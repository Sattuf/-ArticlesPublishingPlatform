import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchArticleBySlug } from '../store/slices/articlesSlice'
import { Eye, Calendar, Heart, MessageCircle, Share2, Sparkles, Loader, CheckCircle, Copy } from 'lucide-react'
import api from '../services/api'
import aiService from '../services/aiService'
import toast from 'react-hot-toast'
import CommentSection from '../components/Article/CommentSection'

function ArticlePage() {
  const { slug } = useParams()
  const dispatch = useDispatch()
  const { currentArticle, loading } = useSelector((state) => state.articles)
  const { user } = useSelector((state) => state.auth)
  
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [isLiking, setIsLiking] = useState(false)
  
  // AI Summary states
  const [showSummary, setShowSummary] = useState(false)
  const [generatingSummary, setGeneratingSummary] = useState(false)
  const [summary, setSummary] = useState(null)

  useEffect(() => {
    dispatch(fetchArticleBySlug(slug))
  }, [dispatch, slug])

  // Fetch reaction status
  useEffect(() => {
    if (currentArticle && user) {
      fetchReactionStatus()
    }
  }, [currentArticle, user])

  const fetchReactionStatus = async () => {
    if (!currentArticle) return
    
    try {
      const response = await api.get(`/articles/${currentArticle.id}/reactions`)
      setLiked(response.data.liked)
      setLikeCount(response.data.totalLikes)
    } catch (error) {
      console.error('Error fetching reaction status:', error)
      // If not authenticated, just show the count
      setLikeCount(currentArticle.reactionsCount || 0)
    }
  }

  const handleLike = async () => {
    if (!user) {
      toast.error('يجب تسجيل الدخول للإعجاب بالمقال')
      return
    }

    if (isLiking) return

    setIsLiking(true)
    const previousLiked = liked
    const previousCount = likeCount

    // Optimistic update
    setLiked(!liked)
    setLikeCount(liked ? likeCount - 1 : likeCount + 1)

    try {
      await api.post(`/articles/${currentArticle.id}/reactions`)
    } catch (error) {
      console.error('Error toggling reaction:', error)
      // Revert on error
      setLiked(previousLiked)
      setLikeCount(previousCount)
      toast.error('حدث خطأ أثناء الإعجاب')
    } finally {
      setIsLiking(false)
    }
  }

  const handleGenerateSummary = async () => {
    if (generatingSummary) return
    
    setGeneratingSummary(true)
    try {
      // Extract text from HTML content
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = currentArticle.content
      const textContent = tempDiv.textContent || tempDiv.innerText || ''
      
      // Generate summary
      const summaryText = await aiService.generateSummary(textContent, 300)
      
      // Extract key points
      const keyPoints = await aiService.extractKeyPoints(textContent, 5)
      
      // Calculate stats
      const wordCount = textContent.split(/\s+/).length
      const charCount = textContent.length
      const summaryWordCount = summaryText.split(/\s+/).length
      const compressionRatio = ((1 - summaryWordCount / wordCount) * 100).toFixed(1)
      
      setSummary({
        text: summaryText,
        keyPoints: keyPoints,
        stats: {
          originalWords: wordCount,
          originalChars: charCount,
          summaryWords: summaryWordCount,
          compressionRatio: compressionRatio
        }
      })
      
      setShowSummary(true)
      toast.success('تم توليد الملخص بنجاح!')
    } catch (error) {
      console.error('Error generating summary:', error)
      toast.error('حدث خطأ في توليد الملخص')
    } finally {
      setGeneratingSummary(false)
    }
  }

  const copySummary = () => {
    if (summary) {
      navigator.clipboard.writeText(summary.text)
      toast.success('تم نسخ الملخص!')
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-16 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-4 text-gray-600">جاري تحميل المقال...</p>
        </div>
      </div>
    )
  }

  if (!currentArticle) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-50 text-primary-600 mb-4">
          <MessageCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">المقال غير موجود</h2>
        <p className="text-gray-600 mb-4">ربما تم حذفه أو تغيير رابط الوصول إليه.</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <article className="bg-white rounded-2xl shadow-soft p-6 md:p-8 lg:p-10">
        <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4 leading-tight">
          {currentArticle.title}
        </h1>

        {/* Author and Meta Info */}
        <div className="flex items-center justify-between mb-6 pb-6 border-b">
          <div className="flex items-center gap-4">
            {/* Author Avatar */}
            {currentArticle.author.profilePictureUrl ? (
              <img
                src={currentArticle.author.profilePictureUrl}
                alt={currentArticle.author.displayName}
                className="w-12 h-12 rounded-full object-cover border-2 border-gray-200"
              />
            ) : (
              <div className="w-12 h-12 bg-primary-600 rounded-full flex items-center justify-center text-white text-lg font-bold">
                {currentArticle.author.displayName.charAt(0)}
              </div>
            )}
            
	            {/* Author Info */}
	            <div className="flex-1">
	              <Link to={`/author/${currentArticle.author.id}`} className="flex items-center gap-2 text-gray-900 font-semibold hover:text-primary-600 transition-colors">
	                {currentArticle.author.displayName}
	              </Link>
                {currentArticle.author.promotedToAuthorAt && 
                 (new Date() - new Date(currentArticle.author.promotedToAuthorAt)) < 12 * 60 * 60 * 1000 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold rounded-full shadow-md">
                    <Sparkles size={10} />
                    <span>كاتب جديد</span>
                  </span>
                )}
              </div>
              {currentArticle.author.bio && (
                <p className="text-sm text-gray-600 mt-1 max-w-md" title={currentArticle.author.bio}>
                  {currentArticle.author.bio.length > 80 
                    ? `${currentArticle.author.bio.substring(0, 80)}...` 
                    : currentArticle.author.bio}
                </p>
              )}
            </div>
          </div>

          {/* Meta Info */}
          <div className="flex items-center gap-6 text-gray-600 text-sm">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {new Date(currentArticle.publishedAt).toLocaleDateString('ar-EG')}
            </span>
            <span className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              {currentArticle.viewCount} مشاهدة
            </span>
          </div>
        </div>

        {currentArticle.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-6">
            {currentArticle.tags.map((tag, index) => (
              <span
                key={index}
                className="bg-primary-50 text-primary-700 px-3 py-1 rounded-full text-sm"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div
          className="prose max-w-none prose-img:rounded-xl prose-img:shadow-soft prose-img:max-w-full prose-img:h-auto mb-10 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: currentArticle.content }}
        />

        {/* AI Summary Section */}
        <div className="border-t border-gray-200 pt-6 mt-10">
          <div className="bg-primary-50 rounded-2xl p-6 md:p-7 border border-primary-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-600 rounded-xl">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">ملخص ذكي بالذكاء الاصطناعي</h3>
                  <p className="text-sm text-gray-600">احصل على ملخص سريع للمقال مع النقاط الرئيسية</p>
                </div>
              </div>
              
              {!showSummary && (
                <button
                  onClick={handleGenerateSummary}
                  disabled={generatingSummary}
                  className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold shadow-md hover:shadow-lg"
                >
                  {generatingSummary ? (
                    <>
                      <Loader className="w-5 h-5 animate-spin" />
                      جاري التلخيص...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      توليد الملخص
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Summary Display */}
            {showSummary && summary && (
              <div className="space-y-4 animate-fadeIn">
                {/* Summary Text */}
                <div className="bg-white rounded-xl p-5 border border-primary-100">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-gray-800 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      الملخص
                    </h4>
                    <button
                      onClick={copySummary}
                      className="flex items-center gap-2 px-3 py-1 text-sm bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 transition-all"
                    >
                      <Copy className="w-4 h-4" />
                      نسخ
                    </button>
                  </div>
                  <p className="text-gray-700 leading-relaxed">{summary.text}</p>
                </div>

                {/* Key Points */}
                <div className="bg-white rounded-xl p-5 border border-primary-100">
                  <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary-600" />
                    النقاط الرئيسية
                  </h4>
                  <ul className="space-y-2">
                    {summary.keyPoints.map((point, index) => (
                      <li key={index} className="flex items-start gap-3 text-gray-700">
                        <span className="flex-shrink-0 w-6 h-6 bg-primary-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                          {index + 1}
                        </span>
                        <span className="flex-1">{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-white rounded-xl p-3 border border-primary-100 text-center">
                    <div className="text-2xl font-bold text-primary-600">{summary.stats.originalWords}</div>
                    <div className="text-xs text-gray-600">كلمة أصلية</div>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-primary-100 text-center">
                    <div className="text-2xl font-bold text-primary-600">{summary.stats.summaryWords}</div>
                    <div className="text-xs text-gray-600">كلمة في الملخص</div>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-primary-100 text-center">
                    <div className="text-2xl font-bold text-green-600">{summary.stats.compressionRatio}%</div>
                    <div className="text-xs text-gray-600">نسبة الضغط</div>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-primary-100 text-center">
                    <div className="text-2xl font-bold text-primary-600">{Math.ceil(summary.stats.summaryWords / 200)}</div>
                    <div className="text-xs text-gray-600">دقيقة قراءة</div>
                  </div>
                </div>

                {/* Regenerate Button */}
                <button
                  onClick={handleGenerateSummary}
                  disabled={generatingSummary}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 disabled:opacity-50 transition-all font-semibold"
                >
                  {generatingSummary ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      جاري إعادة التوليد...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      إعادة توليد الملخص
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Engagement Section */}
        <div className="border-t border-gray-200 pt-6 mt-8">
          <div className="flex items-center justify-between">
            {/* Like Button */}
            <button
              onClick={handleLike}
              disabled={isLiking}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${
                liked
                  ? 'bg-red-50 text-red-600 hover:bg-red-100'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <Heart
                className={`w-5 h-5 transition-all ${
                  liked ? 'fill-red-600' : ''
                }`}
              />
              <span>{liked ? 'أعجبني' : 'إعجاب'}</span>
              <span className="bg-white px-2 py-0.5 rounded-full text-sm">
                {likeCount}
              </span>
            </button>

            {/* Stats */}
            <div className="flex items-center gap-6 text-gray-600">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                <span className="font-semibold">{currentArticle.viewCount.toLocaleString('en-US')}</span>
                <span className="text-sm">مشاهدة</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5" />
                <span className="font-semibold">{currentArticle.commentsCount || 0}</span>
                <span className="text-sm">تعليق</span>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Comments Section */}
      <CommentSection 
        articleId={currentArticle.id} 
        authorId={currentArticle.author.id}
      />
    </div>
  )
}

export default ArticlePage
