import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { login, clearError, resendConfirmationEmail } from '../../store/slices/authSlice'
import toast from 'react-hot-toast'
import { LogIn, Mail, Lock, Eye, EyeOff, Shield, CheckCircle, Send } from 'lucide-react'
import GoogleLoginButton from '../../components/GoogleLoginButton'

function LoginPage() {
  const [formData, setFormData] = useState({ email: '', password: '' })
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error } = useSelector((state) => state.auth)
  
  // Check if error is related to email confirmation
  const isEmailConfirmationError = error && (
    error.includes('confirm') || 
    error.includes('تأكيد') || 
    error.includes('تفعيل') ||
    error.includes('Please confirm')
  )

  useEffect(() => {
    if (error) {
      toast.error(error)
      dispatch(clearError())
    }
  }, [error, dispatch])

  const handleSubmit = async (e) => {
    e.preventDefault()
    const result = await dispatch(login(formData))
    if (login.fulfilled.match(result)) {
      toast.success('تم تسجيل الدخول بنجاح')
      navigate('/dashboard')
    }
  }

  const handleResendConfirmation = async () => {
    if (!formData.email) {
      toast.error('يرجى إدخال البريد الإلكتروني أولاً')
      return
    }
    setResendLoading(true)
    try {
      const result = await dispatch(resendConfirmationEmail(formData.email))
      if (resendConfirmationEmail.fulfilled.match(result)) {
        toast.success('تم إرسال رابط تفعيل جديد إلى بريدك الإلكتروني')
      }
    } catch (err) {
      toast.error('فشل إرسال رابط التفعيل')
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-600 via-primary-700 to-accent-600 px-4 py-12">
      <div className="w-full max-w-6xl">
            {/* Main Card */}
            <div className="bg-white rounded-3xl shadow-large overflow-hidden">
              <div className="grid lg:grid-cols-2">
                {/* Form Side */}
                <div className="order-2 lg:order-1">
                  <div className="p-8 lg:p-12">
                    {/* Logo & Title */}
                    <div className="text-center mb-8">
                      <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
                        <Shield className="text-primary-600" size={32} />
                      </div>
                      <h2 className="text-3xl font-bold text-gray-900 mb-2">مرحباً بعودتك!</h2>
                      <p className="text-gray-600">سجل دخولك للوصول إلى حسابك</p>
                    </div>

                    {/* Google Login Button */}
                    <div className="mb-6">
                      <GoogleLoginButton text="تسجيل الدخول عبر Google" />
                    </div>

                    {/* Divider */}
                    <div className="relative my-6">
                      <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-300"></div>
                      </div>
                      <div className="relative flex justify-center text-sm">
                        <span className="px-4 bg-white text-gray-500">أو استخدم البريد الإلكتروني</span>
                      </div>
                    </div>

                    {/* Error Alert */}
                    {error && (
                      <div className="mb-6 p-4 bg-danger-50 border border-danger-200 rounded-xl">
                        <div className="flex items-start gap-3 mb-3">
                          <div className="text-danger-600 mt-0.5">⚠️</div>
                          <div className="flex-1 text-danger-800">{error}</div>
                          <button
                            onClick={() => dispatch(clearError())}
                            className="text-danger-400 hover:text-danger-600 transition-colors"
                          >
                            ✕
                          </button>
                        </div>
                        {isEmailConfirmationError && (
                          <div className="mt-3 pt-3 border-t border-danger-200">
                            <button
                              onClick={handleResendConfirmation}
                              disabled={resendLoading || !formData.email}
                              className="w-full flex items-center justify-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold py-2.5 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                            >
                              {resendLoading ? (
                                <>
                                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                                  </svg>
                                  <span>جاري الإرسال...</span>
                                </>
                              ) : (
                                <>
                                  <Send size={16} />
                                  <span>إعادة إرسال رابط التفعيل</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Form */}
                    <form onSubmit={handleSubmit} className="space-y-6">
                      {/* Email Input */}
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
                            value={formData.email}
                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                            required
                          />
                        </div>
                      </div>

                      {/* Password Input */}
                      <div>
                        <label htmlFor="password" className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                          <Lock size={18} />
                          كلمة المرور
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                            <Lock size={20} className="text-gray-400" />
                          </div>
                          <input
                            type={showPassword ? 'text' : 'password'}
                            id="password"
                            className="w-full pr-12 pl-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all"
                            placeholder="••••••••"
                            value={formData.password}
                            onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400 hover:text-gray-600 transition-colors"
                          >
                            {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                          </button>
                        </div>
                      </div>

                      {/* Remember & Forgot */}
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={remember}
                            onChange={(e) => setRemember(e.target.checked)}
                            className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                          />
                          <span className="text-sm text-gray-700">تذكرني</span>
                        </label>
                        <Link to="/forgot-password" className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors">
                          نسيت كلمة المرور؟
                        </Link>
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
                            <span>جاري تسجيل الدخول...</span>
                          </>
                        ) : (
                          <>
                            <LogIn size={20} />
                            <span>تسجيل الدخول</span>
                          </>
                        )}
                      </button>

                      {/* Register Link */}
                      <div className="text-center pt-4">
                        <span className="text-gray-600">ليس لديك حساب؟ </span>
                        <Link to="/register" className="text-primary-600 hover:text-primary-700 font-semibold transition-colors">
                          إنشاء حساب جديد
                        </Link>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Info Side */}
                <div className="order-1 lg:order-2 hidden lg:flex bg-gradient-to-br from-primary-600 to-accent-600 p-12 flex-col justify-center items-center text-white">
                  <div className="max-w-md text-center">
                    <div className="mb-8">
                      <div className="inline-flex items-center justify-center w-24 h-24 bg-white/20 backdrop-blur-sm rounded-full mb-6">
                        <LogIn size={48} />
                      </div>
                    </div>
                    <h3 className="text-3xl font-bold mb-4">منصة المقالات</h3>
                    <p className="text-white/90 mb-12">
                      اكتب، شارك، واقرأ المقالات من مجتمع متنوع من الكتّاب
                    </p>

                    {/* Benefits */}
                    <div className="space-y-6 text-right">
                      <div className="flex items-start gap-4">
                        <CheckCircle size={24} className="flex-shrink-0 mt-1" />
                        <div>
                          <h6 className="font-bold text-lg mb-1">محتوى متنوع</h6>
                          <p className="text-white/80 text-sm">آلاف المقالات في مختلف المجالات</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <CheckCircle size={24} className="flex-shrink-0 mt-1" />
                        <div>
                          <h6 className="font-bold text-lg mb-1">أدوات ذكية</h6>
                          <p className="text-white/80 text-sm">استخدم الذكاء الاصطناعي في الكتابة</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <CheckCircle size={24} className="flex-shrink-0 mt-1" />
                        <div>
                          <h6 className="font-bold text-lg mb-1">مجتمع نشط</h6>
                          <p className="text-white/80 text-sm">تفاعل مع الكتّاب والقراء</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

        {/* Footer */}
        <div className="text-center mt-8 text-white/90">
          <p className="text-sm">
            بتسجيل الدخول، أنت توافق على شروط الاستخدام وسياسة الخصوصية
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
