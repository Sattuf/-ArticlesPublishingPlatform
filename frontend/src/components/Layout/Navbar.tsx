// Üst gezinme çubuğu: logo, dört ana bölüm (Keşfet, Makaleler, Kitaplar, Stüdyo), arama, dil ve hesap.
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ChevronDown, LogOut, Menu, Search, User, X } from 'lucide-react'
import { logout } from '../../store/slices/authSlice'
import { useAppDispatch, useCurrentUser } from '../../store/hooks'
import { LANGUAGES } from '../../i18n'
import { Wordmark, QuillMark } from '../Brand/Quill'
import { sectionsFor, studioGroupsFor } from './navigation'

function LanguageToggle({ className = '' }: { className?: string }) {
  const { i18n } = useTranslation()
  const next = i18n.language === 'ar' ? 'tr' : 'ar'
  return (
    <button
      type="button"
      onClick={() => i18n.changeLanguage(next)}
      lang={next}
      className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-ink/5 ${className}`}
    >
      {LANGUAGES[next as keyof typeof LANGUAGES].label}
    </button>
  )
}

export default function Navbar({ tone = 'paper' }: { tone?: 'paper' | 'peach' }) {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const accountRef = useRef<HTMLDivElement>(null)
  const sections = sectionsFor(user)

  // Sayfa değişince açık menüleri kapat
  useEffect(() => {
    setMenuOpen(false)
    setAccountOpen(false)
  }, [pathname])

  // Hesap menüsü: dışarı tıklanınca veya Esc ile kapanır
  useEffect(() => {
    if (!accountOpen) return
    const onClick = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setAccountOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [accountOpen])

  // Mobil menü açıkken sayfa kaymasın
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [menuOpen])

  const handleLogout = () => {
    dispatch(logout())
    navigate('/')
  }

  const bar = tone === 'peach' ? 'bg-peach' : 'bg-paper/90 backdrop-blur border-b border-ink/10'

  return (
    <header className={`sticky top-0 z-50 ${bar}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-3 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-cream">
        {t('nav.skipToContent')}
      </a>
      <nav aria-label={t('nav.mainMenu')} className="mx-auto flex h-16 max-w-[90rem] items-center gap-6 px-5 md:h-[4.5rem] md:px-10">
        <Link to="/" className="shrink-0" aria-label={t('nav.brand')}>
          <Wordmark markColor={tone === 'peach' ? '#14213C' : undefined} />
        </Link>

        {/* Dört ana bölüm */}
        <ul className="ms-6 hidden items-center gap-1 lg:flex">
          {sections.map((s) => {
            const active = s.match(pathname)
            return (
              <li key={s.key}>
                <Link
                  to={s.to}
                  aria-current={active ? 'page' : undefined}
                  className={`relative block whitespace-nowrap px-3.5 py-2 text-[0.95rem] font-medium transition-colors ${
                    active ? 'text-ink' : 'text-ink/70 hover:text-ink'
                  }`}
                >
                  {t(`nav.${s.key}`)}
                  <span
                    className={`absolute inset-x-3.5 -bottom-0.5 h-[3px] rounded-full bg-ink transition-transform duration-200 ${
                      active ? 'scale-x-100' : 'scale-x-0'
                    }`}
                  />
                </Link>
              </li>
            )
          })}
        </ul>

        <div className="ms-auto flex items-center gap-1.5">
          <Link to="/search" aria-label={t('nav.search')} className="rounded-md p-2 text-ink transition-colors hover:bg-ink/5">
            <Search className="h-5 w-5" />
          </Link>
          <LanguageToggle className="hidden text-ink sm:block" />

          {user ? (
            <div className="relative hidden lg:block" ref={accountRef}>
              <button
                type="button"
                onClick={() => setAccountOpen((v) => !v)}
                aria-expanded={accountOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full py-1 pe-2 ps-1 transition-colors hover:bg-ink/5"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-semibold text-cream">
                  {user.displayName?.charAt(0)?.toUpperCase() || '?'}
                </span>
                <span className="max-w-[9rem] truncate text-sm font-medium text-ink">{user.displayName}</span>
                <ChevronDown className={`h-4 w-4 text-ink/60 transition-transform ${accountOpen ? 'rotate-180' : ''}`} />
              </button>
              {accountOpen && (
                <div role="menu" className="absolute end-0 mt-2 w-60 overflow-hidden rounded-lg border border-ink/10 bg-white py-1.5 shadow-medium">
                  <div className="border-b border-ink/10 px-4 pb-2.5 pt-1.5">
                    <p className="truncate text-sm font-semibold text-ink">{user.displayName}</p>
                    <p className="truncate text-xs text-gray-600">{user.email}</p>
                  </div>
                  <Link role="menuitem" to="/profile" className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-ink hover:bg-cream/60">
                    <User className="h-4 w-4" /> {t('nav.profile')}
                  </Link>
                  <button
                    role="menuitem"
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 px-4 py-2.5 text-start text-sm text-rust hover:bg-cream/60"
                  >
                    <LogOut className="h-4 w-4" /> {t('nav.logout')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden whitespace-nowrap rounded-md bg-ink px-4 py-2 text-sm font-semibold text-cream transition-colors hover:bg-night lg:block"
            >
              {t('nav.login')}
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t('nav.openMenu')}
            aria-expanded={menuOpen}
            className="rounded-md p-2 text-ink hover:bg-ink/5 lg:hidden"
          >
            <Menu className="h-6 w-6" />
          </button>
        </div>
      </nav>

      {/* Mobil menü: tüm ekranı kaplayan gece mavisi panel.
          Başlıktaki bulanıklık efekti sabit konumu kısıtladığı için body'ye taşınır. */}
      {menuOpen && createPortal(
        <div role="dialog" aria-modal="true" aria-label={t('nav.mainMenu')} className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-ink text-cream lg:hidden">
          <div className="flex h-16 items-center justify-between px-5">
            <Wordmark tone="light" />
            <button type="button" onClick={() => setMenuOpen(false)} aria-label={t('nav.closeMenu')} className="rounded-md p-2 hover:bg-white/10">
              <X className="h-6 w-6" />
            </button>
          </div>
          <QuillMark className="pointer-events-none absolute -bottom-10 end-[-3rem] h-[22rem] w-[17rem] opacity-[0.12]" />
          <ul className="relative mt-6 space-y-1 px-5">
            {sections.map((s) => (
              <li key={s.key}>
                <Link
                  to={s.to}
                  className={`block py-3 font-display text-3xl font-semibold ${s.match(pathname) ? 'text-peach' : 'text-cream'}`}
                >
                  {t(`nav.${s.key}`)}
                </Link>
              </li>
            ))}
          </ul>
          {user && studioGroupsFor(user).length > 0 && (
            <div className="relative mt-6 border-t border-white/10 px-5 pt-5">
              <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-sand">{t('nav.studio')}</p>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-1">
                {studioGroupsFor(user)
                  .flatMap((g) => g.links)
                  .map((l) => (
                    <li key={l.to}>
                      <NavLink to={l.to} end={l.end} className={({ isActive }) => `block py-1.5 text-sm ${isActive ? 'text-peach' : 'text-cream/85'}`}>
                        {t(l.labelKey)}
                      </NavLink>
                    </li>
                  ))}
              </ul>
            </div>
          )}
          <div className="relative mt-auto flex items-center justify-between gap-3 border-t border-white/10 px-5 py-5">
            <LanguageToggle className="text-cream hover:bg-white/10" />
            {user ? (
              <div className="flex items-center gap-2">
                <Link to="/profile" className="rounded-md px-3 py-2 text-sm hover:bg-white/10">
                  {t('nav.profile')}
                </Link>
                <button type="button" onClick={handleLogout} className="rounded-md bg-peach px-4 py-2 text-sm font-semibold text-ink">
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <Link to="/login" className="rounded-md bg-peach px-5 py-2.5 text-sm font-semibold text-ink">
                {t('nav.login')}
              </Link>
            )}
          </div>
        </div>,
        document.body
      )}
    </header>
  )
}
