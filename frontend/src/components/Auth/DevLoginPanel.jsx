// Deneme girişi paneli: yalnızca Vite geliştirme sunucusunda gösterilir, üretim derlemesinde yer almaz.
// Hesap oluşturmadan yönetici, yazar veya okuyucu olarak giriş yapmayı sağlar.
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import toast from 'react-hot-toast'
import { devLogin } from '../../store/slices/authSlice'

const ROLES = ['Admin', 'Author', 'Reader']

function DevLoginPanel() {
  const { t } = useTranslation()
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const signIn = async (role) => {
    const result = await dispatch(devLogin(role))
    if (devLogin.fulfilled.match(result)) {
      // Okuyucunun kontrol paneline erişimi yoktur, ana sayfaya gider
      navigate(role === 'Reader' ? '/' : '/dashboard')
    } else {
      toast.error(result.payload || t('auth.devLoginFailed'))
    }
  }

  return (
    <div className="mb-8 rounded-xl border border-amber-300 bg-amber-50 p-5">
      <h6 className="mb-1 font-bold text-amber-900">{t('auth.devTitle')}</h6>
      <p className="mb-4 text-sm text-amber-800">{t('auth.devHint')}</p>
      <div className="grid grid-cols-3 gap-2">
        {ROLES.map((role) => (
          <button
            key={role}
            type="button"
            onClick={() => signIn(role)}
            className="rounded-lg bg-amber-600 px-3 py-2 font-semibold text-white hover:bg-amber-700"
          >
            {t(`roles.${role}`)}
          </button>
        ))}
      </div>
    </div>
  )
}

export default DevLoginPanel
