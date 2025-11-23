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
  },

  // ============ التلخيص التلقائي ============
  
  /**
   * توليد ملخص تلقائي
   */
  generateAutoSummary: async (content, maxSentences = 3, provider) => {
    const response = await api.post('/summarization/generate', 
      { content },
      { params: { maxSentences, ...(provider ? { provider } : {}) } }
    );
    return response.data;
  },

  /**
   * استخراج النقاط الرئيسية
   */
  extractKeyPoints: async (content, maxPoints = 5, provider) => {
    const response = await api.post('/summarization/key-points', 
      { content },
      { params: { maxPoints, ...(provider ? { provider } : {}) } }
    );
    return response.data;
  },

  /**
   * توليد ملخص قصير
   */
  generateShortSummary: async (content, maxWords = 50, provider) => {
    const response = await api.post('/summarization/short-summary', 
      { content },
      { params: { maxWords, ...(provider ? { provider } : {}) } }
    );
    return response.data.summary;
  },

  // ============ كشف الانتحال ============
  
  /**
   * فحص الانتحال
   */
  checkPlagiarism: async (content) => {
    const response = await api.post('/plagiarism/check', { content });
    return response.data;
  },

  /**
   * مقارنة مقالين
   */
  comparePlagiarism: async (content1, content2) => {
    const response = await api.post('/plagiarism/compare', {
      content1,
      content2
    });
    return response.data;
  },

  /**
   * الحصول على نسبة التشابه بين مقالين
   */
  getSimilarityScore: async (articleId1, articleId2) => {
    const response = await api.get(`/plagiarism/similarity/${articleId1}/${articleId2}`);
    return response.data;
  },

  // ============ مراقبة المحتوى ============
  
  /**
   * مراقبة مقال
   */
  moderateArticle: async (content) => {
    const response = await api.post('/moderation/article', { content });
    return response.data;
  },

  /**
   * مراقبة تعليق
   */
  moderateComment: async (comment) => {
    const response = await api.post('/moderation/comment', { comment });
    return response.data;
  },

  // ============ التحليلات ============
  
  /**
   * تحليل سلوك المستخدم
   */
  getUserBehavior: async () => {
    const response = await api.get('/analytics/user-behavior');
    return response.data;
  },

  /**
   * التنبؤ بالاتجاهات
   */
  predictTrends: async (days = 7) => {
    const response = await api.get('/analytics/trends', {
      params: { days }
    });
    return response.data;
  },

  /**
   * أداء المحتوى
   */
  getContentPerformance: async (articleId) => {
    const response = await api.get(`/analytics/content-performance/${articleId}`);
    return response.data;
  }
};

export default aiService;
