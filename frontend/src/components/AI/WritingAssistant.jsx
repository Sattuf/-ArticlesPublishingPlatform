import { useState } from 'react';
import { Sparkles, Lightbulb, Tags, FileText, CheckCircle, Loader } from 'lucide-react';
import aiService from '../../services/aiService';
import toast from 'react-hot-toast';

/**
 * مساعد الكتابة الذكي
 */
const WritingAssistant = ({ content, onApplySuggestion }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('titles');
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState({
    titles: [],
    tags: [],
    summary: '',
    readability: null
  });

  const generateTitles = async () => {
    if (!content || content.length < 50) {
      toast.error('يرجى كتابة محتوى كافٍ أولاً (50 حرف على الأقل)');
      return;
    }

    setLoading(true);
    try {
      const titles = await aiService.generateTitles(content, 5);
      setSuggestions(prev => ({ ...prev, titles }));
      toast.success('تم توليد العناوين بنجاح');
    } catch (error) {
      toast.error('فشل توليد العناوين');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const suggestTags = async () => {
    if (!content || content.length < 50) {
      toast.error('يرجى كتابة محتوى كافٍ أولاً');
      return;
    }

    setLoading(true);
    try {
      const tags = await aiService.suggestTags(content, 10);
      setSuggestions(prev => ({ ...prev, tags }));
      toast.success('تم اقتراح التاجات بنجاح');
    } catch (error) {
      toast.error('فشل اقتراح التاجات');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const generateSummary = async () => {
    if (!content || content.length < 100) {
      toast.error('يرجى كتابة محتوى كافٍ أولاً (100 حرف على الأقل)');
      return;
    }

    setLoading(true);
    try {
      const summary = await aiService.generateSummary(content, 200);
      setSuggestions(prev => ({ ...prev, summary }));
      toast.success('تم توليد الملخص بنجاح');
    } catch (error) {
      toast.error('فشل توليد الملخص');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const analyzeReadability = async () => {
    if (!content || content.length < 100) {
      toast.error('يرجى كتابة محتوى كافٍ أولاً');
      return;
    }

    setLoading(true);
    try {
      const readability = await aiService.analyzeReadability(content);
      setSuggestions(prev => ({ ...prev, readability }));
      toast.success('تم تحليل قابلية القراءة');
    } catch (error) {
      toast.error('فشل التحليل');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleApplySuggestion = (type, value) => {
    if (onApplySuggestion) {
      onApplySuggestion(type, value);
      toast.success('تم تطبيق الاقتراح');
    }
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 left-6 bg-gradient-to-r from-purple-600 to-primary-600 text-white p-4 rounded-full shadow-lg hover:shadow-xl transform hover:scale-110 transition-all duration-200 z-50"
        title="مساعد الكتابة الذكي"
      >
        <Sparkles className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 left-6 w-96 bg-white rounded-2xl shadow-2xl z-50 border border-gray-200">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-primary-600 text-white p-4 rounded-t-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5" />
            <h3 className="font-bold">مساعد الكتابة الذكي</h3>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="text-white hover:bg-white/20 rounded-lg p-1 transition-colors"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('titles')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            activeTab === 'titles'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Lightbulb className="w-4 h-4 inline-block ml-1" />
          عناوين
        </button>
        <button
          onClick={() => setActiveTab('tags')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            activeTab === 'tags'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Tags className="w-4 h-4 inline-block ml-1" />
          تاجات
        </button>
        <button
          onClick={() => setActiveTab('summary')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            activeTab === 'summary'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <FileText className="w-4 h-4 inline-block ml-1" />
          ملخص
        </button>
        <button
          onClick={() => setActiveTab('readability')}
          className={`flex-1 py-3 text-sm font-medium transition-colors ${
            activeTab === 'readability'
              ? 'text-primary-600 border-b-2 border-primary-600'
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <CheckCircle className="w-4 h-4 inline-block ml-1" />
          تحليل
        </button>
      </div>

      {/* Content */}
      <div className="p-4 max-h-96 overflow-y-auto">
        {/* Titles Tab */}
        {activeTab === 'titles' && (
          <div>
            <button
              onClick={generateTitles}
              disabled={loading}
              className="w-full bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-4"
            >
              {loading ? (
                <Loader className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                'توليد عناوين مقترحة'
              )}
            </button>

            {suggestions.titles.length > 0 && (
              <div className="space-y-2">
                {suggestions.titles.map((title, index) => (
                  <div
                    key={index}
                    className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer group"
                    onClick={() => handleApplySuggestion('title', title)}
                  >
                    <p className="text-sm text-gray-700">{title}</p>
                    <span className="text-xs text-primary-600 opacity-0 group-hover:opacity-100 transition-opacity">
                      اضغط للتطبيق
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tags Tab */}
        {activeTab === 'tags' && (
          <div>
            <button
              onClick={suggestTags}
              disabled={loading}
              className="w-full bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-4"
            >
              {loading ? (
                <Loader className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                'اقتراح تاجات'
              )}
            </button>

            {suggestions.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {suggestions.tags.map((tag, index) => (
                  <button
                    key={index}
                    onClick={() => handleApplySuggestion('tag', tag)}
                    className="px-3 py-1 bg-primary-100 text-primary-700 rounded-full text-sm hover:bg-primary-200 transition-colors"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Summary Tab */}
        {activeTab === 'summary' && (
          <div>
            <button
              onClick={generateSummary}
              disabled={loading}
              className="w-full bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-4"
            >
              {loading ? (
                <Loader className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                'توليد ملخص'
              )}
            </button>

            {suggestions.summary && (
              <div
                className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer"
                onClick={() => handleApplySuggestion('summary', suggestions.summary)}
              >
                <p className="text-sm text-gray-700 leading-relaxed">{suggestions.summary}</p>
                <span className="text-xs text-primary-600 mt-2 block">
                  اضغط للتطبيق
                </span>
              </div>
            )}
          </div>
        )}

        {/* Readability Tab */}
        {activeTab === 'readability' && (
          <div>
            <button
              onClick={analyzeReadability}
              disabled={loading}
              className="w-full bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-4"
            >
              {loading ? (
                <Loader className="w-5 h-5 animate-spin mx-auto" />
              ) : (
                'تحليل قابلية القراءة'
              )}
            </button>

            {suggestions.readability && (
              <div className="space-y-4">
                {/* Score */}
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary-600">
                    {suggestions.readability.score.toFixed(0)}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    {suggestions.readability.level}
                  </div>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">عدد الكلمات</div>
                    <div className="text-lg font-bold text-gray-700">
                      {suggestions.readability.wordCount}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">عدد الجمل</div>
                    <div className="text-lg font-bold text-gray-700">
                      {suggestions.readability.sentenceCount}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">متوسط طول الجملة</div>
                    <div className="text-lg font-bold text-gray-700">
                      {suggestions.readability.averageSentenceLength.toFixed(1)}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">عدد الفقرات</div>
                    <div className="text-lg font-bold text-gray-700">
                      {suggestions.readability.paragraphCount}
                    </div>
                  </div>
                </div>

                {/* Suggestions */}
                {suggestions.readability.suggestions.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-gray-700">اقتراحات التحسين:</h4>
                    {suggestions.readability.suggestions.map((suggestion, index) => (
                      <div key={index} className="flex items-start gap-2 text-sm text-gray-600">
                        <span className="text-primary-600">•</span>
                        <span>{suggestion}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default WritingAssistant;
