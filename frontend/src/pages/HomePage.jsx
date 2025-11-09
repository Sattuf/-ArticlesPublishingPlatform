import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchArticles } from '../store/slices/articlesSlice'
import { Eye, MessageCircle, Heart, Calendar, TrendingUp, User, ArrowLeft, PenTool, Mail } from 'lucide-react'
import ArticleCardStats from '../components/Article/ArticleCardStats'

function HomePage() {
  const dispatch = useDispatch()
  const { articles, loading } = useSelector((state) => state.articles)
  const { user } = useSelector((state) => state.auth)

  useEffect(() => {
    dispatch(fetchArticles({ status: 2 })) // Published only
  }, [dispatch])

  // Debug: Log articles data
  useEffect(() => {
    if (articles.length > 0) {
      console.log('Articles data:', articles[0])
      console.log('Reactions count:', articles[0].reactionsCount)
    }
  }, [articles])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-4 border-primary-200 border-t-primary-600"></div>
          <p className="mt-4 text-gray-600">جاري تحميل المقالات...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-16">
      {/* Hero Section */}
      <section className="bg-gradient-to-br from-primary-50 via-white to-accent-50 -mt-8 pt-16 pb-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight">
            مرحباً بك في{' '}
            <span className="bg-gradient-to-r from-primary-600 to-accent-600 bg-clip-text text-transparent">
              منصة المقالات
            </span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            اقرأ أحدث المقالات والمحتوى المميز من كتّاب متميزين. انضم إلى مجتمعنا وابدأ رحلتك في عالم الكتابة
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link
              to="/register"
              className="group flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold px-8 py-4 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
            >
              <span>ابدأ الآن</span>
              <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            </Link>
            <a
              href="#articles"
              className="flex items-center gap-2 bg-white hover:bg-gray-50 text-primary-600 font-semibold px-8 py-4 rounded-xl border-2 border-primary-600 transition-all duration-200"
            >
              تصفح المقالات
            </a>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          <div className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 text-center">
            <div className="text-3xl md:text-4xl font-bold text-primary-600 mb-2">
              {articles.length}+
            </div>
            <div className="text-gray-600 font-medium">مقال منشور</div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 text-center">
            <div className="text-3xl md:text-4xl font-bold text-success-600 mb-2">
              50+
            </div>
            <div className="text-gray-600 font-medium">كاتب نشط</div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 text-center">
            <div className="text-3xl md:text-4xl font-bold text-accent-600 mb-2">
              10K+
            </div>
            <div className="text-gray-600 font-medium">قارئ</div>
          </div>
          <div className="bg-white rounded-2xl p-6 shadow-soft hover:shadow-medium transition-shadow duration-300 text-center">
            <div className="text-3xl md:text-4xl font-bold text-warning-600 mb-2">
              500+
            </div>
            <div className="text-gray-600 font-medium">تعليق</div>
          </div>
        </div>
      </section>

      {/* Become Author Banner - Only for Readers */}
      {user && user.role === 'Reader' && (
        <section className="max-w-7xl mx-auto px-4">
          <div className="bg-gradient-to-br from-accent-500 to-primary-600 rounded-3xl p-8 md:p-12 shadow-large">
            <div className="flex flex-col md:flex-row items-center gap-6 md:gap-8">
              {/* Icon */}
              <div className="flex-shrink-0">
                <div className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center">
                  <PenTool className="text-white" size={40} />
                </div>
              </div>
              
              {/* Content */}
              <div className="flex-1 text-center md:text-right text-white">
                <h3 className="text-2xl md:text-3xl font-bold mb-3">
                  هل أنت مهتم بالكتابة؟
                </h3>
                <p className="text-lg text-white/90 mb-1">
                  انضم إلى فريق الكتّاب لدينا وشارك معرفتك مع الآلاف من القراء
                </p>
                <p className="text-white/80">
                  قدّم طلبك للإدارة وسنقوم بمراجعته في أقرب وقت
                </p>
              </div>
              
              {/* Button */}
              <div className="flex-shrink-0">
                <a
                  href="mailto:admin@articles-platform.com?subject=طلب الترقية إلى كاتب&body=مرحباً،%0D%0A%0D%0Aأرغب في التقدم بطلب للترقية من قارئ إلى كاتب.%0D%0A%0D%0Aالاسم: [اسمك]%0D%0Aالبريد الإلكتروني: [بريدك]%0D%0A%0D%0Aنبذة عني:%0D%0A[اكتب نبذة مختصرة عنك وعن اهتماماتك في الكتابة]%0D%0A%0D%0Aالمواضيع التي أرغب في الكتابة عنها:%0D%0A[اذكر المواضيع]%0D%0A%0D%0Aشكراً لكم"
                  className="inline-flex items-center gap-2 bg-white text-primary-600 hover:bg-gray-50 font-bold px-8 py-4 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-1 transition-all duration-200"
                >
                  <Mail size={22} />
                  <span>تقديم طلب الترقية</span>
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Articles Section */}
      <section className="max-w-7xl mx-auto px-4" id="articles">
        <div className="flex items-center gap-3 mb-8">
          <TrendingUp className="text-primary-600" size={32} />
          <h2 className="text-3xl font-bold text-gray-900">أحدث المقالات</h2>
        </div>

        {articles.length === 0 ? (
          <div className="text-center py-16 bg-gray-50 rounded-2xl">
            <div className="text-gray-400 mb-4">
              <MessageCircle size={64} className="mx-auto" />
            </div>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">لا توجد مقالات بعد</h3>
            <p className="text-gray-500">كن أول من ينشر مقالاً على المنصة!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
            {articles.map((article) => (
              <Link
                key={article.id}
                to={`/article/${article.slug}`}
                className="group bg-white rounded-2xl shadow-soft hover:shadow-large transition-all duration-300 overflow-hidden transform hover:-translate-y-1"
              >
                {/* Article Image */}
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

                {/* Article Content */}
                <div className="p-6">
                  {/* Category Badge */}
                  {article.category && (
                    <span className="inline-block px-3 py-1 bg-primary-100 text-primary-700 text-xs font-semibold rounded-full mb-3">
                      {article.category}
                    </span>
                  )}

                  {/* Title */}
                  <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-primary-600 transition-colors">
                    {article.title}
                  </h3>

                  {/* Excerpt */}
                  {article.excerpt && (
                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {article.excerpt}
                    </p>
                  )}

                  {/* Author Info */}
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
                          {article.author?.displayName?.charAt(0) || 'ك'}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-medium text-gray-700 block">
                          {article.author?.displayName || 'كاتب'}
                        </span>
                        {article.author?.bio && (
                          <p className="text-xs text-gray-500 truncate" title={article.author.bio}>
                            {article.author.bio.length > 40 
                              ? `${article.author.bio.substring(0, 40)}...` 
                              : article.author.bio}
                          </p>
                        )}
                      </div>
                      {/* Date */}
                      <div className="flex items-center gap-1 text-gray-500 text-xs flex-shrink-0">
                        <Calendar size={12} />
                        <span>{new Date(article.createdAt).toLocaleDateString('ar-EG', { month: 'short', day: 'numeric' })}</span>
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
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
      </section>

      {/* CTA Section */}
      <section className="bg-gradient-to-br from-primary-600 to-accent-600 py-16 px-4 rounded-3xl mx-4">
        <div className="max-w-4xl mx-auto text-center text-white">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            هل أنت مستعد لمشاركة أفكارك؟
          </h2>
          <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
            انضم إلى آلاف الكتّاب واب دأ في نشر مقالاتك اليوم
          </p>
          <Link
            to="/register"
            className="inline-flex items-center gap-2 bg-white text-primary-600 hover:bg-gray-50 font-semibold px-8 py-4 rounded-xl shadow-lg hover:shadow-xl transform hover:-translate-y-0.5 transition-all duration-200"
          >
            <span>ابدأ الكتابة الآن</span>
            <ArrowLeft size={20} />
          </Link>
        </div>
      </section>
    </div>
  )
}

export default HomePage
