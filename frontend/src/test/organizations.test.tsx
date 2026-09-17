import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { organizationsApi } from '../api/organizations'
import { AuthContext, type AuthContextValue } from '../auth/AuthContext'
import { ProtectedRoute } from '../auth/ProtectedRoute'
import { CreateOrganizationPage } from '../pages/organizations/CreateOrganizationPage'
import { OrganizationDetailsPage } from '../pages/organizations/OrganizationDetailsPage'
import { OrganizationsPage } from '../pages/organizations/OrganizationsPage'

vi.mock('../api/organizations', () => ({
  organizationsApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn() },
}))

const organization = { id: 7, name: 'Atlas Digital', slug: 'atlas-digital', owner_id: 3 }
const api = vi.mocked(organizationsApi)

function renderAt(element: React.ReactNode, path: string) {
  return render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/organizations" element={element} /><Route path="/organizations/new" element={element} /><Route path="/organizations/:organizationId" element={element} /><Route path="/login" element={<p>Login destination</p>} /></Routes></MemoryRouter>)
}

beforeEach(() => vi.clearAllMocks())

describe('organizations list', () => {
  it('shows organizations loaded from the API', async () => {
    api.list.mockResolvedValue([organization])
    renderAt(<OrganizationsPage />, '/organizations')
    expect(await screen.findByRole('heading', { name: organization.name })).toBeInTheDocument()
    expect(screen.getByText(organization.slug)).toBeInTheDocument()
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
    render(<MemoryRouter initialEntries={['/organizations/new']}><Routes><Route path="/organizations/new" element={<CreateOrganizationPage />} /><Route path="/organizations/:organizationId" element={<p>Created destination</p>} /></Routes></MemoryRouter>)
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
})

describe('route protection', () => {
  it('redirects an unauthenticated user to login', async () => {
    const auth: AuthContextValue = { user: null, isAuthenticated: false, isLoading: false, login: vi.fn(), register: vi.fn(), logout: vi.fn(), refreshUser: vi.fn() }
    render(<AuthContext.Provider value={auth}><MemoryRouter initialEntries={['/organizations']}><Routes><Route element={<ProtectedRoute />}><Route path="/organizations" element={<p>Private organizations</p>} /></Route><Route path="/login" element={<p>Login destination</p>} /></Routes></MemoryRouter></AuthContext.Provider>)
    await waitFor(() => expect(screen.getByText('Login destination')).toBeInTheDocument())
    expect(screen.queryByText('Private organizations')).not.toBeInTheDocument()
  })
})
