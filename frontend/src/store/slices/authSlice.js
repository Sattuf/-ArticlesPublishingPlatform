import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'

// Load user from localStorage
const loadUserFromStorage = () => {
  try {
    const token = localStorage.getItem('token')
    const user = localStorage.getItem('user')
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

// Google Login - الطريقة الوحيدة لتسجيل الدخول
export const googleLogin = createAsyncThunk(
  'auth/googleLogin',
  async (idToken, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/google-login', { idToken })
      return response.data
    } catch (error) {
      return rejectWithValue(error.message || 'Google ile giriş başarısız oldu')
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
      return rejectWithValue(error.message || 'Deneme girişi başarısız')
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
    builder
      // Google Login
      .addCase(googleLogin.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(googleLogin.fulfilled, applyLogin)
      .addCase(devLogin.fulfilled, applyLogin)
      .addCase(googleLogin.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { logout, clearError, updateUser } = authSlice.actions
export default authSlice.reducer
