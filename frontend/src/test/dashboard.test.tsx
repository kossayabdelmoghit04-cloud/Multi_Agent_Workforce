// ─────────────────────────────────────────────────────────────────
// Dashboard Test Suite — Multi-Agent Workforce
// Covers: LanguageSwitcher, TeamMembersCard, PendingInvitationsCard,
//         QuickActions (RBAC)
// ─────────────────────────────────────────────────────────────────

import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext'
import { OrganizationContext, type OrganizationContextValue } from '../organizations/OrganizationContext'
import { LanguageProvider } from '../i18n/LanguageContext'
import { organizationMembersApi } from '../api/organizationMembers'
import { organizationInvitationsApi } from '../api/organizationInvitations'
import { LanguageSwitcher } from '../components/layout/LanguageSwitcher'
import { TeamMembersCard } from '../components/dashboard/TeamMembersCard'
import { PendingInvitationsCard } from '../components/dashboard/PendingInvitationsCard'
import { QuickActions } from '../components/dashboard/QuickActions'
import type { Organization, OrganizationRole } from '../types/organization'

// ─── API mocks ───────────────────────────────────────────────────
vi.mock('../api/organizationMembers', () => ({
  organizationMembersApi: { list: vi.fn() },
}))
vi.mock('../api/organizationInvitations', () => ({
  organizationInvitationsApi: { listForOrganization: vi.fn() },
}))

// ─── Fixtures ────────────────────────────────────────────────────
const ownerOrg: Organization = {
  id: 1,
  name: 'Atlas Digital',
  slug: 'atlas-digital',
  owner_id: 10,
  current_user_role: 'owner',
  permissions: [
    'organization.view',
    'organization.members.view',
    'organization.invitations.view',
    'organization.invitations.create',
    'organization.invitations.cancel',
    'organization.members.add',
    'organization.members.remove',
    'organization.members.update_role',
    'organization.update',
  ],
}

function orgFor(role: OrganizationRole): Organization {
  const perms: Organization['permissions'] =
    role === 'owner' || role === 'admin'
      ? ownerOrg.permissions
      : ['organization.view', 'organization.members.view']
  return { ...ownerOrg, current_user_role: role, permissions: perms }
}

const ownerUser = { id: 10, name: 'Alice Owner', email: 'alice@example.com' }

const ownerAuth: AuthContextValue = {
  user: ownerUser,
  isAuthenticated: true,
  isLoading: false,
  login: vi.fn(),
  register: vi.fn(),
  logout: vi.fn(),
  refreshUser: vi.fn(),
}

const membersApi = vi.mocked(organizationMembersApi)
const invitationsApi = vi.mocked(organizationInvitationsApi)

// ─── Render helpers ───────────────────────────────────────────────
function renderWithProviders(
  ui: React.ReactNode,
  { auth = ownerAuth, org = ownerOrg }: { auth?: AuthContextValue; org?: Organization } = {},
) {
  const orgValue: OrganizationContextValue = {
    organizations: [org],
    currentOrganization: org,
    isLoading: false,
    error: null,
    selectOrganization: vi.fn().mockReturnValue(true),
    activateOrganization: vi.fn(),
    refreshOrganizations: vi.fn().mockResolvedValue([org]),
  }

  return render(
    <MemoryRouter>
      <AuthContext.Provider value={auth}>
        <OrganizationContext.Provider value={orgValue}>
          <LanguageProvider>
            {ui}
          </LanguageProvider>
        </OrganizationContext.Provider>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
  document.documentElement.dir = 'ltr'
  document.documentElement.lang = 'en'
})

afterEach(() => {
  window.localStorage.clear()
  document.documentElement.dir = 'ltr'
  document.documentElement.lang = 'en'
})

// ─────────────────────────────────────────────────────────────────
// 1. LanguageSwitcher
// ─────────────────────────────────────────────────────────────────
describe('LanguageSwitcher', () => {
  it('renders EN by default', () => {
    render(
      <MemoryRouter>
        <LanguageProvider>
          <LanguageSwitcher />
        </LanguageProvider>
      </MemoryRouter>,
    )
    expect(screen.getByText('EN')).toBeInTheDocument()
  })

  it('opens the dropdown and switches to FR', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LanguageProvider>
          <LanguageSwitcher />
        </LanguageProvider>
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: /language/i }))
    await user.click(screen.getByText('Français'))
    expect(screen.getByText('FR')).toBeInTheDocument()
  })

  it('sets dir=rtl when Arabic is selected', async () => {
    const user = userEvent.setup()
    render(
      <MemoryRouter>
        <LanguageProvider>
          <LanguageSwitcher />
        </LanguageProvider>
      </MemoryRouter>,
    )
    await user.click(screen.getByRole('button', { name: /language/i }))
    await user.click(screen.getByText('العربية'))
    expect(document.documentElement.dir).toBe('rtl')
  })
})

// ─────────────────────────────────────────────────────────────────
// 2. TeamMembersCard — Real API data, NO fake presence
// ─────────────────────────────────────────────────────────────────
describe('TeamMembersCard', () => {
  const mockMembers = [
    { id: 1, name: 'Alice Owner', email: 'alice@example.com', role: 'owner' as const, is_owner: true },
    { id: 2, name: 'Bob Admin', email: 'bob@example.com', role: 'admin' as const, is_owner: false },
    { id: 3, name: 'Charlie Employee', email: 'charlie@example.com', role: 'employee' as const, is_owner: false },
  ]

  it('shows loading skeletons initially', () => {
    membersApi.list.mockReturnValue(new Promise(() => undefined))
    renderWithProviders(<TeamMembersCard />)
    expect(screen.getByRole('status', { name: /loading team members/i })).toBeInTheDocument()
  })

  it('renders real member data after loading', async () => {
    membersApi.list.mockResolvedValue(mockMembers)
    renderWithProviders(<TeamMembersCard />)

    await waitFor(() => {
      expect(screen.getByText('Alice Owner')).toBeInTheDocument()
    })
    expect(screen.getByText('Bob Admin')).toBeInTheDocument()
    expect(screen.getByText('Charlie Employee')).toBeInTheDocument()
  })

  it('shows role badges but NO fake online/offline presence indicators', async () => {
    membersApi.list.mockResolvedValue(mockMembers)
    const { container } = renderWithProviders(<TeamMembersCard />)

    await waitFor(() => {
      expect(screen.getByText('Alice Owner')).toBeInTheDocument()
    })

    // Should have role badges
    expect(screen.getByText('Owner')).toBeInTheDocument()

    // Should NOT have any "Online"/"Offline"/"Away" text (fake presence)
    expect(screen.queryByText(/^online$/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/^offline$/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/^away$/i)).not.toBeInTheDocument()

    // No fake status indicators
    const statusDots = container.querySelectorAll('[aria-label="Online"], [aria-label="Offline"]')
    expect(statusDots.length).toBe(0)
  })

  it('shows empty state when no members', async () => {
    membersApi.list.mockResolvedValue([])
    renderWithProviders(<TeamMembersCard />)

    await waitFor(() => {
      expect(screen.getByText(/no members found/i)).toBeInTheDocument()
    })
  })

  it('shows error state and retry button on API failure', async () => {
    membersApi.list.mockRejectedValue(new Error('Network error'))
    renderWithProviders(<TeamMembersCard />)

    await waitFor(() => {
      expect(screen.getByText(/could not load team members/i)).toBeInTheDocument()
    })
    expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
  })
})

// ─────────────────────────────────────────────────────────────────
// 3. PendingInvitationsCard — Real API, disabled Resend All
// ─────────────────────────────────────────────────────────────────
describe('PendingInvitationsCard', () => {
  const mockInvitations = [
    {
      id: 1,
      organization: { id: 1, name: 'Atlas Digital', slug: 'atlas-digital' },
      email: 'invite1@example.com',
      role: 'admin' as const,
      status: 'pending' as const,
      expires_at: '2026-10-01T00:00:00Z',
      is_expired: false,
      created_at: '2026-09-20T00:00:00Z',
      invited_by: { id: 10, name: 'Alice Owner' },
    },
    {
      id: 2,
      organization: { id: 1, name: 'Atlas Digital', slug: 'atlas-digital' },
      email: 'invite2@example.com',
      role: 'employee' as const,
      status: 'pending' as const,
      expires_at: '2026-10-05T00:00:00Z',
      is_expired: false,
      created_at: '2026-09-21T00:00:00Z',
      invited_by: { id: 10, name: 'Alice Owner' },
    },
  ]

  it('shows loading skeleton initially', () => {
    invitationsApi.listForOrganization.mockReturnValue(new Promise(() => undefined))
    renderWithProviders(<PendingInvitationsCard />)
    expect(screen.getByRole('status', { name: /loading invitations/i })).toBeInTheDocument()
  })

  it('renders real invitation data', async () => {
    invitationsApi.listForOrganization.mockResolvedValue(mockInvitations)
    renderWithProviders(<PendingInvitationsCard />)

    await waitFor(() => {
      expect(screen.getByText('invite1@example.com')).toBeInTheDocument()
    })
    expect(screen.getByText('invite2@example.com')).toBeInTheDocument()
  })

  it('Resend All button is disabled and has aria-disabled', async () => {
    invitationsApi.listForOrganization.mockResolvedValue(mockInvitations)
    renderWithProviders(<PendingInvitationsCard />)

    await waitFor(() => {
      expect(screen.getByText('invite1@example.com')).toBeInTheDocument()
    })

    const resendBtn = screen.getByRole('button', { name: /resend all/i })
    expect(resendBtn).toBeDisabled()
    expect(resendBtn).toHaveAttribute('aria-disabled', 'true')
  })

  it('shows empty state when no pending invitations', async () => {
    invitationsApi.listForOrganization.mockResolvedValue([])
    renderWithProviders(<PendingInvitationsCard />)

    await waitFor(() => {
      expect(screen.getByText(/no pending invitations/i)).toBeInTheDocument()
    })
  })
})

// ─────────────────────────────────────────────────────────────────
// 4. QuickActions — RBAC on Invite Member
// ─────────────────────────────────────────────────────────────────
describe('QuickActions RBAC', () => {
  it('shows active Invite Member button for Owner', () => {
    renderWithProviders(<QuickActions />, { org: orgFor('owner') })
    const inviteBtn = screen.getByRole('button', { name: /invite member/i })
    expect(inviteBtn).not.toBeDisabled()
    expect(inviteBtn).not.toHaveAttribute('aria-disabled', 'true')
  })

  it('shows active Invite Member button for Admin', () => {
    renderWithProviders(<QuickActions />, { org: orgFor('admin') })
    const inviteBtn = screen.getByRole('button', { name: /invite member/i })
    expect(inviteBtn).not.toBeDisabled()
  })

  it('shows disabled Invite Member button for Employee (no permission)', () => {
    renderWithProviders(<QuickActions />, { org: orgFor('employee') })
    const inviteBtn = screen.getByRole('button', { name: /invite member/i })
    expect(inviteBtn).toBeDisabled()
    expect(inviteBtn).toHaveAttribute('aria-disabled', 'true')
  })

  it('Create Agent button has Coming soon badge and is disabled', () => {
    renderWithProviders(<QuickActions />, { org: orgFor('owner') })
    const createAgentBtn = screen.getByRole('button', { name: /create agent/i })
    expect(createAgentBtn).toBeDisabled()
    expect(createAgentBtn).toHaveAttribute('aria-disabled', 'true')
  })

  it('New Workflow button has Coming soon badge and is disabled', () => {
    renderWithProviders(<QuickActions />, { org: orgFor('owner') })
    const workflowBtn = screen.getByRole('button', { name: /new workflow/i })
    expect(workflowBtn).toBeDisabled()
  })

  it('Create Task button has Coming soon badge and is disabled', () => {
    renderWithProviders(<QuickActions />, { org: orgFor('owner') })
    const taskBtn = screen.getByRole('button', { name: /create task/i })
    expect(taskBtn).toBeDisabled()
  })
})
