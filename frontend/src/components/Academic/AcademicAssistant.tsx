import { useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Brain, FileText, ListChecks, Sparkles, SpellCheck } from 'lucide-react'
import { useCurrentUser } from '../../store/hooks'
import type { AcademicSource } from '../../types/academic'
import { ConceptsPanel, QuizPanel, SummaryPanel } from './ReaderPanels'
import LanguagePanel from './LanguagePanel'

export type AssistantTab = 'summary' | 'concepts' | 'quiz' | 'language'

const TABS: { key: AssistantTab; label: string; icon: typeof FileText }[] = [
  { key: 'summary', label: 'الملخص', icon: FileText },
  { key: 'concepts', label: 'المفاهيم', icon: Brain },
  { key: 'quiz', label: 'أسئلة المراجعة', icon: ListChecks },
  { key: 'language', label: 'اللغة والأسلوب', icon: SpellCheck },
]

interface Props {
  /** Returns what to analyse: an article, a chapter or raw text. */
  getSource: () => AcademicSource | null
  /** Plain text for the language tools (defaults to the source text). */
  getText?: () => string
  /** Writes the language tools' output back (editor mode). */
  onApply?: (text: string) => void
  tabs?: AssistantTab[]
  title?: string
}

/**
 * LLM-powered study and writing assistant: summary, key concepts, review quiz and academic language tools.
 */
export default function AcademicAssistant({
  getSource,
  getText,
  onApply,
  tabs = ['summary', 'concepts', 'quiz'],
  title = 'المساعد الأكاديمي الذكي',
}: Props) {
  const user = useCurrentUser()
  const [active, setActive] = useState<AssistantTab>(tabs[0])
  const visible = TABS.filter((t) => tabs.includes(t.key))

  const requireSource = () => {
    const source = getSource()
    if (!source) toast.error('أدخل نصًا أولاً')
    return source
  }

  return (
    <section className="rounded-2xl border border-primary-100 bg-white shadow-md">
      <header className="flex items-center gap-2 border-b border-gray-100 px-5 py-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary-600 to-primary-400 text-white">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <h3 className="font-bold text-gray-900">{title}</h3>
          <p className="text-xs text-gray-500">مدعوم بنماذج اللغة الكبيرة (OpenAI / Gemini)</p>
        </div>
      </header>

      {!user ? (
        <div className="p-5 text-sm text-gray-700">
          <Link to="/login" className="font-semibold text-primary-600 hover:underline">
            سجّل الدخول
          </Link>{' '}
          لاستخدام التلخيص الذكي واستخراج المفاهيم وأسئلة المراجعة.
        </div>
      ) : (
        <>
          <nav className="flex gap-1 overflow-x-auto border-b border-gray-100 px-3 pt-2">
            {visible.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActive(key)}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition ${
                  active === key ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-800'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
          <div className="p-5">
            {/* Panels stay mounted so results survive switching tabs. */}
            <div hidden={active !== 'summary'}>{tabs.includes('summary') && <SummaryPanel getSource={requireSource} />}</div>
            <div hidden={active !== 'concepts'}>{tabs.includes('concepts') && <ConceptsPanel getSource={requireSource} />}</div>
            <div hidden={active !== 'quiz'}>{tabs.includes('quiz') && <QuizPanel getSource={requireSource} />}</div>
            <div hidden={active !== 'language'}>
              {tabs.includes('language') && (
                <LanguagePanel
                  getText={getText ?? (() => { const s = getSource(); return s && 'text' in s && s.text ? s.text : '' })}
                  onApply={onApply}
                />
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
