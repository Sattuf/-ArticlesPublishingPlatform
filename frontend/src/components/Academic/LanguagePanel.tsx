// Akademik dil ve üslup araçları: dil bilgisi denetimi, üslup iyileştirme ve yeniden ifade etme.
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ArrowDown, Copy } from 'lucide-react'
import academicAiService from '../../services/academicAiService'
import type { GrammarResult, ParaphraseMode, ParaphraseResult, StyleGoal, StyleResult } from '../../types/academic'
import { ResultMeta, RunButton, Segmented } from './shared'
import { copyText, errorMessage } from './textUtils'

type Tool = 'grammar' | 'style' | 'paraphrase'

const ISSUE_COLORS: Record<string, string> = {
  grammar: 'bg-red-100 text-red-700',
  spelling: 'bg-orange-100 text-orange-700',
  punctuation: 'bg-yellow-100 text-yellow-800',
  style: 'bg-blue-100 text-blue-700',
  clarity: 'bg-purple-100 text-purple-700',
}

/**
 * Academic language & style tools: grammar check, style improvement and paraphrasing.
 * Works on the text returned by getText(); onApply (optional) writes the result back.
 */
export default function LanguagePanel({
  getText,
  onApply,
  applyLabel,
}: {
  getText: () => string
  onApply?: (text: string) => void
  applyLabel?: string
}) {
  const { t } = useTranslation()
  const [tool, setTool] = useState<Tool>('grammar')
  const [goal, setGoal] = useState<StyleGoal>('academic')
  const [mode, setMode] = useState<ParaphraseMode>('academic')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [grammar, setGrammar] = useState<GrammarResult | null>(null)
  const [style, setStyle] = useState<StyleResult | null>(null)
  const [paraphrase, setParaphrase] = useState<ParaphraseResult | null>(null)

  const run = async () => {
    const text = getText().trim()
    if (text.split(/\s+/).length < 3) {
      setError(t('academic.language.minSentence'))
      return
    }
    setLoading(true)
    setError(null)
    try {
      if (tool === 'grammar') setGrammar(await academicAiService.grammar({ text }))
      if (tool === 'style') setStyle(await academicAiService.style({ text }, goal))
      if (tool === 'paraphrase') setParaphrase(await academicAiService.paraphrase({ text }, mode))
    } catch (e) {
      setError(errorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  const output =
    tool === 'grammar' ? grammar?.correctedText : tool === 'style' ? style?.improvedText : paraphrase?.paraphrased
  const meta = tool === 'grammar' ? grammar : tool === 'style' ? style : paraphrase

  return (
    <div className="space-y-4">
      <Segmented
        value={tool}
        onChange={setTool}
        options={[
          { value: 'grammar', label: t('academic.language.grammar') },
          { value: 'style', label: t('academic.language.style') },
          { value: 'paraphrase', label: t('academic.language.paraphrase') },
        ]}
      />

      <div className="flex flex-wrap items-center gap-3">
        {tool === 'style' && (
          <Segmented
            value={goal}
            onChange={setGoal}
            options={[
              { value: 'academic', label: t('academic.language.goals.academic') },
              { value: 'formal', label: t('academic.language.goals.formal') },
              { value: 'concise', label: t('academic.language.goals.concise') },
              { value: 'clear', label: t('academic.language.goals.clear') },
            ]}
          />
        )}
        {tool === 'paraphrase' && (
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: 'academic', label: t('academic.language.modes.academic') },
              { value: 'standard', label: t('academic.language.modes.standard') },
              { value: 'simplify', label: t('academic.language.modes.simplify') },
              { value: 'expand', label: t('academic.language.modes.expand') },
            ]}
          />
        )}
        <RunButton onClick={run} loading={loading}>
          {loading ? t('academic.language.running') : t('academic.language.run')}
        </RunButton>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {meta && output !== undefined && (
        <div className="space-y-4">
          <ResultMeta result={meta} />

          {tool === 'grammar' && grammar && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full ${grammar.score >= 80 ? 'bg-emerald-500' : grammar.score >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${grammar.score}%` }}
                  />
                </div>
                <span className="text-sm font-bold text-gray-700">{t('academic.language.score', { score: grammar.score })}</span>
              </div>
              {grammar.issues.length === 0 ? (
                <p className="text-sm text-emerald-700">{t('academic.language.noIssues')}</p>
              ) : (
                <ul className="max-h-72 space-y-2 overflow-y-auto">
                  {grammar.issues.map((issue, i) => (
                    <li key={i} className="rounded-lg border border-gray-200 p-3 text-sm">
                      <div className="mb-1 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ISSUE_COLORS[issue.type] ?? 'bg-gray-100 text-gray-700'}`}>
                          {issue.type in ISSUE_COLORS ? t(`academic.language.issueTypes.${issue.type}`) : issue.type}
                        </span>
                        <span className="text-red-600 line-through" dir="auto">{issue.original}</span>
                        <span className="text-gray-400 rtl:rotate-180">→</span>
                        <span className="font-semibold text-emerald-700" dir="auto">{issue.suggestion}</span>
                      </div>
                      {issue.explanation && <p className="text-gray-600" dir="auto">{issue.explanation}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tool === 'style' && style && style.changes.length > 0 && (
            <ul className="list-disc space-y-1 ps-5 text-sm text-gray-700">
              {style.changes.map((c, i) => (
                <li key={i} dir="auto">{c}</li>
              ))}
            </ul>
          )}

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-bold text-gray-800">{t('academic.language.output')}</h4>
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => copyText(output)} className="text-gray-500 hover:text-primary-600" title={t('academic.copy')}>
                  <Copy className="h-4 w-4" />
                </button>
                {onApply && (
                  <button
                    type="button"
                    onClick={() => onApply(output)}
                    className="flex items-center gap-1 rounded-md bg-emerald-600 px-3 py-1 text-sm font-semibold text-white hover:bg-emerald-700"
                  >
                    <ArrowDown className="h-4 w-4" /> {applyLabel ?? t('academic.language.apply')}
                  </button>
                )}
              </div>
            </div>
            <p className="whitespace-pre-line leading-8 text-gray-800" dir="auto">
              {output}
            </p>
          </div>

          {tool === 'paraphrase' && paraphrase && paraphrase.alternatives.length > 0 && (
            <div>
              <h4 className="mb-2 text-sm font-bold text-gray-700">{t('academic.language.alternatives')}</h4>
              <ul className="space-y-2">
                {paraphrase.alternatives.map((a, i) => (
                  <li key={i} className="rounded-lg bg-gray-50 p-3 text-sm text-gray-700" dir="auto">
                    {a}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
