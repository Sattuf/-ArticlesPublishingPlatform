import { Eye, Heart, MessageCircle } from 'lucide-react'

import { useTranslation } from 'react-i18next'
import { localeOf } from '../../i18n'

/**
 * Makale kartlarında istatistikleri (görüntülenme, beğeni, yorum) gösterir.
 * Ana sayfa ve makale listeleri için tasarlanmıştır.
 */
function ArticleCardStats({ viewCount = 0, likeCount = 0, commentCount = 0 }) {
  const { t, i18n } = useTranslation()
  const fmt = (n) => n.toLocaleString(localeOf(i18n.language))
  return (
    <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-gray-100">
      {/* Görüntülenme */}
      <div 
        className="flex items-center gap-2 text-gray-700 hover:text-primary-600 transition-colors cursor-help" 
        title={`${fmt(viewCount)} ${t('card.views')}`}
      >
        <Eye size={18} className="flex-shrink-0" />
        <span className="font-bold text-base">{fmt(viewCount)}</span>
      </div>

      {/* Beğeni */}
      <div 
        className="flex items-center gap-2 text-red-500 hover:text-red-600 transition-colors cursor-help" 
        title={`${fmt(likeCount)} ${t('card.likes')}`}
      >
        <Heart size={18} className="flex-shrink-0 fill-red-500" />
        <span className="font-bold text-base">{fmt(likeCount)}</span>
      </div>

      {/* Yorum */}
      <div 
        className="flex items-center gap-2 text-gray-700 hover:text-primary-600 transition-colors cursor-help" 
        title={`${fmt(commentCount)} ${t('card.comments')}`}
      >
        <MessageCircle size={18} className="flex-shrink-0" />
        <span className="font-bold text-base">{fmt(commentCount)}</span>
      </div>
    </div>
  )
}

export default ArticleCardStats
