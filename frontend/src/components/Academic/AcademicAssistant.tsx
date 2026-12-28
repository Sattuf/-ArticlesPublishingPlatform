// LLM destekli okuma ve yazma asistanı: özet, temel kavramlar, tekrar soruları ve akademik dil araçları.
import { useState } from 'react'
import { QuillMark } from '../Brand/Quill'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useTranslation } from 'react-i18next'
import { Brain, FileText, Languages, ListChecks, Sparkles, SpellCheck } from 'lucide-react'
import { useCurrentUser } from '../../store/hooks'
import type { AcademicSource } from '../../types/academic'
import { ConceptsPanel, QuizPanel, SummaryPanel } from './ReaderPanels'
import LanguagePanel from './LanguagePanel'

export type AssistantTab = 'summary' | 'concepts' | 'quiz' | 'language'

const TABS: { key: AssistantTab; icon: typeof FileText }[] = [
  { key: 'summary', icon: FileText },
  { key: 'concepts', icon: Brain },
  { key: 'quiz', icon: ListChecks },
  { key: 'language', icon: SpellCheck },
]

// Özet, kavram ve soruların yazılacağı dil ('' = metnin kendi dili)
const OUTPUT_LANGUAGES = [
  { value: '', key: 'langAuto' },
  { value: 'tr', key: 'langTr' },
  { value: 'en', key: 'langEn' },
  { value: 'ar', key: 'langAr' },
] as const

interface Props {
  /** Neyin inceleneceğini döndürür: bir makale, bir bölüm ya da düz metin. */
  getSource: () => AcademicSource | null
  /** Dil araçları için düz metin (varsayılan: kaynak metin). */
  getText?: () => string
  /** Dil araçlarının çıktısını geri yazar (düzenleyici modu). */
  onApply?: (text: string) => void
  tabs?: AssistantTab[]
  title?: string
}

export default function AcademicAssistant({
  getSource,
  getText,
  onApply,
  tabs = ['summary', 'concepts', 'quiz'],
  title,
}: Props) {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const [active, setActive] = useState<AssistantTab>(tabs[0])
  const [language, setLanguage] = useState('')
  const visible = TABS.filter((tab) => tabs.includes(tab.key))
  const showLanguagePicker = tabs.some((tab) => tab !== 'language')

  const requireSource = () => {
    const source = getSource()
    if (!source) toast.error(t('academic.enterTextFirst'))
    return source
  }

  return (
    <section className="overflow-hidden border border-ink/10 bg-white text-ink shadow-medium">
      <header className="relative flex flex-wrap items-center gap-3 overflow-hidden bg-ink px-5 py-4 text-cream">
        <QuillMark className="pointer-events-none absolute -bottom-6 end-3 h-24 w-20 opacity-20" />
        <span className="flex h-9 w-9 items-center justify-center bg-peach text-ink">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="flex-1">
          <h3 className="font-semibold text-cream">{title ?? t('academic.assistantTitle')}</h3>
          <p className="text-xs text-sand">{t('academic.poweredBy')}</p>
        </div>
        {user && showLanguagePicker && (
          <label className="relative flex items-center gap-1.5 text-xs text-cream/85">
            <Languages className="h-4 w-4" />
            {t('academic.outputLanguage')}
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="border border-white/20 bg-night px-2 py-1 text-xs text-cream"
            >
              {OUTPUT_LANGUAGES.map((o) => (
                <option key={o.value} value={o.value}>
                  {t(`academic.${o.key}`)}
                </option>
              ))}
            </select>
          </label>
        )}
      </header>

      {!user ? (
        <div className="p-5 text-sm text-gray-700">
          <Link to="/login" className="font-semibold text-rust hover:underline">
            {t('academic.loginLink')}
          </Link>{' '}
          {t('academic.loginToUse')}
        </div>
      ) : (
        <>
          <nav className="flex gap-1 overflow-x-auto border-b border-ink/10 bg-cream/50 px-3 pt-2">
            {visible.map(({ key, icon: Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActive(key)}
                className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition ${
                  active === key ? 'border-rust text-ink' : 'border-transparent text-gray-600 hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t(`academic.tabs.${key}`)}
              </button>
            ))}
          </nav>
          <div className="p-5">
            {/* Paneller bağlı kalır; sekme değiştirince sonuçlar kaybolmaz. */}
            <div hidden={active !== 'summary'}>
              {tabs.includes('summary') && <SummaryPanel getSource={requireSource} language={language} />}
            </div>
            <div hidden={active !== 'concepts'}>
              {tabs.includes('concepts') && <ConceptsPanel getSource={requireSource} language={language} />}
            </div>
            <div hidden={active !== 'quiz'}>
              {tabs.includes('quiz') && <QuizPanel getSource={requireSource} language={language} />}
            </div>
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
