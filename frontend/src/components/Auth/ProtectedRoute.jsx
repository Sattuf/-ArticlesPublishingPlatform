// Korumalı sayfa sarmalayıcısı: giriş yapılmamışsa giriş sayfasına, rol yetmiyorsa ana sayfaya yönlendirir.
import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'

function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user } = useSelector((state) => state.auth)

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return children
}

export default ProtectedRoute
