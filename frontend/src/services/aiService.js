import api from './api';

/**
 * خدمات الذكاء الاصطناعي
 */
const aiService = {
  // ============ خدمات البحث ============
  
  /**
   * بحث دلالي ذكي
   */
  semanticSearch: async (query, page = 1, pageSize = 10) => {
    const response = await api.get('/ai/search', {
      params: { query, page, pageSize }
    });
    return response.data;
  },

  /**
   * اقتراحات بحث ذكية
   */
  getSearchSuggestions: async (query) => {
    const response = await api.get('/ai/search/suggestions', {
      params: { query }
    });
    return response.data;
  },

  /**
   * بحث متقدم
   */
  advancedSearch: async (searchParams) => {
    const response = await api.post('/ai/search/advanced', searchParams);
    return response.data;
  },

  /**
   * استخراج الكلمات المفتاحية
   */
  extractKeywords: async (content) => {
    const response = await api.post('/ai/extract-keywords', { content });
    return response.data;
  },

  // ============ مساعد الكتابة ============
  
  /**
   * تحسين النص
   */
  improveText: async (content) => {
    const response = await api.post('/ai/writing/improve', { content });
    return response.data.improvedText;
  },

  /**
   * توليد عناوين مقترحة
   */
  generateTitles: async (content, count = 5) => {
    const response = await api.post('/ai/writing/generate-titles', 
      { content }, 
      { params: { count } }
    );
    return response.data;
  },

  /**
   * اقتراح tags
   */
  suggestTags: async (content, count = 10) => {
    const response = await api.post('/ai/writing/suggest-tags', 
      { content }, 
      { params: { count } }
    );
    return response.data;
  },

  /**
   * تحليل قابلية القراءة
   */
  analyzeReadability: async (content) => {
    const response = await api.post('/ai/writing/analyze-readability', { content });
    return response.data;
  },

  /**
   * توليد ملخص
   */
  generateSummary: async (content, maxLength = 200) => {
    const response = await api.post('/ai/writing/generate-summary', 
      { content }, 
      { params: { maxLength } }
    );
    return response.data.summary;
  },

  /**
   * فحص القواعد والإملاء
   */
  checkGrammar: async (content) => {
    const response = await api.post('/ai/writing/check-grammar', { content });
    return response.data;
  },

  // ============ التوصيات ============
  
  /**
   * توصيات مخصصة للمستخدم
   */
  getPersonalizedRecommendations: async (count = 10) => {
    const response = await api.get('/ai/recommendations/personalized', {
      params: { count }
    });
    return response.data;
  },

  /**
   * مقالات مشابهة
   */
  getSimilarArticles: async (articleId, count = 5) => {
    const response = await api.get(`/ai/recommendations/similar/${articleId}`, {
      params: { count }
    });
    return response.data;
  },

  /**
   * المقالات الرائجة
   */
  getTrendingArticles: async (count = 10) => {
    const response = await api.get('/ai/recommendations/trending', {
      params: { count }
    });
    return response.data;
  },

  /**
   * تحديث تفضيلات المستخدم
   */
  updateUserPreferences: async (articleId, action) => {
    const response = await api.post('/ai/recommendations/update-preferences', {
      articleId,
      action
    });
    return response.data;
  }
};

export default aiService;
