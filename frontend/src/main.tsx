// Uygulamanın giriş noktası: dil, durum yönetimi (Redux), yönlendirme ve Google girişi burada bağlanır.
import React from 'react'
import ReactDOM from 'react-dom/client'
// Çeviriler, diğer modüller metin kullanmadan önce yüklenmelidir
import './i18n'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { GoogleOAuthProvider } from '@react-oauth/google'
import App from './App'
import { store } from './store/store'
// Yazı tipleri: Alexandria (arayüz) ve Markazi Text (uzun okuma); Türkçe ve Arapça harfleri kapsar
import '@fontsource/alexandria/300.css'
import '@fontsource/alexandria/400.css'
import '@fontsource/alexandria/500.css'
import '@fontsource/alexandria/600.css'
import '@fontsource/alexandria/700.css'
import '@fontsource/markazi-text/400.css'
import '@fontsource/markazi-text/500.css'
import '@fontsource/markazi-text/600.css'
import '@fontsource/markazi-text/700.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || ''}>
      <Provider store={store}>
        <BrowserRouter>
          <App />
          <Toaster position="top-center" />
        </BrowserRouter>
      </Provider>
    </GoogleOAuthProvider>
  </React.StrictMode>,
)
