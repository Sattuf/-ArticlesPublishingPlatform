import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { ChevronDown, LogOut, Menu, User, X } from 'lucide-react'
import { logout } from '../../store/slices/authSlice'
import { toggleCalm } from '../../store/slices/uiSlice'
import SmartSearchBar from '../AI/SmartSearchBar'

function navLinks(user) {
  const links = [{ to: '/', label: 'Ana sayfa' }]
  if (user?.role === 'Author' || user?.role === 'Admin') {
    links.push({ to: '/dashboard', label: 'Kontrol paneli' })
  }
  if (user?.role === 'Admin') {
    links.push({ to: '/admin/users', label: 'Kullanıcılar' }, { to: '/admin/analytics', label: 'İstatistikler' })
  }
  return links
}

function Avatar({ user }) {
  if (user.profilePictureUrl) {
    return <img src={user.profilePictureUrl} alt="" className="w-8 h-8 rounded-full object-cover" />
  }

  return (
    <span className="w-8 h-8 rounded-full bg-cobalt text-white flex items-center justify-center font-semibold">
      {user.displayName?.charAt(0) || user.email?.charAt(0) || 'K'}
    </span>
  )
}

function Navbar({ showCalmToggle }) {
  const { user } = useSelector((state) => state.auth)
  const calm = useSelector((state) => state.ui.calm)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const closeMenus = () => {
    setMenuOpen(false)
    setUserMenuOpen(false)
  }

  const handleLogout = () => {
    dispatch(logout())
    closeMenus()
    navigate('/')
  }

  const calmToggle = showCalmToggle && (
    <button
      type="button"
      onClick={() => dispatch(toggleCalm())}
      aria-pressed={calm}
      className="rounded-full border border-line px-3 py-1.5 text-sm font-medium text-ink-soft hover:text-ink whitespace-nowrap"
    >
      {calm ? 'Animasyonu aç' : 'Animasyonu kapat'}
    </button>
  )

  return (
    <nav className="sticky top-0 z-50 border-b border-line bg-surface" aria-label="Ana menü">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center gap-4 py-2.5 md:gap-6">
          <Link to="/" onClick={closeMenus} className="font-display text-2xl leading-none text-ink whitespace-nowrap">
            Makale Platformu
          </Link>

          <div className="hidden xl:flex items-center gap-5 font-medium text-ink-soft">
            {navLinks(user).map((link) => (
              <Link key={link.to} to={link.to} className="hover:text-ink whitespace-nowrap">{link.label}</Link>
            ))}
          </div>

          <div className="hidden md:block flex-1 min-w-0">
            <SmartSearchBar placeholder="Fikir veya başlık ara" />
          </div>

          <div className="hidden md:flex items-center gap-3 ml-auto shrink-0">
            {calmToggle}
            {user ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  aria-expanded={userMenuOpen}
                  className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-paper"
                >
                  <Avatar user={user} />
                  <span className="max-w-32 truncate font-medium text-ink">{user.displayName || user.email}</span>
                  <ChevronDown className={`w-4 h-4 text-ink-soft ${userMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {userMenuOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setUserMenuOpen(false)} />
                    <div className="absolute right-0 z-20 mt-2 w-52 rounded-lg border border-line bg-surface py-1 shadow-medium">
                      <Link to="/profile" onClick={closeMenus} className="flex items-center gap-3 px-4 py-2.5 text-ink hover:bg-paper">
                        <User className="w-4 h-4" />
                        Profil
                      </Link>
                      <button type="button" onClick={handleLogout} className="flex w-full items-center gap-3 px-4 py-2.5 text-danger-600 hover:bg-paper">
                        <LogOut className="w-4 h-4" />
                        Çıkış yap
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <Link to="/login" className="rounded-lg bg-cobalt px-4 py-1.5 font-semibold text-white whitespace-nowrap">
                Giriş yap
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-label="Menü"
            className="ml-auto rounded-lg p-2 text-ink hover:bg-paper xl:hidden md:ml-0"
          >
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {menuOpen && (
          <div className="grid gap-1 border-t border-line py-3 xl:hidden">
            <div className="pb-2 md:hidden">
              <SmartSearchBar placeholder="Fikir veya başlık ara" />
            </div>
            {navLinks(user).map((link) => (
              <Link key={link.to} to={link.to} onClick={closeMenus} className="rounded-lg px-3 py-2.5 font-medium text-ink hover:bg-paper">
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link to="/profile" onClick={closeMenus} className="rounded-lg px-3 py-2.5 font-medium text-ink hover:bg-paper md:hidden">
                  Profil
                </Link>
                <button type="button" onClick={handleLogout} className="rounded-lg px-3 py-2.5 text-left font-medium text-danger-600 hover:bg-paper md:hidden">
                  Çıkış yap
                </button>
              </>
            ) : (
              <Link to="/login" onClick={closeMenus} className="rounded-lg px-3 py-2.5 font-semibold text-ink hover:bg-paper md:hidden">
                Giriş yap
              </Link>
            )}
            <div className="px-3 pt-2 md:hidden">{calmToggle}</div>
          </div>
        )}
      </div>
    </nav>
  )
}

export default Navbar
