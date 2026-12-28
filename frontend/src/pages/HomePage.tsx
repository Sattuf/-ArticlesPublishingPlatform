// Ana sayfa ("Tüy" yönü): her tüy yayımlanmış bir eserdir, uzunluğu okuma süresini gösterir.
// Tüye dokunmak, kaydırıcı ya da önceki/sonraki düğmeleri öne çıkan eseri değiştirir.
// Altında son makaleler, kütüphaneden kitaplar, platform rakamları ve yazarlık daveti yer alır.
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react'
import api from '../services/api'
import bookService from '../services/bookService'
import BookCover from './Books/BookCover'
import { localeOf } from '../i18n'
import { useCurrentUser } from '../store/hooks'
import type { AuthorInfo, BookListItem } from '../types/models'

interface ArticleItem {
  id: number
  title: string
  slug: string
  excerpt?: string | null
  isFeatured: boolean
  publishedAt?: string | null
  createdAt: string
  readingMinutes?: number
  author: AuthorInfo
  category?: { name: string } | null
  tags: string[]
}

interface SeriesItem {
  id: number
  title: string
  description?: string | null
  createdAt: string
  items: { articleId: number; title: string; slug: string; order: number; status: number }[]
}

type Kind = 'article' | 'book' | 'series'
type Tab = 'all' | Kind

interface Work {
  key: string
  kind: Kind
  title: string
  author?: string
  excerpt?: string | null
  minutes: number
  count?: number
  to: string
  date: string
  featured: boolean
}

const PUBLISHED = 2
const MAX_BARBS = 24
const KIND_COLOR: Record<Kind, string> = { article: '#14213C', book: '#7A3420', series: '#35507F' }

// --------------------------------------------------------------------------- tüy çizimi

/** Gövde çizgisi boyunca t (0..1) noktasındaki bir tüyün yolu; uzunluk 0..1 arası. */
function barbPath(t: number, length: number, weight: number) {
  const x0 = 641 + 77 * t
  const y0 = 176 + 308 * t
  const L = 150 + 400 * length
  const tx = x0 - L
  const ty = y0 + (-70 + 290 * t) * (L / 520)
  const mx = (x0 + tx) / 2
  const my = (y0 + ty) / 2
  const w = 0.11 + 0.05 * length
  // Az eser varken tüyler kalınlaşır; böylece tüy seyrek görünmez
  const x1 = x0 + 2.6 * weight
  const y1 = y0 + (9.5 + 3 * length) * weight
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${mx.toFixed(1)} ${(my + w * L).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}Q${(mx + 2).toFixed(1)} ${(my + (w + 0.035 * weight) * L).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}Z`
}

function Feather({
  works,
  selected,
  dimmed,
  onSelect,
  mirrored,
  label,
}: {
  works: Work[]
  selected: number
  dimmed: (w: Work) => boolean
  onSelect: (i: number) => void
  mirrored: boolean
  label: string
}) {
  const maxMin = Math.max(1, ...works.map((w) => w.minutes))
  const n = works.length
  const weight = Math.min(2.4, Math.max(1, 20 / Math.max(n, 1)))
  return (
    <svg
      viewBox="0 60 900 820"
      className="h-full w-full overflow-visible"
      role="img"
      aria-label={label}
      style={mirrored ? { transform: 'scaleX(-1)' } : undefined}
    >
      {works.map((w, i) => {
        const t = n === 1 ? 0.45 : i / (n - 1)
        const len = Math.sqrt(w.minutes / maxMin)
        const isSel = i === selected
        return (
          <path
            key={w.key}
            d={barbPath(t, len, weight)}
            fill={isSel ? '#FFFFFF' : KIND_COLOR[w.kind]}
            opacity={dimmed(w) && !isSel ? 0.18 : 1}
            onClick={() => onSelect(i)}
            className="cursor-pointer transition-[fill,opacity] duration-300 hover:opacity-80"
          >
            <title>{w.title}</title>
          </path>
        )
      })}
      <path
        d="M786.6 138.9A75 75 0 1 0 640 170L720 490A290 290 0 0 1 373.5 842.8"
        fill="none"
        stroke="#14213C"
        strokeWidth="27"
        strokeLinecap="round"
      />
    </svg>
  )
}

// --------------------------------------------------------------------------- sayfa

export default function HomePage() {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const user = useCurrentUser()
  const locale = localeOf(i18n.language)
  const num = (n: number) => n.toLocaleString(locale)
  const rtl = i18n.dir() === 'rtl'

  const [articles, setArticles] = useState<ArticleItem[]>([])
  const [books, setBooks] = useState<BookListItem[]>([])
  const [series, setSeries] = useState<SeriesItem[]>([])
  const [stats, setStats] = useState({ totalArticles: 0, totalAuthors: 0, totalReaders: 0, totalComments: 0 })
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('all')
  const [selected, setSelected] = useState(0)
  const [query, setQuery] = useState('')

  useEffect(() => {
    let alive = true
    Promise.allSettled([
      api.get('/articles', { params: { status: PUBLISHED, pageSize: 30 } }),
      bookService.list({ pageSize: 12 }),
      api.get<SeriesItem[]>('/series'),
      api.get('/stats/platform'),
    ]).then(([a, b, s, st]) => {
      if (!alive) return
      if (a.status === 'fulfilled') setArticles(a.value.data.articles ?? [])
      if (b.status === 'fulfilled') setBooks(b.value.items ?? [])
      if (s.status === 'fulfilled') setSeries(s.value.data ?? [])
      if (st.status === 'fulfilled') setStats(st.value.data)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  // Tüm eserleri tek bir listede topla: öne çıkanlar önce, sonra en yeniler
  const works = useMemo<Work[]>(() => {
    const list: Work[] = [
      ...articles.map((a) => ({
        key: `a${a.id}`,
        kind: 'article' as const,
        title: a.title,
        author: a.author?.displayName,
        excerpt: a.excerpt,
        minutes: a.readingMinutes || 1,
        to: `/article/${a.slug}`,
        date: a.publishedAt || a.createdAt,
        featured: a.isFeatured,
      })),
      ...books.map((b) => ({
        key: `b${b.id}`,
        kind: 'book' as const,
        title: b.title,
        author: b.author?.displayName,
        excerpt: b.subtitle || b.description,
        minutes: Math.max(1, Math.round(b.wordCount / 200)),
        count: b.chapterCount,
        to: `/books/${b.slug}`,
        date: b.publishedAt || b.updatedAt,
        featured: false,
      })),
      ...series.flatMap((s) => {
        const parts = s.items.filter((i) => i.status === PUBLISHED).sort((x, y) => x.order - y.order)
        if (parts.length === 0) return []
        const minutes = parts.reduce((sum, p) => sum + (articles.find((a) => a.id === p.articleId)?.readingMinutes || 1), 0)
        return [
          {
            key: `s${s.id}`,
            kind: 'series' as const,
            title: s.title,
            excerpt: s.description,
            minutes,
            count: parts.length,
            to: `/article/${parts[0].slug}`,
            date: s.createdAt,
            featured: false,
          },
        ]
      }),
    ]
    return list
      .sort((x, y) => Number(y.featured) - Number(x.featured) || +new Date(y.date) - +new Date(x.date))
      .slice(0, MAX_BARBS)
  }, [articles, books, series])

  const visible = useMemo(() => (tab === 'all' ? works : works.filter((w) => w.kind === tab)), [works, tab])
  const current = visible[Math.min(selected, visible.length - 1)]
  const q = query.trim().toLocaleLowerCase(locale)
  const matchesQuery = (w: Work) => !q || `${w.title} ${w.author ?? ''}`.toLocaleLowerCase(locale).includes(q)
  const matchCount = q ? visible.filter(matchesQuery).length : 0

  useEffect(() => setSelected(0), [tab])

  // Arama yazıldıkça ilk eşleşen tüyü öne çıkar
  useEffect(() => {
    if (!q) return
    const i = visible.findIndex(matchesQuery)
    if (i >= 0) setSelected(i)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const step = (d: number) => visible.length && setSelected((s) => (s + d + visible.length) % visible.length)

  const submitSearch = (e: FormEvent) => {
    e.preventDefault()
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  const kindLabel = (w: Work) =>
    w.kind === 'article'
      ? t('home.kindArticle')
      : w.kind === 'book'
        ? `${t('home.kindBook')}, ${t('home.chapters', { count: w.count ?? 0 })}`
        : `${t('home.kindSeries')}, ${t('home.parts', { count: w.count ?? 0 })}`
  const readLabel = (w: Work) => (w.kind === 'article' ? t('home.readArticle') : w.kind === 'book' ? t('home.readBook') : t('home.readSeries'))
  const Prev = rtl ? ChevronRight : ChevronLeft
  const Next = rtl ? ChevronLeft : ChevronRight
  const Forward = rtl ? ArrowLeft : ArrowRight

  const tabs: { key: Tab; label: string }[] = [
    { key: 'all', label: t('home.tabAll') },
    { key: 'article', label: t('home.tabArticles') },
    { key: 'book', label: t('home.tabBooks') },
    { key: 'series', label: t('home.tabSeries') },
  ]

  const latest = articles.slice(0, 6)
  const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '')

  return (
    <div>
      {/* ------------------------------------------------------------ Tüy */}
      <section className="relative overflow-hidden bg-peach text-ink">
        <div className="mx-auto grid max-w-[90rem] gap-6 px-5 pb-12 pt-6 md:px-10 lg:min-h-[calc(100vh-4.5rem)] lg:grid-cols-[minmax(0,34rem)_1fr] lg:gap-10 lg:pb-16">
          <div className="relative z-10 flex flex-col">
            <p className="font-serif text-xl font-semibold leading-snug md:text-2xl">{t('home.tagline')}</p>

            <div className="mt-6 min-h-[14rem] md:mt-9" aria-live="polite">
              {loading ? (
                <div className="space-y-4" aria-hidden="true">
                  <div className="h-14 w-11/12 animate-pulse rounded bg-ink/10" />
                  <div className="h-14 w-2/3 animate-pulse rounded bg-ink/10" />
                  <div className="h-5 w-1/3 animate-pulse rounded bg-ink/10" />
                </div>
              ) : current ? (
                <div key={current.key} className="animate-fade-in">
                  <h1 dir="auto" className="line-clamp-4 font-display text-[2rem] font-bold sm:line-clamp-3 sm:text-4xl leading-[1.12] tracking-[-0.01em] md:text-5xl xl:text-[3.4rem]">
                    {current.title}
                  </h1>
                  {current.author && <p dir="auto" className="mt-5 text-lg">{current.author}</p>}
                  <p className="mt-3 text-lg font-semibold">
                    {kindLabel(current)}, {t('home.minutes', { n: num(current.minutes) })}
                  </p>
                  {current.excerpt && <p dir="auto" className="mt-4 line-clamp-3 max-w-xl leading-relaxed text-ink/80">{current.excerpt}</p>}
                </div>
              ) : (
                <div>
                  <h1 className="font-display text-4xl font-bold md:text-5xl">{t('home.emptyTitle')}</h1>
                  <p className="mt-4 max-w-md text-lg text-ink/80">{t('home.emptyText')}</p>
                </div>
              )}
            </div>

            {current && (
              <>
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link to={current.to} className="inline-flex h-14 items-center bg-ink px-8 text-lg font-semibold text-cream transition-colors hover:bg-night">
                    {readLabel(current)}
                  </Link>
                  <button type="button" onClick={() => step(-1)} aria-label={t('home.prev')} className="flex h-14 w-14 items-center justify-center border-2 border-ink transition-colors hover:bg-ink hover:text-cream">
                    <Prev className="h-6 w-6" />
                  </button>
                  <button type="button" onClick={() => step(1)} aria-label={t('home.next')} className="flex h-14 w-14 items-center justify-center border-2 border-ink transition-colors hover:bg-ink hover:text-cream">
                    <Next className="h-6 w-6" />
                  </button>
                  <span className="ms-2 text-sm font-medium tabular-nums text-ink/70">
                    {t('home.position', { current: num(selected + 1), total: num(visible.length) })}
                  </span>
                </div>

                <label className="mt-6 block">
                  <span className="text-sm font-medium">{t('home.scrub')}</span>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, visible.length - 1)}
                    value={Math.min(selected, visible.length - 1)}
                    onChange={(e) => setSelected(Number(e.target.value))}
                    className="feather-range mt-3 w-full"
                    aria-valuetext={current.title}
                  />
                </label>
              </>
            )}

            <div role="tablist" aria-label={t('home.filterLabel')} className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
              {tabs.map((x) => (
                <button
                  key={x.key}
                  role="tab"
                  type="button"
                  aria-selected={tab === x.key}
                  onClick={() => setTab(x.key)}
                  className={`border-b-[3px] pb-1.5 text-[1.05rem] font-medium transition-colors ${tab === x.key ? 'border-ink' : 'border-transparent text-ink/70 hover:text-ink'}`}
                >
                  {x.label}
                </button>
              ))}
            </div>

            <form onSubmit={submitSearch} role="search" className="mt-5 flex items-stretch bg-cream/80 focus-within:bg-cream">
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('home.searchPlaceholder')}
                aria-label={t('home.searchPlaceholder')}
                className="h-14 min-w-0 flex-1 bg-transparent px-5 text-ink placeholder:text-ink/60 focus:outline-none"
              />
              <button type="submit" aria-label={t('home.searchSubmit')} className="px-5 text-ink hover:text-rust">
                <Search className="h-5 w-5" />
              </button>
            </form>
            {q && (
              <p className="mt-2 text-sm text-ink/75" aria-live="polite">
                {matchCount ? t('home.matches', { count: matchCount }) : t('home.noMatches')}
              </p>
            )}
          </div>

          {/* Tüy: geniş ekranda yanda, dar ekranda metnin altında */}
          <div className="relative -mx-5 h-[92vw] max-h-[34rem] md:-mx-10 lg:mx-0 lg:h-auto lg:max-h-none">
            {visible.length > 0 && (
              <div className="absolute inset-0 lg:-inset-y-4">
                <Feather
                  works={visible}
                  selected={Math.min(selected, visible.length - 1)}
                  dimmed={(w) => !matchesQuery(w)}
                  onSelect={setSelected}
                  mirrored={!rtl}
                  label={t('home.featherLabel')}
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------ Son makaleler */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-[90rem] px-5 py-16 md:px-10 md:py-20">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rust">{t('home.listEyebrow')}</p>
              <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">{t('home.listTitle')}</h2>
            </div>
            <Link to="/search" className="inline-flex items-center gap-2 font-medium text-ink hover:text-rust">
              {t('home.allArticles')} <Forward className="h-4 w-4" />
            </Link>
          </div>
          <ol className="grid gap-x-14 md:grid-cols-2">
            {latest.map((a, i) => (
              <li key={a.id} className="border-b border-ink/10">
                <Link to={`/article/${a.slug}`} className="group flex gap-5 py-7">
                  <span className="w-10 shrink-0 font-serif text-4xl font-semibold leading-none text-peach">{num(i + 1)}</span>
                  <span className="min-w-0 flex-1">
                    {(a.category?.name || a.tags?.[0]) && (
                      <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-rust">{a.category?.name || a.tags[0]}</span>
                    )}
                    <span dir="auto" className="block font-serif text-[1.65rem] font-semibold leading-tight text-ink group-hover:text-rust">
                      {a.title}
                    </span>
                    {a.excerpt && <span dir="auto" className="mt-2 line-clamp-2 block leading-relaxed text-gray-600">{a.excerpt}</span>}
                    <span className="mt-3 block text-sm text-gray-600">
                      {a.author?.displayName} · {fmtDate(a.publishedAt)} · {t('home.minutes', { n: num(a.readingMinutes || 1) })}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* ------------------------------------------------------------ Kütüphane */}
      {books.length > 0 && (
        <section className="bg-cream/60">
          <div className="mx-auto max-w-[90rem] px-5 py-16 md:px-10 md:py-20">
            <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rust">{t('home.libraryEyebrow')}</p>
                <h2 className="mt-2 font-display text-3xl font-semibold md:text-4xl">{t('home.libraryTitle')}</h2>
              </div>
              <Link to="/books" className="inline-flex items-center gap-2 font-medium text-ink hover:text-rust">
                {t('home.allBooks')} <Forward className="h-4 w-4" />
              </Link>
            </div>
            <ul className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
              {books.slice(0, 6).map((b) => (
                <li key={b.id}>
                  <Link to={`/books/${b.slug}`} className="group block">
                    <div className="aspect-[2/3] overflow-hidden shadow-medium transition-transform duration-300 group-hover:-translate-y-1">
                      <BookCover title={b.title} author={b.author?.displayName} url={b.coverImageUrl} />
                    </div>
                    <p dir="auto" className="mt-3 line-clamp-2 font-medium leading-snug text-ink group-hover:text-rust">{b.title}</p>
                    <p className="mt-1 text-sm text-gray-600">{t('home.chapters', { count: b.chapterCount })}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* ------------------------------------------------------------ Rakamlar */}
      <section aria-label={t('home.statsTitle')} className="bg-ink text-cream">
        <dl className="mx-auto grid max-w-[90rem] grid-cols-2 gap-y-10 px-5 py-14 md:grid-cols-4 md:px-10">
          {[
            [stats.totalArticles, t('home.statArticles')],
            [stats.totalAuthors, t('home.statAuthors')],
            [stats.totalReaders, t('home.statUsers')],
            [stats.totalComments, t('home.statComments')],
          ].map(([value, label]) => (
            <div key={label as string} className="border-s border-white/15 ps-5">
              <dd className="font-serif text-5xl font-semibold leading-none text-peach md:text-6xl">{num(value as number)}</dd>
              <dt className="mt-2 text-sm text-cream/75">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {/* ------------------------------------------------------------ Yazarlık daveti */}
      {(!user || user.role === 'Reader') && (
        <section className="mx-auto max-w-[90rem] px-5 pt-16 md:px-10">
          <div className="grid items-center gap-6 border-2 border-ink p-8 md:grid-cols-[1fr_auto] md:p-12">
            <div>
              <h2 className="font-display text-3xl font-semibold">{t('home.ctaTitle')}</h2>
              <p className="mt-3 max-w-2xl text-lg text-gray-700">{t('home.ctaText')}</p>
              {user && <p className="mt-2 text-sm text-gray-600">{t('home.ctaNote')}</p>}
            </div>
            {user ? (
              <a
                href={`mailto:sattufmuhammedhayr@gmail.com?subject=${encodeURIComponent(t('home.upgradeSubject'))}&body=${encodeURIComponent(t('home.upgradeBody'))}`}
                className="inline-flex h-14 items-center justify-center bg-rust px-8 font-semibold text-cream transition-colors hover:bg-ember"
              >
                {t('home.ctaRequest')}
              </a>
            ) : (
              <Link to="/register" className="inline-flex h-14 items-center justify-center bg-rust px-8 font-semibold text-cream transition-colors hover:bg-ember">
                {t('home.ctaStart')}
              </Link>
            )}
          </div>
        </section>
      )}
    </div>
  )
}
