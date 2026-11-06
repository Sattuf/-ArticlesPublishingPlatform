import api from './api';

/**
 * خدمات الذكاء الاصطناعي
 */
const aiService = {
  /**
   * مقالات مشابهة تُعرض في نهاية القراءة
   */
  getSimilarArticles: async (articleId, count = 3) => {
    const response = await api.get(`/ai/recommendations/similar/${articleId}`, {
      params: { count }
    });
    return response.data;
  },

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

  // ============ مساعد الكتابة ============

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
   * توليد ملخص
   */
  generateSummary: async (content, maxLength = 200) => {
    const response = await api.post('/ai/writing/generate-summary', 
      { content }, 
      { params: { maxLength } }
    );
    return response.data.summary;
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

};

export default aiService;
