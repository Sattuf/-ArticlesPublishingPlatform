import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Heart } from 'lucide-react'
import api from '../../services/api'
import toast from 'react-hot-toast'

/**
 * زر الإعجاب (القلب) للمقالات
 * @param {number} articleId - معرف المقال
 * @param {number} initialCount - عدد الإعجابات الأولي
 * @param {string} size - حجم الزر: 'small' | 'medium' | 'large'
 * @param {boolean} showCount - إظهار عدد الإعجابات
 */
function LikeButton({ articleId, initialCount = 0, size = 'medium', showCount = true }) {
  const { user } = useSelector((state) => state.auth)
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(initialCount)
  const [isLiking, setIsLiking] = useState(false)

  useEffect(() => {
    if (user && articleId) {
      fetchReactionStatus()
    }
  }, [user, articleId])

  const fetchReactionStatus = async () => {
    try {
      const response = await api.get(`/articles/${articleId}/reactions`)
      setLiked(response.data.liked)
      setLikeCount(response.data.totalLikes)
    } catch (error) {
      console.error('Error fetching reaction status:', error)
      setLikeCount(initialCount)
    }
  }

  const handleLike = async (e) => {
    e.preventDefault() // منع التنقل إذا كان داخل Link
    e.stopPropagation()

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
      await api.post(`/articles/${articleId}/reactions`)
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

  // Size configurations
  const sizeClasses = {
    small: {
      button: 'px-3 py-1.5 text-xs',
      icon: 'w-3.5 h-3.5',
      badge: 'px-1.5 py-0.5 text-xs'
    },
    medium: {
      button: 'px-4 py-2 text-sm',
      icon: 'w-4 h-4',
      badge: 'px-2 py-0.5 text-sm'
    },
    large: {
      button: 'px-6 py-3 text-base',
      icon: 'w-5 h-5',
      badge: 'px-2 py-0.5 text-sm'
    }
  }

  const currentSize = sizeClasses[size] || sizeClasses.medium

  return (
    <button
      onClick={handleLike}
      disabled={isLiking}
      className={`flex items-center gap-2 rounded-xl font-semibold transition-all duration-200 ${
        liked
          ? 'bg-red-50 text-red-600 hover:bg-red-100'
          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
      } ${currentSize.button} disabled:opacity-50 disabled:cursor-not-allowed`}
      title={liked ? 'إلغاء الإعجاب' : 'إعجاب'}
    >
      <Heart
        className={`${currentSize.icon} transition-all ${
          liked ? 'fill-red-600' : ''
        }`}
      />
      {showCount && (
        <span className={`bg-white rounded-full ${currentSize.badge} font-bold`}>
          {likeCount.toLocaleString('en-US')}
        </span>
      )}
    </button>
  )
}

export default LikeButton
