// Ortak sayfa düzeni: üst menü, sayfa içeriği ve alt bilgi.
// Stüdyo sayfaları (yazı, yapay zekâ, yönetim) ek olarak bir kenar çubuğu alır.
// Okuma sayfaları ve ana sayfa tam genişlikte çizilir; diğer sayfalar ortalanmış bir kap içindedir.
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from './Navbar'
import Footer from './Footer'
import { isStudioPath, studioGroupsFor } from './navigation'
import { useCurrentUser } from '../../store/hooks'

/** Kendi tam genişlik düzenini çizen sayfalar */
const isFullBleed = (p: string) => p === '/' || p.startsWith('/article/') || /^\/books\/[^/]+\/chapters\//.test(p) || p === '/books'

function StudioSidebar() {
  const { t } = useTranslation()
  const user = useCurrentUser()
  const groups = studioGroupsFor(user)
  return (
    <aside aria-label={t('nav.studioMenu')} className="hidden w-60 shrink-0 lg:block">
      <div className="sticky top-24 space-y-7">
        {groups.map((g) => (
          <div key={g.titleKey}>
            <p className="mb-2 px-3 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-rust">{t(g.titleKey)}</p>
            <ul className="space-y-0.5">
              {g.links.map((l) => (
                <li key={l.to}>
                  <NavLink
                    to={l.to}
                    end={l.end}
                    className={({ isActive }) =>
                      `block rounded-md border-s-[3px] px-3 py-2 text-sm transition-colors ${
                        isActive ? 'border-peach bg-ink text-cream' : 'border-transparent text-ink/80 hover:bg-cream/70 hover:text-ink'
                      }`
                    }
                  >
                    {t(l.labelKey)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  )
}

export default function Layout() {
  const { pathname } = useLocation()
  const studio = isStudioPath(pathname)
  const full = isFullBleed(pathname)

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <Navbar tone={pathname === '/' ? 'peach' : 'paper'} />
      <main id="main" className="flex-1">
        {full ? (
          <Outlet />
        ) : studio ? (
          <div className="mx-auto flex max-w-[90rem] gap-10 px-5 py-8 md:px-10">
            <StudioSidebar />
            <div className="min-w-0 flex-1">
              <Outlet />
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-[90rem] px-5 py-8 md:px-10">
            <Outlet />
          </div>
        )}
      </main>
      <Footer />
    </div>
  )
}
