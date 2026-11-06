import { useCallback, useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import api from '../services/api.js'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import ArticleWall from '../components/Reader/ArticleWall.jsx'
import Pagination from '../components/Common/Pagination.jsx'

function AuthorPage() {
  const { authorId } = useParams()
  const [author, setAuthor] = useState(null)
  const [articles, setArticles] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    totalPages: 1,
    totalCount: 0,
  })

  const fetchAuthorData = useCallback(async (page = 1) => {
    setLoading(true)
    setError(null)
    try {
      // 1. Fetch Author Info (assuming a separate endpoint exists or using a placeholder)
      // Since there is no dedicated Author endpoint, we'll use the User endpoint if available.
      // For now, we'll rely on the author info embedded in the articles response.

      // 2. Fetch Articles by Author
      const articlesResponse = await api.get(`/articles/author/${authorId}`, {
        params: { page, pageSize: pagination.pageSize },
      })

      const { articles: fetchedArticles, totalCount, totalPages, pageSize } = articlesResponse.data

      if (fetchedArticles.length > 0) {
        // Extract author info from the first article
        setAuthor(fetchedArticles[0].author)
      } else {
        // If no articles, try to fetch user info directly (assuming a /users/{id} endpoint)
        try {
          const userResponse = await api.get(`/users/${authorId}`);
          setAuthor(userResponse.data);
        } catch (e) {
          // If user endpoint fails, set a default author structure
          setAuthor({
            id: authorId,
            displayName: 'Bilinmeyen yazar',
            bio: 'Bu yazarın yayımlanmış makalesi yok.',
            profilePictureUrl: null
          });
        }
      }

      setArticles(fetchedArticles)
      setPagination({ page, pageSize, totalPages, totalCount })

    } catch (err) {
      console.error(err)
      setError('Yazar veya makale bilgileri alınamadı.')
      toast.error('Yazar bilgileri alınamadı.')
    } finally {
      setLoading(false)
    }
  }, [authorId, pagination.pageSize])

  useEffect(() => {
    fetchAuthorData()
  }, [fetchAuthorData])

  const handlePageChange = (newPage) => {
    fetchAuthorData(newPage)
  }

  if (loading && !author) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
      </div>
    )
  }

  if (error) {
    return <div className="text-center py-12 text-red-600">{error}</div>
  }

  if (!author) {
    return <div className="text-center py-12 text-ink-soft">Yazar bulunamadı.</div>
  }

  return (
    <>
      <header className="bg-night text-white">
        <div className="max-w-7xl mx-auto px-4 py-10 md:py-14 flex flex-wrap items-center gap-6">
          {author.profilePictureUrl ? (
            <img className="w-28 h-28 rounded-full object-cover" src={author.profilePictureUrl} alt="" />
          ) : (
            <div className="w-28 h-28 rounded-full bg-sun text-night flex items-center justify-center font-display text-5xl">
              {author.displayName?.charAt(0) || 'Y'}
            </div>
          )}
          <div className="grid gap-2 min-w-0 flex-1">
            <h1 className="font-display text-4xl md:text-5xl leading-tight">{author.displayName}</h1>
            <p className="max-w-[38em] text-white/80">{author.bio || 'Henüz biyografi eklememiş.'}</p>
          </div>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-4 py-10 grid gap-6">
        <h2 className="font-display text-3xl">Yazarın makaleleri ({pagination.totalCount.toLocaleString('tr-TR')})</h2>
        {articles.length > 0 ? (
          <>
            <ArticleWall articles={articles} />
            <Pagination
              currentPage={pagination.page}
              totalPages={pagination.totalPages}
              onPageChange={handlePageChange}
            />
          </>
        ) : (
          <p className="py-10 text-center text-ink-soft">Bu yazar henüz makale yayımlamadı.</p>
        )}
      </section>
    </>
  )
}

export default AuthorPage
