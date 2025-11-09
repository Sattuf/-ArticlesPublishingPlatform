import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'

const initialState = {
  comments: [],
  loading: false,
  error: null,
}

// Async thunks
export const fetchComments = createAsyncThunk(
  'comments/fetchComments',
  async (articleId, { rejectWithValue }) => {
    try {
      const response = await api.get(`/articles/${articleId}/comments`)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'فشل جلب التعليقات')
    }
  }
)

export const createComment = createAsyncThunk(
  'comments/createComment',
  async ({ articleId, content, parentId }, { rejectWithValue }) => {
    try {
      const response = await api.post(`/articles/${articleId}/comments`, {
        content,
        parentId,
      })
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'فشل إضافة التعليق')
    }
  }
)

export const deleteComment = createAsyncThunk(
  'comments/deleteComment',
  async (commentId, { rejectWithValue }) => {
    try {
      await api.delete(`/comments/${commentId}`)
      return commentId
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'فشل حذف التعليق')
    }
  }
)

const commentsSlice = createSlice({
  name: 'comments',
  initialState,
  reducers: {
    clearComments: (state) => {
      state.comments = []
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch comments
      .addCase(fetchComments.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchComments.fulfilled, (state, action) => {
        state.loading = false
        state.comments = action.payload
      })
      .addCase(fetchComments.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      // Create comment
      .addCase(createComment.fulfilled, (state, action) => {
        state.comments.unshift(action.payload)
      })
      // Delete comment
      .addCase(deleteComment.fulfilled, (state, action) => {
        state.comments = state.comments.filter(comment => comment.id !== action.payload)
      })
  },
})

export const { clearComments, clearError } = commentsSlice.actions
export default commentsSlice.reducer
