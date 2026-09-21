import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { organizationInvitationsApi } from '../api/organizationInvitations'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext'
import { OrganizationInvitations } from '../components/organizations/OrganizationInvitations'
import { InvitationLinkPage } from '../pages/InvitationLinkPage'
import { InvitationsPage } from '../pages/InvitationsPage'
import type { Organization, OrganizationInvitation, OrganizationRole } from '../types/organization'

vi.mock('../api/organizationInvitations', () => ({
  organizationInvitationsApi: {
    listForOrganization: vi.fn(), create: vi.fn(), cancel: vi.fn(), received: vi.fn(),
    get: vi.fn(), accept: vi.fn(), decline: vi.fn(),
  },
}))

const api = vi.mocked(organizationInvitationsApi)
const user = { id: 12, name: 'Invited User', email: 'invitee@example.com' }
const auth: AuthContextValue = { user, isAuthenticated: true, isLoading: false, login: vi.fn(), register: vi.fn(), logout: vi.fn(), refreshUser: vi.fn() }

const invitationPermissions = [
  'organization.view', 'organization.members.view', 'organization.update',
  'organization.members.add', 'organization.members.remove', 'organization.members.update_role',
  'organization.invitations.view', 'organization.invitations.create', 'organization.invitations.cancel',
] as const

function organization(role: OrganizationRole): Organization {
  return {
    id: 7, name: 'Atlas Digital', slug: 'atlas-digital', owner_id: 3, current_user_role: role,
    permissions: role === 'owner' || role === 'admin'
      ? [...invitationPermissions]
      : ['organization.view', 'organization.members.view'],
  }
}

const pendingInvitation: OrganizationInvitation = {
  id: 41,
  organization: { id: 7, name: 'Atlas Digital', slug: 'atlas-digital' },
  email: user.email,
  role: 'employee',
  status: 'pending',
  expires_at: '2099-09-28T12:00:00.000Z',
  is_expired: false,
  created_at: '2026-09-21T12:00:00.000Z',
  invited_by: { id: 3, name: 'Owner' },
}

function renderOrganizationInvitations(role: OrganizationRole) {
  return render(<MemoryRouter><OrganizationInvitations organization={organization(role)} /></MemoryRouter>)
}

function renderPage(element: React.ReactNode, path = '/invitations') {
  return render(<AuthContext.Provider value={auth}><MemoryRouter initialEntries={[path]}><Routes><Route path="/invitations" element={element} /><Route path="/invitations/:token" element={element} /><Route path="/organizations/:organizationId" element={<p>Organization destination</p>} /><Route path="/login" element={<p>Login destination</p>} /></Routes></MemoryRouter></AuthContext.Provider>)
}

beforeEach(() => {
  vi.clearAllMocks()
  api.listForOrganization.mockResolvedValue([])
  api.received.mockResolvedValue([])
})

describe('organization invitation management', () => {
  it('shows the owner form with admin, manager and employee roles', async () => {
    renderOrganizationInvitations('owner')
    const selector = await screen.findByLabelText('Role')
    expect(screen.getByRole('button', { name: 'Send invitation' })).toBeInTheDocument()
    expect(selector).toHaveTextContent('Administrator')
    expect(selector).toHaveTextContent('Manager')
    expect(selector).toHaveTextContent('Employee')
  })

  it('shows the admin form with only manager and employee roles', async () => {
    renderOrganizationInvitations('admin')
    const selector = await screen.findByLabelText('Role')
    expect(selector).not.toHaveTextContent('Administrator')
    expect(selector).toHaveTextContent('Manager')
    expect(selector).toHaveTextContent('Employee')
  })

  it.each(['manager', 'employee'] as const)('does not show invitation management to a %s', (role) => {
    renderOrganizationInvitations(role)
    expect(screen.queryByRole('button', { name: 'Send invitation' })).not.toBeInTheDocument()
    expect(api.listForOrganization).not.toHaveBeenCalled()
  })

  it('creates a normalized invitation and updates the list', async () => {
    api.create.mockResolvedValue(pendingInvitation)
    renderOrganizationInvitations('owner')
    await userEvent.type(await screen.findByLabelText('Email address'), '  INVITEE@example.com ')
    await userEvent.selectOptions(screen.getByLabelText('Role'), 'employee')
    await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }))
    expect(api.create).toHaveBeenCalledWith(7, { email: 'invitee@example.com', role: 'employee' })
    expect(await screen.findByText('Invitation sent to invitee@example.com.')).toBeInTheDocument()
  })

  it('shows duplicate and validation errors', async () => {
    api.create
      .mockRejectedValueOnce(new ApiError('Conflict', 409))
      .mockRejectedValueOnce(new ApiError('Validation failed', 422, { email: ['The email is invalid.'] }))
    renderOrganizationInvitations('owner')
    const input = await screen.findByLabelText('Email address')
    await userEvent.type(input, 'invitee@example.com')
    await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('already a member or already has a pending invitation')
    await userEvent.click(screen.getByRole('button', { name: 'Send invitation' }))
    expect(await screen.findByText('The email is invalid.')).toBeInTheDocument()
  })

  it('lists and cancels an invitation', async () => {
    api.listForOrganization.mockResolvedValue([pendingInvitation])
    api.cancel.mockResolvedValue(null)
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    renderOrganizationInvitations('owner')
    expect(await screen.findByText(user.email)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: `Cancel ${user.email}` }))
    expect(api.cancel).toHaveBeenCalledWith(7, pendingInvitation.id)
    expect(await screen.findByText(`Invitation for ${user.email} was cancelled.`)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Cancel ${user.email}` })).not.toBeInTheDocument()
  })

  it('renders loading, empty and API error states', async () => {
    api.listForOrganization.mockReturnValueOnce(new Promise(() => undefined))
    const first = renderOrganizationInvitations('owner')
    expect(screen.getByRole('status')).toHaveTextContent('Loading invitations')
    first.unmount()

    api.listForOrganization.mockResolvedValueOnce([])
    const second = renderOrganizationInvitations('owner')
    expect(await screen.findByText('No invitations yet.')).toBeInTheDocument()
    second.unmount()

    api.listForOrganization.mockRejectedValueOnce(new ApiError('Unavailable', 500))
    renderOrganizationInvitations('owner')
    expect(await screen.findByRole('alert')).toHaveTextContent('Unavailable')
  })

  it('prevents double submission while creation is pending', async () => {
    api.create.mockReturnValue(new Promise(() => undefined))
    renderOrganizationInvitations('owner')
    await userEvent.type(await screen.findByLabelText('Email address'), 'invitee@example.com')
    const button = screen.getByRole('button', { name: 'Send invitation' })
    fireEvent.click(button)
    fireEvent.click(button)
    expect(api.create).toHaveBeenCalledTimes(1)
    expect(await screen.findByRole('button', { name: 'Sending...' })).toBeDisabled()
  })
})

describe('received invitations', () => {
  it('shows an empty state', async () => {
    renderPage(<InvitationsPage />)
    expect(await screen.findByText('You have no invitations.')).toBeInTheDocument()
  })

  it('lists and accepts an invitation then links to the organization', async () => {
    api.received.mockResolvedValue([pendingInvitation])
    api.accept.mockResolvedValue({ ...pendingInvitation, status: 'accepted' })
    renderPage(<InvitationsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Accept' }))
    expect(api.accept).toHaveBeenCalledWith(pendingInvitation.id)
    expect(await screen.findByText('You joined Atlas Digital.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open organization' })).toBeInTheDocument()
  })

  it('declines an invitation and removes active actions', async () => {
    api.received.mockResolvedValue([pendingInvitation])
    api.decline.mockResolvedValue({ ...pendingInvitation, status: 'declined' })
    renderPage(<InvitationsPage />)
    await userEvent.click(await screen.findByRole('button', { name: 'Decline' }))
    expect(api.decline).toHaveBeenCalledWith(pendingInvitation.id)
    expect(await screen.findByText('Invitation from Atlas Digital declined.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument()
  })

  it('does not show actions for an expired invitation', async () => {
    api.received.mockResolvedValue([{ ...pendingInvitation, is_expired: true }])
    renderPage(<InvitationsPage />)
    expect(await screen.findByText(/expired/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Accept' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Decline' })).not.toBeInTheDocument()
  })

  it('shows received-list API errors and retry', async () => {
    api.received.mockRejectedValue(new ApiError('Service unavailable', 500))
    renderPage(<InvitationsPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Service unavailable')
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument()
  })
})

describe('email invitation link', () => {
  it('loads a token and accepts without storing it locally', async () => {
    api.get.mockResolvedValue(pendingInvitation)
    api.accept.mockResolvedValue({ ...pendingInvitation, status: 'accepted' })
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem')
    renderPage(<InvitationLinkPage />, '/invitations/secret-token')
    await userEvent.click(await screen.findByRole('button', { name: 'Accept' }))
    expect(api.get).toHaveBeenCalledWith('secret-token')
    expect(api.accept).toHaveBeenCalledWith('secret-token')
    expect(storageSpy).not.toHaveBeenCalled()
  })
})
