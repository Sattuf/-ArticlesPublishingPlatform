import { Link, useNavigate } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { logout } from '../../store/slices/authSlice'
import { Home, PenTool, User, LogOut, Users, Menu, X, ChevronDown, BarChart3 } from 'lucide-react'
import { useState } from 'react'
import SmartSearchBar from '../AI/SmartSearchBar'

function Navbar() {
  const { user } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const handleLogout = () => {
    dispatch(logout())
    navigate('/')
    setUserMenuOpen(false)
    setMobileMenuOpen(false)
  }

  return (
    <nav className="bg-white shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 group">
            <PenTool className="w-8 h-8 text-primary-600 group-hover:text-primary-700 transition-colors" />
            <span className="text-xl font-bold text-gray-800 group-hover:text-primary-600 transition-colors">
              منصة المقالات
            </span>
          </Link>

          {/* Search Bar */}
          <div className="hidden md:block flex-1 max-w-xl mx-8">
            <SmartSearchBar />
          </div>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              to="/"
              className="flex items-center gap-2 text-gray-700 hover:text-primary-600 font-medium transition-colors"
            >
              <Home className="w-5 h-5" />
              <span>الرئيسية</span>
            </Link>

            {user ? (
              <>
                {(user.role === 'Author' || user.role === 'Admin') && (
                  <Link
                    to="/dashboard"
                    className="flex items-center gap-2 text-gray-700 hover:text-primary-600 font-medium transition-colors"
                  >
                    <PenTool className="w-5 h-5" />
                    <span>لوحة التحكم</span>
                  </Link>
                )}

                {user.role === 'Admin' && (
                  <>
                    <Link
                      to="/admin/users"
                      className="flex items-center gap-2 text-gray-700 hover:text-primary-600 font-medium transition-colors"
                    >
                      <Users className="w-5 h-5" />
                      <span>المستخدمين</span>
                    </Link>
                    <Link
                      to="/admin/analytics"
                      className="flex items-center gap-2 text-gray-700 hover:text-primary-600 font-medium transition-colors"
                    >
                      <BarChart3 className="w-5 h-5" />
                      <span>الإحصائيات</span>
                    </Link>
                  </>
                )}

                {/* User Menu */}
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-gray-100 transition-colors"
                  >
                    <div className="w-8 h-8 bg-primary-600 text-white rounded-full flex items-center justify-center font-semibold">
                      {user.displayName.charAt(0)}
                    </div>
                    <span className="font-medium text-gray-700">{user.displayName}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-500 transition-transform ${
                        userMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {/* Dropdown Menu */}
                  {userMenuOpen && (
                    <>
                      {/* Backdrop */}
                      <div
                        className="fixed inset-0 z-10"
                        onClick={() => setUserMenuOpen(false)}
                      ></div>

                      {/* Menu */}
                      <div className="absolute left-0 mt-2 w-56 bg-white rounded-xl shadow-large py-2 z-20">
                        <Link
                          to="/profile"
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors"
                        >
                          <User className="w-5 h-5 text-gray-600" />
                          <span className="text-gray-700 font-medium">الملف الشخصي</span>
                        </Link>
                        <div className="border-t border-gray-100 my-2"></div>
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-danger-50 transition-colors text-right"
                        >
                          <LogOut className="w-5 h-5 text-danger-600" />
                          <span className="text-danger-600 font-medium">تسجيل خروج</span>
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
                  className="text-gray-700 hover:text-primary-600 font-medium transition-colors px-4 py-2"
                >
                  تسجيل دخول
                </Link>
                <Link
                  to="/register"
                  className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-6 py-2.5 rounded-xl shadow-md hover:shadow-lg transform hover:-translate-y-0.5 transition-all duration-200"
                >
                  إنشاء حساب
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6 text-gray-700" />
            ) : (
              <Menu className="w-6 h-6 text-gray-700" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-100">
            <div className="flex flex-col gap-2">
              <Link
                to="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <Home className="w-5 h-5 text-gray-600" />
                <span className="text-gray-700 font-medium">الرئيسية</span>
              </Link>

              {user ? (
                <>
                  {/* User Info */}
                  <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-lg my-2">
                    <div className="w-10 h-10 bg-primary-600 text-white rounded-full flex items-center justify-center font-semibold">
                      {user.displayName.charAt(0)}
                    </div>
                    <div>
                      <div className="font-semibold text-gray-900">{user.displayName}</div>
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
                      <span className="text-gray-700 font-medium">لوحة التحكم</span>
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
                        <span className="text-gray-700 font-medium">المستخدمين</span>
                      </Link>
                      <Link
                        to="/admin/analytics"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        <BarChart3 className="w-5 h-5 text-gray-600" />
                        <span className="text-gray-700 font-medium">الإحصائيات</span>
                      </Link>
                    </>
                  )}

                  <Link
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <User className="w-5 h-5 text-gray-600" />
                    <span className="text-gray-700 font-medium">الملف الشخصي</span>
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-danger-50 transition-colors text-right"
                  >
                    <LogOut className="w-5 h-5 text-danger-600" />
                    <span className="text-danger-600 font-medium">تسجيل خروج</span>
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 pt-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center text-gray-700 hover:text-primary-600 font-medium px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    تسجيل دخول
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-center bg-primary-600 hover:bg-primary-700 text-white font-semibold px-4 py-3 rounded-xl shadow-md transition-colors"
                  >
                    إنشاء حساب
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
