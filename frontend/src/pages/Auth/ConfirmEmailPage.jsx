import { useEffect, useState } from 'react'
import { useSearchParams, Link, useNavigate } from 'react-router-dom'
import { CheckCircle, XCircle, Mail } from 'lucide-react'
import toast from 'react-hot-toast'
import api from '../../services/api'

function ConfirmEmailPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const email = searchParams.get('email')
  const token = searchParams.get('token')
  const isRedirectFromRegister = !token && email

  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState(null)
  const [resendLoading, setResendLoading] = useState(false)

  useEffect(() => {
    if (isRedirectFromRegister) {
      // User was redirected from register page, no token yet, just display info
      setLoading(false)
      setError('تم إرسال رابط التفعيل إلى بريدك الإلكتروني. يرجى التحقق من صندوق الوارد أو البريد المزعج (Spam).')
      return
    }

    if (!email || !token) {
      setError('رابط تأكيد غير صالح أو منتهي الصلاحية')
      return
    }

    const confirmEmail = async () => {
      setLoading(true)
      try {
        await api.post('/auth/confirm-email', { email, token })
        setSuccess(true)
        setError(null)
        toast.success('تم تفعيل بريدك الإلكتروني بنجاح')
      } catch (err) {
        const message = err?.message || 'فشل تأكيد البريد الإلكتروني، يمكنك المحاولة مرة أخرى أو طلب إرسال رابط جديد.'
        setError(message)
        setSuccess(false)
        toast.error(message)
      } finally {
        setLoading(false)
      }
    }

    confirmEmail()
  }, [email, token])

  const handleResend = async () => {
    if (!email) return
    setResendLoading(true)
    try {
      await api.post('/auth/resend-confirmation-email', { email })
      toast.success('تم إرسال رابط تفعيل جديد إذا كان البريد مرتبطاً بحساب غير مفعّل')
    } catch (err) {
      const message = err?.message || 'فشل إرسال رابط التفعيل الجديد'
      toast.error(message)
    } finally {
      setResendLoading(false)
    }
  }

  const handleGoToLogin = () => {
    navigate('/login')
  }

  const invalidLink = !email || (!token && !isRedirectFromRegister)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-600 via-primary-700 to-accent-600 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-large p-8 text-center">
          {!invalidLink && success && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 bg-success-100 rounded-full mb-6">
                <CheckCircle className="text-success-600" size={40} />
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">تم تأكيد البريد الإلكتروني</h2>
              <p className="text-gray-600 mb-6">
                تم تفعيل حسابك بنجاح. يمكنك الآن تسجيل الدخول باستخدام بريدك الإلكتروني وكلمة المرور.
              </p>
              <button
                onClick={handleGoToLogin}
                className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
              >
                الانتقال لتسجيل الدخول
              </button>
            </>
          )}

          {(!invalidLink && !success) && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 bg-primary-100 rounded-full mb-6">
                <Mail className="text-primary-600" size={40} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-3">تأكيد البريد الإلكتروني</h2>
              <p className="text-gray-600 mb-4">
                {error || 'جاري تأكيد بريدك الإلكتروني، يرجى الانتظار قليلاً...'}
              </p>

              {error && (
                <>
                  <button
                    onClick={() => window.location.reload()}
                    disabled={loading}
                    className="w-full mb-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loading ? 'جاري المحاولة...' : 'إعادة المحاولة'}
                  </button>
                  <button
                    onClick={handleResend}
                    disabled={resendLoading}
                    className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-3 px-6 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {resendLoading ? 'جاري الإرسال...' : 'إرسال رابط تفعيل جديد'}
                  </button>
                </>
              )}

              {!error && (
                <div className="flex justify-center mt-4">
                  <svg className="animate-spin h-6 w-6 text-primary-600" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                </div>
              )}
            </>
          )}

          {invalidLink && (
            <>
              <div className="inline-flex items-center justify-center w-20 h-20 bg-danger-100 rounded-full mb-6">
                <XCircle className="text-danger-600" size={40} />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-4">رابط غير صالح</h2>
              <p className="text-gray-600 mb-6">
                الرابط الذي استخدمته غير صالح أو منتهي الصلاحية. تأكد من نسخ الرابط بالكامل من البريد الإلكتروني.
              </p>
              <Link
                to="/register"
                className="block w-full mb-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-6 rounded-xl text-center transition-colors"
              >
                إنشاء حساب جديد
              </Link>
              <button
                onClick={handleGoToLogin}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold py-3 px-6 rounded-xl transition-colors"
              >
                العودة لتسجيل الدخول
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default ConfirmEmailPage
