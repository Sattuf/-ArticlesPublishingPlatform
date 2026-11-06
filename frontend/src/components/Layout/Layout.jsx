import { useEffect } from 'react'
import { useSelector } from 'react-redux'
import { Link, Outlet, useLocation } from 'react-router-dom'
import Navbar from './Navbar'

function isFullBleed(pathname) {
  return pathname === '/' || pathname.startsWith('/article/') || pathname.startsWith('/author/')
}

function Layout() {
  const { pathname } = useLocation()
  const calm = useSelector((state) => state.ui.calm)
  const isDesk = /^\/(dashboard|admin)/.test(pathname)

  useEffect(() => {
    document.documentElement.dataset.calm = String(calm)
  }, [calm])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink" data-surface={isDesk ? 'desk' : 'reader'}>
      <Navbar showCalmToggle={!isDesk} />
      <main className={`flex-1 ${isFullBleed(pathname) ? '' : 'container mx-auto px-4 py-8'}`}>
        <Outlet />
      </main>
      <footer className="border-t border-line bg-surface">
        <div className="max-w-7xl mx-auto px-4 py-6 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-soft">
          <span>Makale Platformu</span>
          <Link to="/privacy" className="underline underline-offset-4">Gizlilik Politikası</Link>
        </div>
      </footer>
    </div>
  )
}

export default Layout
