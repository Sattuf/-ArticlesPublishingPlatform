// Uygulamanın yönlendirme (route) tanımları ve rol tabanlı erişim kuralları.
import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/Auth/ProtectedRoute'

// Sayfalar
import HomePage from './pages/HomePage'
import LoginPage from './pages/Auth/LoginPage'
import ProfilePage from './pages/ProfilePage'
import PrivacyPage from './pages/PrivacyPage'
import ArticlePage from './pages/ArticlePage'
import AuthorPage from './pages/AuthorPage'
import DashboardPage from './pages/Dashboard/DashboardPage'
import EditorPage from './pages/Dashboard/EditorPage'
import MyArticlesPage from './pages/Dashboard/MyArticlesPage'
import AIToolsPage from './pages/Dashboard/AIToolsPage'
import AIAnalyticsPage from './pages/Dashboard/AIAnalyticsPage'
import SeriesManagementPage from './pages/Dashboard/SeriesManagementPage'
import AdminUsersPage from './pages/Admin/AdminUsersPage'
import AnalyticsDashboard from './pages/Admin/AnalyticsDashboard'
import SearchResultsPage from './pages/SearchResultsPage'
import NotFoundPage from './pages/NotFoundPage'

function App() {
  const { user } = useSelector((state) => state.auth)

  return (
    <Routes>
      {/* Giriş sayfaları - ortak düzen olmadan */}
      <Route path="login" element={user ? <Navigate to={user.role === 'Reader' ? '/' : '/dashboard'} replace /> : <LoginPage />} />
      <Route path="register" element={user ? <Navigate to={user.role === 'Reader' ? '/' : '/dashboard'} replace /> : <LoginPage initialMode="register" />} />

      {/* Ortak düzeni (üst menü) kullanan sayfalar */}
      <Route path="/" element={<Layout />}>
        {/* Herkese açık sayfalar */}
        <Route index element={<HomePage />} />
        <Route path="article/:slug" element={<ArticlePage />} />
        <Route path="author/:authorId" element={<AuthorPage />} />
        <Route path="search" element={<SearchResultsPage />} />
        <Route path="privacy" element={<PrivacyPage />} />

        {/* Korumalı sayfalar - giriş yapmış tüm kullanıcılar */}
        <Route
          path="profile"
          element={
            <ProtectedRoute allowedRoles={['Reader', 'Author', 'Admin']}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Korumalı sayfalar - yazar/yönetici */}
        <Route
          path="dashboard"
          element={
            <ProtectedRoute allowedRoles={['Author', 'Admin']}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard/articles"
          element={
            <ProtectedRoute allowedRoles={['Author', 'Admin']}>
              <MyArticlesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard/editor"
          element={
            <ProtectedRoute allowedRoles={['Author', 'Admin']}>
              <EditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard/editor/:id"
          element={
            <ProtectedRoute allowedRoles={['Author', 'Admin']}>
              <EditorPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard/ai-tools"
          element={
            <ProtectedRoute allowedRoles={['Author', 'Admin']}>
              <AIToolsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard/ai-analytics"
          element={
            <ProtectedRoute allowedRoles={['Author', 'Admin']}>
              <AIAnalyticsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard/series"
          element={
            <ProtectedRoute allowedRoles={['Author', 'Admin']}>
              <SeriesManagementPage />
            </ProtectedRoute>
          }
        />
        {/* Yalnızca yönetici sayfaları */}
        <Route
          path="admin/users"
          element={
            <ProtectedRoute allowedRoles={['Admin']}>
              <AdminUsersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin/analytics"
          element={
            <ProtectedRoute allowedRoles={['Admin']}>
              <AnalyticsDashboard />
            </ProtectedRoute>
          }
        />

        {/* 404 - sayfa bulunamadı */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
