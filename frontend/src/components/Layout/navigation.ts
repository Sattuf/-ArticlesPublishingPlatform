// Gezinme yapısı: uzun menü yerine dört ana bölüm. Rotalar değişmez; her bölüm mevcut sayfaları gruplar.
import type { CurrentUser } from '../../types/models'

export type SectionKey = 'discover' | 'articles' | 'books' | 'studio'

export interface Section {
  key: SectionKey
  to: string
  /** Bu bölüme ait sayılan yol önekleri */
  match: (path: string) => boolean
}

const isStudioPath = (p: string) => p.startsWith('/dashboard') || p.startsWith('/ai-studio') || p.startsWith('/admin')

/** Stüdyo (yazma ve yapay zekâ araçları) yalnızca yazar ve yöneticiye açıktır; okuyucu ve ziyaretçi görmez. */
export const canUseStudio = (user: CurrentUser | null) => user?.role === 'Author' || user?.role === 'Admin'

export const sectionsFor = (user: CurrentUser | null): Section[] => [
  { key: 'discover', to: '/', match: (p) => p === '/' || p.startsWith('/author') },
  { key: 'articles', to: '/search', match: (p) => p.startsWith('/search') || p.startsWith('/article') },
  { key: 'books', to: '/books', match: (p) => p.startsWith('/books') },
  ...(canUseStudio(user) ? [{ key: 'studio' as const, to: '/dashboard', match: isStudioPath }] : []),
]

export interface StudioLink {
  to: string
  labelKey: string
  end?: boolean
}

export interface StudioGroup {
  titleKey: string
  links: StudioLink[]
}

/** Stüdyo kenar çubuğu: yönetim grubu yalnızca yöneticiye görünür. */
export const studioGroupsFor = (user: CurrentUser | null): StudioGroup[] => {
  if (!user || !canUseStudio(user)) return []
  const groups: StudioGroup[] = [
    {
      titleKey: 'nav.groupWriting',
      links: [
        { to: '/dashboard', labelKey: 'nav.overview', end: true },
        { to: '/dashboard/articles', labelKey: 'nav.myArticles' },
        { to: '/dashboard/editor', labelKey: 'nav.newArticle', end: true },
        { to: '/dashboard/series', labelKey: 'nav.series' },
        { to: '/dashboard/books', labelKey: 'nav.myBooks' },
      ],
    },
    {
      titleKey: 'nav.groupAi',
      links: [
        { to: '/ai-studio', labelKey: 'nav.aiStudio' },
        { to: '/dashboard/ai-tools', labelKey: 'nav.aiTools' },
        { to: '/dashboard/ai-analytics', labelKey: 'nav.aiAnalytics' },
      ],
    },
  ]
  if (user.role === 'Admin') {
    groups.push({
      titleKey: 'nav.groupAdmin',
      links: [
        { to: '/admin/users', labelKey: 'nav.users' },
        { to: '/admin/analytics', labelKey: 'nav.analytics' },
      ],
    })
  }
  return groups
}

export { isStudioPath }
