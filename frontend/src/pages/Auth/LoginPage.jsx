// Giriş ve kayıt sayfası: e-posta/şifre ile giriş, yeni hesap oluşturma,
// (yapılandırılmışsa) Google ile giriş ve geliştirme ortamında deneme girişi.
import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { QuillMark, Wordmark } from '../../components/Brand/Quill'
import { Mosaic } from '../../components/Brand/Mosaic'
import { Shield, CheckCircle, Star, Lock, Mail, KeyRound, User, Loader } from 'lucide-react'
import toast from 'react-hot-toast'
import GoogleLoginButton from '../../components/GoogleLoginButton'
import DevLoginPanel from '../../components/Auth/DevLoginPanel'
import LanguageSwitcher from '../../components/Common/LanguageSwitcher'
import { emailLogin, register } from '../../store/slices/authSlice'
import { isGoogleConfigured } from '../../config/google'

// Simge, yazı yönünden bağımsız olarak alanın başında durur (ps: başlangıç tarafı dolgusu)
const inputClass =
  'w-full ps-11 pe-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent'
const iconClass = 'absolute start-4 top-1/2 -translate-y-1/2 text-gray-400'

function LoginPage({ initialMode = 'login' }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { user, loading } = useSelector((state) => state.auth)
  const [mode, setMode] = useState(initialMode)
  const [form, setForm] = useState({ displayName: '', email: '', password: '', confirmPassword: '' })

  const isRegister = mode === 'register'
  const setField = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()

    // Kayıtta şifre kuralları sunucuya gitmeden önce burada da denetlenir
    if (isRegister) {
      if (form.password.length < 8 || !/\d/.test(form.password)) {
        toast.error(t('auth.passwordRule'))
        return
      }
      if (form.password !== form.confirmPassword) {
        toast.error(t('auth.passwordMismatch'))
        return
      }
    }

    const action = isRegister
      ? register({ displayName: form.displayName.trim(), email: form.email.trim(), password: form.password })
      : emailLogin({ email: form.email.trim(), password: form.password })

    const result = await dispatch(action)
    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(isRegister ? t('auth.registered') : t('auth.loggedIn'))
      // Okuyucunun kontrol paneline erişimi yoktur
      navigate(result.payload.role === 'Reader' ? '/' : '/dashboard')
    } else {
      toast.error(result.payload || t('common.error'))
    }
  }

  // Zaten giriş yapılmışsa sayfada kalmaya gerek yok
  useEffect(() => {
    if (user) {
      navigate(user.role === 'Reader' ? '/' : '/dashboard')
    }
  }, [user, navigate])

  return (
    <div className="min-h-screen flex items-center justify-center bg-peach px-4 py-10">
      <div className="w-full max-w-6xl">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" aria-label={t('nav.home')}>
            <Wordmark markColor="#14213C" />
          </Link>
          <LanguageSwitcher className="text-ink hover:bg-ink/10" />
        </div>

        {/* Ana kart */}
        <div className="bg-white shadow-large overflow-hidden">
          <div className="grid lg:grid-cols-2">
            {/* Form tarafı */}
            <div className="order-2 lg:order-1">
              <div className="p-8 lg:p-12 flex flex-col justify-center min-h-[500px]">
                <div className="text-center mb-8">
                  <QuillMark className="mx-auto mb-6 h-16 w-12" color="#A4532F" />
                  <h2 className="font-display text-4xl font-bold text-ink mb-3">
                    {isRegister ? t('auth.registerTitle') : t('auth.welcome')}
                  </h2>
                  <p className="text-gray-600 text-lg">
                    {isRegister ? t('auth.registerSubtitle') : t('auth.loginSubtitle')}
                  </p>
                </div>

                {/* Giriş / kayıt sekmeleri */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl mb-6">
                  {['login', 'register'].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setMode(value)}
                      className={`py-2 rounded-lg font-semibold transition-all ${
                        mode === value ? 'bg-white shadow text-primary-700' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      {value === 'login' ? t('auth.loginTab') : t('auth.registerTab')}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 mb-6">
                  {isRegister && (
                    <div className="relative">
                      <User size={20} className={iconClass} />
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={50}
                        autoComplete="name"
                        value={form.displayName}
                        onChange={setField('displayName')}
                        placeholder={t('auth.fullName')}
                        className={inputClass}
                      />
                    </div>
                  )}
                  <div className="relative">
                    <Mail size={20} className={iconClass} />
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={form.email}
                      onChange={setField('email')}
                      placeholder={t('auth.email')}
                      className={inputClass}
                    />
                  </div>
                  <div className="relative">
                    <KeyRound size={20} className={iconClass} />
                    <input
                      type="password"
                      required
                      minLength={isRegister ? 8 : undefined}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      value={form.password}
                      onChange={setField('password')}
                      placeholder={isRegister ? t('auth.passwordNew') : t('auth.password')}
                      className={inputClass}
                    />
                  </div>
                  {isRegister && (
                    <div className="relative">
                      <KeyRound size={20} className={iconClass} />
                      <input
                        type="password"
                        required
                        autoComplete="new-password"
                        value={form.confirmPassword}
                        onChange={setField('confirmPassword')}
                        placeholder={t('auth.confirmPassword')}
                        className={inputClass}
                      />
                    </div>
                  )}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 py-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 font-semibold shadow-md"
                  >
                    {loading && <Loader className="w-5 h-5 animate-spin" />}
                    {isRegister ? t('auth.registerButton') : t('auth.loginButton')}
                  </button>
                </form>

                {/* Google girişi yalnızca gerçek bir istemci kimliği tanımlıysa gösterilir */}
                {isGoogleConfigured && (
                  <>
                    <div className="flex items-center gap-3 mb-6">
                      <div className="flex-1 h-px bg-gray-200" />
                      <span className="text-sm text-gray-500">{t('auth.or')}</span>
                      <div className="flex-1 h-px bg-gray-200" />
                    </div>
                    <div className="mb-6">
                      <GoogleLoginButton />
                    </div>
                  </>
                )}

                {/* Geliştirmede Google düğmesinin neden görünmediğini açıklar */}
                {import.meta.env.DEV && !isGoogleConfigured && (
                  <p className="mb-6 text-center text-xs text-gray-500">{t('auth.googleNotConfigured')}</p>
                )}

                {import.meta.env.DEV && <DevLoginPanel />}

                {/* Bilgi kutusu */}
                <div className="bg-primary-50 border border-primary-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <Lock size={20} className="text-primary-600 flex-shrink-0 mt-1" />
                    <p className="text-primary-800 text-sm leading-relaxed">{t('auth.securityNote')}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tanıtım tarafı */}
            <div className="relative order-1 lg:order-2 hidden lg:flex bg-ink p-12 pt-28 flex-col justify-center items-center text-cream overflow-hidden">
              <Mosaic seed="smk-login" cols={8} rows={1} className="absolute inset-x-0 top-0" />
              <div className="max-w-md text-center">
                <div className="mb-8">
                  <QuillMark className="mx-auto h-24 w-[4.5rem]" />
                </div>
                <h3 className="font-display text-3xl font-bold mb-4">{t('auth.sideTitle')}</h3>
                <p className="text-cream/85 mb-12 text-lg">{t('auth.sideSubtitle')}</p>

                {/* Öne çıkan özellikler */}
                <div className="space-y-6 text-start">
                  {[
                    [Star, 'easy'],
                    [CheckCircle, 'secure'],
                    [Shield, 'auth'],
                  ].map(([Icon, key]) => (
                    <div key={key} className="flex items-start gap-4 border-s-[3px] border-peach bg-white/5 p-4">
                      <Icon size={26} className="flex-shrink-0 mt-1 text-peach" />
                      <div>
                        <h6 className="font-bold text-xl mb-2">{t(`auth.benefits.${key}.title`)}</h6>
                        <p className="text-cream/75">{t(`auth.benefits.${key}.text`)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-8">
          <p className="text-ink/80 text-sm">{t('auth.terms')}</p>
        </div>
      </div>
    </div>
  )
}

export default LoginPage
