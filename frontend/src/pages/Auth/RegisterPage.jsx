import { useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate, Link } from 'react-router-dom'
import { register, clearError } from '../../store/slices/authSlice'
import toast from 'react-hot-toast'
import { UserPlus, Mail, Lock, Eye, EyeOff, User, Shield, CheckCircle, Star } from 'lucide-react'

function RegisterPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    displayName: '',
  })
  const [showPassword, setShowPassword] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(false)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error } = useSelector((state) => state.auth)

  useEffect(() => {
    if (error) {
      console.log('Displaying error:', error)
      toast.error(error, {
        duration: 5000,
        position: 'top-center',
      })
      dispatch(clearError())
    }
  }, [error, dispatch])

  const handleSubmit = async (e) => {
    e.preventDefault()
    console.log('Sending registration data:', formData)
    const email = formData.email.trim().toLowerCase()
    if (!email.endsWith('@gmail.com')) {
      toast.error('التسجيل متاح حالياً لعناوين Gmail فقط')
      return
    }
    const result = await dispatch(register(formData))
    console.log('Registration result:', result)
    if (register.fulfilled.match(result)) {
      toast.success('تم إنشاء الحساب بنجاح. يرجى التحقق من بريدك الإلكتروني لتفعيل الحساب.')
      // Redirect to a dedicated page to inform the user and allow resend
      navigate(`/confirm-email?email=${formData.email.trim().toLowerCase()}`)
    } else if (register.rejected.match(result)) {
      console.error('Registration failed:', result.payload)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-success-600 via-success-700 to-primary-600 px-4 py-12">
      <div className="w-full max-w-6xl">
        {/* Main Card */}
        <div className="bg-white rounded-3xl shadow-large overflow-hidden">
          <div className="grid lg:grid-cols-2">
            {/* Info Side */}
            <div className="order-1 lg:order-1 hidden lg:flex bg-gradient-to-br from-success-600 to-primary-600 p-12 flex-col justify-center items-center text-white">
              <div className="max-w-md text-center">
                <div className="mb-8">
                  <div className="inline-flex items-center justify-center w-24 h-24 bg-white/20 backdrop-blur-sm rounded-full mb-6">
                    <UserPlus size={48} />
                  </div>
                </div>
                <h3 className="text-3xl font-bold mb-4">انضم إلينا اليوم!</h3>
                <p className="text-white/90 mb-12">
                  ابدأ رحلتك في عالم الكتابة والنشر
                </p>
                
                {/* Benefits */}
                <div className="space-y-6 text-right">
                  <div className="flex items-start gap-4">
                    <Star size={24} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-lg mb-1">مجاني بالكامل</h6>
                      <p className="text-white/80 text-sm">لا رسوم مخفية</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <CheckCircle size={24} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-lg mb-1">سهل الاستخدام</h6>
                      <p className="text-white/80 text-sm">واجهة بسيطة وعصرية</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <Shield size={24} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-lg mb-1">آمن وموثوق</h6>
                      <p className="text-white/80 text-sm">حماية بياناتك</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Form Side */}
            <div className="order-2 lg:order-2">
              <div className="p-8 lg:p-12">
                {/* Logo & Title */}
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-16 h-16 bg-success-100 rounded-full mb-4">
                    <UserPlus className="text-success-600" size={32} />
                  </div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-2">إنشاء حساب جديد</h2>
                  <p className="text-gray-600">انضم إلى مجتمع الكتّاب والقراء</p>
                </div>

                {/* Error Alert */}
                {error && (
                  <div className="mb-6 p-4 bg-danger-50 border border-danger-200 rounded-xl flex items-start gap-3">
                    <div className="text-danger-600 mt-0.5">⚠️</div>
                    <div className="flex-1 text-danger-800">{error}</div>
                    <button
                      onClick={() => dispatch(clearError())}
                      className="text-danger-400 hover:text-danger-600 transition-colors"
                    >
                      ✕
                    </button>
                  </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Name Input */}
                  <div>
                    <label htmlFor="displayName" className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-2">
                      <User size={18} />
                      الاسم الكامل
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 right-0 flex items-center pr-4 pointer-events-none">
                        <User size={20} className="text-gray-400" />
                      </div>
                      <input
                        type="text"
                        id="displayName"
                        className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-success-500 focus:border-transparent transition-all"
                        placeholder="أحمد محمد"
                        value={formData.displayName}
                        onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                        required
                      />
                    </div>
                  </div>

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
                        className="w-full pr-12 pl-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-success-500 focus:border-transparent transition-all"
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
                        className="w-full pr-12 pl-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-success-500 focus:border-transparent transition-all"
                        placeholder="••••••••"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        required
                        minLength={8}
                        pattern="^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$"
                        title="يجب أن تحتوي كلمة المرور على 8 أحرف على الأقل، حرف كبير، حرف صغير، رقم، ورمز خاص"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 left-0 flex items-center pl-4 text-gray-400 hover:text-gray-600 transition-colors"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-gray-500">
                      يجب أن تحتوي على: 8 أحرف على الأقل، حرف كبير، حرف صغير، رقم، ورمز خاص (@$!%*?&)
                    </p>
                  </div>

                  {/* Terms Checkbox */}
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      id="acceptTerms"
                      checked={acceptTerms}
                      onChange={(e) => setAcceptTerms(e.target.checked)}
                      className="mt-1 w-4 h-4 text-success-600 border-gray-300 rounded focus:ring-success-500"
                      required
                    />
                    <label htmlFor="acceptTerms" className="text-sm text-gray-700">
                      أوافق على{' '}
                      <a href="/terms" className="text-success-600 hover:text-success-700 font-medium transition-colors">
                        الشروط والأحكام
                      </a>
                      {' '}و{' '}
                      <a href="/privacy" className="text-success-600 hover:text-success-700 font-medium transition-colors">
                        سياسة الخصوصية
                      </a>
                    </label>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={loading || !acceptTerms}
                    className="w-full flex items-center justify-center gap-2 bg-success-600 hover:bg-success-700 text-white font-semibold py-3.5 px-6 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  >
                    {loading ? (
                      <>
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span>جاري إنشاء الحساب...</span>
                      </>
                    ) : (
                      <>
                        <UserPlus size={20} />
                        <span>إنشاء حساب</span>
                      </>
                    )}
                  </button>

                  {/* Divider */}
                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-gray-300"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                      <span className="px-4 bg-white text-gray-500">أو</span>
                    </div>
                  </div>

                  {/* Login Link */}
                  <div className="text-center">
                    <span className="text-gray-600">لديك حساب بالفعل؟ </span>
                    <Link to="/login" className="text-success-600 hover:text-success-700 font-semibold transition-colors">
                      تسجيل الدخول
                    </Link>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-white/90">
          <p className="text-sm">
            بإنشاء حساب، ستحصل على وصول فوري لجميع الميزات
          </p>
        </div>
      </div>
    </div>
  )
}

export default RegisterPage
