import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { MessageCircle, Send, Trash2 } from 'lucide-react'
import api from '../../services/api'
import toast from 'react-hot-toast'

function CommentSection({ articleId, authorId }) {
  const { user } = useSelector((state) => state.auth)
  const [comments, setComments] = useState([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  // التحقق من صلاحية التعليق (كاتب المقال أو مدير)
  const canComment = user && (user.id === authorId || user.role === 'Admin')

  useEffect(() => {
    fetchComments()
  }, [articleId])

  const fetchComments = async () => {
    setLoading(true)
    try {
      const response = await api.get(`/articles/${articleId}/comments`)
      setComments(response.data)
    } catch (error) {
      console.error('Error fetching comments:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!newComment.trim()) {
      toast.error('الرجاء كتابة تعليق')
      return
    }

    if (newComment.length > 500) {
      toast.error('التعليق طويل جداً (الحد الأقصى 500 حرف)')
      return
    }

    if (!canComment) {
      toast.error('فقط كاتب المقال أو المدير يمكنه التعليق')
      return
    }

    setSubmitting(true)
    try {
      const response = await api.post(`/articles/${articleId}/comments`, {
        content: newComment
      })
      
      setComments([response.data, ...comments])
      setNewComment('')
      toast.success('تم إضافة التعليق بنجاح')
    } catch (error) {
      console.error('Error creating comment:', error)
      toast.error(error.response?.data?.message || 'حدث خطأ أثناء إضافة التعليق')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (commentId) => {
    if (!window.confirm('هل أنت متأكد من حذف هذا التعليق؟')) {
      return
    }

    try {
      await api.delete(`/commentsmanagement/${commentId}`)
      setComments(comments.filter(c => c.id !== commentId))
      toast.success('تم حذف التعليق بنجاح')
    } catch (error) {
      console.error('Error deleting comment:', error)
      toast.error('حدث خطأ أثناء حذف التعليق')
    }
  }

  const canDeleteComment = (comment) => {
    if (!user) return false
    return user.id === comment.user.id || user.role === 'Admin' || user.id === authorId
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mt-8">
      <div className="flex items-center gap-2 mb-6">
        <MessageCircle className="w-6 h-6 text-primary-600" />
        <h2 className="text-2xl font-bold text-gray-800">
          التعليقات ({comments.length})
        </h2>
      </div>

      {/* Comment Form */}
      {user && canComment && (
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="relative">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="اكتب تعليقك هنا... (الحد الأقصى 500 حرف)"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              rows="4"
              maxLength={500}
              disabled={submitting}
            />
            <div className="flex items-center justify-between mt-2">
              <span className={`text-sm ${newComment.length > 450 ? 'text-red-600' : 'text-gray-500'}`}>
                {newComment.length} / 500
              </span>
              <button
                type="submit"
                disabled={submitting || !newComment.trim()}
                className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'جاري الإرسال...' : 'إرسال'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="text-center py-8 text-gray-500">جاري تحميل التعليقات...</div>
      ) : comments.length > 0 && (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  {/* User Avatar */}
                  <div className="w-10 h-10 bg-gradient-to-br from-primary-600 to-accent-600 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                    {comment.user.displayName.charAt(0)}
                  </div>
                  
                  {/* Comment Content */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-gray-800">
                        {comment.user.displayName}
                      </span>
                      {comment.user.id === authorId && (
                        <span className="bg-primary-100 text-primary-700 text-xs px-2 py-0.5 rounded-full">
                          الكاتب
                        </span>
                      )}
                      <span className="text-sm text-gray-500">
                        {new Date(comment.createdAt).toLocaleDateString('ar-EG', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <p className="text-gray-700 whitespace-pre-wrap">{comment.content}</p>
                  </div>
                </div>

                {/* Delete Button */}
                {canDeleteComment(comment) && (
                  <button
                    onClick={() => handleDelete(comment.id)}
                    className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                    title="حذف التعليق"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default CommentSection
