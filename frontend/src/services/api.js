// Sunucuyla (ASP.NET API) konuşan ortak HTTP istemcisi.
// Her isteğe oturum anahtarını (JWT) ve seçili dili ekler, hataları tek bir biçime dönüştürür.
import axios from 'axios'
import i18n from '../i18n'

// API, hatayı ya { message } ya da ASP.NET doğrulama ayrıntısı { errors: { Alan: [..] } } olarak döndürür.
const firstValidationMessage = (data) => {
  if (!data) return null
  if (typeof data === 'string') return data
  if (data.message) return data.message
  const lists = Object.values(data.errors || {})
  return lists.flat().find(Boolean) || data.title || null
}

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 saniye zaman aşımı
})

// İstek öncesi: oturum anahtarını ve dili ekle
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Sunucu, hata mesajlarını bu dilde döndürür
    config.headers['Accept-Language'] = i18n.language || 'tr'

    // Yavaş istekleri ölçmek için başlangıç zamanı
    config.metadata = { startTime: new Date() }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Yanıt sonrası: hataları kullanıcıya gösterilebilir mesajlara çevir
api.interceptors.response.use(
  (response) => {
    const duration = new Date() - response.config.metadata.startTime

    // Geliştirme ortamında 3 saniyeden uzun süren istekleri uyar
    if (import.meta.env.DEV && duration > 3000) {
      console.warn(`Slow API request: ${response.config.url} took ${duration}ms`)
    }

    return response
  },
  async (error) => {
    const originalRequest = error.config
    const t = i18n.t.bind(i18n)

    // Ağ hatası: sunucuya hiç ulaşılamadı
    if (!error.response) {
      console.error('Network error:', error.message)
      return Promise.reject({
        response: error.response,
        message: t('errors.network'),
        type: 'network_error'
      })
    }

    // Reddedilen giriş denemesi süresi dolmuş oturum değildir: sunucunun mesajını koru
    if (error.response?.status === 401 && originalRequest.url?.startsWith('/auth/')) {
      return Promise.reject({
        response: error.response,
        message: error.response.data?.message || t('errors.loginFailed'),
        type: 'auth_error',
        status: 401
      })
    }

    // 401: oturum anahtarı geçersiz veya süresi dolmuş
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      localStorage.removeItem('token')
      localStorage.removeItem('user')

      // Zaten giriş sayfasında değilsek oraya yönlendir
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }

      return Promise.reject({
        response: error.response,
        message: t('errors.sessionExpired'),
        type: 'auth_error',
        status: 401
      })
    }

    // 403: yetki yok
    if (error.response?.status === 403) {
      return Promise.reject({
        response: error.response,
        message: t('errors.forbidden'),
        type: 'permission_error',
        status: 403
      })
    }

    // 404: kaynak bulunamadı
    if (error.response?.status === 404) {
      return Promise.reject({
        response: error.response,
        message: t('errors.notFound'),
        type: 'not_found',
        status: 404
      })
    }

    // 5xx: sunucu hatası
    if (error.response?.status >= 500) {
      return Promise.reject({
        response: error.response,
        message: t('errors.server'),
        type: 'server_error',
        status: error.response.status,
        details: error.response.data
      })
    }

    // 400: doğrulama hatası
    if (error.response?.status === 400) {
      return Promise.reject({
        response: error.response,
        message: firstValidationMessage(error.response.data) || t('errors.invalidData'),
        type: 'validation_error',
        status: 400,
        errors: error.response.data?.errors || {}
      })
    }

    // Diğer tüm hatalar
    return Promise.reject({
      response: error.response,
      message: error.response?.data?.message || t('errors.unexpected'),
      type: 'unknown_error',
      status: error.response?.status,
      details: error.response?.data
    })
  }
)

export default api
