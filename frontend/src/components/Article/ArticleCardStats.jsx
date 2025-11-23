import { Eye, Heart, MessageCircle } from 'lucide-react'

/**
 * عرض إحصائيات المقال في البطاقات
 * مصمم خصيصاً للصفحة الرئيسية وقوائم المقالات
 */
function ArticleCardStats({ viewCount = 0, likeCount = 0, commentCount = 0 }) {
  return (
    <div className="flex items-center justify-between gap-3 mt-4 pt-4 border-t border-gray-100">
      {/* Views */}
      <div 
        className="flex items-center gap-2 text-gray-700 hover:text-primary-600 transition-colors cursor-help" 
        title={`${viewCount.toLocaleString('en-US')} مشاهدة`}
      >
        <Eye size={18} className="flex-shrink-0" />
        <span className="font-bold text-base">{viewCount.toLocaleString('en-US')}</span>
      </div>

      {/* Likes */}
      <div 
        className="flex items-center gap-2 text-red-500 hover:text-red-600 transition-colors cursor-help" 
        title={`${likeCount.toLocaleString('en-US')} إعجاب`}
      >
        <Heart size={18} className="flex-shrink-0 fill-red-500" />
        <span className="font-bold text-base">{likeCount.toLocaleString('en-US')}</span>
      </div>

      {/* Comments */}
      <div 
        className="flex items-center gap-2 text-gray-700 hover:text-primary-600 transition-colors cursor-help" 
        title={`${commentCount.toLocaleString('en-US')} تعليق`}
      >
        <MessageCircle size={18} className="flex-shrink-0" />
        <span className="font-bold text-base">{commentCount.toLocaleString('en-US')}</span>
      </div>
    </div>
  )
}

export default ArticleCardStats
