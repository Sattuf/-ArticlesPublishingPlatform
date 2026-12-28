import { Link, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { logout } from '../../store/slices/authSlice'
import { Home, PenTool, User, LogOut, Users, Menu, X, ChevronDown, BarChart3, Newspaper, Library, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import LanguageSwitcher from '../Common/LanguageSwitcher'

// Üst gezinme çubuğu: logo, rol bazlı bağlantılar, kullanıcı menüsü ve dil seçimi

function Navbar() {
  const { t } = useTranslation()
  const { user } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  // Oturumu kapatır ve menüleri gizler
  const handleLogout = () => {
    dispatch(logout())
    navigate('/')
    setUserMenuOpen(false)
    setMobileMenuOpen(false)
  }

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 md:h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="relative flex items-center justify-center w-10 h-10 rounded-2xl bg-gradient-to-br from-primary-600 via-primary-500 to-primary-400 shadow-md group-hover:shadow-lg transition-shadow">
              <div className="absolute inset-0 rounded-2xl border border-white/20" />
              <Newspaper className="w-5 h-5 text-white/95" />
              <PenTool className="w-3 h-3 text-primary-100 absolute -bottom-1 -end-1 rotate-12 drop-shadow-sm" />
            </div>
            <span className="whitespace-nowrap text-xl font-extrabold text-gray-900 group-hover:text-primary-600 transition-colors">
              {t('nav.brand')}
            </span>
          </Link>

          {/* Masaüstü menüsü */}
          <div className="hidden xl:flex items-center gap-6 2xl:gap-8 ms-auto me-6 2xl:me-8">
            <Link
              to="/"
              className="flex items-center gap-2 whitespace-nowrap text-gray-700 hover:text-primary-600 font-medium transition-colors"
            >
              <Home className="w-5 h-5" />
              <span>{t('nav.home')}</span>
            </Link>
            <Link
              to="/books"
              className="flex items-center gap-2 whitespace-nowrap text-gray-700 hover:text-primary-600 font-medium transition-colors"
            >
              <Library className="w-5 h-5" />
              <span>{t('nav.books')}</span>
            </Link>
            {user && (
              <Link
                to="/ai-studio"
                className="flex items-center gap-2 whitespace-nowrap text-gray-700 hover:text-primary-600 font-medium transition-colors"
              >
                <Sparkles className="w-5 h-5" />
                <span>{t('nav.aiStudio')}</span>
              </Link>
            )}

            <LanguageSwitcher />

            {user ? (
              <>
                {(user.role === 'Author' || user.role === 'Admin') && (
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2 whitespace-nowrap text-gray-700 hover:text-primary-600 font-medium transition-colors"
                  >
                    <PenTool className="w-5 h-5" />
                    <span>{t('nav.dashboard')}</span>
                  </Link>
                )}

                {/* Yönetici bağlantıları (Kullanıcılar, İstatistikler) masaüstünde kullanıcı menüsündedir */}

                {/* Kullanıcı menüsü */}
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    {user.profilePictureUrl ? (
                      <img
                        src={user.profilePictureUrl}
                        alt={user.displayName || user.email}
                        className="w-8 h-8 rounded-full object-cover border-2 border-primary-100"
                      />
                    ) : (
                      <div className="w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center font-semibold">
                        {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                      </div>
                    )}
                    <span className="max-w-[10rem] truncate font-medium text-gray-700">{user.displayName || user.email}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-500 transition-transform ${
                        userMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* Açılır menü */}
                  {userMenuOpen && (
                    <>
                      {/* Dışarı tıklayınca menüyü kapatan arka plan */}
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setUserMenuOpen(false)}
                      ></div>

                      {/* Menü */}
                      <div className="absolute end-0 mt-2 w-56 bg-white rounded-xl shadow-large py-2 z-20">
                        <Link
                          to="/profile"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
                        >
                          <User className="w-5 h-5 text-gray-600" />
                          <span className="text-gray-700 font-medium">{t('nav.profile')}</span>
                        </Link>
                        {user.role === 'Admin' && (
                          <div>
                            <Link
                              to="/admin/users"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
                            >
                              <Users className="w-5 h-5 text-gray-600" />
                              <span className="text-gray-700 font-medium">{t('nav.users')}</span>
                            </Link>
                            <Link
                              to="/admin/analytics"
                              onClick={() => setUserMenuOpen(false)}
                              className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
                            >
                              <BarChart3 className="w-5 h-5 text-gray-600" />
                              <span className="text-gray-700 font-medium">{t('nav.analytics')}</span>
                            </Link>
                          </div>
                        )}
                        <div className="border-t border-gray-100 my-2"></div>
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-danger-50 transition-colors text-start"
                        >
                          <LogOut className="w-5 h-5 text-danger-600" />
                          <span className="text-danger-600 font-medium">{t('nav.logout')}</span>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  to="/login"
                  className="text-gray-700 hover:text-primary-600 font-medium transition-colors px-4 py-2 rounded-full"
                >
                  {t('nav.login')}
                </Link>

              </div>
            )}
          </div>

          {/* Mobil menü düğmesi */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="xl:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 text-gray-700" />
            ) : (
              <Menu className="w-6 h-6 text-gray-700" />
            )}
          </button>
        </div>

        {/* Mobil menü */}
        {mobileMenuOpen && (
          <div className="xl:hidden py-4 border-t border-gray-100">
            <div className="flex flex-col gap-2">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Home className="w-5 h-5 text-gray-600" />
                <span className="text-gray-700 font-medium">{t('nav.home')}</span>
              </Link>
              <Link
                to="/books"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Library className="w-5 h-5 text-gray-600" />
                <span className="text-gray-700 font-medium">{t('nav.books')}</span>
              </Link>
              {user && (
                <Link
                  to="/ai-studio"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <Sparkles className="w-5 h-5 text-gray-600" />
                  <span className="text-gray-700 font-medium">{t('nav.aiStudio')}</span>
                </Link>
              )}

              <LanguageSwitcher className="px-4 py-3" />

              {user ? (
                <>
                  {/* Kullanıcı bilgisi */}
                  <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg my-2">
                    {user.profilePictureUrl ? (
                      <img
                        src={user.profilePictureUrl}
                        alt={user.displayName || user.email}
                        className="w-10 h-10 rounded-full object-cover border-2 border-primary-100"
                      />
                    ) : (
                      <div className="w-10 h-10 bg-primary-600 text-white rounded-full flex items-center justify-center font-semibold">
                        {user.displayName?.charAt(0) || user.email?.charAt(0) || 'U'}
                      </div>
                    )}
                    <div>
                      <div className="font-semibold text-gray-900">{user.displayName || user.email}</div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                    </div>
                  </div>

                  {(user.role === 'Author' || user.role === 'Admin') && (
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <PenTool className="w-5 h-5 text-gray-600" />
                      <span className="text-gray-700 font-medium">{t('nav.dashboard')}</span>
                    </Link>
                  )}

                  {user.role === 'Admin' && (
                    <>
                      <Link
                        to="/admin/users"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <Users className="w-5 h-5 text-gray-600" />
                        <span className="text-gray-700 font-medium">{t('nav.users')}</span>
                      </Link>
                      <Link
                        to="/admin/analytics"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <BarChart3 className="w-5 h-5 text-gray-600" />
                        <span className="text-gray-700 font-medium">{t('nav.analytics')}</span>
                      </Link>
                    </>
                  )}

                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <User className="w-5 h-5 text-gray-600" />
                    <span className="text-gray-700 font-medium">{t('nav.profile')}</span>
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-danger-50 transition-colors text-start"
                  >
                    <LogOut className="w-5 h-5 text-danger-600" />
                    <span className="text-danger-600 font-medium">{t('nav.logout')}</span>
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center text-gray-700 hover:text-primary-600 font-medium px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    {t('nav.login')}
                  </Link>

                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  )
}

export default Navbar
