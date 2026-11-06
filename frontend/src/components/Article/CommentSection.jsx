import { Link } from 'react-router-dom'
import { useState, useCallback, useEffect } from 'react'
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

  const canComment = Boolean(user)

  const fetchComments = useCallback(async () => {
    setLoading(true)
    try {
      const response = await api.get(`/articles/${articleId}/comments`)
      setComments(response.data)
    } catch (error) {
      console.error('Error fetching comments:', error)
    } finally {
      setLoading(false)
    }
  }, [articleId])

  useEffect(() => {
    fetchComments()
  }, [fetchComments])

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!newComment.trim()) {
      toast.error('Lütfen bir yorum yazın')
      return
    }

    if (newComment.length > 500) {
      toast.error('Yorum çok uzun (en fazla 500 karakter)')
      return
    }

    if (!canComment) {
      toast.error('Yorum yapmak için giriş yapmalısınız')
      return
    }

    setSubmitting(true)
    try {
      const response = await api.post(`/articles/${articleId}/comments`, {
        content: newComment
      })

      setComments([response.data, ...comments])
      setNewComment('')
      toast.success('Yorum eklendi')
    } catch (error) {
      console.error('Error creating comment:', error)
      toast.error(error.response?.data?.message || 'Yorum eklenirken hata oluştu')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (commentId) => {
    if (!window.confirm('Bu yorumu silmek istediğinizden emin misiniz?')) {
      return
    }

    try {
      await api.delete(`/commentsmanagement/${commentId}`)
      setComments(comments.filter(c => c.id !== commentId))
      toast.success('Yorum silindi')
    } catch (error) {
      console.error('Error deleting comment:', error)
      toast.error('Yorum silinirken hata oluştu')
    }
  }

  const canDeleteComment = (comment) => {
    if (!user) return false
    return user.userId === comment.user.id || user.role === 'Admin' || user.userId === authorId
  }

  return (
    <section className="mt-10 border-t border-line pt-8" aria-label="Yorumlar">
      <div className="flex items-center gap-2 mb-6">
        <MessageCircle className="w-6 h-6 text-primary-600" />
        <h2 className="font-display text-3xl text-ink">
          Yorumlar ({comments.length})
        </h2>
      </div>

      {/* Comment Form */}
      {user && canComment && (
        <form onSubmit={handleSubmit} className="mb-8">
          <div className="relative">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Yorumunuzu yazın... (en fazla 500 karakter)"
              className="w-full px-4 py-3 bg-surface text-ink border border-line rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
              rows="4"
              maxLength={500}
              disabled={submitting}
            />
            <div className="flex items-center justify-between mt-2">
              <span className={`text-sm ${newComment.length > 450 ? 'text-red-600' : 'text-ink-soft'}`}>
                {newComment.length} / 500
              </span>
              <button
                type="submit"
                disabled={submitting || !newComment.trim()}
                className="flex items-center gap-2 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <Send className="w-4 h-4" />
                {submitting ? 'Gönderiliyor...' : 'Gönder'}
              </button>
            </div>
          </div>
        </form>
      )}

      {!user && (
        <p className="mb-6 text-ink-soft">
          <Link to="/login" className="underline underline-offset-4">Giriş yap</Link>, ardından görüşünü paylaş.
        </p>
      )}

      {/* Comments List */}
      {loading ? (
        <div className="text-center py-8 text-ink-soft">Yorumlar yükleniyor...</div>
      ) : comments.length > 0 && (
        <div className="space-y-4">
          {comments.map((comment) => (
            <div
              key={comment.id}
              className="border border-line rounded-lg p-4 hover:bg-paper transition-colors"
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3 flex-1">
                  {/* User Avatar */}
                  <div className="w-10 h-10 bg-cobalt rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                    {comment.user.displayName.charAt(0)}
                  </div>

                  {/* Comment Content */}
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-ink">
                        {comment.user.displayName}
                      </span>
                      {comment.user.id === authorId && (
                        <span className="bg-primary-100 text-primary-700 text-xs px-2 py-0.5 rounded-full">
                          Yazar
                        </span>
                      )}
                      <span className="text-sm text-ink-soft">
                        {new Date(comment.createdAt).toLocaleDateString('tr-TR', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <p className="text-ink whitespace-pre-wrap">{comment.content}</p>
                  </div>
                </div>

                {/* Delete Button */}
                {canDeleteComment(comment) && (
                  <button
                    onClick={() => handleDelete(comment.id)}
                    className="text-red-600 hover:text-red-700 p-2 hover:bg-red-50 rounded-lg transition-colors"
                    title="Yorumu sil"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default CommentSection
