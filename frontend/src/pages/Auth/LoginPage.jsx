import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { Shield, CheckCircle, Star, Lock } from 'lucide-react'
import GoogleLoginButton from '../../components/GoogleLoginButton'
import DevLoginPanel from '../../components/Auth/DevLoginPanel'

function LoginPage() {
  const navigate = useNavigate()
  const { user } = useSelector((state) => state.auth)

  useEffect(() => {
    // Redirect if already logged in
    if (user) {
      navigate('/dashboard')
    }
  }, [user, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-600 via-primary-700 to-accent-600 px-4 py-12">
      <div className="w-full max-w-6xl">
        {/* Main Card */}
        <div className="bg-white rounded-3xl shadow-large overflow-hidden">
          <div className="grid lg:grid-cols-2">
            {/* Form Side */}
            <div className="order-2 lg:order-1">
              <div className="p-8 lg:p-12 flex flex-col justify-center min-h-[500px]">
                {/* Logo & Title */}
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-primary-100 rounded-full mb-6">
                    <Shield className="text-primary-600" size={40} />
                  </div>
                  <h2 className="text-4xl font-bold text-gray-900 mb-3">مرحباً بك!</h2>
                  <p className="text-gray-600 text-lg">سجل دخولك للوصول إلى منصة المقالات</p>
                </div>

                {import.meta.env.DEV && <DevLoginPanel />}

                {/* Google Login Button */}
                <div className="mb-8">
                  <GoogleLoginButton />
                </div>

                {/* Info Box */}
                <div className="bg-primary-50 border border-primary-200 rounded-xl p-6">
                  <div className="flex items-start gap-3">
                    <Lock size={24} className="text-primary-600 flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-primary-900 mb-2">تسجيل دخول آمن وسريع</h6>
                      <p className="text-primary-800 text-sm leading-relaxed">
                        نستخدم Google OAuth لضمان أمان حسابك. لن نطلب منك كلمة مرور أبداً، 
                        وسيتم تسجيل دخولك بشكل آمن عبر حساب Google الخاص بك.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Info Side */}
            <div className="order-1 lg:order-2 hidden lg:flex bg-gradient-to-br from-primary-600 to-accent-600 p-12 flex-col justify-center items-center text-white">
              <div className="max-w-md text-center">
                <div className="mb-8">
                  <div className="inline-flex items-center justify-center w-24 h-24 bg-white/20 backdrop-blur-sm rounded-full mb-6">
                    <Shield size={48} />
                  </div>
                </div>
                <h3 className="text-3xl font-bold mb-4">منصة نشر المقالات</h3>
                <p className="text-white/90 mb-12 text-lg">
                  منصة احترافية لكتابة ونشر المقالات بسهولة وأمان
                </p>

                {/* Benefits */}
                <div className="space-y-6 text-right">
                  <div className="flex items-start gap-4 bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <Star size={28} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-xl mb-2">سهل الاستخدام</h6>
                      <p className="text-white/80">واجهة بسيطة وعصرية لتجربة استخدام مميزة</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <CheckCircle size={28} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-xl mb-2">آمن وموثوق</h6>
                      <p className="text-white/80">حماية متقدمة لبياناتك ومقالاتك</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 bg-white/10 backdrop-blur-sm rounded-xl p-4">
                    <Shield size={28} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-xl mb-2">مصادقة آمنة</h6>
                      <p className="text-white/80">تسجيل دخول آمن عبر Google OAuth</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Note */}
        <div className="text-center mt-8">
          <p className="text-white/90 text-sm">
            بتسجيل الدخول، أنت توافق على شروط الخدمة وسياسة الخصوصية
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
