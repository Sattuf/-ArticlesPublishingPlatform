import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchArticleBySlug } from '../store/slices/articlesSlice'
import { Eye, Calendar, Heart, MessageCircle, Sparkles, Loader, CheckCircle, Copy } from 'lucide-react'
import api from '../services/api'
import aiService from '../services/aiService'
import toast from 'react-hot-toast'
import CommentSection from '../components/Article/CommentSection'
import { useTranslation } from 'react-i18next'
import { localeOf } from '../i18n'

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

  // Yapay zekâ özeti durumları
  const [showSummary, setShowSummary] = useState(false)
  const [generatingSummary, setGeneratingSummary] = useState(false)
  const [summary, setSummary] = useState(null)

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

  const handleGenerateSummary = async () => {
    if (generatingSummary) return

    setGeneratingSummary(true)
    try {
      // HTML içerikten düz metni çıkar
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = currentArticle.content
      const textContent = tempDiv.textContent || tempDiv.innerText || ''

      // Özet ve ana noktalar, yapılandırılmış yapay zekâ sağlayıcısından gelir (anahtar varsa Gemini)
      const result = await aiService.generateAutoSummary(textContent, 3)
      const summaryText = (result.summary || '').trim()
      const keyPoints = (result.keyPoints || []).map(p => p.replace(/^[•\-*\s]+/, ''))

      // İstatistikleri hesapla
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
      toast.success(t('article.summaryDone'))
    } catch (error) {
      console.error('Error generating summary:', error)
      toast.error(t('article.summaryFailed'))
    } finally {
      setGeneratingSummary(false)
    }
  }

  const copySummary = () => {
    if (summary) {
      navigator.clipboard.writeText(summary.text)
      toast.success(t('article.summaryCopied'))
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-16 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600" />
          <p className="mt-4 text-gray-600">{t('article.loading')}</p>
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
        <h2 className="text-2xl font-bold text-gray-900 mb-2">{t('articles.notFound')}</h2>
        <p className="text-gray-600 mb-4">{t('article.notFoundHint')}</p>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto">
      <article className="bg-white rounded-2xl shadow-soft p-6 md:p-8 lg:p-10">
        <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4 leading-tight">
          {currentArticle.title}
        </h1>

        {/* Yazar ve makale bilgileri */}
        <div className="flex items-center justify-between mb-6 pb-6 border-b">
          <div className="flex items-center gap-4">
            {/* Yazar fotoğrafı */}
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

            {/* Yazar bilgisi */}
            <div className="flex-1">
              <Link to={`/author/${currentArticle.author.id}`} className="flex items-center gap-2 text-gray-900 font-semibold hover:text-primary-600 transition-colors">
                {currentArticle.author.displayName}
              </Link>
              {currentArticle.author.promotedToAuthorAt &&
                (new Date() - new Date(currentArticle.author.promotedToAuthorAt)) < 12 * 60 * 60 * 1000 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold rounded-full shadow-md">
                    <Sparkles size={10} />
                    <span>{t('article.newAuthor')}</span>
                  </span>
                )}
              {currentArticle.author.bio && (
                <p className="text-sm text-gray-600 mt-1 max-w-md" title={currentArticle.author.bio}>
                  {currentArticle.author.bio.length > 80
                    ? `${currentArticle.author.bio.substring(0, 80)}...`
                    : currentArticle.author.bio}
                </p>
              )}
            </div>
          </div>

          {/* Tarih ve görüntülenme */}
          <div className="flex items-center gap-6 text-gray-600 text-sm">
            <span className="flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              {new Date(currentArticle.publishedAt).toLocaleDateString(localeOf(i18n.language))}
            </span>
            <span className="flex items-center gap-2">
              <Eye className="w-4 h-4" />
              {t('article.viewsCount', { count: currentArticle.viewCount })}
            </span>
          </div>
        </div>

        {
          currentArticle.tags.length > 0 && (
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
          )
        }

        <div
          className="prose max-w-none prose-img:rounded-xl prose-img:shadow-soft prose-img:max-w-full prose-img:h-auto mb-10 leading-relaxed"
          dangerouslySetInnerHTML={{ __html: currentArticle.content }}
        />

        {/* Yapay zekâ özeti bölümü */}
        <div className="border-t border-gray-200 pt-6 mt-10">
          <div className="bg-primary-50 rounded-2xl p-6 md:p-7 border border-primary-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary-600 rounded-xl">
                  <Sparkles className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">{t('article.aiTitle')}</h3>
                  <p className="text-sm text-gray-600">{t('article.aiSubtitle')}</p>
                </div>
              </div>

              <button
                onClick={handleGenerateSummary}
                disabled={generatingSummary}
                className="flex items-center gap-2 px-6 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all font-semibold shadow-md hover:shadow-lg"
              >
                {generatingSummary ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    {t('article.summarizing')}
                  </>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    {showSummary ? t('article.regenerate') : t('article.generate')}
                  </>
                )}
              </button>
            </div>

            {/* Özetin gösterimi */}
            {showSummary && summary && (
              <div className="space-y-4 animate-fadeIn">
                {/* Özet metni */}
                <div className="bg-white rounded-xl p-5 border border-primary-100">
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="font-bold text-gray-800 flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      {t('article.summary')}
                    </h4>
                    <button
                      onClick={copySummary}
                      className="flex items-center gap-2 px-3 py-1 text-sm bg-primary-50 text-primary-700 rounded-lg hover:bg-primary-100 transition-all"
                    >
                      <Copy className="w-4 h-4" />
                      {t('common.copy')}
                    </button>
                  </div>
                  <p className="text-gray-700 leading-relaxed">{summary.text}</p>
                </div>

                {/* Ana noktalar */}
                <div className="bg-white rounded-xl p-5 border border-primary-100">
                  <h4 className="font-bold text-gray-800 mb-3 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-primary-600" />
                    {t('article.keyPoints')}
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

                {/* İstatistikler */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <div className="bg-white rounded-xl p-3 border border-primary-100 text-center">
                    <div className="text-2xl font-bold text-primary-600">{summary.stats.originalWords}</div>
                    <div className="text-xs text-gray-600">{t('article.originalWords')}</div>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-primary-100 text-center">
                    <div className="text-2xl font-bold text-primary-600">{summary.stats.summaryWords}</div>
                    <div className="text-xs text-gray-600">{t('article.summaryWords')}</div>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-primary-100 text-center">
                    <div className="text-2xl font-bold text-green-600">{summary.stats.compressionRatio}%</div>
                    <div className="text-xs text-gray-600">{t('article.compression')}</div>
                  </div>
                  <div className="bg-white rounded-xl p-3 border border-primary-100 text-center">
                    <div className="text-2xl font-bold text-primary-600">{Math.ceil(summary.stats.summaryWords / 200)}</div>
                    <div className="text-xs text-gray-600">{t('article.readMinutes')}</div>
                  </div>
                </div>

              </div>
            )}
          </div>
        </div>

        {/* Etkileşim bölümü */}
        <div className="border-t border-gray-200 pt-6 mt-8">
          <div className="flex items-center justify-between">
            {/* Beğeni düğmesi */}
            <button
              onClick={handleLike}
              disabled={isLiking}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all duration-200 ${liked
                ? 'bg-red-50 text-red-600 hover:bg-red-100'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <Heart
                className={`w-5 h-5 transition-all ${liked ? 'fill-red-600' : ''
                  }`}
              />
              <span>{liked ? t('article.liked') : t('article.like')}</span>
              <span className="bg-white px-2 py-0.5 rounded-full text-sm">
                {likeCount}
              </span>
            </button>

            {/* İstatistikler */}
            <div className="flex items-center gap-6 text-gray-600">
              <div className="flex items-center gap-2">
                <Eye className="w-5 h-5" />
                <span className="font-semibold">{currentArticle.viewCount.toLocaleString(localeOf(i18n.language))}</span>
                <span className="text-sm">{t('article.views')}</span>
              </div>
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5" />
                <span className="font-semibold">{currentArticle.commentsCount || 0}</span>
                <span className="text-sm">{t('article.comments')}</span>
              </div>
            </div>
          </div>
        </div>
      </article >

      {/* Yorumlar bölümü */}
      < CommentSection
        articleId={currentArticle.id}
        authorId={currentArticle.author.id}
      />
    </div >
  )
}

export default ArticlePage
