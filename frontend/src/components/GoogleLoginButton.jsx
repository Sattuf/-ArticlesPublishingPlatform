import { GoogleLogin } from '@react-oauth/google'
import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { googleLogin } from '../store/slices/authSlice'
import toast from 'react-hot-toast'

function GoogleLoginButton() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handleSuccess = async ({ credential }) => {
    const result = await dispatch(googleLogin(credential))
    if (googleLogin.fulfilled.match(result)) {
      toast.success('Google ile giriş yapıldı')
      navigate('/dashboard')
    } else {
      toast.error(result.payload || 'Google ile giriş başarısız oldu')
    }
  }

  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
    // Local trials use the dev sign-in panel instead.
    if (import.meta.env.DEV) return null

    return (
      <p className="text-center text-red-600">
        Giriş yapılandırılmamış: arayüz ayarlarına VITE_GOOGLE_CLIENT_ID ekleyin.
      </p>
    )
  }

  return (
    <div className="flex justify-center">
      <GoogleLogin
        onSuccess={handleSuccess}
        onError={() => toast.error('Google ile giriş başarısız oldu')}
        locale="tr"
        size="large"
        width="320"
      />
    </div>
  )
}

export default GoogleLoginButton
