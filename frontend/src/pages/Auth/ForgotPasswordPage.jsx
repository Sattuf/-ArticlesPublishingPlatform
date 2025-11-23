import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Mail, ArrowRight, CheckCircle, Lock } from 'lucide-react'
import toast from 'react-hot-toast'

function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [emailSent, setEmailSent] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)

    try {
      // TODO: Implement forgot password API call
      // await api.post('/auth/forgot-password', { email })
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500))
      
      setEmailSent(true)
      toast.success('تم إرسال رابط استعادة كلمة المرور')
    } catch (error) {
      toast.error('حدث خطأ، يرجى المحاولة مرة أخرى')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-600 via-primary-700 to-accent-600 px-4 py-12">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-3xl shadow-large overflow-hidden">
          <div className="p-8 lg:p-12">
            {!emailSent ? (
              <>
                {/* Header */}
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                    <Lock className="text-primary-600" size={32} />
                  </div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-2">
                    نسيت كلمة المرور؟
                  </h2>
                  <p className="text-gray-600">
                    لا تقلق، سنرسل لك رابط استعادة كلمة المرور
                  </p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div>
                    <label htmlFor="email" className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                      <Mail size={18} />
                      البريد الإلكتروني
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                        <Mail size={20} className="text-gray-400" />
                      </div>
                      <input
                        type="email"
                        id="email"
                        className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                        placeholder="example@email.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                    <p className="mt-2 text-sm text-gray-500">
                      أدخل البريد الإلكتروني المرتبط بحسابك
                    </p>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3.5 px-6 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span>جاري الإرسال...</span>
                      </>
                    ) : (
                      <>
                        <span>إرسال رابط الاستعادة</span>
                        <ArrowRight size={20} />
                      </>
                    )}
                  </button>

                  {/* Back to Login */}
                  <div className="text-center">
                    <Link
                      to="/login"
                      className="inline-flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium transition-colors"
                    >
                      <ArrowRight size={18} className="rotate-180" />
                      <span>العودة لتسجيل الدخول</span>
                    </Link>
                  </div>
                </form>
              </>
            ) : (
              <>
                {/* Success Message */}
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-success-100 rounded-full mb-6">
                    <CheckCircle className="text-success-600" size={40} />
                  </div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-4">
                    تم إرسال البريد!
                  </h2>
                  <p className="text-gray-600 mb-6 leading-relaxed">
                    لقد أرسلنا رابط استعادة كلمة المرور إلى:
                  </p>
                  <div className="bg-primary-50 rounded-xl p-4 mb-6">
                    <p className="font-semibold text-primary-700">{email}</p>
                  </div>
                  <p className="text-sm text-gray-600 mb-8">
                    يرجى التحقق من بريدك الإلكتروني واتباع التعليمات لإعادة تعيين كلمة المرور.
                    إذا لم تجد الرسالة، تحقق من مجلد الرسائل غير المرغوب فيها.
                  </p>

                  {/* Actions */}
                  <div className="space-y-3">
                    <button
                      onClick={() => setEmailSent(false)}
                      className="w-full bg-primary-600 hover:bg-primary-700 text-white font-semibold py-3 px-6 rounded-xl transition-colors"
                    >
                      إرسال مرة أخرى
                    </button>
                    <Link
                      to="/login"
                      className="block w-full text-center text-primary-600 hover:text-primary-700 font-medium py-3 transition-colors"
                    >
                      العودة لتسجيل الدخول
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Help Text */}
        <div className="text-center mt-6 text-white/90">
          <p className="text-sm">
            هل تحتاج مساعدة؟{' '}
            <a 
              href="mailto:sattufmuhammedhayr@gmail.com" 
              className="underline hover:text-white transition-colors"
            >
              تواصل معنا
            </a>
            {' '}أو{' '}
            <Link to="/login" className="underline hover:text-white transition-colors">
              العودة لتسجيل الدخول
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default ForgotPasswordPage
