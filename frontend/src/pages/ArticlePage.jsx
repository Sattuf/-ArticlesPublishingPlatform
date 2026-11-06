import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { Copy, Heart, Link2, Loader, MessageCircle, Pencil, Sparkles } from 'lucide-react'
import toast from 'react-hot-toast'
import { fetchArticleBySlug } from '../store/slices/articlesSlice'
import { ArticleStatus, ArticleVisibility } from '../constants/articleStatus'
import { formatDate, formatReadingTime, sectionTheme } from '../constants/sections'
import CommentSection from '../components/Article/CommentSection'
import api from '../services/api'
import aiService from '../services/aiService'

const SIZE_KEY = 'readingSize'
const SIZE_MIN = 1
const SIZE_MAX = 1.6
const SIZE_STEP = 0.1
const SIZE_DEFAULT = 1.2
const NEW_AUTHOR_MS = 12 * 60 * 60 * 1000

function loadReadingSize() {
  try {
    const saved = Number(localStorage.getItem(SIZE_KEY))
    return saved >= SIZE_MIN && saved <= SIZE_MAX ? saved : SIZE_DEFAULT
  } catch {
    return SIZE_DEFAULT
  }
}

function saveReadingSize(size) {
  try {
    localStorage.setItem(SIZE_KEY, String(size))
  } catch {
    // The size still applies for this visit.
  }
}

function plainText(html) {
  // Keep a space where block elements end, or their words run together.
  const spaced = html.replace(/<\/(p|h[1-6]|li|blockquote|div)>/g, '$& ')
  return new DOMParser().parseFromString(spaced, 'text/html').body.textContent || ''
}

function useReadingProgress(articleRef, barRef) {
  useEffect(() => {
    let frame = 0

    const update = () => {
      frame = 0
      const box = articleRef.current?.getBoundingClientRect()
      if (!box || !barRef.current) return
      const distance = box.height - window.innerHeight * 0.6
      const done = distance > 0 ? (window.innerHeight * 0.2 - box.top) / distance : 1
      barRef.current.style.setProperty('--progress', Math.min(1, Math.max(0, done)))
    }

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [articleRef, barRef])
}

function Tool({ children, ...props }) {
  return (
    <button
      type="button"
      className="flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 font-medium text-ink aria-pressed:border-cobalt aria-pressed:bg-cobalt aria-pressed:text-white disabled:opacity-60"
      {...props}
    >
      {children}
    </button>
  )
}

function SeriesPath({ series, articleId, className = '' }) {
  return (
    <div className={`grid gap-2 ${className}`}>
      <strong className="text-sm">{series.title}</strong>
      <ol className="grid gap-1">
        {series.items.map((item) => (
          <li key={item.articleId}>
            {item.articleId === articleId ? (
              <span aria-current="true" className="block rounded-md bg-sun px-2.5 py-1.5 font-semibold text-night">{item.title}</span>
            ) : (
              <Link to={`/article/${item.slug}`} className="block rounded-md px-2.5 py-1.5 text-ink-soft hover:bg-surface hover:text-ink">{item.title}</Link>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}

function ArticleView({ article }) {
  const { user } = useSelector((state) => state.auth)
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(article.reactionsCount || 0)
  const [liking, setLiking] = useState(false)
  const [summary, setSummary] = useState(null)
  const [showSummary, setShowSummary] = useState(false)
  const [summarizing, setSummarizing] = useState(false)
  const [readingSize, setReadingSize] = useState(loadReadingSize)
  const [series, setSeries] = useState(null)
  const [similar, setSimilar] = useState([])
  const articleRef = useRef(null)
  const barRef = useRef(null)

  useReadingProgress(articleRef, barRef)

  useEffect(() => {
    if (!user) return
    api.get(`/articles/${article.id}/reactions`)
      .then((response) => {
        setLiked(response.data.liked)
        setLikeCount(response.data.totalLikes)
      })
      .catch((error) => console.error('Error fetching reaction status:', error))
  }, [article.id, user])

  const seriesId = article.seriesInfo?.id
  useEffect(() => {
    if (!seriesId) return
    api.get(`/series/${seriesId}`)
      .then((response) => setSeries(response.data))
      .catch((error) => console.error('Error fetching series:', error))
  }, [seriesId])

  useEffect(() => {
    aiService.getSimilarArticles(article.id, 3)
      .then(setSimilar)
      .catch((error) => console.error('Error fetching similar articles:', error))
  }, [article.id])

  const changeSize = (delta) => {
    const size = Math.min(SIZE_MAX, Math.max(SIZE_MIN, Math.round((readingSize + delta) * 100) / 100))
    setReadingSize(size)
    saveReadingSize(size)
  }

  const toggleLike = async () => {
    if (!user) {
      toast.error('Beğenmek için giriş yapın')
      return
    }

    if (liking) return
    setLiking(true)
    const previous = { liked, likeCount }
    setLiked(!liked)
    setLikeCount(likeCount + (liked ? -1 : 1))

    try {
      await api.post(`/articles/${article.id}/reactions`)
    } catch (error) {
      console.error('Error toggling reaction:', error)
      setLiked(previous.liked)
      setLikeCount(previous.likeCount)
      toast.error('Beğeniniz kaydedilemedi, tekrar deneyin')
    } finally {
      setLiking(false)
    }
  }

  const toggleSummary = async () => {
    if (showSummary) {
      setShowSummary(false)
      return
    }

    if (summary) {
      setShowSummary(true)
      return
    }

    if (!user) {
      toast.error('Makaleyi özetlemek için giriş yapın')
      return
    }

    setSummarizing(true)
    try {
      const text = plainText(article.content)
      const [summaryText, keyPoints] = await Promise.all([
        aiService.generateSummary(text, 300),
        aiService.extractKeyPoints(text, 5),
      ])
      setSummary({ text: summaryText, keyPoints: keyPoints.map((point) => point.replace(/^[\s•*-]+/, '')) })
      setShowSummary(true)
    } catch (error) {
      console.error('Error generating summary:', error)
      toast.error('Makale özetlenemedi, tekrar deneyin')
    } finally {
      setSummarizing(false)
    }
  }

  const copyText = async (text, message) => {
    try {
      await navigator.clipboard.writeText(text)
      toast.success(message)
    } catch {
      toast.error('Kopyalanamadı, elle kopyalayın')
    }
  }

  const theme = sectionTheme(article.category)
  const { author } = article
  const canEdit = user && (user.userId === author.id || user.role === 'Admin')
  const isHidden = article.status !== ArticleStatus.Published || article.visibility !== ArticleVisibility.Public
  const isNewAuthor = author.promotedToAuthorAt && Date.now() - new Date(author.promotedToAuthorAt) < NEW_AUTHOR_MS
  const seriesPosition = series ? series.items.findIndex((item) => item.articleId === article.id) : -1
  const nextInSeries = seriesPosition >= 0 ? series.items[seriesPosition + 1] : null
  const nextArticles = nextInSeries
    ? [{ id: nextInSeries.articleId, slug: nextInSeries.slug, title: nextInSeries.title, label: 'Serideki sonraki' }]
    : similar.map((item) => ({ ...item, label: 'İlginizi çekebilir' }))

  return (
    <>
      <div className="reading-progress" aria-hidden="true"><i ref={barRef} /></div>

      <header style={{ background: theme.bg, color: theme.fg }}>
        <div className="max-w-6xl mx-auto px-4 py-10 md:py-14 grid gap-4">
          {article.category && <span className="font-semibold">{article.category.name}</span>}
          <h1 className="font-display text-4xl md:text-6xl leading-tight max-w-[18em]">{article.title}</h1>
          {article.excerpt && <p className="max-w-[38em] text-lg">{article.excerpt}</p>}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Link to={`/author/${author.id}`} className="flex items-center gap-2 font-semibold underline-offset-4 hover:underline">
              {author.profilePictureUrl && <img src={author.profilePictureUrl} alt="" className="w-9 h-9 rounded-full object-cover" />}
              {author.displayName}
            </Link>
            {isNewAuthor && <span className="rounded-full bg-sun px-2.5 py-0.5 text-sm font-semibold text-night">Yeni yazar</span>}
            <span>{formatDate(article)}</span>
            <span>{formatReadingTime(article.readingMinutes)}</span>
            <span>{article.viewCount.toLocaleString('tr-TR')} görüntülenme</span>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-8 md:py-12 grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] lg:gap-12 items-start">
        <div ref={articleRef} className="min-w-0" style={{ '--reading-size': `${readingSize}rem` }}>
          {isHidden && (
            <p className="mb-5 rounded bg-sun px-4 py-2.5 font-medium text-night">Bu makale herkese açık değil, yalnızca siz görebilirsiniz.</p>
          )}

          {showSummary && summary && (
            <section className="mb-7 grid gap-3 rounded border-l-4 border-mint bg-surface p-5 max-w-[40rem]" aria-label="Makale özeti">
              <div className="flex items-center justify-between gap-3">
                <strong>Özet</strong>
                <button type="button" onClick={() => copyText(summary.text, 'Özet kopyalandı')} className="flex items-center gap-1 text-sm text-ink-soft hover:text-ink">
                  <Copy size={14} aria-hidden="true" />
                  Kopyala
                </button>
              </div>
              <p className="leading-relaxed">{summary.text}</p>
              {summary.keyPoints.length > 0 && (
                <ul className="grid gap-1 list-disc pl-5">
                  {summary.keyPoints.map((point, index) => <li key={index}>{point}</li>)}
                </ul>
              )}
            </section>
          )}

          {/* Sanitized on the server before it is stored */}
          <div className="reading-body" dangerouslySetInnerHTML={{ __html: article.content }} />

          {article.tags.length > 0 && (
            <div className="mt-8 flex flex-wrap gap-2 max-w-[40rem]">
              {article.tags.map((tag) => (
                <span key={tag} className="rounded-full border border-line px-3 py-0.5 text-sm text-ink-soft">{tag}</span>
              ))}
            </div>
          )}

          {series && <SeriesPath series={series} articleId={article.id} className="mt-8 max-w-[40rem] lg:hidden" />}

          {nextArticles.length > 0 && (
            <section className="mt-10 grid gap-2 max-w-[40rem]" aria-label="Sırada ne var">
              {nextArticles.map((item) => (
                <Link key={item.id} to={`/article/${item.slug}`} className="tile tile-plain !min-h-0 !gap-1">
                  <span className="text-sm text-ink-soft">{item.label}</span>
                  <span className="tile-title">{item.title}</span>
                </Link>
              ))}
            </section>
          )}

          <div id="comments" className="max-w-[40rem]">
            <CommentSection articleId={article.id} authorId={author.id} />
          </div>
        </div>

        <aside className="order-first lg:order-none lg:sticky lg:top-20 flex flex-wrap items-center gap-2 lg:grid lg:gap-5 min-w-0" aria-label="Okuma araçları">
          <div className="contents lg:grid lg:gap-2">
            <strong className="hidden lg:block text-sm">Okuma konforu</strong>
            <div className="contents lg:flex lg:flex-wrap lg:gap-2">
              <Tool onClick={() => changeSize(-SIZE_STEP)} disabled={readingSize <= SIZE_MIN} aria-label="Yazıyı küçült">A−</Tool>
              <Tool onClick={() => changeSize(SIZE_STEP)} disabled={readingSize >= SIZE_MAX} aria-label="Yazıyı büyüt">A+</Tool>
            </div>
          </div>

          <div className="contents lg:grid lg:gap-2">
            <strong className="hidden lg:block text-sm">Vaktiniz mi az?</strong>
            <div className="contents lg:flex lg:flex-wrap lg:gap-2">
              <Tool onClick={toggleSummary} disabled={summarizing} aria-pressed={showSummary}>
                {summarizing ? <Loader size={16} className="animate-spin" aria-hidden="true" /> : <Sparkles size={16} aria-hidden="true" />}
                {summarizing ? 'Özetleniyor' : 'Benim için özetle'}
              </Tool>
            </div>
          </div>

          <div className="contents lg:grid lg:gap-2">
            <strong className="hidden lg:block text-sm">Etkileşim</strong>
            <div className="contents lg:flex lg:flex-wrap lg:gap-2">
              <Tool onClick={toggleLike} disabled={liking} aria-pressed={liked}>
                <Heart size={16} aria-hidden="true" className={liked ? 'fill-current' : ''} />
                {likeCount.toLocaleString('tr-TR')}
              </Tool>
              <a href="#comments" className="flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 font-medium text-ink">
                <MessageCircle size={16} aria-hidden="true" />
                {(article.commentsCount || 0).toLocaleString('tr-TR')}
              </a>
              <Tool onClick={() => copyText(window.location.href, 'Makale bağlantısı kopyalandı')} aria-label="Makale bağlantısını kopyala">
                <Link2 size={16} aria-hidden="true" />
              </Tool>
              {canEdit && (
                <Link to={`/dashboard/editor/${article.id}`} className="flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-1.5 font-medium text-ink">
                  <Pencil size={16} aria-hidden="true" />
                  Düzenle
                </Link>
              )}
            </div>
          </div>

          {series && <SeriesPath series={series} articleId={article.id} className="hidden lg:grid" />}
        </aside>
      </div>
    </>
  )
}

function ArticlePage() {
  const { slug } = useParams()
  const dispatch = useDispatch()
  const { currentArticle, loading } = useSelector((state) => state.articles)

  useEffect(() => {
    dispatch(fetchArticleBySlug(slug))
  }, [dispatch, slug])

  if (loading) {
    return <div className="py-24 text-center text-ink-soft">Makale yükleniyor</div>
  }

  if (!currentArticle) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center grid gap-3">
        <h1 className="font-display text-4xl">Makale bulunamadı</h1>
        <p className="text-ink-soft">Silinmiş veya bağlantısı değişmiş olabilir.</p>
        <Link to="/" className="underline underline-offset-4">Ana sayfaya dön</Link>
      </div>
    )
  }

  return <ArticleView key={currentArticle.id} article={currentArticle} />
}

export default ArticlePage
