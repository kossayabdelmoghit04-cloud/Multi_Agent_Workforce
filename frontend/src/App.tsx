import { Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './auth/ProtectedRoute'
import { DashboardPage } from './pages/DashboardPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { LoginPage } from './pages/LoginPage'
import { InvitationLinkPage } from './pages/InvitationLinkPage'
import { InvitationsPage } from './pages/InvitationsPage'
import { RegisterPage } from './pages/RegisterPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { CreateOrganizationPage } from './pages/organizations/CreateOrganizationPage'
import { OrganizationDetailsPage } from './pages/organizations/OrganizationDetailsPage'
import { OrganizationsPage } from './pages/organizations/OrganizationsPage'
import { AppLayout } from './components/layout/AppLayout'
import { LanguageProvider } from './i18n/LanguageContext'
import { AgentsPage } from './pages/agents/AgentsPage'
import { CreateAgentPage } from './pages/agents/CreateAgentPage'

function App() {
  return (
    <LanguageProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/organizations/:organizationId/agents" element={<AgentsPage />} />
            <Route path="/organizations/:organizationId/agents/new" element={<CreateAgentPage />} />
          </Route>
          <Route path="/organizations" element={<OrganizationsPage />} />
          <Route path="/organizations/new" element={<CreateOrganizationPage />} />
          <Route path="/organizations/:organizationId" element={<OrganizationDetailsPage />} />
          <Route path="/invitations" element={<InvitationsPage />} />
          <Route path="/invitations/:token" element={<InvitationLinkPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </LanguageProvider>
  )
}

export default App
