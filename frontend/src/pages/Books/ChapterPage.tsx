// Kitap bölümü okuma sayfası: bölüm içeriği, önceki/sonraki gezinme ve okuma asistanı.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, Clock, Loader2, Pencil } from 'lucide-react'
import bookService from '../../services/bookService'
import AcademicAssistant from '../../components/Academic/AcademicAssistant'
import type { Chapter } from '../../types/models'

export default function ChapterPage() {
  const { t } = useTranslation()
  const params = useParams()
  const bookId = Number(params.bookId)
  const chapterId = Number(params.chapterId)
  const [chapter, setChapter] = useState<Chapter | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setChapter(null)
    setError(null)
    bookService
      .getChapter(bookId, chapterId)
      .then(setChapter)
      .catch(() => setError(t('books.chapterNotFound')))
    window.scrollTo(0, 0)
  }, [bookId, chapterId, t])

  if (error) return <p className="mx-auto max-w-3xl rounded-lg bg-red-50 p-6 text-center text-red-700">{error}</p>
  if (!chapter)
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary-600" />
      </div>
    )

  return (
    <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
      <article className="space-y-6">
        <nav className="text-sm text-gray-500">
          <Link to={`/books/${chapter.bookSlug}`} className="font-semibold text-primary-700 hover:underline">
            {chapter.bookTitle}
          </Link>
          <span className="mx-2">/</span>
          <span>{t('books.chapterN', { n: chapter.order })}</span>
        </nav>
        <div className="rounded-2xl bg-white p-6 shadow-md md:p-10">
          <header className="mb-6 border-b border-gray-100 pb-4">
            <h1 dir="auto" className="text-3xl font-extrabold text-gray-900">{chapter.title}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <span>{chapter.author.displayName}</span>
              <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {t('books.minutes', { count: chapter.readingMinutes })}</span>
              {chapter.canEdit && (
                <Link to={`/dashboard/books/${chapter.bookId}?chapter=${chapter.id}`} className="flex items-center gap-1 text-primary-600 hover:underline">
                  <Pencil className="h-4 w-4" /> {t('books.editChapter')}
                </Link>
              )}
            </div>
          </header>
          {/* Bölüm HTML'i kaydedilmeden önce sunucuda temizlenir. */}
          <div className="prose prose-lg max-w-none leading-9" dir="auto" dangerouslySetInnerHTML={{ __html: chapter.content }} />
        </div>
        <div className="flex justify-between gap-4">
          {chapter.previous ? (
            <Link to={`/books/${bookId}/chapters/${chapter.previous.id}`} className="flex items-center gap-1 rounded-lg bg-white px-4 py-3 shadow hover:text-primary-700">
              <ChevronLeft className="h-5 w-5 rtl:rotate-180" /> {chapter.previous.title}
            </Link>
          ) : <span />}
          {chapter.next && (
            <Link to={`/books/${bookId}/chapters/${chapter.next.id}`} className="flex items-center gap-1 rounded-lg bg-white px-4 py-3 shadow hover:text-primary-700">
              {chapter.next.title} <ChevronRight className="h-5 w-5 rtl:rotate-180" />
            </Link>
          )}
        </div>
      </article>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        {/* key: başka bölüme geçince sonuçlar sıfırlanır */}
        <AcademicAssistant key={chapter.id} getSource={() => ({ chapterId: chapter.id })} title={t('academic.readerTitle')} />
      </aside>
    </div>
  )
}
