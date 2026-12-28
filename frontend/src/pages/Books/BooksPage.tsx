// Kitap listesi (akademik kütüphane): arama ve sayfalama.
import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Library, Loader2, Search } from 'lucide-react'
import bookService from '../../services/bookService'
import type { BookListItem, Paged } from '../../types/models'
import BookCover from './BookCover'

export default function BooksPage() {
  const { t } = useTranslation()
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

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-bold text-gray-800">
            <Library className="h-8 w-8 text-primary-600" /> {t('books.libraryTitle')}
          </h1>
          <p className="mt-1 text-gray-600">{t('books.libraryIntro')}</p>
        </div>
        <form onSubmit={submit} className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('books.searchPlaceholder')}
            className="w-64 rounded-lg border border-gray-300 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-lg bg-primary-600 px-3 text-white hover:bg-primary-700" aria-label={t('books.search')}>
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
        </div>
      ) : error ? (
        <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>
      ) : data && data.items.length === 0 ? (
        <p className="rounded-lg bg-white p-10 text-center text-gray-600 shadow">{search ? t('books.noBooksSearch') : t('books.noBooks')}</p>
      ) : (
        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {data?.items.map((book) => (
            <Link key={book.id} to={`/books/${book.slug}`} className="group overflow-hidden rounded-xl bg-white shadow-md transition hover:-translate-y-1 hover:shadow-xl">
              <div className="aspect-[3/4] overflow-hidden">
                <BookCover title={book.title} url={book.coverImageUrl} className="transition group-hover:scale-105" />
              </div>
              <div className="space-y-1 p-4">
                <h2 className="line-clamp-2 font-bold text-gray-900 group-hover:text-primary-700">{book.title}</h2>
                {book.subtitle && <p className="line-clamp-1 text-sm text-gray-500">{book.subtitle}</p>}
                <p className="text-sm text-gray-600">{book.author.displayName}</p>
                <p className="text-xs text-gray-400">
                  {t('books.chapters', { count: book.chapterCount })} · {t('books.words', { n: book.wordCount.toLocaleString() })}
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">
            {t('books.previous')}
          </button>
          <span className="text-sm text-gray-600">
            {page} / {data.totalPages}
          </span>
          <button disabled={page >= data.totalPages} onClick={() => setPage(page + 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">
            {t('books.next')}
          </button>
        </div>
      )}
    </div>
  )
}
