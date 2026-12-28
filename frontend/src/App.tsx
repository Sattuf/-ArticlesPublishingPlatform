// Uygulamanın yönlendirme (route) tanımları ve rol tabanlı erişim kuralları.
import { Routes, Route, Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useCurrentUser } from './store/hooks'
import type { UserRole } from './types/models'
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/Auth/ProtectedRoute'

// Sayfalar
import HomePage from './pages/HomePage'
import LoginPage from './pages/Auth/LoginPage'
import ForgotPasswordPage from './pages/Auth/ForgotPasswordPage'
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
import AIStudioPage from './pages/AIStudioPage'
import BooksPage from './pages/Books/BooksPage'
import BookPage from './pages/Books/BookPage'
import ChapterPage from './pages/Books/ChapterPage'
import MyBooksPage from './pages/Dashboard/MyBooksPage'
import BookEditorPage from './pages/Dashboard/BookEditorPage'

const AUTHORS: UserRole[] = ['Author', 'Admin']

const guard = (roles: UserRole[], page: ReactNode) => <ProtectedRoute allowedRoles={roles}>{page}</ProtectedRoute>

function App() {
  const user = useCurrentUser()

  return (
    <Routes>
      {/* Giriş sayfaları - ortak düzen olmadan */}
      <Route path="login" element={user ? <Navigate to={user.role === 'Reader' ? '/' : '/dashboard'} replace /> : <LoginPage />} />
      <Route path="register" element={user ? <Navigate to={user.role === 'Reader' ? '/' : '/dashboard'} replace /> : <LoginPage initialMode="register" />} />
      <Route path="forgot-password" element={<ForgotPasswordPage />} />

      {/* Ortak düzeni (üst menü) kullanan sayfalar */}
      <Route path="/" element={<Layout />}>
        {/* Herkese açık sayfalar */}
        <Route index element={<HomePage />} />
        <Route path="article/:slug" element={<ArticlePage />} />
        <Route path="author/:authorId" element={<AuthorPage />} />
        <Route path="search" element={<SearchResultsPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="books" element={<BooksPage />} />
        <Route path="books/:slug" element={<BookPage />} />
        <Route path="books/:bookId/chapters/:chapterId" element={<ChapterPage />} />

        {/* Yapay zekâ stüdyosu - yazar/yönetici */}
        <Route path="ai-studio" element={guard(AUTHORS, <AIStudioPage />)} />

        {/* Books - Author/Admin */}
        <Route path="dashboard/books" element={guard(AUTHORS, <MyBooksPage />)} />
        <Route path="dashboard/books/new" element={guard(AUTHORS, <BookEditorPage />)} />
        <Route path="dashboard/books/:id" element={guard(AUTHORS, <BookEditorPage />)} />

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
