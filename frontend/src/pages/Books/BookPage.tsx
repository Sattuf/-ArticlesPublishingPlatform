// Kitap ayrıntı sayfası: künye bilgileri ve içindekiler.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { BookOpen, Clock, Eye, Loader2, Pencil } from 'lucide-react'
import bookService from '../../services/bookService'
import { BookStatus, type BookDetail } from '../../types/models'
import BookCover from './BookCover'

export default function BookPage() {
  const { t } = useTranslation()
  const { slug = '' } = useParams()
  const [book, setBook] = useState<BookDetail | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setBook(null)
    bookService
      .get(slug)
      .then(setBook)
      .catch(() => setError(t('books.notFound')))
  }, [slug, t])

  if (error) return <p className="mx-auto max-w-3xl rounded-lg bg-red-50 p-6 text-center text-red-700">{error}</p>
  if (!book)
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )

  const minutes = Math.max(1, Math.ceil(book.wordCount / 200))

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex flex-col gap-8 rounded-2xl bg-white p-6 shadow-md md:flex-row">
        <div className="mx-auto aspect-[3/4] w-48 shrink-0 overflow-hidden rounded-xl shadow-lg md:mx-0">
          <BookCover title={book.title} url={book.coverImageUrl} />
        </div>
        <div className="flex-1 space-y-3">
          {book.status !== BookStatus.Published && (
            <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">{t('books.draftBadge')}</span>
          )}
          <h1 className="text-3xl font-extrabold text-gray-900">{book.title}</h1>
          {book.subtitle && <p className="text-lg text-gray-600">{book.subtitle}</p>}
          <Link to={`/author/${book.author.id}`} className="inline-block font-semibold text-primary-700 hover:underline">
            {book.author.displayName}
          </Link>
          {book.description && <p className="leading-8 text-gray-700">{book.description}</p>}
          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1"><BookOpen className="h-4 w-4" /> {t('books.chapters', { count: book.chapterCount })}</span>
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {t('books.readingMinutes', { count: minutes })}</span>
            <span className="flex items-center gap-1"><Eye className="h-4 w-4" /> {book.viewCount}</span>
            {book.publisher && <span>{book.publisher}{book.publicationYear && `, ${book.publicationYear}`}</span>}
            {book.isbn && <span>ISBN {book.isbn}</span>}
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            {book.chapters[0] && (
              <Link to={`/books/${book.id}/chapters/${book.chapters[0].id}`} className="rounded-lg bg-primary-600 px-5 py-2 font-semibold text-white hover:bg-primary-700">
                {t('books.startReading')}
              </Link>
            )}
            {book.canEdit && (
              <Link to={`/dashboard/books/${book.id}`} className="flex items-center gap-1 rounded-lg border border-gray-300 px-4 py-2 font-semibold text-gray-700 hover:bg-gray-50">
                <Pencil className="h-4 w-4" /> {t('books.edit')}
              </Link>
            )}
          </div>
        </div>
      </div>

      <section className="rounded-2xl bg-white p-6 shadow-md">
        <h2 className="mb-4 text-xl font-bold text-gray-800">{t('books.toc')}</h2>
        {book.chapters.length === 0 ? (
          <p className="text-gray-500">{t('books.noChapters')}</p>
        ) : (
          <ol className="divide-y divide-gray-100">
            {book.chapters.map((c) => (
              <li key={c.id}>
                <Link to={`/books/${book.id}/chapters/${c.id}`} className="flex items-center justify-between gap-4 py-3 hover:text-primary-700">
                  <span className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-50 text-sm font-bold text-primary-700">{c.order}</span>
                    <span className="font-medium">{c.title}</span>
                  </span>
                  <span className="shrink-0 text-xs text-gray-400">{t('books.words', { n: c.wordCount.toLocaleString() })}</span>
                </Link>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
