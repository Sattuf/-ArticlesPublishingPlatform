// Varak marka öğeleri: tüy (kalem) işareti ve yazı logosu.
// Tüyün biçimi tek bir SVG yolu olarak tutulur; mozaik kapaklar da aynı yolu kırparak kullanır.
import { useTranslation } from 'react-i18next'

/** Tüy işaretinin yolu (viewBox: -10 -10 733 958). */
export const QUILL_PATH =
  'M441 187.1A1200 1200 0 0 1 0 760.3A1200 1200 0 0 0 487.8 369.5L493.3 391.6A1200 1200 0 0 1 138 808.3A1200 1200 0 0 0 526.3 529.5A320 320 0 0 1 137.9 890A20 20 0 0 0 129.1 929.1A360 360 0 0 0 559.3 491.2L477.8 164.3A100 100 0 1 1 673.3 122.9A20 20 0 0 0 712.6 115.4A140 140 0 1 0 439 173.9L441.8 185.1Z'

export function QuillMark({ className = 'h-8 w-6', color = '#E8A481', title }: { className?: string; color?: string; title?: string }) {
  return (
    <svg viewBox="-10 -10 733 958" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true}>
      {title && <title>{title}</title>}
      <path d={QUILL_PATH} fill={color} />
    </svg>
  )
}

/** Logo: tüy + "Varak" + küçük alt yazı. `tone` koyu zemin için "light" seçilir. */
export function Wordmark({ tone = 'dark', compact = false, markColor }: { tone?: 'dark' | 'light'; compact?: boolean; markColor?: string }) {
  const { t } = useTranslation()
  const ink = tone === 'dark' ? 'text-ink' : 'text-cream'
  return (
    <span className="flex items-center gap-2.5">
      <QuillMark className="h-9 w-7 shrink-0" color={markColor ?? (tone === 'dark' ? '#A4532F' : '#E8A481')} />
      <span className="flex flex-col leading-none">
        <span className={`font-display text-[1.35rem] font-bold tracking-[0.02em] ${ink}`}>{t('nav.brand')}</span>
        {!compact && (
          <span className={`mt-1 whitespace-nowrap text-[0.62rem] font-medium uppercase tracking-[0.18em] ${tone === 'dark' ? 'text-gray-600' : 'text-sand'}`}>
            {t('nav.brandTagline')}
          </span>
        )}
      </span>
    </span>
  )
}
