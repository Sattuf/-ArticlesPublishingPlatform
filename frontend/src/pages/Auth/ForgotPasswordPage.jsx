// "Şifremi unuttum": önce e-postaya 6 haneli kod ister, sonra kodla yeni şifre belirler.
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Loader, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'
import AuthCard from '../../components/Auth/AuthCard'
import CodeField from '../../components/Auth/CodeField'
import PasswordField from '../../components/Auth/PasswordField'

const buttonClass =
  'w-full flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 font-semibold shadow-md'

function ForgotPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { state } = useLocation()
  const [email, setEmail] = useState(state?.email || '')
  const [sent, setSent] = useState(false)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  const sendCode = async () => {
    setBusy(true)
    try {
      await api.post('/auth/forgot-password', { email: email.trim() })
      if (sent) toast.success(t('auth.codeResent'))
      setSent(true)
    } catch (error) {
      toast.error(error.message)
    } finally {
      setBusy(false)
    }
  }

  const savePassword = async () => {
    if (password.length < 8 || !/\d/.test(password)) {
      toast.error(t('auth.passwordRule'))
      return
    }
    if (password !== confirm) {
      toast.error(t('auth.passwordMismatch'))
      return
    }

    setBusy(true)
    try {
      await api.post('/auth/reset-password', { email: email.trim(), code, password })
      toast.success(t('auth.resetDone'))
      navigate('/login', { replace: true })
    } catch (error) {
      toast.error(error.message)
      setBusy(false)
    }
  }

  const submit = (action) => (e) => {
    e.preventDefault()
    action()
  }

  if (sent) {
    return (
      <AuthCard title={t('auth.resetTitle')} subtitle={t('auth.resetSent', { email: email.trim() })}>
        <form onSubmit={submit(savePassword)} className="space-y-4">
          <CodeField value={code} onChange={setCode} />
          <PasswordField
            minLength={8}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t('auth.passwordNew')}
          />
          <PasswordField
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder={t('auth.confirmPassword')}
          />
          <button type="submit" disabled={busy} className={buttonClass}>
            {busy && <Loader className="w-5 h-5 animate-spin" />}
            {t('auth.resetButton')}
          </button>
          <button type="button" onClick={sendCode} disabled={busy} className="w-full text-sm font-semibold text-gray-600 hover:underline disabled:opacity-50">
            {t('auth.resendCode')}
          </button>
        </form>
      </AuthCard>
    )
  }

  return (
    <AuthCard title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')}>
      <form onSubmit={submit(sendCode)} className="space-y-4">
        <div className="relative">
          <Mail size={20} className="absolute start-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t('auth.email')}
            aria-label={t('auth.email')}
            className="w-full ps-11 pe-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
          />
        </div>
        <button type="submit" disabled={busy} className={buttonClass}>
          {busy && <Loader className="w-5 h-5 animate-spin" />}
          {t('auth.sendCode')}
        </button>
      </form>
    </AuthCard>
  )
}

export default ForgotPasswordPage
