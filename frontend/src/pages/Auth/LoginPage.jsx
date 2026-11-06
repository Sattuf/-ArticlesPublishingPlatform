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
    <div className="min-h-screen flex items-center justify-center bg-cobalt px-4 py-12">
      <div className="w-full max-w-6xl">
        {/* Main Card */}
        <div className="bg-surface rounded-3xl shadow-large overflow-hidden">
          <div className="grid lg:grid-cols-2">
            {/* Form Side */}
            <div className="order-2 lg:order-1">
              <div className="p-8 lg:p-12 flex flex-col justify-center min-h-[500px]">
                {/* Logo & Title */}
                <div className="text-center mb-8">
                  <div className="inline-flex items-center justify-center w-20 h-20 bg-primary-100 rounded-full mb-6">
                    <Shield className="text-primary-600" size={40} />
                  </div>
                  <h2 className="text-4xl font-bold text-ink mb-3">Hoş geldiniz!</h2>
                  <p className="text-ink-soft text-lg">Makale Platformuna erişmek için giriş yapın</p>
                </div>

                {import.meta.env.DEV && <DevLoginPanel />}

                {/* Google Login Button */}
                <div className="mb-8">
                  <GoogleLoginButton />
                </div>

                {/* Info Box */}
                <div className="bg-paper border border-primary-200 rounded-xl p-6">
                  <div className="flex items-start gap-3">
                    <Lock size={24} className="text-primary-600 flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-primary-900 mb-2">Hızlı ve güvenli giriş</h6>
                      <p className="text-primary-800 text-sm leading-relaxed">
                        Hesabınızın güvenliği için Google OAuth kullanıyoruz. Sizden asla şifre istemeyiz, 
                        girişiniz Google hesabınız üzerinden güvenle yapılır.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Info Side */}
            <div className="order-1 lg:order-2 hidden lg:flex bg-night p-12 flex-col justify-center items-center text-white">
              <div className="max-w-md text-center">
                <div className="mb-8">
                  <div className="inline-flex items-center justify-center w-24 h-24 bg-surface/20 backdrop-blur-sm rounded-full mb-6">
                    <Shield size={48} />
                  </div>
                </div>
                <h3 className="text-3xl font-bold mb-4">Makale Yayın Platformu</h3>
                <p className="text-white/90 mb-12 text-lg">
                  Makaleleri kolayca ve güvenle yazıp yayımlamak için profesyonel platform
                </p>

                {/* Benefits */}
                <div className="space-y-6 text-left">
                  <div className="flex items-start gap-4 bg-surface/10 backdrop-blur-sm rounded-xl p-4">
                    <Star size={28} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-xl mb-2">Kullanımı kolay</h6>
                      <p className="text-white/80">Sade ve modern arayüz</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 bg-surface/10 backdrop-blur-sm rounded-xl p-4">
                    <CheckCircle size={28} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-xl mb-2">Güvenli ve güvenilir</h6>
                      <p className="text-white/80">Verileriniz ve makaleleriniz için gelişmiş koruma</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4 bg-surface/10 backdrop-blur-sm rounded-xl p-4">
                    <Shield size={28} className="flex-shrink-0 mt-1" />
                    <div>
                      <h6 className="font-bold text-xl mb-2">Güvenli kimlik doğrulama</h6>
                      <p className="text-white/80">Google OAuth ile güvenli giriş</p>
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
            Giriş yaparak hizmet şartlarını ve gizlilik politikasını kabul etmiş olursunuz
          </p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
