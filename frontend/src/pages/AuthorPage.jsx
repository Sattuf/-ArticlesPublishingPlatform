import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { User, Mail, Globe, Loader2 } from 'lucide-react'
import ArticleCard from '../../components/Article/ArticleCard'
import Pagination from '../../components/Common/Pagination'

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

  const fetchAuthorData = async (page = 1) => {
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
                displayName: 'كاتب غير معروف',
                bio: 'لا توجد مقالات منشورة لهذا الكاتب.',
                profilePictureUrl: null
            });
        }
      }

      setArticles(fetchedArticles)
      setPagination({ page, pageSize, totalPages, totalCount })

    } catch (err) {
      console.error(err)
      setError('فشل في جلب بيانات الكاتب أو المقالات.')
      toast.error('فشل في جلب بيانات الكاتب.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAuthorData()
  }, [authorId])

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
    return <div className="text-center py-12 text-gray-600">لم يتم العثور على الكاتب.</div>
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Author Header */}
      <div className="bg-white shadow-lg rounded-xl p-8 mb-10 border-t-4 border-primary-500">
        <div className="flex flex-col md:flex-row items-center md:items-start space-y-6 md:space-y-0 md:space-x-8 md:space-x-reverse">
          <img
            className="w-32 h-32 rounded-full object-cover border-4 border-gray-200"
            src={author.profilePictureUrl || 'https://via.placeholder.com/150?text=No+Image'}
            alt={author.displayName}
          />
          <div className="text-center md:text-right">
            <h1 className="text-4xl font-extrabold text-gray-900 mb-2">{author.displayName}</h1>
            <p className="text-xl text-primary-600 font-semibold mb-4">
              {author.promotedToAuthorAt ? 'كاتب' : 'عضو'}
            </p>
            <p className="text-gray-600 max-w-xl mx-auto md:mx-0 mb-4">{author.bio || 'لم يقم الكاتب بإضافة نبذة شخصية بعد.'}</p>
            <div className="flex justify-center md:justify-start space-x-4 space-x-reverse text-gray-500">
              {author.email && (
                <span className="flex items-center">
                  <Mail className="w-5 h-5 ml-1" />
                  {author.email}
                </span>
              )}
              {/* Add more info like website if available */}
            </div>
          </div>
        </div>
      </div>

      {/* Articles List */}
      <h2 className="text-3xl font-bold text-gray-800 mb-6 border-b pb-2">
        مقالات الكاتب ({pagination.totalCount})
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
          <p className="text-lg">لم ينشر هذا الكاتب أي مقالات بعد.</p>
        </div>
      )}
    </div>
  )
}

export default AuthorPage
