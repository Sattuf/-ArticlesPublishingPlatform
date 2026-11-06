import { useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { devLogin } from '../../store/slices/authSlice'

const ACCOUNTS = [
  { role: 'Admin', label: 'مدير' },
  { role: 'Author', label: 'كاتب' },
  { role: 'Reader', label: 'قارئ' },
]

// Rendered only by the Vite dev server: production builds drop it.
function DevLoginPanel() {
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const signIn = async (role) => {
    const result = await dispatch(devLogin(role))
    if (devLogin.fulfilled.match(result)) {
      navigate(role === 'Reader' ? '/' : '/dashboard')
    } else {
      toast.error(result.payload || 'فشل الدخول التجريبي')
    }
  }

  return (
    <div className="mb-8 rounded-xl border border-amber-300 bg-amber-50 p-5">
      <h6 className="mb-1 font-bold text-amber-900">دخول تجريبي (بيئة التطوير فقط)</h6>
      <p className="mb-4 text-sm text-amber-800">ادخل بأحد الحسابات التجريبية دون Google.</p>
      <div className="grid grid-cols-3 gap-2">
        {ACCOUNTS.map(({ role, label }) => (
          <button
            key={role}
            type="button"
            onClick={() => signIn(role)}
            className="rounded-lg bg-amber-600 px-3 py-2 font-semibold text-white hover:bg-amber-700"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default DevLoginPanel
