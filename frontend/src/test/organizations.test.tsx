import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { organizationsApi } from '../api/organizations'
import { organizationMembersApi } from '../api/organizationMembers'
import { organizationInvitationsApi } from '../api/organizationInvitations'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext'
import { ProtectedRoute } from '../auth/ProtectedRoute'
import { CreateOrganizationPage } from '../pages/organizations/CreateOrganizationPage'
import { OrganizationDetailsPage } from '../pages/organizations/OrganizationDetailsPage'
import { OrganizationsPage } from '../pages/organizations/OrganizationsPage'
import { OrganizationProvider } from '../organizations/OrganizationProvider'
import type { Organization, OrganizationRole } from '../types/organization'

vi.mock('../api/organizations', () => ({
  organizationsApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn() },
}))
vi.mock('../api/organizationMembers', () => ({
  organizationMembersApi: { list: vi.fn(), add: vi.fn(), updateRole: vi.fn(), remove: vi.fn() },
}))
vi.mock('../api/organizationInvitations', () => ({
  organizationInvitationsApi: { listForOrganization: vi.fn(), create: vi.fn(), cancel: vi.fn(), received: vi.fn(), get: vi.fn(), accept: vi.fn(), decline: vi.fn() },
}))

const readPermissions = ['organization.view', 'organization.members.view'] as const
const managementPermissions = [
  ...readPermissions,
  'organization.update',
  'organization.members.add',
  'organization.members.remove',
  'organization.members.update_role',
  'organization.invitations.view',
  'organization.invitations.create',
  'organization.invitations.cancel',
] as const

function organizationFor(role: OrganizationRole): Organization {
  return {
    id: 7,
    name: 'Atlas Digital',
    slug: 'atlas-digital',
    owner_id: 3,
    current_user_role: role,
    permissions: [...(role === 'owner' || role === 'admin' ? managementPermissions : readPermissions)],
  }
}

const organization = organizationFor('owner')
const owner = { id: 3, name: 'Organization Owner', email: 'owner@example.com' }
const ownerMember = { ...owner, role: 'owner' as const, is_owner: true }
const member = { id: 8, name: 'Team Member', email: 'member@example.com', role: 'employee' as const, is_owner: false }
const admin = { id: 9, name: 'Organization Admin', email: 'admin@example.com' }
const adminMember = { ...admin, role: 'admin' as const, is_owner: false }
const api = vi.mocked(organizationsApi)
const membersApi = vi.mocked(organizationMembersApi)
const invitationsApi = vi.mocked(organizationInvitationsApi)
const ownerAuth: AuthContextValue = { user: owner, isAuthenticated: true, isLoading: false, login: vi.fn(), register: vi.fn(), logout: vi.fn(), refreshUser: vi.fn() }

function renderAt(element: React.ReactNode, path: string, auth: AuthContextValue = ownerAuth) {
  return render(<AuthContext.Provider value={auth}><MemoryRouter initialEntries={[path]}><OrganizationProvider><Routes><Route path="/organizations" element={element} /><Route path="/organizations/new" element={element} /><Route path="/organizations/:organizationId" element={element} /><Route path="/login" element={<p>Login destination</p>} /></Routes></OrganizationProvider></MemoryRouter></AuthContext.Provider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
  api.list.mockResolvedValue([organization])
  membersApi.list.mockResolvedValue([ownerMember])
  invitationsApi.listForOrganization.mockResolvedValue([])
})

describe('organizations list', () => {
  it('shows organizations loaded from the API', async () => {
    api.list.mockResolvedValue([organization])
    renderAt(<OrganizationsPage />, '/organizations')
    expect(await screen.findByRole('heading', { name: organization.name })).toBeInTheDocument()
    expect(screen.getByText(organization.slug)).toBeInTheDocument()
    expect(screen.getAllByText('owner')).not.toHaveLength(0)
  })

  it('shows an organization where the user is a member', async () => {
    api.list.mockResolvedValue([organizationFor('manager')])
    renderAt(<OrganizationsPage />, '/organizations')
    expect(await screen.findByRole('heading', { name: organization.name })).toBeInTheDocument()
    expect(screen.getAllByText('manager')).not.toHaveLength(0)
  })

  it('shows an explicit empty state', async () => {
    api.list.mockResolvedValue([])
    renderAt(<OrganizationsPage />, '/organizations')
    expect(await screen.findByText('No organizations yet.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Create your first organization' })).toBeInTheDocument()
  })

  it('shows a loading state while the request is pending', () => {
    api.list.mockReturnValue(new Promise(() => undefined))
    renderAt(<OrganizationsPage />, '/organizations')
    expect(screen.getByText(/Loading/)).toBeInTheDocument()
  })

  it('shows a safe API error and supports retry', async () => {
    api.list.mockRejectedValueOnce(new ApiError('The service is temporarily unavailable. Please try again later.', 500)).mockResolvedValueOnce([organization])
    renderAt(<OrganizationsPage />, '/organizations')
    expect(await screen.findByRole('alert')).toHaveTextContent('temporarily unavailable')
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByText(organization.slug)).toBeInTheDocument()
  })
})

describe('organization creation', () => {
  it('validates the required name without calling the API', async () => {
    renderAt(<CreateOrganizationPage />, '/organizations/new')
    await userEvent.click(screen.getByRole('button', { name: 'Create organization' }))
    expect(screen.getByText('Organization name is required.')).toBeInTheDocument()
    expect(api.create).not.toHaveBeenCalled()
  })

  it('validates the 150 character maximum after trimming', async () => {
    renderAt(<CreateOrganizationPage />, '/organizations/new')
    fireEvent.change(screen.getByLabelText('Organization name'), { target: { value: 'a'.repeat(151) } })
    await userEvent.click(screen.getByRole('button', { name: 'Create organization' }))
    expect(screen.getByText('Organization name must not exceed 150 characters.')).toBeInTheDocument()
  })

  it('creates with only the trimmed name and redirects', async () => {
    api.create.mockResolvedValue(organization)
    render(<AuthContext.Provider value={ownerAuth}><MemoryRouter initialEntries={['/organizations/new']}><OrganizationProvider><Routes><Route path="/organizations/new" element={<CreateOrganizationPage />} /><Route path="/organizations/:organizationId" element={<p>Created destination</p>} /></Routes></OrganizationProvider></MemoryRouter></AuthContext.Provider>)
    await userEvent.type(screen.getByLabelText('Organization name'), '  Atlas Digital  ')
    await userEvent.click(screen.getByRole('button', { name: 'Create organization' }))
    expect(await screen.findByText('Created destination')).toBeInTheDocument()
    expect(api.create).toHaveBeenCalledWith({ name: 'Atlas Digital' })
    expect(api.create).not.toHaveBeenCalledWith(expect.objectContaining({ owner_id: expect.anything(), slug: expect.anything() }))
  })

  it('shows a backend 422 error beside the name field', async () => {
    api.create.mockRejectedValue(new ApiError('The name field is required.', 422, { name: ['The name has already been rejected.'] }))
    renderAt(<CreateOrganizationPage />, '/organizations/new')
    await userEvent.type(screen.getByLabelText('Organization name'), 'Atlas')
    await userEvent.click(screen.getByRole('button', { name: 'Create organization' }))
    expect(await screen.findByText('The name has already been rejected.')).toBeInTheDocument()
  })
})

describe('organization details', () => {
  it('loads and displays an organization', async () => {
    api.get.mockResolvedValue(organization)
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    expect(await screen.findByRole('heading', { name: organization.name })).toBeInTheDocument()
    expect(screen.getByText(organization.slug)).toBeInTheDocument()
    expect(await screen.findByText(owner.email)).toBeInTheDocument()
  })

  it('renames with only name and keeps the server slug', async () => {
    api.get.mockResolvedValue(organization)
    api.update.mockResolvedValue({ ...organization, name: 'Atlas Digital Morocco' })
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    const input = await screen.findByLabelText('Organization name')
    await userEvent.clear(input)
    await userEvent.type(input, 'Atlas Digital Morocco')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(await screen.findByText('Organization name updated.')).toBeInTheDocument()
    expect(api.update).toHaveBeenCalledWith(7, { name: 'Atlas Digital Morocco' })
    expect(screen.getByText(organization.slug)).toBeInTheDocument()
  })

  it('allows an admin to rename the organization', async () => {
    const adminOrganization = organizationFor('admin')
    api.get.mockResolvedValue(adminOrganization)
    api.update.mockResolvedValue({ ...adminOrganization, name: 'Admin Renamed' })
    renderAt(<OrganizationDetailsPage />, '/organizations/7', { ...ownerAuth, user: admin })

    const input = await screen.findByLabelText('Organization name')
    await userEvent.clear(input)
    await userEvent.type(input, 'Admin Renamed')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))

    expect(api.update).toHaveBeenCalledWith(7, { name: 'Admin Renamed' })
  })

  it('shows backend validation errors when renaming', async () => {
    api.get.mockResolvedValue(organization)
    api.update.mockRejectedValue(new ApiError('Validation failed.', 422, { name: ['The name must not be greater than 150 characters.'] }))
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    await screen.findByLabelText('Organization name')
    await userEvent.click(screen.getByRole('button', { name: 'Save name' }))
    expect(await screen.findByText('The name must not be greater than 150 characters.')).toBeInTheDocument()
  })

  it('shows the neutral not-found state for a 404', async () => {
    api.get.mockRejectedValue(new ApiError('Something went wrong.', 404))
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    expect(await screen.findByRole('heading', { name: 'Organization not found' })).toBeInTheDocument()
  })

  it.each(['manager', 'employee'] as const)('gives %s read-only organization access', async (role) => {
    api.get.mockResolvedValue(organizationFor(role))
    membersApi.list.mockResolvedValue([ownerMember, member])
    const memberAuth = { ...ownerAuth, user: { id: member.id, name: member.name, email: member.email } }
    renderAt(<OrganizationDetailsPage />, '/organizations/7', memberAuth)
    expect(await screen.findByText(member.email)).toBeInTheDocument()
    expect(screen.getByText('Your role has read-only member access.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add member' })).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Rename organization' })).not.toBeInTheDocument()
  })
})

describe('organization members', () => {
  it('shows every role and only lets the owner edit non-owner roles', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.list.mockResolvedValue([ownerMember, member])
    renderAt(<OrganizationDetailsPage />, '/organizations/7')

    expect(await screen.findByText(owner.email)).toBeInTheDocument()
    expect(screen.getByText('Owner')).toBeInTheDocument()
    expect(screen.getAllByText('Employee').length).toBeGreaterThan(0)
    expect(screen.getByRole('combobox', { name: `Role for ${member.name}` })).toHaveValue('employee')
    expect(screen.queryByRole('combobox', { name: `Role for ${owner.name}` })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Save role for ${owner.name}` })).not.toBeInTheDocument()
  })

  it('limits admin controls to other managers and employees', async () => {
    const managerMember = { ...member, id: 10, name: 'Team Manager', role: 'manager' as const }
    const otherAdmin = { id: 11, name: 'Other Admin', email: 'other-admin@example.com', role: 'admin' as const, is_owner: false }
    api.get.mockResolvedValue(organizationFor('admin'))
    membersApi.list.mockResolvedValue([ownerMember, adminMember, otherAdmin, managerMember, member])
    renderAt(<OrganizationDetailsPage />, '/organizations/7', { ...ownerAuth, user: admin })

    expect(await screen.findByRole('button', { name: 'Add member' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Remove ${owner.name}` })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Remove ${admin.name}` })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Remove ${otherAdmin.name}` })).not.toBeInTheDocument()
    expect(await screen.findByRole('button', { name: `Remove ${managerMember.name}` })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Remove ${member.name}` })).toBeInTheDocument()

    const selector = screen.getByRole('combobox', { name: `Role for ${member.name}` })
    expect(selector).toHaveTextContent('Manager')
    expect(selector).toHaveTextContent('Employee')
    expect(selector).not.toHaveTextContent('Administrator')
  })

  it('shows the loading and empty states', async () => {
    api.get.mockResolvedValue(organization)
    let resolveMembers: (members: []) => void = () => undefined
    membersApi.list.mockReturnValue(new Promise((resolve) => { resolveMembers = resolve }))
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    expect(await screen.findByText('Loading members…')).toBeInTheDocument()
    resolveMembers([])
    expect(await screen.findByText('No members found.')).toBeInTheDocument()
  })

  it('adds an existing user and shows success', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.add.mockResolvedValue(member)
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    await userEvent.type(await screen.findByLabelText('Add an existing user'), String(member.id))
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }))
    expect(membersApi.add).toHaveBeenCalledWith(organization.id, { user_id: member.id })
    expect(await screen.findByText(`${member.name} was added to the organization.`)).toBeInTheDocument()
    expect(screen.getByText(member.email)).toBeInTheDocument()
  })

  it('confirms and removes a member', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.list.mockResolvedValue([ownerMember, member])
    membersApi.remove.mockResolvedValue(null)
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    await userEvent.click(await screen.findByRole('button', { name: `Remove ${member.name}` }))
    expect(window.confirm).toHaveBeenCalledWith(`Remove ${member.name} from this organization?`)
    expect(membersApi.remove).toHaveBeenCalledWith(organization.id, member.id)
    expect(await screen.findByText(`${member.name} was removed from the organization.`)).toBeInTheDocument()
    expect(screen.queryByText(member.email)).not.toBeInTheDocument()
  })

  it('updates a member role and shows success', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.list.mockResolvedValue([ownerMember, member])
    membersApi.updateRole.mockResolvedValue({ ...member, role: 'admin' })
    renderAt(<OrganizationDetailsPage />, '/organizations/7')

    const selector = await screen.findByRole('combobox', { name: `Role for ${member.name}` })
    await userEvent.selectOptions(selector, 'admin')
    await userEvent.click(screen.getByRole('button', { name: `Save role for ${member.name}` }))

    expect(membersApi.updateRole).toHaveBeenCalledWith(organization.id, member.id, { role: 'admin' })
    expect(await screen.findByText(`${member.name}’s role was updated to Administrator.`)).toBeInTheDocument()
    expect(selector).toHaveValue('admin')
  })

  it('shows role validation and authorization errors', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.list.mockResolvedValue([ownerMember, member])
    membersApi.updateRole
      .mockRejectedValueOnce(new ApiError('Validation failed.', 422, { role: ['The selected role is invalid.'] }))
      .mockRejectedValueOnce(new ApiError('Forbidden', 403))
    renderAt(<OrganizationDetailsPage />, '/organizations/7')

    const selector = await screen.findByRole('combobox', { name: `Role for ${member.name}` })
    await userEvent.selectOptions(selector, 'manager')
    await userEvent.click(screen.getByRole('button', { name: `Save role for ${member.name}` }))
    expect(await screen.findByText('The selected role is invalid.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: `Save role for ${member.name}` }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Your organization role does not allow this action.')
  })

  it('leaves expired-session navigation to the centralized auth guard', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.list.mockRejectedValue(new ApiError('Expired', 401))
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    expect(await screen.findByRole('heading', { name: 'Members' })).toBeInTheDocument()
    expect(screen.queryByText('Login destination')).not.toBeInTheDocument()
  })

  it('shows a scoped message and retry for a 404', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.list.mockRejectedValue(new ApiError('Missing', 404))
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    expect(await screen.findByRole('alert')).toHaveTextContent('no longer available')
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })

  it('handles 403 and 409 add errors', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.add
      .mockRejectedValueOnce(new ApiError('Forbidden', 403))
      .mockRejectedValueOnce(new ApiError('Conflict', 409))
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    const input = await screen.findByLabelText('Add an existing user')
    await userEvent.type(input, '8')
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Your organization role does not allow this action.')
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('already a member')
  })

  it('shows the user_id validation error from a 422 response', async () => {
    api.get.mockResolvedValue(organization)
    membersApi.add.mockRejectedValue(new ApiError('Validation failed.', 422, { user_id: ['The selected user does not exist.'] }))
    renderAt(<OrganizationDetailsPage />, '/organizations/7')
    await userEvent.type(await screen.findByLabelText('Add an existing user'), '999')
    await userEvent.click(screen.getByRole('button', { name: 'Add member' }))
    expect(await screen.findByText('The selected user does not exist.')).toBeInTheDocument()
  })
})

describe('route protection', () => {
  it('redirects an unauthenticated user to login', async () => {
    const auth: AuthContextValue = { user: null, isAuthenticated: false, isLoading: false, login: vi.fn(), register: vi.fn(), logout: vi.fn(), refreshUser: vi.fn() }
    render(<AuthContext.Provider value={auth}><MemoryRouter initialEntries={['/organizations']}><Routes><Route element={<ProtectedRoute />}><Route path="/organizations" element={<p>Private organizations</p>} /></Route><Route path="/login" element={<p>Login destination</p>} /></Routes></MemoryRouter></AuthContext.Provider>)
    await waitFor(() => expect(screen.getByText('Login destination')).toBeInTheDocument())
    expect(screen.queryByText('Private organizations')).not.toBeInTheDocument()
  })
})
