import { useState } from 'react'
import { CheckCircle2, Copy, RotateCcw, XCircle } from 'lucide-react'
import academicAiService from '../../services/academicAiService'
import type {
  AcademicSource,
  ConceptsResult,
  Difficulty,
  GeneratedQuestion,
  QuestionsResult,
  QuestionType,
  SummaryLength,
  SummaryResult,
} from '../../types/academic'
import { ResultMeta, RunButton, Segmented } from './shared'
import { copyText, errorMessage } from './textUtils'

type SourceGetter = () => AcademicSource | null

function useRunner<T>() {
  const [result, setResult] = useState<T | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = async (task: () => Promise<T>) => {
    setLoading(true)
    setError(null)
    try {
      setResult(await task())
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }
  return { result, loading, error, run }
}

function ErrorBox({ error }: { error: string | null }) {
  return error ? <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p> : null
}

// ---------------------------------------------------------------- Summary

export function SummaryPanel({ getSource }: { getSource: SourceGetter }) {
  const [length, setLength] = useState<SummaryLength>('medium')
  const { result, loading, error, run } = useRunner<SummaryResult>()

  const start = () => {
    const source = getSource()
    if (source) run(() => academicAiService.summarize(source, length))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          value={length}
          onChange={setLength}
          options={[
            { value: 'short', label: 'قصير' },
            { value: 'medium', label: 'متوسط' },
            { value: 'long', label: 'مفصل' },
          ]}
        />
        <RunButton onClick={start} loading={loading}>
          {loading ? 'جارٍ التلخيص...' : 'أنشئ الملخص'}
        </RunButton>
      </div>
      <ErrorBox error={error} />
      {result && (
        <div className="space-y-4">
          <ResultMeta result={result} />
          <div className="rounded-xl border border-primary-100 bg-primary-50/40 p-4">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-bold text-gray-800">الملخص</h4>
              <button type="button" onClick={() => copyText(result.summary)} className="text-gray-500 hover:text-primary-600" title="نسخ">
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <p className="whitespace-pre-line leading-8 text-gray-800" dir="auto">{result.summary}</p>
          </div>
          {result.keyPoints.length > 0 && (
            <div>
              <h4 className="mb-2 font-bold text-gray-800">النقاط الرئيسية</h4>
              <ul className="space-y-2">
                {result.keyPoints.map((point, i) => (
                  <li key={i} className="flex gap-2 text-gray-700">
                    <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs font-bold text-primary-700">
                      {i + 1}
                    </span>
                    <span dir="auto">{point}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-gray-500">
            {result.originalWordCount.toLocaleString()} كلمة ← {result.summaryWordCount.toLocaleString()} كلمة
            {result.chunkCount > 1 && ` · لُخّص النص الطويل على ${result.chunkCount} أجزاء ثم دُمجت`}
          </p>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Concepts

export function ConceptsPanel({ getSource }: { getSource: SourceGetter }) {
  const [max, setMax] = useState(10)
  const { result, loading, error, run } = useRunner<ConceptsResult>()

  const start = () => {
    const source = getSource()
    if (source) run(() => academicAiService.concepts(source, max))
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          عدد المفاهيم
          <select value={max} onChange={(e) => setMax(Number(e.target.value))} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {[5, 8, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <RunButton onClick={start} loading={loading}>
          {loading ? 'جارٍ الاستخراج...' : 'استخرج المفاهيم'}
        </RunButton>
      </div>
      <ErrorBox error={error} />
      {result && (
        <div className="space-y-4">
          <ResultMeta result={result} />
          <div className="grid gap-3 sm:grid-cols-2">
            {result.concepts.map((c) => (
              <div key={c.term} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="mb-1 flex items-start justify-between gap-2">
                  <h4 className="font-bold text-primary-700" dir="auto">{c.term}</h4>
                  <span className="flex gap-0.5" title={`الأهمية ${c.importance}/5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} className={`h-2 w-2 rounded-full ${n <= c.importance ? 'bg-primary-500' : 'bg-gray-200'}`} />
                    ))}
                  </span>
                </div>
                <p className="text-sm leading-6 text-gray-700" dir="auto">{c.definition}</p>
                {c.relatedTerms.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {c.relatedTerms.map((t) => (
                      <span key={t} className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
                        ↔ {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          {result.keywords.length > 0 && (
            <div>
              <h4 className="mb-2 text-sm font-bold text-gray-700">كلمات مفتاحية</h4>
              <div className="flex flex-wrap gap-2">
                {result.keywords.map((k) => (
                  <span key={k} className="rounded-full bg-primary-50 px-3 py-1 text-sm text-primary-700">
                    #{k}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- Questions (interactive quiz)

const TYPE_LABELS: Record<QuestionType, string> = {
  multiple_choice: 'اختيار من متعدد',
  true_false: 'صح / خطأ',
  open_ended: 'سؤال مفتوح',
}

export function QuizPanel({ getSource }: { getSource: SourceGetter }) {
  const [count, setCount] = useState(5)
  const [difficulty, setDifficulty] = useState<Difficulty>('medium')
  const [types, setTypes] = useState<QuestionType[]>(['multiple_choice', 'true_false', 'open_ended'])
  const [answers, setAnswers] = useState<Record<number, number>>({})
  const [revealed, setRevealed] = useState<Record<number, boolean>>({})
  const { result, loading, error, run } = useRunner<QuestionsResult>()

  const start = () => {
    const source = getSource()
    if (!source || types.length === 0) return
    setAnswers({})
    setRevealed({})
    run(() => academicAiService.questions(source, count, types, difficulty))
  }

  const toggleType = (t: QuestionType) =>
    setTypes((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]))

  const gradable = result?.questions.filter((q) => q.type !== 'open_ended') ?? []
  const answered = gradable.filter((q) => answers[result!.questions.indexOf(q)] !== undefined)
  const correct = answered.filter((q) => answers[result!.questions.indexOf(q)] === q.correctOptionIndex)

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-gray-700">
          العدد
          <select value={count} onChange={(e) => setCount(Number(e.target.value))} className="rounded-lg border border-gray-300 px-3 py-2 text-sm">
            {[3, 5, 8, 10, 15].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <Segmented
          value={difficulty}
          onChange={setDifficulty}
          options={[
            { value: 'easy', label: 'سهل' },
            { value: 'medium', label: 'متوسط' },
            { value: 'hard', label: 'صعب' },
          ]}
        />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {(Object.keys(TYPE_LABELS) as QuestionType[]).map((t) => (
          <label key={t} className="flex items-center gap-1.5 text-sm text-gray-700">
            <input type="checkbox" checked={types.includes(t)} onChange={() => toggleType(t)} className="rounded text-primary-600" />
            {TYPE_LABELS[t]}
          </label>
        ))}
        <RunButton onClick={start} loading={loading} disabled={types.length === 0}>
          {loading ? 'جارٍ إنشاء الأسئلة...' : 'أنشئ الأسئلة'}
        </RunButton>
      </div>
      <ErrorBox error={error} />
      {result && (
        <div className="space-y-4">
          <ResultMeta result={result} />
          {gradable.length > 0 && (
            <div className="flex items-center justify-between rounded-lg bg-gray-50 p-3 text-sm">
              <span>
                النتيجة: <strong>{correct.length}</strong> / {gradable.length}
                {answered.length < gradable.length && ` (أُجيب عن ${answered.length})`}
              </span>
              <button
                type="button"
                onClick={() => {
                  setAnswers({})
                  setRevealed({})
                }}
                className="flex items-center gap-1 text-primary-600 hover:underline"
              >
                <RotateCcw className="h-4 w-4" /> إعادة المحاولة
              </button>
            </div>
          )}
          {result.questions.length === 0 && <p className="text-sm text-gray-600">لم يُنشأ أي سؤال. جرّب نصًا أطول.</p>}
          <ol className="space-y-4">
            {result.questions.map((q, i) => (
              <QuestionCard
                key={i}
                index={i}
                question={q}
                selected={answers[i]}
                revealed={!!revealed[i]}
                onSelect={(option) => setAnswers((a) => ({ ...a, [i]: option }))}
                onReveal={() => setRevealed((r) => ({ ...r, [i]: true }))}
              />
            ))}
          </ol>
        </div>
      )}
    </div>
  )
}

function QuestionCard({
  index,
  question,
  selected,
  revealed,
  onSelect,
  onReveal,
}: {
  index: number
  question: GeneratedQuestion
  selected?: number
  revealed: boolean
  onSelect: (option: number) => void
  onReveal: () => void
}) {
  const answered = selected !== undefined
  return (
    <li className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center gap-2 text-xs text-gray-500">
        <span className="font-bold text-primary-700">س{index + 1}</span>
        <span className="rounded-full bg-gray-100 px-2 py-0.5">{TYPE_LABELS[question.type] ?? question.type}</span>
      </div>
      <p className="mb-3 whitespace-pre-line font-medium text-gray-900" dir="auto">{question.question}</p>

      {question.type === 'open_ended' ? (
        <div className="space-y-2">
          <textarea rows={3} placeholder="اكتب إجابتك هنا..." className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm" />
          {revealed ? (
            <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900" dir="auto">
              <strong>إجابة نموذجية: </strong>
              {question.answer}
            </div>
          ) : (
            <button type="button" onClick={onReveal} className="text-sm font-medium text-primary-600 hover:underline">
              اعرض الإجابة النموذجية
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {question.options.map((option, o) => {
            const isCorrect = o === question.correctOptionIndex
            const isChosen = o === selected
            const style = !answered
              ? 'border-gray-200 hover:border-primary-400 hover:bg-primary-50'
              : isCorrect
                ? 'border-emerald-400 bg-emerald-50'
                : isChosen
                  ? 'border-red-400 bg-red-50'
                  : 'border-gray-200 opacity-70'
            return (
              <button
                key={o}
                type="button"
                disabled={answered}
                onClick={() => onSelect(o)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg border p-3 text-right text-sm transition ${style}`}
              >
                <span dir="auto">{option}</span>
                {answered && isCorrect && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />}
                {answered && isChosen && !isCorrect && <XCircle className="h-5 w-5 shrink-0 text-red-600" />}
              </button>
            )
          })}
        </div>
      )}

      {answered && question.explanation && (
        <p className="mt-3 rounded-lg bg-gray-50 p-3 text-sm text-gray-700" dir="auto">
          <strong>التوضيح: </strong>
          {question.explanation}
        </p>
      )}
    </li>
  )
}
