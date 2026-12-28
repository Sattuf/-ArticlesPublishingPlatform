// Okuma düzeni ("Kanat" yönü): üstte ilerleme çubuğu, yanda içindekiler ve kalan süre,
// ortada serif metin, öbür yanda okuma asistanı. Gündüz / gece / kâğıt kipleri tarayıcıda saklanır.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Moon, ScrollText, Sun } from 'lucide-react'
import { localeOf } from '../../i18n'

export type ReadingMode = 'day' | 'night' | 'paper'
const MODE_KEY = 'readingMode'

function useReadingMode(): [ReadingMode, (m: ReadingMode) => void] {
  const [mode, setMode] = useState<ReadingMode>(() => {
    const saved = localStorage.getItem(MODE_KEY)
    return saved === 'night' || saved === 'paper' ? saved : 'day'
  })
  const update = (m: ReadingMode) => {
    localStorage.setItem(MODE_KEY, m)
    setMode(m)
  }
  return [mode, update]
}

interface Heading {
  id: string
  text: string
  level: number
}

export function ModeSwitch({ mode, onChange }: { mode: ReadingMode; onChange: (m: ReadingMode) => void }) {
  const { t } = useTranslation()
  const items: { key: ReadingMode; label: string; Icon: typeof Sun }[] = [
    { key: 'day', label: t('reading.modeDay'), Icon: Sun },
    { key: 'night', label: t('reading.modeNight'), Icon: Moon },
    { key: 'paper', label: t('reading.modePaper'), Icon: ScrollText },
  ]
  return (
    <div role="radiogroup" aria-label={t('reading.modeLabel')} className="inline-flex border border-[var(--r-line)]">
      {items.map(({ key, label, Icon }) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={mode === key}
          onClick={() => onChange(key)}
          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors ${
            mode === key ? 'bg-[var(--r-ink)] text-[var(--r-bg)]' : 'text-[var(--r-mut)] hover:text-[var(--r-ink)]'
          }`}
        >
          <Icon className="h-3.5 w-3.5" /> {label}
        </button>
      ))}
    </div>
  )
}

export default function ReadingLayout({
  html,
  minutes,
  eyebrow,
  header,
  assistant,
  after,
}: {
  /** Sunucuda temizlenmiş HTML içerik */
  html: string
  /** Toplam okuma süresi (dakika) */
  minutes: number
  eyebrow?: ReactNode
  header: ReactNode
  assistant?: ReactNode
  /** Metnin altında gösterilecekler: gezinme, beğeni, yorumlar */
  after?: ReactNode
}) {
  const { t, i18n } = useTranslation()
  const num = (n: number) => n.toLocaleString(localeOf(i18n.language))
  const [mode, setMode] = useReadingMode()
  const bodyRef = useRef<HTMLDivElement>(null)
  const [headings, setHeadings] = useState<Heading[]>([])
  const [active, setActive] = useState<string | null>(null)
  const [progress, setProgress] = useState(0)

  // İçerikteki başlıkları topla ve bağlantı verilebilsin diye kimlik ata
  useEffect(() => {
    const root = bodyRef.current
    if (!root) return
    const found = Array.from(root.querySelectorAll<HTMLHeadingElement>('h1, h2, h3')).map((h, i) => {
      if (!h.id) h.id = `bolum-${i + 1}`
      return { id: h.id, text: h.textContent?.trim() || '', level: Number(h.tagName[1]) }
    })
    setHeadings(found.filter((h) => h.text))
  }, [html])

  // Kaydırma: ilerleme oranı ve o an okunan başlık
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const root = bodyRef.current
      if (!root) return
      const rect = root.getBoundingClientRect()
      const span = rect.height - window.innerHeight * 0.6
      const p = span <= 0 ? (rect.top < window.innerHeight ? 1 : 0) : (window.innerHeight * 0.4 - rect.top) / span
      setProgress(Math.min(1, Math.max(0, p)))
      let current: string | null = null
      for (const h of root.querySelectorAll<HTMLElement>('h1[id], h2[id], h3[id]')) {
        if (h.getBoundingClientRect().top < window.innerHeight * 0.3) current = h.id
      }
      setActive(current)
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      if (frame) cancelAnimationFrame(frame)
    }
  }, [html])

  const left = Math.max(0, Math.ceil(minutes * (1 - progress)))
  const remaining = progress >= 0.99 ? t('reading.finished') : t('reading.minutesLeft', { n: num(Math.max(1, left)) })

  const toc = (
    <nav aria-label={t('reading.contents')} className="space-y-4">
      <div>
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-[var(--r-acc)]">{t('reading.contents')}</p>
        <p className="mt-1 text-sm text-[var(--r-mut)]" aria-live="polite">{remaining}</p>
      </div>
      <div className="h-1 w-full bg-[var(--r-line)]" role="progressbar" aria-label={t('reading.progress')} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
        <div className="h-full bg-[var(--r-acc)] transition-[width] duration-150" style={{ width: `${progress * 100}%` }} />
      </div>
      {headings.length > 0 && (
        <ol className="space-y-0.5 border-s border-[var(--r-line)]">
          {headings.map((h) => (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                dir="auto"
                className={`-ms-px block border-s-[3px] py-1.5 text-sm leading-snug transition-colors ${h.level > 2 ? 'ps-6' : 'ps-3'} ${
                  active === h.id ? 'border-[var(--r-acc)] font-semibold text-[var(--r-acc)]' : 'border-transparent text-[var(--r-mut)] hover:text-[var(--r-ink)]'
                }`}
              >
                {h.text}
              </a>
            </li>
          ))}
        </ol>
      )}
    </nav>
  )

  return (
    <div className="reading-surface min-h-screen" data-mode={mode}>
      {/* İnce ilerleme çubuğu: menünün hemen altında */}
      <div className="sticky top-16 z-40 h-[3px] bg-transparent md:top-[4.5rem]" aria-hidden="true">
        <div className="h-full bg-[var(--r-acc)]" style={{ width: `${progress * 100}%` }} />
      </div>

      <div className="mx-auto grid max-w-[90rem] gap-10 px-5 pb-16 pt-8 md:px-10 xl:grid-cols-[13rem_minmax(0,44rem)_minmax(20rem,1fr)] xl:gap-12">
        <aside className="hidden xl:block">
          <div className="sticky top-28">{toc}</div>
        </aside>

        <article className="min-w-0">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-[var(--r-mut)]">{eyebrow}</div>
            <ModeSwitch mode={mode} onChange={setMode} />
          </div>
          <header className="mb-10 border-b border-[var(--r-line)] pb-8">{header}</header>

          {/* Dar ekranda içindekiler metnin üstünde açılır bir kutu olur */}
          {headings.length > 1 && (
            <details className="mb-8 border border-[var(--r-line)] p-4 xl:hidden">
              <summary className="cursor-pointer text-sm font-semibold">
                {t('reading.contents')} · <span className="font-normal text-[var(--r-mut)]">{remaining}</span>
              </summary>
              <div className="mt-4">{toc}</div>
            </details>
          )}

          {/* İçerik HTML'i kaydedilmeden önce sunucuda temizlenir. */}
          <div ref={bodyRef} className="reading" dir="auto" dangerouslySetInnerHTML={{ __html: html }} />

          {after && <div className="mt-14 space-y-10">{after}</div>}
        </article>

        {assistant && (
          <aside aria-label={t('reading.assistant')} className="min-w-0 xl:sticky xl:top-28 xl:self-start">
            {assistant}
          </aside>
        )}
      </div>
    </div>
  )
}
