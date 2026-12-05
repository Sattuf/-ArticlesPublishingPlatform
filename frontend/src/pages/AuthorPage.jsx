import { useCallback, useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import api from '../services/api.js'
import toast from 'react-hot-toast'
import { Loader2, FileText } from 'lucide-react'
import ArticleCard from '../components/Article/ArticleCard.jsx'
import Pagination from '../components/Common/Pagination.jsx'
import { useTranslation } from 'react-i18next'

// Yazar sayfası: yazarın bilgileri ve yayınlanmış makaleleri

function AuthorPage() {
  const { t } = useTranslation()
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
      // 1. Yazar bilgisi: ayrı bir yazar uç noktası olmadığından
      //    makale yanıtındaki yazar bilgisi kullanılır.

      // 2. Yazarın makalelerini getir
      const articlesResponse = await api.get(`/articles/author/${authorId}`, {
        params: { page, pageSize: pagination.pageSize },
      })

      const { articles: fetchedArticles, totalCount, totalPages, pageSize } = articlesResponse.data

      if (fetchedArticles.length > 0) {
        // Yazar bilgisini ilk makaleden al
        setAuthor(fetchedArticles[0].author)
      } else {
        // Makale yoksa kullanıcı bilgisini doğrudan /users/{id} uç noktasından getir
        try {
          const userResponse = await api.get(`/users/${authorId}`);
          setAuthor(userResponse.data);
        } catch (e) {
          // Bu da başarısız olursa varsayılan bir yazar bilgisi kullan
          setAuthor({
            id: authorId,
            displayName: t('authorPage.unknown'),
            bio: t('authorPage.noPublished'),
            profilePictureUrl: null
          });
        }
      }

      setArticles(fetchedArticles)
      setPagination({ page, pageSize, totalPages, totalCount })

    } catch (err) {
      console.error(err)
      setError(t('authorPage.fetchFailed'))
      toast.error(t('authorPage.fetchFailedShort'))
    } finally {
      setLoading(false)
    }
  }, [authorId, pagination.pageSize, t])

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
    return <div className="text-center py-12 text-gray-600">{t('authorPage.notFound')}</div>
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Yazar başlığı */}
      <div className="bg-white shadow-lg rounded-xl p-8 mb-10 border-t-4 border-primary-500">
        <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:gap-8">
          {author.profilePictureUrl ? (
            <img
              className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
              src={author.profilePictureUrl}
              alt={author.displayName}
            />
          ) : (
            <div className="w-32 h-32 rounded-full border-4 border-gray-200 bg-primary-100 text-primary-700 flex items-center justify-center text-4xl font-bold">
              {author.displayName?.charAt(0) || '?'}
            </div>
          )}
          <div className="text-center md:text-start">
            <h1 className="text-4xl font-extrabold text-gray-900 mb-2">{author.displayName}</h1>
            <p className="text-xl text-primary-600 font-semibold mb-4">
              {author.promotedToAuthorAt ? t('roles.Author') : t('authorPage.member')}
            </p>
            <p className="text-gray-600 max-w-xl mx-auto md:mx-0 mb-4">{author.bio || t('authorPage.noBio')}</p>
          </div>
        </div>
      </div>

      {/* Makale listesi */}
      <h2 className="text-3xl font-bold text-gray-800 mb-6 border-b pb-2">
        {t('authorPage.articles', { count: pagination.totalCount })}
      </h2>

      {articles.length > 0 ? (
        <div className="space-y-8">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} />
          ))}
          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      ) : (
        <div className="text-center py-12 text-gray-500 bg-white rounded-lg shadow-md">
          <FileText className="w-12 h-12 mx-auto mb-4" />
          <p className="text-lg">{t('authorPage.noArticles')}</p>
        </div>
      )}
    </div>
  )
}

export default AuthorPage
