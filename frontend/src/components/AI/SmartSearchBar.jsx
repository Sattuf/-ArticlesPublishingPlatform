import { useState, useEffect, useRef } from 'react';
import { Search, Loader, X } from 'lucide-react';
import aiService from '../../services/aiService';
import { useNavigate } from 'react-router-dom';

/**
 * شريط بحث ذكي مع اقتراحات تلقائية
 */
const SmartSearchBar = ({ onSearch, placeholder = "Makalelerde ara..." }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const searchRef = useRef(null);
  const navigate = useNavigate();

  // جلب الاقتراحات عند الكتابة
  useEffect(() => {
    const fetchSuggestions = async () => {
      if (query.length < 2) {
        setSuggestions([]);
        return;
      }

      setIsLoading(true);
      try {
        // جلب نتائج البحث الكاملة للاقتراحات
        const searchResults = await aiService.semanticSearch(query, 1, 5);
        // تحويل النتائج إلى صيغة مناسبة للاقتراحات
        const articleSuggestions = searchResults.results.map(article => ({
          title: article.title,
          slug: article.slug,
          id: article.id
        }));
        setSuggestions(articleSuggestions);
        setShowSuggestions(true);
      } catch (error) {
        console.error('Öneriler alınamadı:', error);
        setSuggestions([]);
      } finally {
        setIsLoading(false);
      }
    };

    const debounceTimer = setTimeout(fetchSuggestions, 300);
    return () => clearTimeout(debounceTimer);
  }, [query]);

  // إغلاق الاقتراحات عند النقر خارجها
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
      // الانتقال لصفحة نتائج البحث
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
          // الانتقال مباشرة للمقال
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
    // الانتقال مباشرة للمقال عند الضغط على الاقتراح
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
    <div ref={searchRef} className="relative w-full max-w-xl">
      {/* حقل البحث */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none">
          {isLoading ? (
            <Loader className="w-5 h-5 text-ink-soft animate-spin" />
          ) : (
            <Search className="w-5 h-5 text-ink-soft" />
          )}
        </div>

        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
          placeholder={placeholder}
          className="w-full pl-11 pr-11 py-2 bg-paper text-ink border border-line rounded-full focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-all text-left"
        />

        {query && (
          <button
            onClick={clearSearch}
            className="absolute inset-y-0 right-0 flex items-center pr-4 text-ink-soft hover:text-ink-soft"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* قائمة الاقتراحات */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-surface border border-line rounded-xl shadow-lg max-h-80 overflow-y-auto">
          <div className="py-2">
            {suggestions.map((suggestion, index) => (
              <button
                key={suggestion.id}
                onClick={() => handleSuggestionClick(suggestion)}
                className={`w-full px-4 py-3 text-left hover:bg-paper transition-colors border-b border-line last:border-b-0 ${
                  index === selectedIndex ? 'bg-paper border-primary-200' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <Search className="w-4 h-4 text-ink-soft flex-shrink-0" />
                  <span className="text-ink font-medium flex-1 text-left line-clamp-2">
                    {suggestion.title}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* زر عرض جميع النتائج */}
          <div className="border-t border-line">
            <button
              onClick={() => handleSearch()}
              className="w-full px-4 py-3 text-center text-primary-600 hover:bg-paper transition-colors font-medium text-sm"
            >
              Tüm sonuçları göster ({query})
            </button>
          </div>
        </div>
      )}

      {/* رسالة عدم وجود نتائج */}
      {showSuggestions && query.length >= 2 && suggestions.length === 0 && !isLoading && (
        <div className="absolute z-50 w-full mt-2 bg-surface border border-line rounded-xl shadow-lg p-4">
          <p className="text-ink-soft text-center">Öneri yok</p>
        </div>
      )}
    </div>
  );
};

export default SmartSearchBar;
