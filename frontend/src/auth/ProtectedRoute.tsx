import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PageLoader } from '../components/auth/PageLoader'
import { OrganizationProvider } from '../organizations/OrganizationProvider'
import { useAuth } from './AuthContext'

export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <PageLoader />
  return isAuthenticated
    ? <OrganizationProvider><Outlet /></OrganizationProvider>
    : <Navigate to="/login" state={{ from: location }} replace />
}
