import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Clock, Eye, ThumbsUp, User } from 'lucide-react';
import SmartSearchBar from '../components/AI/SmartSearchBar';
import ArticlesBrowse from '../components/Article/ArticlesBrowse';
import aiService from '../services/aiService';
import { useTranslation } from 'react-i18next';
import { localeOf } from '../i18n';

/**
 * Akıllı arama sonuçları sayfası
 */
const SearchResultsPage = () => {
  const { t, i18n } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  useEffect(() => {
    if (query) {
      performSearch(query, currentPage);
    }
  }, [query, currentPage]);

  const performSearch = async (searchQuery, page = 1) => {
    setLoading(true);
    try {
      const data = await aiService.semanticSearch(searchQuery, page, pageSize);
      setResults(data);
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (newQuery) => {
    setSearchParams({ q: newQuery });
    setCurrentPage(1);
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <div className="mx-auto max-w-6xl">
        {/* Arama çubuğu */}
        <div className="mb-8">
          <SmartSearchBar onSearch={handleSearch} placeholder={t('search.placeholder')} />
        </div>

        {!query && <ArticlesBrowse />}

        {/* Sonuç başlığı */}
        {results && (
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <h1 className="text-2xl font-bold text-gray-800">
                {t('search.resultsFor')} <span className="text-primary-600">&quot;{query}&quot;</span>
              </h1>
              <div className="text-sm text-gray-500">
                {t('search.resultCount', { count: results.totalCount, ms: results.searchTime })}
              </div>
            </div>
          </div>
        )}

        {/* Yükleniyor durumu */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl shadow-soft p-6 animate-pulse">
                <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              </div>
            ))}
          </div>
        )}

        {/* Sonuçlar */}
        {!loading && results && results.results.length > 0 && (
          <div className="space-y-4">
            {results.results.map((article) => (
              <Link
                key={article.id}
                to={`/article/${article.slug}`}
                className="block bg-white rounded-2xl shadow-soft hover:shadow-medium transition-all duration-300 p-6 group"
              >
                {/* Başlık */}
                <h2 className="text-xl font-bold text-gray-800 group-hover:text-primary-600 transition-colors mb-3">
                  {article.title}
                </h2>

                {/* İlgililik puanı */}
                {article.relevanceScore > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-primary-600 h-2 rounded-full transition-all"
                          style={{ width: `${article.relevanceScore * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-gray-500">
                        {t('search.match', { percent: (article.relevanceScore * 100).toFixed(0) })}
                      </span>
                    </div>
                  </div>
                )}

                {/* Vurgulanan parçalar */}
                {article.highlightedSnippets && article.highlightedSnippets.length > 0 && (
                  <div className="mb-4">
                    {article.highlightedSnippets.map((snippet, index) => (
                      <p key={index} className="text-gray-600 text-sm leading-relaxed mb-2">
                        {snippet}
                      </p>
                    ))}
                  </div>
                )}

                {/* Özet */}
                {article.summary && (
                  <p className="text-gray-600 mb-4 line-clamp-2">
                    {article.summary}
                  </p>
                )}

                {/* Yazar, tarih ve sayılar */}
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    <span>{article.authorName}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{new Date(article.publishedAt).toLocaleDateString(localeOf(i18n.language))}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Eye className="w-4 h-4" />
                    <span>{article.viewCount}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <ThumbsUp className="w-4 h-4" />
                    <span>{article.likeCount}</span>
                  </div>
                </div>

                {/* Etiketler */}
                {article.tags && article.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-4">
                    {article.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-xs"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}

        {/* Sonuç yok */}
        {!loading && results && results.results.length === 0 && (
          <div className="bg-white rounded-2xl shadow-soft p-12 text-center">
            <Search className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-700 mb-2">{t('search.noResults')}</h3>
            <p className="text-gray-500">
              {t('search.noResultsHint')}
            </p>
          </div>
        )}

        {/* Sayfalama */}
        {!loading && results && results.totalPages > 1 && (
          <div className="mt-8 flex justify-center gap-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-white rounded-lg shadow-soft hover:shadow-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('common.previous')}
            </button>

            {[...Array(results.totalPages)].map((_, index) => {
              const page = index + 1;
              // Yalnızca yakındaki sayfaları göster
              if (
                page === 1 ||
                page === results.totalPages ||
                (page >= currentPage - 2 && page <= currentPage + 2)
              ) {
                return (
                  <button
                    key={page}
                    onClick={() => handlePageChange(page)}
                    className={`px-4 py-2 rounded-lg shadow-soft hover:shadow-medium transition-all ${
                      currentPage === page
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-700'
                    }`}
                  >
                    {page}
                  </button>
                );
              } else if (page === currentPage - 3 || page === currentPage + 3) {
                return <span key={page} className="px-2 py-2">...</span>;
              }
              return null;
            })}

            <button
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === results.totalPages}
              className="px-4 py-2 bg-white rounded-lg shadow-soft hover:shadow-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('common.next')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchResultsPage;
