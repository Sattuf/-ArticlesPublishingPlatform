import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

/** Normalised error rejected by every API call. */
export interface ApiError {
  response?: AxiosError['response']
  message: string
  type: 'network_error' | 'auth_error' | 'permission_error' | 'not_found' | 'server_error' | 'validation_error' | 'unknown_error'
  status?: number
  errors?: Record<string, string[]>
  details?: unknown
}

type TimedConfig = InternalAxiosRequestConfig & { metadata?: { startTime: Date }; _retry?: boolean }
type ErrorBody = { message?: string; errors?: Record<string, string[]> } | undefined

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds timeout
})

// Request interceptor - Add token to all requests
api.interceptors.request.use(
  (config: TimedConfig) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }

    // Add request timestamp for debugging
    config.metadata = { startTime: new Date() }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor - Handle errors and token refresh
api.interceptors.response.use(
  (response) => {
    // Calculate request duration
    const start = (response.config as TimedConfig).metadata?.startTime
    const duration = start ? Date.now() - start.getTime() : 0

    // Log slow requests in development
    if (import.meta.env.DEV && duration > 3000) {
      console.warn(`Slow API request: ${response.config.url} took ${duration}ms`)
    }

    return response
  },
  async (error: AxiosError<ErrorBody>) => {
    const originalRequest = (error.config ?? {}) as TimedConfig

    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error.message)
      return Promise.reject(<ApiError>{
        response: error.response,
        message: 'فشل الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت.',
        type: 'network_error'
      })
    }

    // A rejected sign-in is not an expired session: keep the server's message
    if (error.response?.status === 401 && originalRequest.url?.startsWith('/auth/')) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: error.response.data?.message || 'فشل تسجيل الدخول.',
        type: 'auth_error',
        status: 401
      })
    }

    // Handle 401 Unauthorized - Token expired or invalid
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      // Clear auth data
      localStorage.removeItem('token')
      localStorage.removeItem('user')

      // Redirect to login if not already there
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }

      return Promise.reject(<ApiError>{
        response: error.response,
        message: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
        type: 'auth_error',
        status: 401
      })
    }

    // Handle 403 Forbidden
    if (error.response?.status === 403) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: 'ليس لديك صلاحية للوصول إلى هذا المورد.',
        type: 'permission_error',
        status: 403
      })
    }

    // Handle 404 Not Found
    if (error.response?.status === 404) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: 'المورد المطلوب غير موجود.',
        type: 'not_found',
        status: 404
      })
    }

    // Handle 500 Server Error
    if ((error.response?.status ?? 0) >= 500) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: 'حدث خطأ في الخادم. يرجى المحاولة لاحقاً.',
        type: 'server_error',
        status: error.response.status,
        details: error.response.data
      })
    }

    // Handle validation errors (400)
    if (error.response?.status === 400) {
      return Promise.reject(<ApiError>{
        response: error.response,
        message: error.response.data?.message || 'بيانات غير صالحة.',
        type: 'validation_error',
        status: 400,
        errors: error.response.data?.errors || {}
      })
    }

    // Default error handling
    return Promise.reject(<ApiError>{
      response: error.response,
      message: error.response?.data?.message || 'حدث خطأ غير متوقع.',
      type: 'unknown_error',
      status: error.response?.status,
      details: error.response?.data
    })
  }
)

export default api
