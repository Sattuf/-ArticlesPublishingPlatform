import api from './api';

/**
 * Yapay zekâ hizmetleri: arama, yazma yardımcısı, özetleme ve analitik için API çağrıları
 */
const aiService = {
  // ============ Arama hizmetleri ============

  /**
   * Akıllı anlamsal arama
   */
  semanticSearch: async (query, page = 1, pageSize = 10) => {
    const response = await api.get('/ai/search', {
      params: { query, page, pageSize }
    });
    return response.data;
  },

  // ============ Yazma yardımcısı ============

  /**
   * Önerilen başlıklar üretir
   */
  generateTitles: async (content, count = 5) => {
    const response = await api.post('/ai/writing/generate-titles', 
      { content }, 
      { params: { count } }
    );
    return response.data;
  },

  /**
   * Etiket önerir
   */
  suggestTags: async (content, count = 10) => {
    const response = await api.post('/ai/writing/suggest-tags', 
      { content }, 
      { params: { count } }
    );
    return response.data;
  },

  /**
   * Basit (yerel) özet üretir
   */
  generateSummary: async (content, maxLength = 200) => {
    const response = await api.post('/ai/writing/generate-summary', 
      { content }, 
      { params: { maxLength } }
    );
    return response.data.summary;
  },

  // ============ Otomatik özetleme ============

  /**
   * Yapay zekâ ile özet ve ana noktaları üretir (Gemini tanımlıysa Gemini kullanılır)
   */
  generateAutoSummary: async (content, maxSentences = 3, provider) => {
    const response = await api.post('/summarization/generate', 
      { content },
      { params: { maxSentences, ...(provider ? { provider } : {}) } }
    );
    return response.data;
  },

  /**
   * Ana noktaları çıkarır
   */
  extractKeyPoints: async (content, maxPoints = 5, provider) => {
    const response = await api.post('/summarization/key-points', 
      { content },
      { params: { maxPoints, ...(provider ? { provider } : {}) } }
    );
    return response.data;
  },

  // ============ Analitik ============

  /**
   * Kullanıcı davranışını analiz eder
   */
  getUserBehavior: async () => {
    const response = await api.get('/analytics/user-behavior');
    return response.data;
  },

  /**
   * Eğilimleri tahmin eder
   */
  predictTrends: async (days = 7) => {
    const response = await api.get('/analytics/trends', {
      params: { days }
    });
    return response.data;
  },

};

export default aiService;
