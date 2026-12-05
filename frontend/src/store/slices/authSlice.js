// Kimlik doğrulama durumu (Redux): giriş, kayıt, Google ve deneme girişi, çıkış.
// Oturum anahtarı (JWT) ve kullanıcı bilgisi tarayıcıda saklanır.
import { createSlice, createAsyncThunk, isAnyOf } from '@reduxjs/toolkit'
import api from '../../services/api'
import i18n from '../../i18n'

// JWT'nin geçerliliğinin bittiği an (Unix saniyesi); okunamazsa 0
const tokenExpiry = (token) => {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return payload.exp || 0
  } catch {
    return 0
  }
}

// Kullanıcıyı tarayıcı deposundan yükler; süresi dolmuş oturumu siler
const loadUserFromStorage = () => {
  try {
    const token = localStorage.getItem('token')
    const user = localStorage.getItem('user')
    if (token && user && tokenExpiry(token) * 1000 <= Date.now()) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      return { token: null, user: null }
    }
    if (token && user) {
      api.defaults.headers.common['Authorization'] = `Bearer ${token}`
      return { token, user: JSON.parse(user) }
    }
  } catch (error) {
    console.error('Error loading user from storage:', error)
  }
  return { token: null, user: null }
}

const initialState = {
  ...loadUserFromStorage(),
  loading: false,
  error: null,
}

export const emailLogin = createAsyncThunk(
  'auth/emailLogin',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/login', { email, password })
      return response.data
    } catch (error) {
      return rejectWithValue(error.message || i18n.t('errors.loginFailed'))
    }
  }
)

export const register = createAsyncThunk(
  'auth/register',
  async ({ displayName, email, password }, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/register', { displayName, email, password })
      return response.data
    } catch (error) {
      return rejectWithValue(error.message || i18n.t('auth.registerFailed'))
    }
  }
)

export const googleLogin = createAsyncThunk(
  'auth/googleLogin',
  async (idToken, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/google-login', { idToken })
      return response.data
    } catch (error) {
      return rejectWithValue(error.message || i18n.t('auth.googleFailed'))
    }
  }
)

export const devLogin = createAsyncThunk(
  'auth/devLogin',
  async (role, { rejectWithValue }) => {
    try {
      const response = await api.post('/dev-auth/login', { role })
      return response.data
    } catch (error) {
      return rejectWithValue(error.message || i18n.t('auth.devLoginFailed'))
    }
  }
)

const applyLogin = (state, action) => {
  state.loading = false
  state.token = action.payload.token
  state.user = {
    userId: action.payload.userId,
    email: action.payload.email,
    displayName: action.payload.displayName,
    role: action.payload.role,
    profilePictureUrl: action.payload.profilePictureUrl,
    bio: action.payload.bio,
  }
  localStorage.setItem('token', action.payload.token)
  localStorage.setItem('user', JSON.stringify(state.user))
  api.defaults.headers.common['Authorization'] = `Bearer ${action.payload.token}`
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      state.token = null
      state.user = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      delete api.defaults.headers.common['Authorization']
    },
    clearError: (state) => {
      state.error = null
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload }
      localStorage.setItem('user', JSON.stringify(state.user))
    },
  },
  extraReducers: (builder) => {
    const signIns = [emailLogin, register, googleLogin, devLogin]
    builder
      .addMatcher(isAnyOf(...signIns.map((t) => t.pending)), (state) => {
        state.loading = true
        state.error = null
      })
      .addMatcher(isAnyOf(...signIns.map((t) => t.fulfilled)), applyLogin)
      .addMatcher(isAnyOf(...signIns.map((t) => t.rejected)), (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { logout, clearError, updateUser } = authSlice.actions
export default authSlice.reducer
