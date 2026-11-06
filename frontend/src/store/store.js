import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import articlesReducer from './slices/articlesSlice'
import editorReducer from './slices/editorSlice'
import uiReducer from './slices/uiSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    articles: articlesReducer,
    editor: editorReducer,
    ui: uiReducer,
  },
})
