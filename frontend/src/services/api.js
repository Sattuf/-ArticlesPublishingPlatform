import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5001/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds timeout
})

// Request interceptor - Add token to all requests
api.interceptors.request.use(
  (config) => {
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
    const duration = new Date() - response.config.metadata.startTime
    
    // Log slow requests in development
    if (import.meta.env.DEV && duration > 3000) {
      console.warn(`Slow API request: ${response.config.url} took ${duration}ms`)
    }
    
    return response
  },
  async (error) => {
    const originalRequest = error.config

    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error.message)
      return Promise.reject({
        response: error.response,
        message: 'فشل الاتصال بالخادم. يرجى التحقق من اتصال الإنترنت.',
        type: 'network_error'
      })
    }

    // A rejected sign-in is not an expired session: keep the server's message
    if (error.response?.status === 401 && originalRequest.url?.startsWith('/auth/')) {
      return Promise.reject({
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
      
      return Promise.reject({
        response: error.response,
        message: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
        type: 'auth_error',
        status: 401
      })
    }

    // Handle 403 Forbidden
    if (error.response?.status === 403) {
      return Promise.reject({
        response: error.response,
        message: 'ليس لديك صلاحية للوصول إلى هذا المورد.',
        type: 'permission_error',
        status: 403
      })
    }

    // Handle 404 Not Found
    if (error.response?.status === 404) {
      return Promise.reject({
        response: error.response,
        message: 'المورد المطلوب غير موجود.',
        type: 'not_found',
        status: 404
      })
    }

    // Handle 500 Server Error
    if (error.response?.status >= 500) {
      return Promise.reject({
        response: error.response,
        message: 'حدث خطأ في الخادم. يرجى المحاولة لاحقاً.',
        type: 'server_error',
        status: error.response.status,
        details: error.response.data
      })
    }

    // Handle validation errors (400)
    if (error.response?.status === 400) {
      return Promise.reject({
        response: error.response,
        message: error.response.data?.message || 'بيانات غير صالحة.',
        type: 'validation_error',
        status: 400,
        errors: error.response.data?.errors || {}
      })
    }

    // Default error handling
    return Promise.reject({
      response: error.response,
      message: error.response?.data?.message || 'حدث خطأ غير متوقع.',
      type: 'unknown_error',
      status: error.response?.status,
      details: error.response?.data
    })
  }
)

// Helper function to check API health
export const checkAPIHealth = async () => {
  try {
    const response = await axios.get(
      `${import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:5001'}/health`,
      { timeout: 5000 }
    )
    return response.data
  } catch (error) {
    console.error('Health check failed:', error)
    return { status: 'Unhealthy', error: error.message }
  }
}

export default api
