import { useState, useEffect, useRef } from 'react';
import { Search, Loader, X } from 'lucide-react';
import aiService from '../../services/aiService';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';

/**
 * Otomatik önerili akıllı arama çubuğu
 */
const SmartSearchBar = ({ onSearch, placeholder }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  // Yazarken önerileri getir
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (query.length < 2) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        // Öneriler için arama sonuçlarını getir
        const searchResults = await aiService.semanticSearch(query, 1, 5);
        // Sonuçları öneri listesine uygun biçime dönüştür
        const articleSuggestions = searchResults.results.map(article => ({
          title: article.title,
          slug: article.slug,
          id: article.id
        }));
        setSuggestions(articleSuggestions);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Suggestion fetch error:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(debounceTimer);
  }, [query]);

  // Dışarı tıklanınca önerileri kapat
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = async (searchQuery = query) => {
    if (!searchQuery.trim()) return;

    setShowSuggestions(false);

    if (onSearch) {
      onSearch(searchQuery);
    } else {
      // Arama sonuçları sayfasına git
      navigate(`/search?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) {
      if (e.key === 'Enter') {
        handleSearch();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0) {
          // Doğrudan makaleye git
          navigate(`/article/${suggestions[selectedIndex].slug}`);
          setShowSuggestions(false);
        } else {
          handleSearch();
        }
        break;
      case 'Escape':
        setShowSuggestions(false);
        setSelectedIndex(-1);
        break;
      default:
        break;
    }
  };

  const handleSuggestionClick = (suggestion) => {
    // Öneriye tıklanınca doğrudan makaleye git
    navigate(`/article/${suggestion.slug}`);
    setShowSuggestions(false);
    setQuery('');
  };

  const clearSearch = () => {
    setQuery('');
    setSuggestions([]);
    setShowSuggestions(false);
    setSelectedIndex(-1);
  };

  return (
    <div ref={searchRef} className="relative w-full max-w-2xl">
      {/* Arama alanı */}
      <div className="relative">
        <div className="absolute inset-y-0 start-0 flex items-center ps-4 pointer-events-none">
          {isLoading ? (
            <Loader className="w-5 h-5 text-gray-400 animate-spin" />
          ) : (
            <Search className="w-5 h-5 text-gray-400" />
          )}
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          placeholder={placeholder || t('search.placeholder')}
          className="w-full ps-12 pe-12 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-start"
        />

        {query && (
          <button
            onClick={clearSearch}
            className="absolute inset-y-0 end-0 flex items-center pe-4 text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Öneri listesi */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg max-h-80 overflow-y-auto">
          <div className="py-2">
            {suggestions.map((suggestion, index) => (
              <button
                key={suggestion.id}
                onClick={() => handleSuggestionClick(suggestion)}
                className={`w-full px-4 py-3 text-start hover:bg-primary-50 transition-colors border-b border-gray-100 last:border-b-0 ${
                  index === selectedIndex ? 'bg-primary-50 border-primary-200' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <Search className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <span className="text-gray-800 font-medium flex-1 text-start line-clamp-2">
                    {suggestion.title}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Tüm sonuçları göster düğmesi */}
          <div className="border-t border-gray-200">
            <button
              onClick={() => handleSearch()}
              className="w-full px-4 py-3 text-center text-primary-600 hover:bg-primary-50 transition-colors font-medium text-sm"
            >
              {t('search.showAll', { query })}
            </button>
          </div>
        </div>
      )}

      {/* Sonuç yok mesajı */}
      {showSuggestions && query.length >= 2 && suggestions.length === 0 && !isLoading && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl shadow-lg p-4">
          <p className="text-gray-500 text-center">{t('search.noSuggestions')}</p>
        </div>
      )}
    </div>
  );
};

export default SmartSearchBar;
