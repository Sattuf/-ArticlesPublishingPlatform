// Yazarın kitapları: liste, durum, düzenleme ve silme.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { BookMarked, Eye, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import bookService from '../../services/bookService'
import { BookStatus, type BookListItem } from '../../types/models'
import BookCover from '../Books/BookCover'

const STATUS_STYLE: Record<BookStatus, string> = {
  [BookStatus.Draft]: 'bg-amber-100 text-amber-800',
  [BookStatus.Published]: 'bg-emerald-100 text-emerald-800',
  [BookStatus.Archived]: 'bg-gray-100 text-gray-700',
}

export default function MyBooksPage() {
  const { t } = useTranslation()
  const [books, setBooks] = useState<BookListItem[] | null>(null)

  const load = () => bookService.mine().then(setBooks).catch(() => toast.error(t('books.mine.loadFailed')))
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const remove = async (book: BookListItem) => {
    if (!window.confirm(t('books.mine.deleteConfirm', { title: book.title }))) return
    try {
      await bookService.remove(book.id)
      toast.success(t('books.mine.deleted'))
      load()
    } catch {
      toast.error(t('books.mine.deleteFailed'))
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-gray-800">
          <BookMarked className="h-8 w-8 text-primary-600" /> {t('books.mine.title')}
        </h1>
        <Link to="/dashboard/books/new" className="flex items-center gap-1 rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white hover:bg-primary-700">
          <Plus className="h-5 w-5" /> {t('books.mine.new')}
        </Link>
      </div>

      {!books ? (
        <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary-600" /></div>
      ) : books.length === 0 ? (
        <div className="rounded-xl bg-white p-10 text-center shadow">
          <p className="mb-4 text-gray-600">{t('books.mine.empty')}</p>
          <Link to="/dashboard/books/new" className="font-semibold text-primary-600 hover:underline">{t('books.mine.createFirst')}</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {books.map((book) => (
            <li key={book.id} className="flex items-center gap-4 rounded-xl bg-white p-4 shadow">
              <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md">
                <BookCover title={book.title} url={book.coverImageUrl} className="text-[8px]" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate font-bold text-gray-900">{book.title}</h2>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${STATUS_STYLE[book.status]}`}>{t(`books.status.${book.status}`)}</span>
                </div>
                <p className="text-sm text-gray-500">
                  {t('books.chapters', { count: book.chapterCount })} · {t('books.words', { n: book.wordCount.toLocaleString() })} · {t('books.views', { count: book.viewCount })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Link to={`/books/${book.slug}`} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" title={t('books.mine.view')}><Eye className="h-5 w-5" /></Link>
                <Link to={`/dashboard/books/${book.id}`} className="rounded-lg p-2 text-primary-600 hover:bg-primary-50" title={t('books.edit')}><Pencil className="h-5 w-5" /></Link>
                <button type="button" onClick={() => remove(book)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" title={t('books.mine.delete')}><Trash2 className="h-5 w-5" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
