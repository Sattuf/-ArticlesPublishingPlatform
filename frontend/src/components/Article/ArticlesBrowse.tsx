// "Makaleler" bölümü: arama yapılmadığında tüm yayımlanmış makaleleri ve serileri listeler.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Loader2 } from 'lucide-react'
import api from '../../services/api'
import { localeOf } from '../../i18n'
import type { AuthorInfo } from '../../types/models'

interface Item {
  id: number
  title: string
  slug: string
  excerpt?: string | null
  publishedAt?: string | null
  readingMinutes?: number
  author: AuthorInfo
  category?: { name: string } | null
  tags: string[]
}

interface Series {
  id: number
  title: string
  description?: string | null
  items: { articleId: number; title: string; slug: string; order: number; status: number }[]
}

const PUBLISHED = 2
const PAGE_SIZE = 12

export default function ArticlesBrowse() {
  const { t, i18n } = useTranslation()
  const locale = localeOf(i18n.language)
  const num = (n: number) => n.toLocaleString(locale)
  const [items, setItems] = useState<Item[]>([])
  const [series, setSeries] = useState<Series[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    api
      .get('/articles', { params: { status: PUBLISHED, page, pageSize: PAGE_SIZE } })
      .then((r) => {
        setItems(r.data.articles ?? [])
        setTotalPages(r.data.totalPages || 1)
      })
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [page])

  useEffect(() => {
    api
      .get<Series[]>('/series')
      .then((r) => setSeries((r.data ?? []).filter((s) => s.items.some((i) => i.status === PUBLISHED))))
      .catch(() => setSeries([]))
  }, [])

  return (
    <div className="space-y-14">
      <header className="border-b border-ink/15 pb-6">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-pine">{t('nav.articles')}</p>
        <h1 className="mt-2 font-display text-4xl font-bold md:text-5xl">{t('search.browseTitle')}</h1>
        <p className="mt-3 max-w-2xl text-lg text-gray-600">{t('search.browseIntro')}</p>
      </header>

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-pine" />
        </div>
      ) : items.length === 0 ? (
        <p className="border border-ink/10 bg-white p-10 text-center text-gray-600">{t('search.browseEmpty')}</p>
      ) : (
        <ol className="grid gap-x-14 md:grid-cols-2">
          {items.map((a) => (
            <li key={a.id} className="border-b border-ink/10">
              <Link to={`/article/${a.slug}`} className="group block py-7">
                {(a.category?.name || a.tags?.[0]) && (
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-[0.14em] text-pine">{a.category?.name || a.tags[0]}</span>
                )}
                <span dir="auto" className="block font-serif text-[1.65rem] font-semibold leading-tight text-ink group-hover:text-pine">
                  {a.title}
                </span>
                {a.excerpt && <span dir="auto" className="mt-2 line-clamp-2 block leading-relaxed text-gray-600">{a.excerpt}</span>}
                <span className="mt-3 block text-sm text-gray-600">
                  {a.author?.displayName}
                  {a.publishedAt && ` · ${new Date(a.publishedAt).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })}`}
                  {` · ${t('home.minutes', { n: num(a.readingMinutes || 1) })}`}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="border-2 border-ink px-4 py-1.5 font-medium hover:bg-ink hover:text-cream disabled:opacity-40">
            {t('common.previous')}
          </button>
          <span className="text-sm tabular-nums text-gray-600">
            {num(page)} / {num(totalPages)}
          </span>
          <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="border-2 border-ink px-4 py-1.5 font-medium hover:bg-ink hover:text-cream disabled:opacity-40">
            {t('common.next')}
          </button>
        </div>
      )}

      {series.length > 0 && (
        <section>
          <h2 className="mb-6 font-display text-2xl font-semibold">{t('nav.series')}</h2>
          <ul className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {series.map((s) => {
              const parts = s.items.filter((i) => i.status === PUBLISHED).sort((x, y) => x.order - y.order)
              return (
                <li key={s.id} className="border-t-4 border-ink bg-white p-6 shadow-soft">
                  <h3 dir="auto" className="font-serif text-2xl font-semibold">{s.title}</h3>
                  {s.description && <p dir="auto" className="mt-1 text-sm text-gray-600">{s.description}</p>}
                  <ol className="mt-4 space-y-2">
                    {parts.map((p, i) => (
                      <li key={p.articleId}>
                        <Link to={`/article/${p.slug}`} className="flex gap-3 text-sm hover:text-pine">
                          <span className="w-5 shrink-0 font-serif text-lg font-semibold leading-none text-pine/60">{num(i + 1)}</span>
                          <span dir="auto">{p.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ol>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
