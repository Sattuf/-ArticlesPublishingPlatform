import { Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Layout from './components/Layout/Layout'
import ProtectedRoute from './components/Auth/ProtectedRoute'

// Pages
import HomePage from './pages/HomePage'
import LoginPage from './pages/Auth/LoginPage'
import RegisterPage from './pages/Auth/RegisterPage'
import ForgotPasswordPage from './pages/Auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/Auth/ResetPasswordPage'
import ConfirmEmailPage from './pages/Auth/ConfirmEmailPage'
import SetPasswordPage from './pages/Auth/SetPasswordPage'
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
      {/* Auth Routes - Without Layout */}
      <Route path="login" element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
      <Route path="register" element={user ? <Navigate to="/dashboard" /> : <RegisterPage />} />
      <Route path="forgot-password" element={user ? <Navigate to="/dashboard" /> : <ForgotPasswordPage />} />
      <Route path="reset-password" element={user ? <Navigate to="/dashboard" /> : <ResetPasswordPage />} />
      <Route path="confirm-email" element={<ConfirmEmailPage />} />
      <Route path="set-password" element={<SetPasswordPage />} />

      {/* Routes with Layout */}
      <Route path="/" element={<Layout />}>
        {/* Public Routes */}
        <Route index element={<HomePage />} />
        <Route path="article/:slug" element={<ArticlePage />} />
        <Route path="author/:authorId" element={<AuthorPage />} />
        <Route path="search" element={<SearchResultsPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        
        {/* Protected Routes - All authenticated users */}
        <Route
          path="profile"
          element={
            <ProtectedRoute allowedRoles={['Reader', 'Author', 'Admin']}>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        {/* Protected Routes - Author/Admin */}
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
        {/* Admin Only Routes */}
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

        {/* 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

export default App
