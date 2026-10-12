import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { agentsApi } from '../api/agents'
import { ApiError } from '../api/client'
import { organizationsApi } from '../api/organizations'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext'
import { ProtectedRoute } from '../auth/ProtectedRoute'
import { AppSidebar } from '../components/layout/AppSidebar'
import { TopbarOrganizationSwitcher } from '../components/layout/TopbarOrganizationSwitcher'
import { LanguageProvider } from '../i18n/LanguageContext'
import { OrganizationContext, type OrganizationContextValue } from '../organizations/OrganizationContext'
import { AgentsPage } from '../pages/agents/AgentsPage'
import { CreateAgentPage } from '../pages/agents/CreateAgentPage'
import type { Agent } from '../types/agent'
import type { Organization } from '../types/organization'

vi.mock('../api/agents', () => ({
  agentsApi: { list: vi.fn(), create: vi.fn() },
}))

vi.mock('../api/organizations', () => ({
  organizationsApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn() },
}))

const ownerOrganization: Organization = {
  id: 7,
  name: 'Atlas Digital',
  slug: 'atlas-digital',
  owner_id: 3,
  current_user_role: 'owner',
  permissions: ['organization.view', 'agents.view', 'agents.create'],
}

const employeeOrganization: Organization = {
  id: 23,
  name: 'Support North',
  slug: 'support-north',
  owner_id: 12,
  current_user_role: 'employee',
  permissions: ['organization.view', 'agents.view'],
}

const managerOrganization: Organization = {
  ...employeeOrganization,
  current_user_role: 'manager',
  permissions: ['organization.view', 'agents.view', 'agents.create'],
}

const agents: Agent[] = [
  {
    id: 41,
    organization_id: 7,
    created_by: 3,
    name: 'Customer Support',
    description: 'Handles customer questions.',
    instructions: 'Answer accurately.',
    language: 'fr',
    tone: 'professional',
    status: 'active',
    created_at: '2026-09-29T10:00:00.000000Z',
    updated_at: '2026-09-29T10:00:00.000000Z',
  },
  {
    id: 42,
    organization_id: 7,
    created_by: 3,
    name: 'Draft Assistant',
    description: null,
    instructions: null,
    language: null,
    tone: 'concise',
    status: 'inactive',
    created_at: '2026-09-29T11:00:00.000000Z',
    updated_at: '2026-09-29T11:00:00.000000Z',
  },
]

const createdAgent: Agent = {
  id: 43,
  organization_id: 7,
  created_by: 3,
  name: 'Research Assistant',
  description: 'Finds reliable sources.',
  instructions: null,
  language: null,
  tone: null,
  status: 'inactive',
  created_at: '2026-10-03T10:00:00.000000Z',
  updated_at: '2026-10-03T10:00:00.000000Z',
}

const authenticated: AuthContextValue = {
  user: { id: 3, name: 'Owner User', email: 'owner@example.com' },
  isAuthenticated: true,
  isLoading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
}

const api = vi.mocked(agentsApi)
const organizations = vi.mocked(organizationsApi)

function RoutePath() {
  return <p>{useLocation().pathname}</p>
}

function renderAgentsRoute(path = '/organizations/7/agents', auth = authenticated) {
  return render(
    <LanguageProvider>
      <AuthContext.Provider value={auth}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/organizations/:organizationId/agents" element={<AgentsPage />} />
              <Route path="/organizations/:organizationId/agents/new" element={<CreateAgentPage />} />
            </Route>
            <Route path="/login" element={<p>Login destination</p>} />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>
    </LanguageProvider>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
  organizations.list.mockResolvedValue([ownerOrganization])
  api.list.mockResolvedValue(agents)
})

describe('agents route and navigation', () => {
  it('protects the agents page from unauthenticated access', async () => {
    renderAgentsRoute('/organizations/7/agents', { ...authenticated, user: null, isAuthenticated: false })

    expect(await screen.findByText('Login destination')).toBeInTheDocument()
    expect(api.list).not.toHaveBeenCalled()
  })

  it('protects the Agent Create page from unauthenticated access', async () => {
    renderAgentsRoute('/organizations/7/agents/new', { ...authenticated, user: null, isAuthenticated: false })

    expect(await screen.findByText('Login destination')).toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  it.each(['owner', 'admin', 'manager'] as const)('shows the Create Agent action for an authorized %s', async (role) => {
    organizations.list.mockResolvedValue([{ ...ownerOrganization, current_user_role: role }])
    renderAgentsRoute()

    const action = await screen.findByRole('link', { name: 'Create Agent' })
    expect(action).toHaveAttribute('href', '/organizations/7/agents/new')
    await userEvent.click(action)

    expect(await screen.findByRole('heading', { name: 'Create Agent' })).toBeInTheDocument()
    expect(screen.getByLabelText('Agent name')).toBeInTheDocument()
  })

  it('links Agents to the active organization when agents.view is granted', () => {
    const organizationContext: OrganizationContextValue = {
      organizations: [employeeOrganization],
      currentOrganization: employeeOrganization,
      isLoading: false,
      error: null,
      selectOrganization: vi.fn(),
      activateOrganization: vi.fn(),
      refreshOrganizations: vi.fn(),
    }

    render(
      <LanguageProvider>
        <AuthContext.Provider value={authenticated}>
          <OrganizationContext.Provider value={organizationContext}>
            <MemoryRouter><AppSidebar isOpen isMobile={false} onClose={vi.fn()} /></MemoryRouter>
          </OrganizationContext.Provider>
        </AuthContext.Provider>
      </LanguageProvider>,
    )

    expect(screen.getByRole('link', { name: 'Agents' })).toHaveAttribute('href', '/organizations/23/agents')
  })

  it('does not render the create form for a role without agents.create', async () => {
    organizations.list.mockResolvedValue([employeeOrganization])
    renderAgentsRoute('/organizations/23/agents/new')

    expect(await screen.findByRole('heading', { name: 'Agent creation is unavailable' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Agent name')).not.toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  it('keeps the Agent Create route aligned when the organization is switched', async () => {
    const selectOrganization = vi.fn()
    const organizationContext: OrganizationContextValue = {
      organizations: [ownerOrganization, managerOrganization],
      currentOrganization: ownerOrganization,
      isLoading: false,
      error: null,
      selectOrganization,
      activateOrganization: vi.fn(),
      refreshOrganizations: vi.fn(),
    }

    render(
      <LanguageProvider>
        <OrganizationContext.Provider value={organizationContext}>
          <MemoryRouter initialEntries={['/organizations/7/agents/new']}>
            <TopbarOrganizationSwitcher />
            <RoutePath />
          </MemoryRouter>
        </OrganizationContext.Provider>
      </LanguageProvider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Switch organization' }))
    await userEvent.click(screen.getByRole('option', { name: /Support North/ }))

    expect(selectOrganization).toHaveBeenCalledWith(23)
    expect(await screen.findByText('/organizations/23/agents/new')).toBeInTheDocument()
  })
})

describe('agents list', () => {
  it('shows a skeleton while agents are loading', async () => {
    api.list.mockReturnValue(new Promise(() => undefined))
    renderAgentsRoute()

    await waitFor(() => expect(api.list).toHaveBeenCalledWith(7))
    expect(screen.getByRole('status', { name: 'Loading agents' })).toBeInTheDocument()
  })

  it('shows real agent data, configuration summaries and statuses', async () => {
    renderAgentsRoute()

    expect(await screen.findByRole('heading', { name: 'Customer Support' })).toBeInTheDocument()
    expect(screen.getByText('Atlas Digital')).toBeInTheDocument()
    expect(screen.getByText('Handles customer questions.')).toBeInTheDocument()
    expect(screen.getByText('Active')).toBeInTheDocument()
    expect(screen.getByText('Inactive')).toBeInTheDocument()
    expect(screen.getByText('French')).toBeInTheDocument()
    expect(screen.getByText('Professional')).toBeInTheDocument()
    expect(screen.getByText('Concise')).toBeInTheDocument()
    expect(screen.getByText('2 agents')).toBeInTheDocument()
    expect(api.list).toHaveBeenCalledWith(7)
  })

  it('shows the empty state without mock data', async () => {
    api.list.mockResolvedValue([])
    renderAgentsRoute()

    expect(await screen.findByRole('heading', { name: 'No agents yet' })).toBeInTheDocument()
    expect(screen.queryByText('Customer Support')).not.toBeInTheDocument()
  })

  it('shows a safe API error and retries the agents request in place', async () => {
    api.list
      .mockRejectedValueOnce(new ApiError('The service is temporarily unavailable. Please try again later.', 500))
      .mockResolvedValueOnce(agents)
    renderAgentsRoute()

    expect(await screen.findByRole('alert')).toHaveTextContent('temporarily unavailable')
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

    expect(await screen.findByRole('heading', { name: 'Customer Support' })).toBeInTheDocument()
    expect(api.list).toHaveBeenCalledTimes(2)
    expect(api.list).toHaveBeenLastCalledWith(7)
  })

  it.each([
    [403, 'You do not have permission to perform this action.'],
    [404, 'The requested resource could not be found.'],
    [419, 'Your secure session could not be refreshed. Reload the page and try again.'],
    [429, 'Too many attempts. Please wait before trying again.'],
    [0, 'Impossible de contacter le serveur'],
  ])('renders the centralized message for status %s', async (status, message) => {
    api.list.mockRejectedValue(new ApiError(message, status))
    renderAgentsRoute()

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })

  it('allows an Employee with agents.view to read without exposing Create Agent', async () => {
    organizations.list.mockResolvedValue([employeeOrganization])
    api.list.mockResolvedValue(agents.map((agent) => ({ ...agent, organization_id: 23 })))
    renderAgentsRoute('/organizations/23/agents')

    expect(await screen.findByRole('heading', { name: 'Customer Support' })).toBeInTheDocument()
    expect(api.list).toHaveBeenCalledWith(23)
    expect(screen.queryByRole('link', { name: /create agent/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /create agent/i })).not.toBeInTheDocument()
  })

  it('uses the organizationId from the route instead of a stored tenant', async () => {
    window.localStorage.setItem('maw-active-organization-id', '7')
    organizations.list.mockResolvedValue([ownerOrganization, employeeOrganization])
    api.list.mockResolvedValue([])
    renderAgentsRoute('/organizations/23/agents')

    await waitFor(() => expect(api.list).toHaveBeenCalledWith(23))
    expect(api.list).not.toHaveBeenCalledWith(7)
    expect(screen.getByText('Support North')).toBeInTheDocument()
    await waitFor(() => expect(window.localStorage.getItem('maw-active-organization-id')).toBe('23'))
  })
})

describe('Agent creation', () => {
  it('renders only the backend-supported creation fields', async () => {
    renderAgentsRoute('/organizations/7/agents/new')

    expect(await screen.findByRole('heading', { name: 'Create Agent' })).toBeInTheDocument()
    expect(screen.getByLabelText('Agent name')).toBeInTheDocument()
    expect(screen.getByLabelText('Description (optional)')).toBeInTheDocument()
    expect(screen.queryByLabelText(/status/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/language/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/tone/i)).not.toBeInTheDocument()
  })

  it('validates required and maximum-length fields before submitting', async () => {
    renderAgentsRoute('/organizations/7/agents/new')

    await screen.findByRole('heading', { name: 'Create Agent' })
    await userEvent.click(screen.getByRole('button', { name: 'Create Agent' }))
    expect(screen.getByText('Agent name is required.')).toBeInTheDocument()
    expect(screen.getByLabelText('Agent name')).toHaveAttribute('aria-invalid', 'true')

    fireEvent.change(screen.getByLabelText('Agent name'), { target: { value: 'a'.repeat(151) } })
    await userEvent.click(screen.getByRole('button', { name: 'Create Agent' }))
    expect(screen.getByText('Agent name must not exceed 150 characters.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Agent name'), { target: { value: 'Valid Agent' } })
    fireEvent.change(screen.getByLabelText('Description (optional)'), { target: { value: 'a'.repeat(5001) } })
    await userEvent.click(screen.getByRole('button', { name: 'Create Agent' }))
    expect(screen.getByText('Description must not exceed 5,000 characters.')).toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  it('submits the exact payload for the route organization and redirects with feedback', async () => {
    api.create.mockResolvedValue(createdAgent)
    api.list.mockResolvedValue([...agents, createdAgent])
    renderAgentsRoute('/organizations/7/agents/new')

    await userEvent.type(await screen.findByLabelText('Agent name'), '  Research Assistant  ')
    await userEvent.type(screen.getByLabelText('Description (optional)'), '  Finds reliable sources.  ')
    await userEvent.click(screen.getByRole('button', { name: 'Create Agent' }))

    expect(api.create).toHaveBeenCalledWith(7, {
      name: 'Research Assistant',
      description: 'Finds reliable sources.',
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Agent created successfully.')
    expect(await screen.findByRole('heading', { name: 'Research Assistant' })).toBeInTheDocument()
    expect(api.list).toHaveBeenCalledWith(7)
  })

  it('maps Laravel 422 validation errors to their fields', async () => {
    api.create.mockRejectedValue(new ApiError('The given data was invalid.', 422, {
      name: ['The name has already been taken.'],
      description: ['The description must not be greater than 5000 characters.'],
    }))
    renderAgentsRoute('/organizations/7/agents/new')

    await userEvent.type(await screen.findByLabelText('Agent name'), 'Existing Agent')
    await userEvent.click(screen.getByRole('button', { name: 'Create Agent' }))

    expect(await screen.findByText('The name has already been taken.')).toBeInTheDocument()
    expect(screen.getByText('The description must not be greater than 5000 characters.')).toBeInTheDocument()
    expect(screen.getByLabelText('Agent name')).toHaveAttribute('aria-describedby', 'agent-name-error')
    expect(screen.getByLabelText('Description (optional)')).toHaveAttribute('aria-describedby', 'agent-description-error')
  })

  it.each([
    [401, 'Your session has expired. Please sign in again.'],
    [403, 'You do not have permission to perform this action.'],
    [404, 'The requested resource could not be found.'],
    [419, 'Your secure session could not be refreshed. Reload the page and try again.'],
    [429, 'Too many attempts. Please wait before trying again.'],
    [500, 'The service is temporarily unavailable. Please try again later.'],
    [0, 'Impossible de contacter le serveur'],
  ])('shows a safe creation error for status %s', async (status, message) => {
    api.create.mockRejectedValue(new ApiError(message, status))
    renderAgentsRoute('/organizations/7/agents/new')

    await userEvent.type(await screen.findByLabelText('Agent name'), 'Safe Failure')
    await userEvent.click(screen.getByRole('button', { name: 'Create Agent' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
    expect(screen.getByRole('button', { name: 'Create Agent' })).toBeEnabled()
  })

  it('prevents duplicate submissions while creation is pending', async () => {
    let resolveCreate: (agent: Agent) => void = () => undefined
    api.create.mockReturnValue(new Promise((resolve) => { resolveCreate = resolve }))
    api.list.mockResolvedValue([createdAgent])
    renderAgentsRoute('/organizations/7/agents/new')

    await userEvent.type(await screen.findByLabelText('Agent name'), 'Research Assistant')
    const submitButton = screen.getByRole('button', { name: 'Create Agent' })
    const form = submitButton.closest('form')
    expect(form).not.toBeNull()
    fireEvent.submit(form!)
    fireEvent.submit(form!)

    expect(api.create).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Creating Agent…' })).toBeDisabled()

    resolveCreate(createdAgent)
    expect(await screen.findByRole('heading', { name: 'Research Assistant' })).toBeInTheDocument()
  })

  it('uses the active route tenant even when another organization was stored', async () => {
    window.localStorage.setItem('maw-active-organization-id', '7')
    organizations.list.mockResolvedValue([ownerOrganization, managerOrganization])
    api.create.mockResolvedValue({ ...createdAgent, organization_id: 23 })
    api.list.mockResolvedValue([])
    renderAgentsRoute('/organizations/23/agents/new')

    await userEvent.type(await screen.findByLabelText('Agent name'), 'Tenant-bound Agent')
    await userEvent.click(screen.getByRole('button', { name: 'Create Agent' }))

    expect(api.create).toHaveBeenCalledWith(23, {
      name: 'Tenant-bound Agent',
      description: null,
    })
    expect(api.create).not.toHaveBeenCalledWith(7, expect.anything())
    await waitFor(() => expect(window.localStorage.getItem('maw-active-organization-id')).toBe('23'))
    expect(await screen.findByRole('heading', { name: 'No agents yet' })).toBeInTheDocument()
  })
})
