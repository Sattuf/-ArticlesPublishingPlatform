import { Link } from 'react-router-dom'
import { Calendar, Eye, MessageCircle, Heart, User } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { localeOf } from '../../i18n'

// Makale kartı: başlık, yazar, tarih, kısa özet ve istatistikler

function ArticleCard({ article }) {
    const { t, i18n } = useTranslation()
    return (
        <div className="bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow duration-300 overflow-hidden border border-gray-100">
            <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                        {article.author.profilePictureUrl ? (
                            <img
                                src={article.author.profilePictureUrl}
                                alt={article.author.displayName}
                                className="w-10 h-10 rounded-full object-cover"
                            />
                        ) : (
                            <div className="w-10 h-10 bg-primary-100 rounded-full flex items-center justify-center text-primary-600">
                                <User size={20} />
                            </div>
                        )}
                        <div>
                            <Link
                                to={`/author/${article.author.id}`}
                                className="text-sm font-medium text-gray-900 hover:text-primary-600"
                            >
                                {article.author.displayName}
                            </Link>
                            <div className="flex items-center text-xs text-gray-500 mt-0.5">
                                <Calendar size={12} className="me-1" />
                                {new Date(article.publishedAt).toLocaleDateString(localeOf(i18n.language))}
                            </div>
                        </div>
                    </div>

                    {article.category && (
                        <span className="px-3 py-1 bg-primary-50 text-primary-600 text-xs font-medium rounded-full">
                            {article.category.name}
                        </span>
                    )}
                </div>

                <Link to={`/article/${article.slug}`} className="block group">
                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors">
                        {article.title}
                    </h3>
                    <p className="text-gray-600 line-clamp-3 mb-4 text-sm leading-relaxed">
                        {article.excerpt || article.content.substring(0, 150).replace(/<[^>]*>?/gm, '') + '...'}
                    </p>
                </Link>

                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                    <div className="flex items-center gap-4 text-gray-500 text-sm">
                        <div className="flex items-center" title={t('card.views')}>
                            <Eye size={16} className="me-1.5" />
                            {article.viewCount}
                        </div>
                        <div className="flex items-center" title={t('card.likes')}>
                            <Heart size={16} className="me-1.5" />
                            {article.likesCount || 0}
                        </div>
                        <div className="flex items-center" title={t('card.comments')}>
                            <MessageCircle size={16} className="me-1.5" />
                            {article.commentsCount || 0}
                        </div>
                    </div>

                    <Link
                        to={`/article/${article.slug}`}
                        className="text-primary-600 text-sm font-medium hover:text-primary-700"
                    >
                        {t('card.readMore')}
                    </Link>
                </div>
            </div>
        </div>
    )
}

export default ArticleCard
