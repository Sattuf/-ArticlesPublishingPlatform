// Yeni hesabın e-postasını, gönderilen 6 haneli kodla doğrular ve ardından giriş yapar.
import { useState } from 'react'
import { useDispatch } from 'react-redux'
import { useTranslation } from 'react-i18next'
import { Loader } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'
import { emailLogin } from '../../store/slices/authSlice'
import AuthCard from './AuthCard'
import CodeField from './CodeField'

function ConfirmEmailCard({ email, password, onBack }) {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setBusy(true)
    try {
      await api.post('/auth/confirm-email', { email, code })
      // Başarılı girişten sonra yönlendirmeyi giriş sayfası yapar
      await dispatch(emailLogin({ email, password })).unwrap()
      toast.success(t('auth.confirmDone'))
    } catch (error) {
      toast.error(error?.message || error)
      setBusy(false)
    }
  }

  // Doğrulanmamış hesapla giriş denemesi yeni bir kod gönderir
  const resend = async () => {
    setBusy(true)
    const result = await dispatch(emailLogin({ email, password }))
    if (emailLogin.fulfilled.match(result)) toast.success(t('auth.codeResent'))
    else toast.error(result.payload || t('common.error'))
    setBusy(false)
  }

  return (
    <AuthCard title={t('auth.confirmTitle')} subtitle={t('auth.confirmSent', { email })} onBack={onBack}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <CodeField value={code} onChange={setCode} />
        <button
          type="submit"
          disabled={busy}
          className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 font-semibold shadow-md"
        >
          {busy && <Loader className="w-5 h-5 animate-spin" />}
          {t('auth.confirmButton')}
        </button>
        <button type="button" onClick={resend} disabled={busy} className="w-full text-sm font-semibold text-gray-600 hover:underline disabled:opacity-50">
          {t('auth.resendCode')}
        </button>
      </form>
    </AuthCard>
  )
}

export default ConfirmEmailCard
