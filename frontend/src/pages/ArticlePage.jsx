import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchArticleBySlug } from '../store/slices/articlesSlice'
import { Eye, Calendar, Clock, Heart, MessageCircle, Sparkles } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import CommentSection from '../components/Article/CommentSection'
import { useTranslation } from 'react-i18next'
import { localeOf } from '../i18n'
import AcademicAssistant from '../components/Academic/AcademicAssistant'
import ReadingLayout from '../components/Reading/ReadingLayout'

// Makale okuma sayfası: içerik, yazar bilgisi, beğeni, yapay zekâ özeti ve yorumlar.
function ArticlePage() {
  const { t, i18n } = useTranslation()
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

  const fetchReactionStatus = useCallback(async () => {
    if (!currentArticle) return

    try {
      const response = await api.get(`/articles/${currentArticle.id}/reactions`)
      setLiked(response.data.liked)
      setLikeCount(response.data.totalLikes)
    } catch (error) {
      console.error('Error fetching reaction status:', error)
      // Giriş yapılmamışsa yalnızca beğeni sayısını göster
      setLikeCount(currentArticle.reactionsCount || 0)
    }
  }, [currentArticle])

  // Kullanıcının beğeni durumunu getir
  useEffect(() => {
    if (currentArticle && user) {
      fetchReactionStatus()
    }
  }, [currentArticle, user, fetchReactionStatus])

  const handleLike = async () => {
    if (!user) {
      toast.error(t('article.loginToLike'))
      return
    }

    if (isLiking) return

    setIsLiking(true)
    const previousLiked = liked
    const previousCount = likeCount

    // İyimser güncelleme: sunucu yanıtını beklemeden arayüzü güncelle
    setLiked(!liked)
    setLikeCount(liked ? likeCount - 1 : likeCount + 1)

    try {
      await api.post(`/articles/${currentArticle.id}/reactions`)
    } catch (error) {
      console.error('Error toggling reaction:', error)
      // Hata olursa eski duruma dön
      setLiked(previousLiked)
      setLikeCount(previousCount)
      toast.error(t('article.likeFailed'))
    } finally {
      setIsLiking(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-32 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-4 text-gray-600">{t('article.loading')}</p>
        </div>
      </div>
    )
  }

  if (!currentArticle) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-24 text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-50 text-primary-600 mb-4">
          <MessageCircle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('articles.notFound')}</h2>
        <p className="text-gray-600 mb-4">{t('article.notFoundHint')}</p>
      </div>
    )
  }

  const author = currentArticle.author
  const isNewAuthor = author.promotedToAuthorAt && new Date() - new Date(author.promotedToAuthorAt) < 12 * 60 * 60 * 1000
  const num = (n) => (n || 0).toLocaleString(localeOf(i18n.language))

  return (
    <ReadingLayout
      html={currentArticle.content}
      minutes={currentArticle.readingMinutes || 1}
      eyebrow={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {currentArticle.category?.name && <span className="font-semibold uppercase tracking-[0.14em] text-[var(--r-acc)]">{currentArticle.category.name}</span>}
          {currentArticle.seriesInfo && <span>{currentArticle.seriesInfo.title} · {num(currentArticle.seriesInfo.order)}</span>}
        </span>
      }
      header={
        <>
          <h1 dir="auto" className="font-display text-4xl font-bold leading-[1.15] md:text-5xl">{currentArticle.title}</h1>
          {currentArticle.excerpt && <p dir="auto" className="mt-5 font-serif text-2xl leading-snug text-[var(--r-mut)]">{currentArticle.excerpt}</p>}
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link to={`/author/${author.id}`} className="flex items-center gap-3">
              {author.profilePictureUrl ? (
                <img src={author.profilePictureUrl} alt="" className="h-11 w-11 rounded-full object-cover" />
              ) : (
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--r-acc)] text-lg font-bold text-[var(--r-bg)]">{author.displayName.charAt(0)}</span>
              )}
              <span>
                <span className="flex items-center gap-2 font-semibold hover:text-[var(--r-acc)]">
                  {author.displayName}
                  {isNewAuthor && (
                    <span className="inline-flex items-center gap-1 bg-peach px-2 py-0.5 text-[0.65rem] font-bold text-ink">
                      <Sparkles size={10} /> {t('article.newAuthor')}
                    </span>
                  )}
                </span>
                {author.bio && <span dir="auto" className="block max-w-sm truncate text-sm text-[var(--r-mut)]" title={author.bio}>{author.bio}</span>}
              </span>
            </Link>
            <span className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[var(--r-mut)]">
              <span className="flex items-center gap-1.5"><Calendar className="h-4 w-4" />{new Date(currentArticle.publishedAt).toLocaleDateString(localeOf(i18n.language), { day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />{t('reading.readingTime', { n: num(currentArticle.readingMinutes || 1) })}</span>
              <span className="flex items-center gap-1.5"><Eye className="h-4 w-4" />{t('article.viewsCount', { count: currentArticle.viewCount })}</span>
            </span>
          </div>
        </>
      }
      assistant={<AcademicAssistant key={currentArticle.id} getSource={() => ({ articleId: currentArticle.id })} title={t('academic.readerTitle')} />}
      after={
        <>
          {currentArticle.tags.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {currentArticle.tags.map((tag) => (
                <li key={tag}>
                  <Link to={`/search?q=${encodeURIComponent(tag)}`} className="block border border-[var(--r-line)] px-3 py-1 text-sm hover:border-[var(--r-acc)] hover:text-[var(--r-acc)]">
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {/* Etkileşim: beğeni ve sayılar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-y border-[var(--r-line)] py-5">
            <button
              onClick={handleLike}
              disabled={isLiking}
              aria-pressed={liked}
              className={`flex items-center gap-2 px-5 py-2.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                liked ? 'bg-[var(--r-acc)] text-[var(--r-bg)]' : 'border border-[var(--r-line)] hover:border-[var(--r-acc)]'
              }`}
            >
              <Heart className={`h-5 w-5 ${liked ? 'fill-current' : ''}`} />
              <span>{liked ? t('article.liked') : t('article.like')}</span>
              <span className="tabular-nums">{num(likeCount)}</span>
            </button>
            <div className="flex items-center gap-6 text-sm text-[var(--r-mut)]">
              <span className="flex items-center gap-2"><Eye className="h-4 w-4" />{num(currentArticle.viewCount)} {t('article.views')}</span>
              <span className="flex items-center gap-2"><MessageCircle className="h-4 w-4" />{num(currentArticle.commentsCount)} {t('article.comments')}</span>
            </div>
          </div>

          <CommentSection articleId={currentArticle.id} authorId={author.id} />
        </>
      }
    />
  )
}

export default ArticlePage
