// Makale listesi ve okunan makalenin durumu (Redux).
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'
import i18n from '../../i18n'

const initialState = {
  articles: [],
  currentArticle: null,
  totalCount: 0,
  page: 1,
  pageSize: 10,
  loading: false,
  error: null,
}

// Sunucuyla konuşan asenkron işlemler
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
      return rejectWithValue(error.response?.data?.message || error.message || i18n.t('articles.fetchFailed'))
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
      return rejectWithValue(error.response?.data?.message || error.message || i18n.t('articles.notFound'))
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
      return rejectWithValue(error.response?.data?.message || error.message || i18n.t('myArticles.deleteFailed'))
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
      // Makale listesini getirme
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
      // Adresine (slug) göre tek makale getirme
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
      // Makale silme
      .addCase(deleteArticle.fulfilled, (state, action) => {
        state.articles = state.articles.filter(article => article.id !== action.payload)
        state.totalCount = Math.max(0, state.totalCount - 1)
      })
  },
})

export const { clearCurrentArticle, clearError } = articlesSlice.actions
export default articlesSlice.reducer
