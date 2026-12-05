// Yönetici istatistik paneli için API çağrıları
import api from './api';

const analyticsService = {
  // Yönetici panelinin tüm istatistiklerini getirir
  getDashboardStats: async (days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/dashboard?days=${days}`);
    return response.data;
  },

  // Kullanıcı büyüme grafiğini getirir
  getUserGrowth: async (days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/user-growth?days=${days}`);
    return response.data;
  },

  // Makale büyüme grafiğini getirir
  getArticleGrowth: async (days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/article-growth?days=${days}`);
    return response.data;
  },

  // Etkileşim grafiğini getirir
  getEngagement: async (days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/engagement?days=${days}`);
    return response.data;
  },

  // En iyi yazarları getirir
  getTopAuthors: async (count = 10, days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/top-authors?count=${count}&days=${days}`);
    return response.data;
  },

  // En iyi makaleleri getirir
  getTopArticles: async (count = 10, days = 30) => {
    const response = await api.get(`/admin/AdminAnalytics/top-articles?count=${count}&days=${days}`);
    return response.data;
  },

  // Akıllı içgörüleri getirir
  getInsights: async () => {
    const response = await api.get('/admin/AdminAnalytics/insights');
    return response.data;
  }
};

export default analyticsService;
