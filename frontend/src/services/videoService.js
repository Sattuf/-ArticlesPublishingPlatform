import api from './api';

const videoService = {
  // الحصول على صورة مصغرة للفيديو
  getVideoThumbnail: async (videoUrl) => {
    const response = await api.post('/video/thumbnail', { videoUrl });
    return response.data;
  },

  // التحقق من صحة رابط الفيديو
  validateVideoUrl: async (url) => {
    const response = await api.get(`/video/validate?url=${encodeURIComponent(url)}`);
    return response.data;
  }
};

export default videoService;
