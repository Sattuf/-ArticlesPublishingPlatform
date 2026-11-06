import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'

const initialState = {
  articles: [],
  currentArticle: null,
  totalCount: 0,
  page: 1,
  pageSize: 10,
  loading: false,
  error: null,
}

// Async thunks
export const fetchArticles = createAsyncThunk(
  'articles/fetchArticles',
  async ({ page = 1, pageSize = 10, status, authorId, search } = {}, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams()
      params.append('page', page)
      params.append('pageSize', pageSize)
      if (status !== undefined) params.append('status', status)
      if (authorId) params.append('authorId', authorId)
      if (search) params.append('search', search)

      const response = await api.get(`/articles?${params}`)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Makaleler alınamadı')
    }
  }
)

export const fetchArticleBySlug = createAsyncThunk(
  'articles/fetchArticleBySlug',
  async (slug, { rejectWithValue }) => {
    try {
      const response = await api.get(`/articles/slug/${slug}`)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Makale bulunamadı')
    }
  }
)

export const deleteArticle = createAsyncThunk(
  'articles/deleteArticle',
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/articles/${id}`)
      return id
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Makale silinemedi')
    }
  }
)

const articlesSlice = createSlice({
  name: 'articles',
  initialState,
  reducers: {
    clearCurrentArticle: (state) => {
      state.currentArticle = null
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch articles
      .addCase(fetchArticles.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchArticles.fulfilled, (state, action) => {
        state.loading = false
        state.articles = action.payload.articles
        state.totalCount = action.payload.totalCount
        state.page = action.payload.page
        state.pageSize = action.payload.pageSize
      })
      .addCase(fetchArticles.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Fetch article by slug
      .addCase(fetchArticleBySlug.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchArticleBySlug.fulfilled, (state, action) => {
        state.loading = false
        state.currentArticle = action.payload
      })
      .addCase(fetchArticleBySlug.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Delete article
      .addCase(deleteArticle.fulfilled, (state, action) => {
        state.articles = state.articles.filter(article => article.id !== action.payload)
      })
  },
})

export const { clearCurrentArticle, clearError } = articlesSlice.actions
export default articlesSlice.reducer
