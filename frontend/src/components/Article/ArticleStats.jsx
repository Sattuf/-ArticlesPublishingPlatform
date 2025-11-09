import { Eye, Heart, MessageCircle, Share2 } from 'lucide-react'

/**
 * عرض إحصائيات المقال (مشاهدات، إعجابات، تعليقات)
 * @param {number} viewCount - عدد المشاهدات
 * @param {number} likeCount - عدد الإعجابات
 * @param {number} commentCount - عدد التعليقات
 * @param {string} size - حجم العرض: 'small' | 'medium' | 'large'
 * @param {string} layout - تخطيط العرض: 'horizontal' | 'vertical'
 * @param {boolean} showLabels - إظهار التسميات النصية
 */
function ArticleStats({ 
  viewCount = 0, 
  likeCount = 0, 
  commentCount = 0,
  size = 'medium',
  layout = 'horizontal',
  showLabels = false
}) {
  // Size configurations
  const sizeClasses = {
    small: {
      icon: 'w-3.5 h-3.5',
      text: 'text-xs',
      gap: 'gap-1'
    },
    medium: {
      icon: 'w-4 h-4',
      text: 'text-sm',
      gap: 'gap-1.5'
    },
    large: {
      icon: 'w-5 h-5',
      text: 'text-base',
      gap: 'gap-2'
    }
  }

  const currentSize = sizeClasses[size] || sizeClasses.medium

  const stats = [
    {
      icon: Eye,
      value: viewCount,
      label: 'مشاهدة',
      color: 'text-gray-600 hover:text-primary-600'
    },
    {
      icon: Heart,
      value: likeCount,
      label: 'إعجاب',
      color: 'text-red-500 hover:text-red-600'
    },
    {
      icon: MessageCircle,
      value: commentCount,
      label: 'تعليق',
      color: 'text-gray-600 hover:text-primary-600'
    }
  ]

  const containerClass = layout === 'vertical' 
    ? 'flex flex-col gap-3' 
    : 'flex items-center gap-4'

  return (
    <div className={containerClass}>
      {stats.map((stat, index) => {
        const Icon = stat.icon
        return (
          <div
            key={index}
            className={`flex items-center ${currentSize.gap} ${stat.color} transition-colors ${currentSize.text}`}
          >
            <Icon size={currentSize.icon} className="flex-shrink-0" />
            <span className="font-semibold">
              {stat.value.toLocaleString('en-US')}
            </span>
            {showLabels && (
              <span className="text-gray-500">{stat.label}</span>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default ArticleStats
