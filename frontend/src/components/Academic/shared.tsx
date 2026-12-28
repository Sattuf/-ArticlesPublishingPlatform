// Yapay zekâ panellerinin ortak küçük bileşenleri: sonuç etiketi, çalıştır düğmesi, seçim grubu.
import { Info, Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { AcademicResultBase } from '../../types/academic'

/** Small badge with the engine that produced a result, plus any fallback notice. */
export function ResultMeta({ result }: { result: AcademicResultBase }) {
  const { t } = useTranslation()
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold ${
            result.isFallback ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          {result.isFallback ? t('academic.meta.local') : 'LLM'} · {result.provider}
        </span>
        {typeof result.durationMs === 'number' && (
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-gray-600" title={result.fromCache ? 'cache' : undefined}>
            ⏱ {t('academic.meta.duration', { seconds: (result.durationMs / 1000).toFixed(1) })}
            {result.fromCache && ' · cache'}
          </span>
        )}
        {result.truncated && (
          <span className="rounded-full bg-gray-100 px-2.5 py-1 text-gray-600">{t('academic.meta.truncated')}</span>
        )}
      </div>
      {result.notice && (
        <p className="flex items-start gap-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{result.notice}</span>
        </p>
      )}
    </div>
  )
}

export function RunButton({
  onClick,
  loading,
  children,
  disabled,
}: {
  onClick: () => void
  loading: boolean
  children: ReactNode
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={loading || disabled}
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary-600 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" />}
      {children}
    </button>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
            value === o.value ? 'bg-white text-primary-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
