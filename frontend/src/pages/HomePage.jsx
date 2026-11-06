import { useEffect, useMemo, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchArticles } from '../store/slices/articlesSlice'
import { ArticleStatus } from '../constants/articleStatus'
import ArticleWall from '../components/Reader/ArticleWall'
import Stage from '../components/Reader/Stage'
import api from '../services/api'

const PAGE_STEP = 12
const STAGE_ONLY_LIMIT = 6
const UPGRADE_MAIL = `mailto:sattufmuhammedhayr@gmail.com?subject=${encodeURIComponent('Yazarlık başvurusu')}`

function uniqueCategories(articles) {
  const byId = new Map()
  articles.forEach((article) => {
    if (article.category) byId.set(article.category.id, article.category)
  })
  return [...byId.values()]
}

function HomePage() {
  const dispatch = useDispatch()
  const { articles, loading } = useSelector((state) => state.articles)
  const { user } = useSelector((state) => state.auth)
  const [stats, setStats] = useState(null)
  const [categoryId, setCategoryId] = useState(null)
  const [visible, setVisible] = useState(PAGE_STEP + 1)

  useEffect(() => {
    dispatch(fetchArticles({ status: ArticleStatus.Published, pageSize: 100 }))
    api.get('/stats/platform')
      .then((response) => setStats(response.data))
      .catch((error) => console.error('Error fetching platform stats:', error))
  }, [dispatch])

  const categories = useMemo(() => uniqueCategories(articles), [articles])
  const filtered = categoryId ? articles.filter((article) => article.category?.id === categoryId) : articles
  const shown = filtered.slice(0, visible)

  if (loading && articles.length === 0) {
    return <div className="stage min-h-[50vh] animate-pulse" style={{ '--stage-bg': 'var(--cobalt)' }} aria-label="Makaleler yükleniyor" />
  }

  return (
    <>
      <Stage articles={articles} />

      {articles.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-10 md:py-14 grid gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-display text-4xl leading-tight">Tüm makaleler</h2>
            {categories.length > 0 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label="Kategoriye göre filtrele">
                {[{ id: null, name: 'Tümü' }, ...categories].map((category) => (
                  <button
                    key={category.id ?? 'all'}
                    type="button"
                    aria-pressed={categoryId === category.id}
                    onClick={() => {
                      setCategoryId(category.id)
                      setVisible(PAGE_STEP + 1)
                    }}
                    className={`rounded-full border px-3 py-1 text-sm font-medium ${
                      categoryId === category.id ? 'border-ink bg-ink text-paper' : 'border-line text-ink-soft hover:text-ink'
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <ArticleWall articles={shown} />

          {shown.length < filtered.length && (
            <button
              type="button"
              onClick={() => setVisible(visible + PAGE_STEP)}
              className="justify-self-center rounded-lg border border-line px-6 py-2 font-semibold hover:bg-surface"
            >
              Daha fazla makale göster
            </button>
          )}
        </section>
      )}

      {stats && articles.length > STAGE_ONLY_LIMIT && (
        <section className="border-y border-line bg-surface">
          <dl className="max-w-7xl mx-auto px-4 py-6 grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              ['Yayımlanan makale', stats.totalArticles],
              ['Yazar', stats.totalAuthors],
              ['Okur', stats.totalReaders],
              ['Yorum', stats.totalComments],
            ].map(([label, value]) => (
              <div key={label}>
                <dd className="font-display text-3xl leading-none">{value.toLocaleString('tr-TR')}</dd>
                <dt className="text-sm text-ink-soft">{label}</dt>
              </div>
            ))}
          </dl>
        </section>
      )}

      {(!user || user.role === 'Reader') && (
        <section className="bg-night text-white">
          <div className="max-w-7xl mx-auto px-4 py-10 flex flex-wrap items-center justify-between gap-5">
            <div className="grid gap-1">
              <h2 className="font-display text-3xl leading-tight">Söyleyecek bir şeyiniz mi var?</h2>
              <p className="text-white/80">Yazar olmak için başvurun, en kısa sürede değerlendirelim.</p>
            </div>
            {user ? (
              <a href={UPGRADE_MAIL} className="rounded-lg bg-sun px-5 py-2.5 font-semibold text-night">Yazarlık başvurusu yap</a>
            ) : (
              <Link to="/login" className="rounded-lg bg-sun px-5 py-2.5 font-semibold text-night">Başlamak için giriş yapın</Link>
            )}
          </div>
        </section>
      )}
    </>
  )
}

export default HomePage
