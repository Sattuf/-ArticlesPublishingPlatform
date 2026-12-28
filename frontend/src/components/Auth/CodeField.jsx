// E-postayla gelen 6 haneli kod alanı. Arapça rakamlar da kabul edilir.
import { useTranslation } from 'react-i18next'

const toDigits = (text) =>
  text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/\D/g, '')
    .slice(0, 6)

function CodeField({ value, onChange }) {
  const { t } = useTranslation()
  return (
    <input
      type="text"
      inputMode="numeric"
      autoComplete="one-time-code"
      pattern="[0-9]{6}"
      required
      autoFocus
      dir="ltr"
      value={value}
      onChange={(e) => onChange(toDigits(e.target.value))}
      placeholder="000000"
      aria-label={t('auth.code')}
      title={t('auth.code')}
      className="w-full py-3 text-center text-3xl font-semibold tracking-[0.4em] border border-gray-300 rounded-xl placeholder:text-gray-300 focus:ring-2 focus:ring-primary-500 focus:border-transparent"
    />
  )
}

export default CodeField
