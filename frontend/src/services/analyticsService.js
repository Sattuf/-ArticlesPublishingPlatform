import api from './api';

const analyticsService = {
  // الحصول على إحصائيات Dashboard الكاملة
  getDashboardStats: async (days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/dashboard?days=${days}`);
    return response.data;
  },

  // الحصول على مخطط نمو المستخدمين
  getUserGrowth: async (days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/user-growth?days=${days}`);
    return response.data;
  },

  // الحصول على مخطط نمو المقالات
  getArticleGrowth: async (days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/article-growth?days=${days}`);
    return response.data;
  },

  // الحصول على مخطط التفاعل
  getEngagement: async (days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/engagement?days=${days}`);
    return response.data;
  },

  // الحصول على أفضل الكتّاب
  getTopAuthors: async (count = 10, days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/top-authors?count=${count}&days=${days}`);
    return response.data;
  },

  // الحصول على أفضل المقالات
  getTopArticles: async (count = 10, days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/top-articles?count=${count}&days=${days}`);
    return response.data;
  },

  // الحصول على الرؤى الذكية
  getInsights: async () => {
    const response = await api.get('/admin/AdminAnalytics/insights');
    return response.data;
  }
};

export default analyticsService;
