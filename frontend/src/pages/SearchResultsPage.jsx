import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Clock, Eye, ThumbsUp, User } from 'lucide-react';
import aiService from '../services/aiService';

/**
 * صفحة نتائج البحث الذكي
 */
const SearchResultsPage = () => {
  const [searchParams] = useSearchParams();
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
      console.error('Arama hatası:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    setCurrentPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div>
      <div className="container mx-auto px-4 max-w-6xl">

        {/* Results Header */}
        {results && (
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <h1 className="font-display text-3xl text-ink">
                Arama sonuçları: <span className="text-primary-600">&quot;{query}&quot;</span>
              </h1>
              <div className="text-sm text-ink-soft">
                {results.totalCount.toLocaleString('tr-TR')} sonuç
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-surface rounded border border-line p-6 animate-pulse">
                <div className="h-6 bg-line rounded w-3/4 mb-4"></div>
                <div className="h-4 bg-line rounded w-full mb-2"></div>
                <div className="h-4 bg-line rounded w-5/6"></div>
              </div>
            ))}
          </div>
        )}

        {/* Results */}
        {!loading && results && results.results.length > 0 && (
          <div className="space-y-4">
            {results.results.map((article) => (
              <Link
                key={article.id}
                to={`/article/${article.slug}`}
                className="block bg-surface rounded border border-line hover:border-cobalt transition-all duration-300 p-6 group"
              >
                {/* Title */}
                <h2 className="font-display text-2xl text-ink group-hover:text-primary-600 transition-colors mb-3">
                  {article.title}
                </h2>

                {/* Relevance Score */}
                {article.relevanceScore > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 bg-line rounded-full h-2">
                        <div
                          className="bg-primary-600 h-2 rounded-full transition-all"
                          style={{ width: `${article.relevanceScore * 100}%` }}
                        ></div>
                      </div>
                      <span className="text-xs text-ink-soft">
                        {(article.relevanceScore * 100).toFixed(0)}% eşleşme
                      </span>
                    </div>
                  </div>
                )}

                {/* Highlighted Snippets */}
                {article.highlightedSnippets && article.highlightedSnippets.length > 0 && (
                  <div className="mb-4">
                    {article.highlightedSnippets.map((snippet, index) => (
                      <p key={index} className="text-ink-soft text-sm leading-relaxed mb-2">
                        {snippet}
                      </p>
                    ))}
                  </div>
                )}

                {/* Summary */}
                {article.summary && (
                  <p className="text-ink-soft mb-4 line-clamp-2">
                    {article.summary}
                  </p>
                )}

                {/* Meta Info */}
                <div className="flex items-center gap-6 text-sm text-ink-soft">
                  <div className="flex items-center gap-1">
                    <User className="w-4 h-4" />
                    <span>{article.authorName}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    <span>{new Date(article.publishedAt).toLocaleDateString('tr-TR')}</span>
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

                {/* Tags */}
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

        {/* No Results */}
        {!loading && results && results.results.length === 0 && (
          <div className="bg-surface rounded border border-line p-12 text-center">
            <Search className="w-16 h-16 text-line mx-auto mb-4" />
            <h3 className="text-xl font-bold text-ink mb-2">Sonuç bulunamadı</h3>
            <p className="text-ink-soft">
              Aramanızla eşleşen makale bulunamadı. Farklı anahtar kelimeler deneyin.
            </p>
          </div>
        )}

        {/* Pagination */}
        {!loading && results && results.totalPages > 1 && (
          <div className="mt-8 flex justify-center gap-2">
            <button
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
              className="px-4 py-2 bg-surface rounded-lg shadow-soft hover:shadow-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Önceki
            </button>

            {[...Array(results.totalPages)].map((_, index) => {
              const page = index + 1;
              // Show only nearby pages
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
                        : 'bg-surface text-ink'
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
              className="px-4 py-2 bg-surface rounded-lg shadow-soft hover:shadow-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Sonraki
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchResultsPage;
