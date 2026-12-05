import { GoogleLogin } from '@react-oauth/google'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { googleLogin } from '../store/slices/authSlice'
import toast from 'react-hot-toast'
import { isGoogleConfigured } from '../config/google'
import { useTranslation } from 'react-i18next'

// Google ile giriş düğmesi: Google'ın verdiği kimlik belirtecini sunucuya doğrulatır

function GoogleLoginButton() {
  const { t, i18n } = useTranslation()
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handleSuccess = async ({ credential }) => {
    const result = await dispatch(googleLogin(credential))
    if (googleLogin.fulfilled.match(result)) {
      toast.success(t('auth.googleSuccess'))
      navigate(result.payload.role === 'Reader' ? '/' : '/dashboard')
    } else {
      toast.error(result.payload || t('auth.googleFailed'))
    }
  }

  // Gerçek bir istemci kimliği olmadan düğme çalışmaz; bu durumda e-posta girişi kullanılır
  if (!isGoogleConfigured) return null

  return (
    <div className="flex justify-center">
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => toast.error(t('auth.googleFailed'))}
        locale={i18n.language}
        size="large"
        width="320"
      />
    </div>
  )
}

export default GoogleLoginButton
