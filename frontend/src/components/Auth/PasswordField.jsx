// Göster/gizle düğmeli şifre alanı (giriş, kayıt ve şifre yenileme formlarında ortak).
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Eye, EyeOff, KeyRound } from 'lucide-react'

function PasswordField(props) {
  const { t } = useTranslation()
  const [visible, setVisible] = useState(false)
  const Icon = visible ? EyeOff : Eye

  return (
    <div className="relative">
      <KeyRound size={20} className="absolute start-4 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        {...props}
        aria-label={props.placeholder}
        type={visible ? 'text' : 'password'}
        required
        className="w-full ps-11 pe-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={t(visible ? 'auth.hidePassword' : 'auth.showPassword')}
        className="absolute end-3 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-700"
      >
        <Icon size={20} />
      </button>
    </div>
  )
}

export default PasswordField
