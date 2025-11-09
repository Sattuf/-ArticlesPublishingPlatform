import { useState, useEffect } from 'react';
import { TrendingUp, Sparkles, ThumbsUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import aiService from '../../services/aiService';

/**
 * ويدجت التوصيات الذكية
 */
const RecommendationsWidget = ({ type = 'personalized', articleId = null, count = 5 }) => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchRecommendations();
  }, [type, articleId]);

  const fetchRecommendations = async () => {
    setLoading(true);
    setError(null);

    try {
      let data;
      switch (type) {
        case 'personalized':
          data = await aiService.getPersonalizedRecommendations(count);
          break;
        case 'similar':
          if (!articleId) {
            setError('معرف المقال مطلوب');
            return;
          }
          data = await aiService.getSimilarArticles(articleId, count);
          break;
        case 'trending':
          data = await aiService.getTrendingArticles(count);
          break;
        default:
          data = [];
      }
      setArticles(data);
    } catch (err) {
      console.error('خطأ في جلب التوصيات:', err);
      setError('فشل تحميل التوصيات');
    } finally {
      setLoading(false);
    }
  };

  const getTitle = () => {
    switch (type) {
      case 'personalized':
        return 'مقترح لك';
      case 'similar':
        return 'مقالات مشابهة';
      case 'trending':
        return 'الأكثر رواجاً';
      default:
        return 'توصيات';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'personalized':
        return <Sparkles className="w-5 h-5" />;
      case 'similar':
        return <ThumbsUp className="w-5 h-5" />;
      case 'trending':
        return <TrendingUp className="w-5 h-5" />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-soft p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 rounded w-1/3"></div>
          {[1, 2, 3].map(i => (
            <div key={i} className="h-20 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white rounded-2xl shadow-soft p-6">
        <p className="text-red-500 text-center">{error}</p>
      </div>
    );
  }

  if (articles.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-2xl shadow-soft p-6">
      {/* Header */}
      <div className="flex items-center gap-2 mb-6">
        <div className="text-primary-600">{getIcon()}</div>
        <h3 className="text-xl font-bold text-gray-800">{getTitle()}</h3>
      </div>

      {/* Articles List */}
      <div className="space-y-4">
        {articles.map((article) => (
          <Link
            key={article.id}
            to={`/articles/${article.slug}`}
            className="block group"
          >
            <div className="p-4 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-primary-200">
              {/* Title */}
              <h4 className="font-semibold text-gray-800 group-hover:text-primary-600 transition-colors mb-2 line-clamp-2">
                {article.title}
              </h4>

              {/* Meta Info */}
              <div className="flex items-center justify-between text-sm text-gray-500">
                <span className="flex items-center gap-1">
                  بواسطة {article.authorName}
                </span>
                <div className="flex items-center gap-3">
                  <span>{article.viewCount} مشاهدة</span>
                  <span>{article.likeCount} إعجاب</span>
                </div>
              </div>

              {/* Summary (optional) */}
              {article.summary && (
                <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                  {article.summary}
                </p>
              )}
            </div>
          </Link>
        ))}
      </div>

      {/* View More Link */}
      {type === 'trending' && (
        <div className="mt-4 text-center">
          <Link
            to="/trending"
            className="text-primary-600 hover:text-primary-700 font-medium text-sm"
          >
            عرض المزيد ←
          </Link>
        </div>
      )}
    </div>
  );
};

export default RecommendationsWidget;
