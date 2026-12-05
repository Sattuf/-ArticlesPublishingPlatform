// Makale düzenleyicisinin durumu (Redux): taslak alanları, kaydetme ve görsel yükleme.
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'
import i18n from '../../i18n'
import { ArticleVisibility } from '../../constants/articleStatus'

const initialState = {
  article: null,
  draft: {
    title: '',
    content: '',
    excerpt: '',
    categoryId: null,
    tags: [],
    visibility: ArticleVisibility.Public,
    isFeatured: false,
    seriesId: null,
    seriesOrder: null,
  },
  saving: false,
  loading: false,
  error: null,
  lastSaved: null,
}

// Sunucuyla konuşan asenkron işlemler
export const createArticle = createAsyncThunk(
  'editor/createArticle',
  async (articleData, { rejectWithValue }) => {
    try {
      const response = await api.post('/articles', articleData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message || i18n.t('editor.createFailed'))
    }
  }
)

export const updateArticle = createAsyncThunk(
  'editor/updateArticle',
  async ({ id, articleData }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/articles/${id}`, articleData)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message || i18n.t('editor.updateFailed'))
    }
  }
)

export const fetchArticleForEdit = createAsyncThunk(
  'editor/fetchArticleForEdit',
  async (id, { rejectWithValue }) => {
    try {
      const response = await api.get(`/articles/${id}`)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message || i18n.t('editor.fetchFailed'))
    }
  }
)

export const uploadImage = createAsyncThunk(
  'editor/uploadImage',
  async (file, { rejectWithValue }) => {
    try {
      const formData = new FormData()
      formData.append('file', file)
      const response = await api.post('/uploads/images', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      return response.data.url
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || error.message || i18n.t('editor.uploadFailed'))
    }
  }
)

const editorSlice = createSlice({
  name: 'editor',
  initialState,
  reducers: {
    updateDraft: (state, action) => {
      state.draft = { ...state.draft, ...action.payload }
    },
    clearDraft: (state) => {
      state.draft = {
        title: '',
        content: '',
        excerpt: '',
        categoryId: null,
        tags: [],
        visibility: ArticleVisibility.Public,
        isFeatured: false,
        seriesId: null,
        seriesOrder: null,
      }
      state.article = null
    },
    setDraftFromArticle: (state, action) => {
      const article = action.payload
      state.draft = {
        title: article.title,
        content: article.content,
        excerpt: article.excerpt || '',
        categoryId: article.category?.id || null,
        tags: article.tags || [],
        visibility: article.visibility,
        isFeatured: article.isFeatured,
        seriesId: article.seriesInfo?.id || null,
        seriesOrder: article.seriesInfo?.order || null,
      }
      state.article = article
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Makale oluşturma
      .addCase(createArticle.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(createArticle.fulfilled, (state, action) => {
        state.saving = false
        state.article = action.payload
        state.lastSaved = new Date().toISOString()
      })
      .addCase(createArticle.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // Makale güncelleme
      .addCase(updateArticle.pending, (state) => {
        state.saving = true
        state.error = null
      })
      .addCase(updateArticle.fulfilled, (state, action) => {
        state.saving = false
        state.article = action.payload
        state.lastSaved = new Date().toISOString()
      })
      .addCase(updateArticle.rejected, (state, action) => {
        state.saving = false
        state.error = action.payload
      })
      // Düzenlenecek makaleyi getirme
      .addCase(fetchArticleForEdit.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchArticleForEdit.fulfilled, (state, action) => {
        state.loading = false
        state.article = action.payload
        state.draft = {
          title: action.payload.title,
          content: action.payload.content,
          excerpt: action.payload.excerpt || '',
          categoryId: action.payload.category?.id || null,
        tags: action.payload.tags || [],
        visibility: action.payload.visibility,
        isFeatured: action.payload.isFeatured,
        seriesId: action.payload.seriesInfo?.id || null,
        seriesOrder: action.payload.seriesInfo?.order || null,
      }
      })
      .addCase(fetchArticleForEdit.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { updateDraft, clearDraft, setDraftFromArticle, clearError } = editorSlice.actions
export default editorSlice.reducer
