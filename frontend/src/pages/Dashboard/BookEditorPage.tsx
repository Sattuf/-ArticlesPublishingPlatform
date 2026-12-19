// Kitap düzenleyici: kitap bilgileri, bölüm ekleme/sıralama/silme ve yazım asistanı.
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { ArrowDown, ArrowUp, Eye, Loader2, Plus, Save, Trash2 } from 'lucide-react'
import api from '../../services/api'
import bookService from '../../services/bookService'
import RichTextEditor from '../../components/Editor/RichTextEditor'
import AcademicAssistant from '../../components/Academic/AcademicAssistant'
import { errorMessage, htmlToText, textToHtml } from '../../components/Academic/textUtils'
import { BookStatus, type BookDetail, type BookInput, type CategoryInfo } from '../../types/models'

const EMPTY_BOOK: BookInput = { title: '', subtitle: '', description: '', coverImageUrl: '', isbn: '', publisher: '', publicationYear: null, language: 'tr', categoryId: null, status: BookStatus.Draft }

const LANGUAGES = [
  { value: 'tr', label: 'Türkçe' },
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'العربية' },
  { value: 'de', label: 'Deutsch' },
  { value: 'fr', label: 'Français' },
]

interface ChapterDraft {
  id: number | null
  title: string
  content: string
}

export default function BookEditorPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  const [book, setBook] = useState<BookDetail | null>(null)
  const [form, setForm] = useState<BookInput>(EMPTY_BOOK)
  const [categories, setCategories] = useState<CategoryInfo[]>([])
  const [savingBook, setSavingBook] = useState(false)
  const [chapter, setChapter] = useState<ChapterDraft | null>(null)
  const [savingChapter, setSavingChapter] = useState(false)
  const chapterRef = useRef(chapter)
  chapterRef.current = chapter

  const selectedChapterId = Number(searchParams.get('chapter')) || null

  const loadBook = useCallback(async () => {
    if (isNew) return
    try {
      const b = await bookService.get(id!)
      if (!b.canEdit) {
        toast.error(t('books.editor.noPermission'))
        navigate('/dashboard/books')
        return
      }
      setBook(b)
      setForm({
        title: b.title,
        subtitle: b.subtitle ?? '',
        description: b.description ?? '',
        coverImageUrl: b.coverImageUrl ?? '',
        isbn: b.isbn ?? '',
        publisher: b.publisher ?? '',
        publicationYear: b.publicationYear ?? null,
        language: b.language,
        categoryId: b.category?.id ?? null,
        status: b.status,
      })
    } catch {
      toast.error(t('books.notFound'))
      navigate('/dashboard/books')
    }
  }, [id, isNew, navigate, t])

  useEffect(() => {
    loadBook()
    api.get<CategoryInfo[]>('/categories').then((r) => setCategories(r.data)).catch(() => setCategories([]))
  }, [loadBook])

  // ?chapter= ile belirtilen bölümü aç
  useEffect(() => {
    if (!book || !selectedChapterId || chapterRef.current?.id === selectedChapterId) return
    bookService
      .getChapter(book.id, selectedChapterId)
      .then((c) => setChapter({ id: c.id, title: c.title, content: c.content }))
      .catch(() => toast.error(t('books.editor.chapterLoadFailed')))
  }, [book, selectedChapterId, t])

  const saveBook = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) {
      toast.error(t('books.editor.titleRequired'))
      return
    }
    setSavingBook(true)
    try {
      const payload = { ...form, publicationYear: form.publicationYear || null, categoryId: form.categoryId || null }
      if (isNew) {
        const created = await bookService.create(payload)
        toast.success(t('books.editor.created'))
        navigate(`/dashboard/books/${created.id}`, { replace: true })
      } else {
        setBook(await bookService.update(book!.id, payload))
        toast.success(t('books.editor.saved'))
      }
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSavingBook(false)
    }
  }

  const saveChapter = async () => {
    if (!book || !chapter) return
    if (!chapter.title.trim() || !htmlToText(chapter.content)) {
      toast.error(t('books.editor.chapterRequired'))
      return
    }
    setSavingChapter(true)
    try {
      const saved = chapter.id
        ? await bookService.updateChapter(book.id, chapter.id, { title: chapter.title, content: chapter.content })
        : await bookService.createChapter(book.id, { title: chapter.title, content: chapter.content })
      setChapter({ id: saved.id, title: saved.title, content: saved.content })
      setSearchParams({ chapter: String(saved.id) }, { replace: true })
      toast.success(t('books.editor.chapterSaved'))
      await loadBook()
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setSavingChapter(false)
    }
  }

  const move = async (index: number, delta: number) => {
    if (!book) return
    const ids = book.chapters.map((c) => c.id)
    const target = index + delta
    if (target < 0 || target >= ids.length) return
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    try {
      await bookService.reorderChapters(book.id, ids)
      await loadBook()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const removeChapter = async (chapterId: number, title: string) => {
    if (!book || !window.confirm(t('books.editor.chapterDeleteConfirm', { title }))) return
    try {
      await bookService.removeChapter(book.id, chapterId)
      if (chapter?.id === chapterId) {
        setChapter(null)
        setSearchParams({}, { replace: true })
      }
      await loadBook()
      toast.success(t('books.editor.chapterDeleted'))
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  const field = (key: keyof BookInput) => ({
    value: (form[key] ?? '') as string | number,
    onChange: (e: { target: { value: string } }) => setForm((f) => ({ ...f, [key]: e.target.value })),
  })

  if (!isNew && !book) {
    return <div className="flex justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-primary-600" /></div>
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-gray-800">{isNew ? t('books.editor.newTitle') : t('books.editor.editTitle', { title: book!.title })}</h1>
        <div className="flex gap-2">
          <Link to="/dashboard/books" className="rounded-lg border px-4 py-2 text-gray-700 hover:bg-gray-50">{t('books.mine.title')}</Link>
          {book && (
            <Link to={`/books/${book.slug}`} className="flex items-center gap-1 rounded-lg border px-4 py-2 text-gray-700 hover:bg-gray-50">
              <Eye className="h-4 w-4" /> {t('books.editor.preview')}
            </Link>
          )}
        </div>
      </div>

      {/* Kitap bilgileri */}
      <form onSubmit={saveBook} className="grid gap-4 rounded-2xl bg-white p-6 shadow-md md:grid-cols-2">
        <label className="md:col-span-2">
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldTitle')}</span>
          <input required maxLength={200} {...field('title')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="auto" />
        </label>
        <label className="md:col-span-2">
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldSubtitle')}</span>
          <input maxLength={300} {...field('subtitle')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="auto" />
        </label>
        <label className="md:col-span-2">
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldDescription')}</span>
          <textarea rows={3} maxLength={4000} {...field('description')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="auto" />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldCover')}</span>
          <input maxLength={500} {...field('coverImageUrl')} placeholder="https://..." className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="ltr" />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">ISBN</span>
          <input maxLength={20} {...field('isbn')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="ltr" />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldPublisher')}</span>
          <input maxLength={200} {...field('publisher')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="auto" />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldYear')}</span>
          <input
            type="number"
            min={1000}
            max={3000}
            value={form.publicationYear ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, publicationYear: e.target.value ? Number(e.target.value) : null }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldLanguage')}</span>
          <select {...field('language')} className="w-full rounded-lg border border-gray-300 px-3 py-2">
            {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldCategory')}</span>
          <select
            value={form.categoryId ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value ? Number(e.target.value) : null }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="">{t('books.editor.noCategory')}</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">{t('books.editor.fieldStatus')}</span>
          <select
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: Number(e.target.value) as BookStatus }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value={BookStatus.Draft}>{t('books.status.0')}</option>
            <option value={BookStatus.Published}>{t('books.status.1')}</option>
            <option value={BookStatus.Archived}>{t('books.status.2')}</option>
          </select>
        </label>
        <div className="flex items-end justify-end md:col-span-2">
          <button type="submit" disabled={savingBook} className="flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2 font-semibold text-white hover:bg-primary-700 disabled:opacity-60">
            {savingBook ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isNew ? t('books.editor.create') : t('books.editor.save')}
          </button>
        </div>
      </form>

      {/* Bölümler */}
      {book && (
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="space-y-3 rounded-2xl bg-white p-4 shadow-md lg:self-start">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-800">{t('books.editor.chaptersCount', { count: book.chapters.length })}</h2>
              <button
                type="button"
                onClick={() => {
                  setChapter({ id: null, title: t('books.chapterN', { n: book.chapters.length + 1 }), content: '' })
                  setSearchParams({}, { replace: true })
                }}
                className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline"
              >
                <Plus className="h-4 w-4" /> {t('books.editor.newChapter')}
              </button>
            </div>
            <ol className="space-y-1">
              {book.chapters.map((c, i) => (
                <li key={c.id} className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 ${chapter?.id === c.id ? 'bg-primary-50' : 'hover:bg-gray-50'}`}>
                  <button type="button" onClick={() => setSearchParams({ chapter: String(c.id) })} className="min-w-0 flex-1 truncate text-start text-sm">
                    <span className="font-bold text-primary-700">{c.order}.</span> {c.title}
                  </button>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="text-gray-400 hover:text-gray-700 disabled:opacity-20" title={t('books.editor.up')}><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === book.chapters.length - 1} className="text-gray-400 hover:text-gray-700 disabled:opacity-20" title={t('books.editor.down')}><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" onClick={() => removeChapter(c.id, c.title)} className="text-red-400 hover:text-red-600" title={t('books.editor.delete')}><Trash2 className="h-4 w-4" /></button>
                </li>
              ))}
            </ol>
          </aside>

          {chapter ? (
            <div className="space-y-6">
              <div className="space-y-4 rounded-2xl bg-white p-6 shadow-md">
                <input
                  value={chapter.title}
                  onChange={(e) => setChapter({ ...chapter, title: e.target.value })}
                  maxLength={200}
                  placeholder={t('books.editor.chapterTitle')}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-xl font-bold"
                  dir="auto"
                />
                <RichTextEditor
                  key={chapter.id ?? 'new'}
                  content={chapter.content}
                  onChange={(html) => setChapter((c) => (c ? { ...c, content: html } : c))}
                />
                <div className="flex justify-end">
                  <button type="button" onClick={saveChapter} disabled={savingChapter} className="flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2 font-semibold text-white hover:bg-primary-700 disabled:opacity-60">
                    {savingChapter ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    {t('books.editor.saveChapter')}
                  </button>
                </div>
              </div>

              <AcademicAssistant
                key={chapter.id ?? 'new'}
                tabs={['language', 'summary', 'concepts', 'quiz']}
                title={t('academic.writerTitle')}
                getSource={() => {
                  const text = htmlToText(chapterRef.current?.content ?? '')
                  return text ? { text } : null
                }}
                getText={() => htmlToText(chapterRef.current?.content ?? '')}
                onApply={(text) => {
                  if (window.confirm(t('books.editor.applyConfirm'))) {
                    setChapter((c) => (c ? { ...c, content: textToHtml(text) } : c))
                  }
                }}
              />
            </div>
          ) : (
            <div className="flex items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 p-10 text-gray-500">
              {t('books.editor.pickChapter')}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
