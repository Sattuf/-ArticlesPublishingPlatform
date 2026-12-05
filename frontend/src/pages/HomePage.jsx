import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { fetchArticles } from '../store/slices/articlesSlice'
import { MessageCircle, Calendar, TrendingUp, ArrowLeft } from 'lucide-react'
import ArticleCardStats from '../components/Article/ArticleCardStats'
import SmartSearchBar from '../components/AI/SmartSearchBar'
import api from '../services/api'
import { useTranslation } from 'react-i18next'
import { localeOf } from '../i18n'

// Ana sayfa: tanıtım, akıllı arama, platform istatistikleri ve en yeni makaleler

function HomePage() {
  const { t, i18n } = useTranslation()
  const fmt = (n) => n.toLocaleString(localeOf(i18n.language))
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { articles, loading } = useSelector((state) => state.articles)
  const { user } = useSelector((state) => state.auth)
  const [stats, setStats] = useState({
    totalArticles: 0,
    totalAuthors: 0,
    totalReaders: 0,
    totalComments: 0
  })

  useEffect(() => {
    dispatch(fetchArticles({ status: 2, pageSize: 100 })) // Yalnızca yayınlanmış makaleler, en fazla 100
    fetchPlatformStats()
  }, [dispatch])

  const fetchPlatformStats = async () => {
    try {
      const response = await api.get('/stats/platform')
      setStats(response.data)
    } catch (error) {
      console.error('Error fetching platform stats:', error)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600"></div>
          <p className="mt-4 text-gray-600">{t('home.loading')}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-16">
      {/* Tanıtım bölümü */}
      <section className="bg-primary-50 -mt-8 pt-16 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            {/* Türkçe ve Arapça'da kelime sırası farklıdır: metin üç parçaya bölünmüştür */}
            {t('home.welcomeBefore')}
            <span className="text-primary-700">
              {t('home.welcomeBrand')}
            </span>
            {t('home.welcomeAfter')}
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            {t('home.heroText')}
          </p>

          {/* Akıllı arama çubuğu */}
          <div className="mb-8 max-w-2xl mx-auto">
            <SmartSearchBar />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/login"
              className="group flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-8 py-4 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
            >
              <span>{t('home.getStarted')}</span>
              <ArrowLeft size={20} className="ltr:rotate-180 transition-transform" />
            </Link>
            <a
              href="#articles"
              className="flex items-center gap-2 bg-white hover:bg-gray-50 text-primary-600 font-semibold px-8 py-4 rounded-xl border-2 border-primary-600 transition-all duration-200"
            >
              {t('home.browse')}
            </a>
          </div>
        </div>
      </section>

      {/* İstatistikler bölümü */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 text-center">
            <div className="text-3xl md:text-4xl font-bold text-primary-600 mb-2">
              {fmt(stats.totalArticles)}
            </div>
            <div className="text-gray-600 font-medium">{t('home.statArticles')}</div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 text-center">
            <div className="text-3xl md:text-4xl font-bold text-success-600 mb-2">
              {fmt(stats.totalAuthors)}
            </div>
            <div className="text-gray-600 font-medium">{t('home.statAuthors')}</div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 text-center">
            <div className="text-3xl md:text-4xl font-bold text-accent-600 mb-2">
              {fmt(stats.totalReaders)}
            </div>
            <div className="text-gray-600 font-medium">{t('home.statUsers')}</div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 text-center">
            <div className="text-3xl md:text-4xl font-bold text-warning-600 mb-2">
              {fmt(stats.totalComments)}
            </div>
            <div className="text-gray-600 font-medium">{t('home.statComments')}</div>
          </div>
        </div>
      </section>

      {/* Makaleler bölümü */}
      <section className="max-w-7xl mx-auto px-4" id="articles">
        <div className="flex items-center gap-3 mb-8">
          <TrendingUp className="text-primary-600" size={32} />
          <h2 className="text-3xl font-bold text-gray-900">{t('home.latest')}</h2>
        </div>

        {articles.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-2xl">
            <div className="text-gray-400 mb-4">
              <MessageCircle size={64} className="mx-auto" />
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">{t('home.noArticles')}</h3>
            <p className="text-gray-500">{t('home.beFirst')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {articles.map((article) => (
              <Link
                key={article.id}
                to={article.slug ? `/article/${article.slug}` : '#'}
                onClick={(e) => {
                  if (!article.slug) {
                    e.preventDefault();
                    console.error('Article missing slug:', article);
                  }
                }}
                className="group bg-white rounded-2xl shadow-soft hover:shadow-large transition-all duration-300 overflow-hidden transform hover:-translate-y-1"
              >
                {/* Makale görseli */}
                {article.imageUrl && (
                  <div className="aspect-video overflow-hidden bg-gray-100">
                    <img
                      src={article.imageUrl}
                      alt={article.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  </div>
                )}

                {/* Makale içeriği */}
                <div className="p-6">
                  {/* Kategori rozeti */}
                  {article.category && (
                    <span className="inline-block px-3 py-1 bg-primary-100 text-primary-700 text-xs font-semibold rounded-full mb-3">
                      {article.category.name}
                    </span>
                  )}

                  {/* Başlık */}
                  <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-primary-600 transition-colors">
                    {article.title}
                  </h3>

                  {/* Kısa özet */}
                  {article.excerpt && (
                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {article.excerpt}
                    </p>
                  )}

                  {/* Yazar bilgisi */}
                  <div className="pt-4 border-t border-gray-100">
                    <div className="flex items-center gap-2 mb-2">
                      {article.author?.profilePictureUrl ? (
                        <img
                          src={article.author.profilePictureUrl}
                          alt={article.author.displayName}
                          className="w-8 h-8 rounded-full object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-8 h-8 bg-gradient-to-br from-primary-600 to-accent-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
                          {article.author?.displayName?.charAt(0) || '?'}
                        </div>
                      )}
                        <div className="flex-1 min-w-0">
                          <button
                              type="button"
                              onClick={(e) => {
                                // Kartın tamamı zaten bir bağlantı; bağlantılar iç içe olamaz
                                e.preventDefault()
                                navigate(`/author/${article.author?.id}`)
                              }}
                              className="text-sm font-medium text-gray-700 block hover:text-primary-600 transition-colors"
                            >
                              {article.author?.displayName || t('common.anonymousAuthor')}
                            </button>
                        {article.author?.bio && (
                          <p className="text-xs text-gray-500 truncate" title={article.author.bio}>
                            {article.author.bio.length > 40 
                              ? `${article.author.bio.substring(0, 40)}...` 
                              : article.author.bio}
                          </p>
                        )}
                      </div>
                      {/* Tarih */}
                      <div className="flex items-center gap-1 text-gray-500 text-xs flex-shrink-0">
                        <Calendar size={12} />
                        <span>{new Date(article.createdAt).toLocaleDateString(localeOf(i18n.language), { month: 'short', day: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>

                  {/* İstatistikler */}
                  <ArticleCardStats 
                    viewCount={article.viewCount || 0}
                    likeCount={article.reactionsCount || 0}
                    commentCount={article.commentsCount || 0}
                  />
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Arama ipucu */}
        {articles.length > 0 && (
          <div className="text-center py-8 bg-primary-50 rounded-2xl border border-primary-100">
            <p className="text-gray-700 text-lg mb-2">
              {t('home.moreTitle')}
            </p>
            <p className="text-gray-600">
              {t('home.moreText')}
            </p>
          </div>
        )}
      </section>

      {/* Yazarlığa davet bölümü: yalnızca giriş yapmamış kullanıcılar ve okuyucular için */}
      {(!user || user.role === 'Reader') && (
        <section className="bg-primary-600 py-8 px-4 rounded-2xl mx-4 mt-12">
          <div className="max-w-3xl mx-auto text-center text-white">
            <h2 className="text-xl md:text-2xl font-bold mb-2">
              {t('home.ctaTitle')}
            </h2>
            <p className="text-sm md:text-base text-white/90 mb-2">
              {t('home.ctaText')}
            </p>
            <p className="text-xs md:text-sm text-white/80 mb-6">
              {t('home.ctaNote')}
            </p>
            <Link
              to={user ? "#" : "/login"}
              onClick={user ? (e) => {
                e.preventDefault();
                // Yazar olma talebi için hazır doldurulmuş bir e-posta açar
                window.location.href = `mailto:sattufmuhammedhayr@gmail.com?subject=${encodeURIComponent(t('home.upgradeSubject'))}&body=${encodeURIComponent(t('home.upgradeBody'))}`;
              } : undefined}
              className="inline-flex items-center gap-2 bg-white text-primary-600 hover:bg-gray-50 font-semibold px-6 py-2.5 rounded-lg shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 text-sm"
            >
              <span>{user ? t('home.ctaRequest') : t('home.ctaStart')}</span>
              <ArrowLeft size={16} className="ltr:rotate-180" />
            </Link>
          </div>
        </section>
      )}
    </div>
  )
}

export default HomePage
