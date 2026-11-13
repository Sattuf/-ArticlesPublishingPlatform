import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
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
        toast.error('لا تملك صلاحية تحرير هذا الكتاب')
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
      toast.error('الكتاب غير موجود')
      navigate('/dashboard/books')
    }
  }, [id, isNew, navigate])

  useEffect(() => {
    loadBook()
    api.get<CategoryInfo[]>('/categories').then((r) => setCategories(r.data)).catch(() => setCategories([]))
  }, [loadBook])

  // Open the chapter named in ?chapter=
  useEffect(() => {
    if (!book || !selectedChapterId || chapterRef.current?.id === selectedChapterId) return
    bookService
      .getChapter(book.id, selectedChapterId)
      .then((c) => setChapter({ id: c.id, title: c.title, content: c.content }))
      .catch(() => toast.error('تعذر تحميل الفصل'))
  }, [book, selectedChapterId])

  const saveBook = async (e: FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) {
      toast.error('العنوان مطلوب')
      return
    }
    setSavingBook(true)
    try {
      const payload = { ...form, publicationYear: form.publicationYear || null, categoryId: form.categoryId || null }
      if (isNew) {
        const created = await bookService.create(payload)
        toast.success('تم إنشاء الكتاب، أضف الآن فصوله')
        navigate(`/dashboard/books/${created.id}`, { replace: true })
      } else {
        setBook(await bookService.update(book!.id, payload))
        toast.success('تم حفظ بيانات الكتاب')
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
      toast.error('عنوان الفصل ومحتواه مطلوبان')
      return
    }
    setSavingChapter(true)
    try {
      const saved = chapter.id
        ? await bookService.updateChapter(book.id, chapter.id, { title: chapter.title, content: chapter.content })
        : await bookService.createChapter(book.id, { title: chapter.title, content: chapter.content })
      setChapter({ id: saved.id, title: saved.title, content: saved.content })
      setSearchParams({ chapter: String(saved.id) }, { replace: true })
      toast.success('تم حفظ الفصل')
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
    if (!book || !window.confirm(`حذف الفصل "${title}"؟`)) return
    try {
      await bookService.removeChapter(book.id, chapterId)
      if (chapter?.id === chapterId) {
        setChapter(null)
        setSearchParams({}, { replace: true })
      }
      await loadBook()
      toast.success('تم حذف الفصل')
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
        <h1 className="text-3xl font-bold text-gray-800">{isNew ? 'كتاب جديد' : `تحرير: ${book!.title}`}</h1>
        <div className="flex gap-2">
          <Link to="/dashboard/books" className="rounded-lg border px-4 py-2 text-gray-700 hover:bg-gray-50">كتبي</Link>
          {book && (
            <Link to={`/books/${book.slug}`} className="flex items-center gap-1 rounded-lg border px-4 py-2 text-gray-700 hover:bg-gray-50">
              <Eye className="h-4 w-4" /> معاينة
            </Link>
          )}
        </div>
      </div>

      {/* Book details */}
      <form onSubmit={saveBook} className="grid gap-4 rounded-2xl bg-white p-6 shadow-md md:grid-cols-2">
        <label className="md:col-span-2">
          <span className="mb-1 block font-medium text-gray-700">العنوان *</span>
          <input required maxLength={200} {...field('title')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="auto" />
        </label>
        <label className="md:col-span-2">
          <span className="mb-1 block font-medium text-gray-700">العنوان الفرعي</span>
          <input maxLength={300} {...field('subtitle')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="auto" />
        </label>
        <label className="md:col-span-2">
          <span className="mb-1 block font-medium text-gray-700">الوصف</span>
          <textarea rows={3} maxLength={4000} {...field('description')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="auto" />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">رابط صورة الغلاف</span>
          <input maxLength={500} {...field('coverImageUrl')} placeholder="https://..." className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="ltr" />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">ISBN</span>
          <input maxLength={20} {...field('isbn')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="ltr" />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">الناشر</span>
          <input maxLength={200} {...field('publisher')} className="w-full rounded-lg border border-gray-300 px-3 py-2" dir="auto" />
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">سنة النشر</span>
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
          <span className="mb-1 block font-medium text-gray-700">لغة الكتاب</span>
          <select {...field('language')} className="w-full rounded-lg border border-gray-300 px-3 py-2">
            {LANGUAGES.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
          </select>
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">التصنيف</span>
          <select
            value={form.categoryId ?? ''}
            onChange={(e) => setForm((f) => ({ ...f, categoryId: e.target.value ? Number(e.target.value) : null }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="">بدون تصنيف</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>
          <span className="mb-1 block font-medium text-gray-700">الحالة</span>
          <select
            value={form.status}
            onChange={(e) => setForm((f) => ({ ...f, status: Number(e.target.value) as BookStatus }))}
            className="w-full rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value={BookStatus.Draft}>مسودة</option>
            <option value={BookStatus.Published}>منشور</option>
            <option value={BookStatus.Archived}>مؤرشف</option>
          </select>
        </label>
        <div className="flex items-end justify-end md:col-span-2">
          <button type="submit" disabled={savingBook} className="flex items-center gap-2 rounded-lg bg-primary-600 px-5 py-2 font-semibold text-white hover:bg-primary-700 disabled:opacity-60">
            {savingBook ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {isNew ? 'إنشاء الكتاب' : 'حفظ بيانات الكتاب'}
          </button>
        </div>
      </form>

      {/* Chapters */}
      {book && (
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
          <aside className="space-y-3 rounded-2xl bg-white p-4 shadow-md lg:self-start">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-gray-800">الفصول ({book.chapters.length})</h2>
              <button
                type="button"
                onClick={() => {
                  setChapter({ id: null, title: `الفصل ${book.chapters.length + 1}`, content: '' })
                  setSearchParams({}, { replace: true })
                }}
                className="flex items-center gap-1 text-sm font-semibold text-primary-600 hover:underline"
              >
                <Plus className="h-4 w-4" /> فصل جديد
              </button>
            </div>
            <ol className="space-y-1">
              {book.chapters.map((c, i) => (
                <li key={c.id} className={`group flex items-center gap-1 rounded-lg px-2 py-1.5 ${chapter?.id === c.id ? 'bg-primary-50' : 'hover:bg-gray-50'}`}>
                  <button type="button" onClick={() => setSearchParams({ chapter: String(c.id) })} className="min-w-0 flex-1 truncate text-right text-sm">
                    <span className="font-bold text-primary-700">{c.order}.</span> {c.title}
                  </button>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="text-gray-400 hover:text-gray-700 disabled:opacity-20" title="لأعلى"><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === book.chapters.length - 1} className="text-gray-400 hover:text-gray-700 disabled:opacity-20" title="لأسفل"><ArrowDown className="h-4 w-4" /></button>
                  <button type="button" onClick={() => removeChapter(c.id, c.title)} className="text-red-400 hover:text-red-600" title="حذف"><Trash2 className="h-4 w-4" /></button>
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
                  placeholder="عنوان الفصل"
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
                    حفظ الفصل
                  </button>
                </div>
              </div>

              <AcademicAssistant
                key={chapter.id ?? 'new'}
                tabs={['language', 'summary', 'concepts', 'quiz']}
                title="مساعد الكتابة الأكاديمية"
                getSource={() => {
                  const text = htmlToText(chapterRef.current?.content ?? '')
                  return text ? { text } : null
                }}
                getText={() => htmlToText(chapterRef.current?.content ?? '')}
                onApply={(text) => {
                  if (window.confirm('سيُستبدل محتوى الفصل بالنص الناتج (مع فقدان التنسيق). هل تريد المتابعة؟')) {
                    setChapter((c) => (c ? { ...c, content: textToHtml(text) } : c))
                  }
                }}
              />
            </div>
          ) : (
            <div className="flex items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 p-10 text-gray-500">
              اختر فصلًا من القائمة أو أنشئ فصلًا جديدًا.
            </div>
          )}
        </div>
      )}
    </div>
  )
}
