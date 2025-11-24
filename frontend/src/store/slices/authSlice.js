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

// Async thunks
export const register = createAsyncThunk(
  'auth/register',
  async (credentials, { rejectWithValue }) => {
    try {
      console.log('Registering with credentials:', credentials)
      const response = await api.post('/auth/register', credentials)
      console.log('Registration response:', response.data)
      return response.data
    } catch (error) {
      console.error('Registration error:', error)
      const errorMessage = error.response?.data?.message || error.message || 'فشل التسجيل'
      console.error('Error message:', errorMessage)
      return rejectWithValue(errorMessage)
    }
  }
)

export const login = createAsyncThunk(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/login', credentials)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'فشل تسجيل الدخول')
    }
  }
)

export const resendConfirmationEmail = createAsyncThunk(
  'auth/resendConfirmationEmail',
  async (email, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/resend-confirmation-email', { email })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'فشل إرسال رابط التفعيل')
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
      return rejectWithValue(error.response?.data?.message || 'فشل تسجيل الدخول عبر Google')
    }
  }
)

export const setPassword = createAsyncThunk(
  'auth/setPassword',
  async ({ userId, newPassword }, { rejectWithValue }) => {
    try {
      const response = await api.post('/auth/set-password', { userId, newPassword })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'فشل تعيين كلمة المرور')
    }
  }
)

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
      // Register
      .addCase(register.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false
        state.error = null
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Login
      .addCase(login.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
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
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Resend Confirmation Email
      .addCase(resendConfirmationEmail.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(resendConfirmationEmail.fulfilled, (state) => {
        state.loading = false
        state.error = null
      })
      .addCase(resendConfirmationEmail.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Google Login
      .addCase(googleLogin.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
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
      })
      .addCase(googleLogin.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Set Password
      .addCase(setPassword.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(setPassword.fulfilled, (state) => {
        state.loading = false
        state.error = null
      })
      .addCase(setPassword.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { logout, clearError, updateUser } = authSlice.actions
export default authSlice.reducer
