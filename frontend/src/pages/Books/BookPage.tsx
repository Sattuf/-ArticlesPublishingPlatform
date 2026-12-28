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
      <div className="flex flex-col gap-10 border-b border-ink/15 pb-10 md:flex-row">
        <div className="mx-auto aspect-[2/3] w-52 shrink-0 overflow-hidden shadow-large md:mx-0 md:w-60">
          <BookCover title={book.title} author={book.author.displayName} url={book.coverImageUrl} />
        </div>
        <div className="flex-1 space-y-3">
          {book.status !== BookStatus.Published && (
            <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">{t('books.draftBadge')}</span>
          )}
          <h1 dir="auto" className="font-display text-4xl font-bold leading-tight text-ink md:text-5xl">{book.title}</h1>
          {book.subtitle && <p dir="auto" className="font-serif text-2xl text-gray-600">{book.subtitle}</p>}
          <Link to={`/author/${book.author.id}`} className="inline-block font-semibold text-pine hover:underline">
            {book.author.displayName}
          </Link>
          {book.description && <p dir="auto" className="max-w-2xl font-serif text-xl leading-relaxed text-gray-700">{book.description}</p>}
          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            <span className="flex items-center gap-1"><BookOpen className="h-4 w-4" /> {t('books.chapters', { count: book.chapterCount })}</span>
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {t('books.readingMinutes', { count: minutes })}</span>
            <span className="flex items-center gap-1"><Eye className="h-4 w-4" /> {book.viewCount}</span>
            {book.publisher && <span>{book.publisher}{book.publicationYear && `, ${book.publicationYear}`}</span>}
            {book.isbn && <span>ISBN {book.isbn}</span>}
          </div>
          <div className="flex flex-wrap gap-3 pt-2">
            {book.chapters[0] && (
              <Link to={`/books/${book.id}/chapters/${book.chapters[0].id}`} className="inline-flex h-12 items-center bg-ink px-6 font-semibold text-cream hover:bg-night">
                {t('books.startReading')}
              </Link>
            )}
            {book.canEdit && (
              <Link to={`/dashboard/books/${book.id}`} className="flex h-12 items-center gap-1 border-2 border-ink px-4 font-semibold text-ink hover:bg-ink hover:text-cream">
                <Pencil className="h-4 w-4" /> {t('books.edit')}
              </Link>
            )}
          </div>
        </div>
      </div>

      <section>
        <h2 className="mb-4 font-display text-2xl font-semibold text-ink">{t('books.toc')}</h2>
        {book.chapters.length === 0 ? (
          <p className="text-gray-500">{t('books.noChapters')}</p>
        ) : (
          <ol className="divide-y divide-ink/10 border-y border-ink/10">
            {book.chapters.map((c) => (
              <li key={c.id}>
                <Link to={`/books/${book.id}/chapters/${c.id}`} className="group flex items-center justify-between gap-4 py-4">
                  <span className="flex items-center gap-3">
                    <span className="w-8 font-serif text-3xl font-semibold leading-none text-pine/60">{c.order}</span>
                    <span dir="auto" className="font-serif text-xl font-semibold group-hover:text-pine">{c.title}</span>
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
