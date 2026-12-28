// Korumalı sayfa sarmalayıcısı: giriş yapılmamışsa giriş sayfasına, rol yetmiyorsa ana sayfaya yönlendirir.
import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useCurrentUser } from '../../store/hooks'
import type { UserRole } from '../../types/models'

interface Props {
  children: ReactNode
  allowedRoles?: UserRole[]
}

function ProtectedRoute({ children, allowedRoles = [] }: Props) {
  const user = useCurrentUser()

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />
  }

  return <>{children}</>
}

export default ProtectedRoute
