import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchArticleBySlug } from '../store/slices/articlesSlice'
import { Eye, Calendar, Heart, MessageCircle, Share2 } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'

function ArticlePage() {
  const { slug } = useParams()
  const dispatch = useDispatch()
  const { currentArticle, loading } = useSelector((state) => state.articles)
  const { user } = useSelector((state) => state.auth)
  
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)
  const [isLiking, setIsLiking] = useState(false)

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

  if (loading) {
    return <div className="text-center py-12">جاري التحميل...</div>
  }

  if (!currentArticle) {
    return <div className="text-center py-12">المقال غير موجود</div>
  }

  return (
    <div className="max-w-4xl mx-auto">
      <article className="bg-white rounded-lg shadow-md p-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-4">{currentArticle.title}</h1>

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
              <div className="w-12 h-12 bg-gradient-to-br from-primary-600 to-accent-600 rounded-full flex items-center justify-center text-white text-lg font-bold">
                {currentArticle.author.displayName.charAt(0)}
              </div>
            )}
            
            {/* Author Info */}
            <div className="flex-1">
              <div className="flex items-center gap-2 text-gray-900 font-semibold">
                {currentArticle.author.displayName}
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
                className="bg-primary-100 text-primary-700 px-3 py-1 rounded-full text-sm"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <div
          className="prose max-w-none prose-img:rounded-lg prose-img:shadow-md prose-img:max-w-full prose-img:h-auto mb-8"
          dangerouslySetInnerHTML={{ __html: currentArticle.content }}
        />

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
                <span className="font-semibold">{currentArticle.viewCount.toLocaleString('ar-EG')}</span>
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
    </div>
  )
}

export default ArticlePage
