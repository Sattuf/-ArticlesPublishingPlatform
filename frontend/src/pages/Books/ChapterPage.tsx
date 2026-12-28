// Kitap bölümü okuma sayfası: bölüm içeriği, önceki/sonraki gezinme ve okuma asistanı.
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronLeft, ChevronRight, Clock, Loader2, Pencil } from 'lucide-react'
import bookService from '../../services/bookService'
import AcademicAssistant from '../../components/Academic/AcademicAssistant'
import type { Chapter } from '../../types/models'
import ReadingLayout from '../../components/Reading/ReadingLayout'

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

  if (error) return <p className="mx-auto my-16 max-w-3xl border-s-4 border-rust bg-cream p-6 text-center text-ember">{error}</p>
  if (!chapter)
    return (
      <div className="flex justify-center py-32">
        <Loader2 className="h-8 w-8 animate-spin text-rust" />
      </div>
    )

  const navLink = 'group flex max-w-[48%] flex-col gap-1 border border-[var(--r-line)] px-4 py-3 transition-colors hover:border-[var(--r-acc)]'

  return (
    <ReadingLayout
      html={chapter.content}
      minutes={chapter.readingMinutes}
      eyebrow={
        <>
          <Link to={`/books/${chapter.bookSlug}`} className="font-semibold text-[var(--r-acc)] hover:underline">
            {chapter.bookTitle}
          </Link>
          <span className="mx-2">/</span>
          <span>{t('books.chapterN', { n: chapter.order })}</span>
        </>
      }
      header={
        <>
          <p className="font-serif text-6xl font-semibold leading-none text-[var(--r-acc)]">{chapter.order}</p>
          <h1 dir="auto" className="mt-4 font-display text-4xl font-bold leading-tight md:text-5xl">{chapter.title}</h1>
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--r-mut)]">
            <span>{chapter.author.displayName}</span>
            <span className="flex items-center gap-1"><Clock className="h-4 w-4" /> {t('books.minutes', { count: chapter.readingMinutes })}</span>
            {chapter.canEdit && (
              <Link to={`/dashboard/books/${chapter.bookId}?chapter=${chapter.id}`} className="flex items-center gap-1 text-[var(--r-acc)] hover:underline">
                <Pencil className="h-4 w-4" /> {t('books.editChapter')}
              </Link>
            )}
          </div>
        </>
      }
      // key: başka bölüme geçince sonuçlar sıfırlanır
      assistant={<AcademicAssistant key={chapter.id} getSource={() => ({ chapterId: chapter.id })} title={t('academic.readerTitle')} />}
      after={
        <nav className="flex justify-between gap-4 border-t border-[var(--r-line)] pt-8">
          {chapter.previous ? (
            <Link to={`/books/${bookId}/chapters/${chapter.previous.id}`} className={navLink}>
              <span className="flex items-center gap-1 text-xs text-[var(--r-mut)]"><ChevronLeft className="h-4 w-4 rtl:rotate-180" /> {t('books.previous')}</span>
              <span dir="auto" className="font-serif text-lg font-semibold group-hover:text-[var(--r-acc)]">{chapter.previous.title}</span>
            </Link>
          ) : <span />}
          {chapter.next && (
            <Link to={`/books/${bookId}/chapters/${chapter.next.id}`} className={`${navLink} items-end text-end`}>
              <span className="flex items-center gap-1 text-xs text-[var(--r-mut)]">{t('books.next')} <ChevronRight className="h-4 w-4 rtl:rotate-180" /></span>
              <span dir="auto" className="font-serif text-lg font-semibold group-hover:text-[var(--r-acc)]">{chapter.next.title}</span>
            </Link>
          )}
        </nav>
      }
    />
  )
}
