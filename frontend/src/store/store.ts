// Uygulamanın Redux deposu: kimlik doğrulama, makaleler ve düzenleyici durumları
import { configureStore } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import articlesReducer from './slices/articlesSlice'
import editorReducer from './slices/editorSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    articles: articlesReducer,
    editor: editorReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
