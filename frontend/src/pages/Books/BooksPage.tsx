// Kitap listesi (akademik kütüphane): arama ve sayfalama.
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Loader2, Search } from 'lucide-react'
import { Hills } from '../../components/Brand/Hills'
import { localeOf } from '../../i18n'
import bookService from '../../services/bookService'
import type { BookListItem, Paged } from '../../types/models'
import BookCover from './BookCover'

export default function BooksPage() {
  const { t, i18n } = useTranslation()
  const [data, setData] = useState<Paged<BookListItem> | null>(null)
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    bookService
      .list({ page, pageSize: 12, search: search || undefined })
      .then((d) => {
        setData(d)
        setError(null)
      })
      .catch(() => setError(t('books.loadFailed')))
      .finally(() => setLoading(false))
  }, [page, search, t])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setPage(1)
    setSearch(query.trim())
  }

  const num = (n: number) => n.toLocaleString(localeOf(i18n.language))

  return (
    <div>
      {/* Kütüphane başlığı */}
      <section className="relative overflow-hidden bg-ink text-cream">
        <Hills tone="onInk" className="absolute inset-x-0 bottom-0 h-2/3" />
        <div className="relative mx-auto grid max-w-[90rem] gap-8 px-5 py-14 md:grid-cols-[1fr_minmax(0,28rem)] md:items-end md:px-10 md:py-20">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage">{t('nav.books')}</p>
            <h1 className="mt-3 font-display text-4xl font-bold md:text-6xl">{t('books.libraryTitle')}</h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-cream/80">{t('books.libraryIntro')}</p>
          </div>
          <form onSubmit={submit} role="search" className="flex items-stretch bg-cream text-ink">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('books.searchPlaceholder')}
              aria-label={t('books.searchPlaceholder')}
              className="h-14 min-w-0 flex-1 bg-transparent px-5 placeholder:text-ink/60 focus:outline-none"
            />
            <button type="submit" className="bg-sage px-5 hover:bg-mist" aria-label={t('books.search')}>
              <Search className="h-5 w-5" />
            </button>
          </form>
        </div>
      </section>

      <div className="mx-auto max-w-[90rem] space-y-10 px-5 py-12 md:px-10">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-pine" />
          </div>
        ) : error ? (
          <p className="border-s-4 border-pine bg-cream p-4 text-moss">{error}</p>
        ) : data && data.items.length === 0 ? (
          <p className="border border-ink/10 bg-white p-10 text-center text-gray-600">{search ? t('books.noBooksSearch') : t('books.noBooks')}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {data?.items.map((book) => (
              <li key={book.id}>
                <Link to={`/books/${book.slug}`} className="group block">
                  <div className="aspect-[2/3] overflow-hidden shadow-medium transition-transform duration-300 group-hover:-translate-y-1">
                    <BookCover title={book.title} author={book.author.displayName} url={book.coverImageUrl} />
                  </div>
                  <h2 dir="auto" className="mt-4 line-clamp-2 font-semibold leading-snug text-ink group-hover:text-pine">{book.title}</h2>
                  {book.subtitle && <p dir="auto" className="mt-1 line-clamp-1 text-sm text-gray-600">{book.subtitle}</p>}
                  <p className="mt-1 text-sm text-gray-600">{book.author.displayName}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {t('books.chapters', { count: book.chapterCount })} · {t('books.words', { n: num(book.wordCount) })}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {data && data.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="border-2 border-ink px-4 py-1.5 font-medium hover:bg-ink hover:text-cream disabled:opacity-40">
              {t('books.previous')}
            </button>
            <span className="text-sm tabular-nums text-gray-600">
              {num(page)} / {num(data.totalPages)}
            </span>
            <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="border-2 border-ink px-4 py-1.5 font-medium hover:bg-ink hover:text-cream disabled:opacity-40">
              {t('books.next')}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
