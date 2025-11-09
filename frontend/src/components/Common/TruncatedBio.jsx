import { useState } from 'react'

/**
 * Component لعرض النبذة الشخصية مع اختصار ذكي
 * @param {string} bio - النبذة الشخصية
 * @param {number} maxLength - الحد الأقصى للأحرف قبل الاختصار (افتراضي: 80)
 * @param {string} className - CSS classes إضافية
 * @param {boolean} showExpandButton - إظهار زر "عرض المزيد" (افتراضي: false)
 */
function TruncatedBio({ bio, maxLength = 80, className = '', showExpandButton = false }) {
  const [isExpanded, setIsExpanded] = useState(false)

  if (!bio) return null

  const shouldTruncate = bio.length > maxLength
  const displayText = shouldTruncate && !isExpanded 
    ? `${bio.substring(0, maxLength)}...` 
    : bio

  return (
    <div className={className}>
      <p className="text-sm text-gray-600" title={bio}>
        {displayText}
      </p>
      {shouldTruncate && showExpandButton && (
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="text-xs text-primary-600 hover:text-primary-700 mt-1 font-medium"
        >
          {isExpanded ? 'عرض أقل' : 'عرض المزيد'}
        </button>
      )}
    </div>
  )
}

export default TruncatedBio
