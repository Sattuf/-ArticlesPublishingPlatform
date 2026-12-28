// Sunucuyla (ASP.NET API) konuşan ortak HTTP istemcisi.
// Her isteğe oturum anahtarını (JWT) ve seçili dili ekler, hataları tek bir biçime dönüştürür.
import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import i18n from '../i18n'

/** Her API çağrısının reddettiği tek biçimli hata nesnesi. */
export interface ApiError {
  response?: AxiosError['response']
  message: string
  type:
    | 'network_error'
    | 'auth_error'
    | 'permission_error'
    | 'not_found'
    | 'rate_limited'
    | 'server_error'
    | 'validation_error'
    | 'unknown_error'
  status?: number
  errors?: Record<string, string[]>
  details?: unknown
}

type TimedConfig = InternalAxiosRequestConfig & { metadata?: { startTime: number }; _retry?: boolean }
type ErrorBody =
  | string
  | { message?: string; title?: string; errors?: Record<string, string[]> }
  | undefined

// API, hatayı ya { message } ya da ASP.NET doğrulama ayrıntısı { errors: { Alan: [..] } } olarak döndürür.
const firstValidationMessage = (data: ErrorBody): string | null => {
  if (!data) return null
  if (typeof data === 'string') return data
  if (data.message) return data.message
  const lists = Object.values(data.errors || {})
  return lists.flat().find(Boolean) || data.title || null
}

const messageOf = (data: ErrorBody): string | undefined =>
  data && typeof data === 'object' ? data.message : undefined

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 saniye zaman aşımı
})

// İstek öncesi: oturum anahtarını ve dili ekle
api.interceptors.request.use(
  (config: TimedConfig) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Sunucu, hata mesajlarını bu dilde döndürür
    config.headers['Accept-Language'] = i18n.language || 'tr'

    // Yavaş istekleri ölçmek için başlangıç zamanı
    config.metadata = { startTime: Date.now() }

    return config
  },
  (error) => Promise.reject(error)
)

// Yanıt sonrası: hataları kullanıcıya gösterilebilir mesajlara çevir
api.interceptors.response.use(
  (response) => {
    const start = (response.config as TimedConfig).metadata?.startTime
    const duration = start ? Date.now() - start : 0

    // Geliştirme ortamında 3 saniyeden uzun süren istekleri uyar
    if (import.meta.env.DEV && duration > 3000) {
      console.warn(`Slow API request: ${response.config.url} took ${duration}ms`)
    }

    return response
  },
  async (error: AxiosError<ErrorBody>) => {
    const originalRequest = (error.config ?? {}) as TimedConfig
    const t = i18n.t.bind(i18n)
    const status = error.response?.status ?? 0
    const data = error.response?.data

    // Ağ hatası: sunucuya hiç ulaşılamadı (veya zaman aşımı)
    if (!error.response) {
      console.error('Network error:', error.message)
      return Promise.reject(<ApiError>{
        response: error.response,
        message: t('errors.network'),
        type: 'network_error',
      })
    }

    // Reddedilen giriş denemesi süresi dolmuş oturum değildir: sunucunun mesajını koru
    if (status === 401 && originalRequest.url?.startsWith('/auth/')) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: messageOf(data) || t('errors.loginFailed'),
        type: 'auth_error',
        status: 401,
      })
    }

    // 401: oturum anahtarı geçersiz veya süresi dolmuş
    if (status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      localStorage.removeItem('token')
      localStorage.removeItem('user')

      // Zaten giriş sayfasında değilsek oraya yönlendir
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }

      return Promise.reject(<ApiError>{
        response: error.response,
        message: t('errors.sessionExpired'),
        type: 'auth_error',
        status: 401,
      })
    }

    // 403: yetki yok
    if (status === 403) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: t('errors.forbidden'),
        type: 'permission_error',
        status: 403,
      })
    }

    // 404: kaynak bulunamadı
    if (status === 404) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: messageOf(data) || t('errors.notFound'),
        type: 'not_found',
        status: 404,
      })
    }

    // 429: istek sınırı aşıldı
    if (status === 429) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: t('errors.tooManyRequests'),
        type: 'rate_limited',
        status: 429,
      })
    }

    // 5xx: sunucu hatası
    if (status >= 500) {
      return Promise.reject(<ApiError>{
        response: error.response,
        // 503'te sunucu nedeni açıklar (ör. e-posta gönderilemiyor)
        message: (status === 503 && messageOf(data)) || t('errors.server'),
        type: 'server_error',
        status,
        details: data,
      })
    }

    // 400: doğrulama hatası
    if (status === 400) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: firstValidationMessage(data) || t('errors.invalidData'),
        type: 'validation_error',
        status: 400,
        errors: (data && typeof data === 'object' && data.errors) || {},
      })
    }

    // Diğer tüm hatalar
    return Promise.reject(<ApiError>{
      response: error.response,
      message: messageOf(data) || t('errors.unexpected'),
      type: 'unknown_error',
      status,
      details: data,
    })
  }
)

export default api
