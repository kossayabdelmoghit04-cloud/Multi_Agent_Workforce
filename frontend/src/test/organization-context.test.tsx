import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { organizationsApi } from '../api/organizations'
import { OrganizationSwitcher } from '../components/organizations/OrganizationSwitcher'
import { useOrganizations } from '../organizations/OrganizationContext'
import { ACTIVE_ORGANIZATION_STORAGE_KEY, OrganizationProvider } from '../organizations/OrganizationProvider'
import type { Organization } from '../types/organization'

vi.mock('../api/organizations', () => ({
  organizationsApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn() },
}))

const api = vi.mocked(organizationsApi)
const adminOrganization: Organization = {
  id: 1,
  name: 'Organization A',
  slug: 'organization-a',
  owner_id: 10,
  current_user_role: 'admin',
  permissions: ['organization.view', 'organization.update', 'organization.members.view'],
}
const employeeOrganization: Organization = {
  id: 2,
  name: 'Organization B',
  slug: 'organization-b',
  owner_id: 20,
  current_user_role: 'employee',
  permissions: ['organization.view', 'organization.members.view'],
}
const managerOrganization: Organization = {
  id: 3,
  name: 'Organization C',
  slug: 'organization-c',
  owner_id: 30,
  current_user_role: 'manager',
  permissions: ['organization.view'],
}

function ContextProbe() {
  const context = useOrganizations()
  return <div>
    <p data-testid="count">{context.organizations.length}</p>
    <p data-testid="current">{context.currentOrganization?.name ?? 'none'}</p>
    <p data-testid="role">{context.currentOrganization?.current_user_role ?? 'none'}</p>
    <p data-testid="permissions">{context.currentOrganization?.permissions.join(',') ?? 'none'}</p>
    <p data-testid="error">{context.error?.status ?? 'none'}</p>
    <p data-testid="error-message">{context.error?.message ?? 'none'}</p>
    <button type="button" onClick={() => void context.refreshOrganizations().catch(() => undefined)}>Refresh organizations</button>
  </div>
}

function RouteProbe() {
  const { organizationId } = useParams()
  return <p data-testid="route-organization">{organizationId ?? 'none'}</p>
}

function renderContext() {
  const content = <><OrganizationSwitcher navigateToOrganization /><ContextProbe /><RouteProbe /></>
  return render(<MemoryRouter initialEntries={['/']}><OrganizationProvider><Routes><Route path="/" element={content} /><Route path="/organizations/:organizationId" element={content} /></Routes></OrganizationProvider></MemoryRouter>)
}

beforeEach(() => {
  vi.clearAllMocks()
  window.localStorage.clear()
})

describe('active organization context', () => {
  it('loads an explicit no-organization state', async () => {
    api.list.mockResolvedValue([])
    renderContext()

    expect(await screen.findByText('No active organization')).toBeInTheDocument()
    expect(screen.getByTestId('count')).toHaveTextContent('0')
    expect(screen.getByTestId('current')).toHaveTextContent('none')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBeNull()
  })

  it('automatically selects and persists the only accessible organization', async () => {
    api.list.mockResolvedValue([adminOrganization])
    renderContext()

    expect(await screen.findByLabelText('Active organization')).toHaveTextContent('Organization A')
    expect(screen.getByTestId('role')).toHaveTextContent('admin')
    expect(screen.getByTestId('permissions')).toHaveTextContent('organization.update')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('1')
  })

  it('restores a server-confirmed organization from browser storage', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '2')
    api.list.mockResolvedValue([adminOrganization, employeeOrganization])
    renderContext()

    expect(await screen.findByLabelText('Active organization')).toHaveValue('2')
    expect(screen.getByTestId('current')).toHaveTextContent('Organization B')
    expect(screen.getByTestId('role')).toHaveTextContent('employee')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('2')
  })

  it('selects and persists the first accessible organization when no preference exists', async () => {
    api.list.mockResolvedValue([adminOrganization, employeeOrganization])
    renderContext()

    expect(await screen.findByTestId('current')).toHaveTextContent('Organization A')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('1')
  })

  it('switches organizations, route, role and permissions together', async () => {
    api.list.mockResolvedValue([adminOrganization, employeeOrganization])
    renderContext()

    const switcher = await screen.findByLabelText('Active organization')
    expect(screen.getByTestId('role')).toHaveTextContent('admin')
    expect(screen.getByTestId('permissions')).toHaveTextContent('organization.update')

    await userEvent.selectOptions(switcher, '2')

    expect(screen.getByTestId('current')).toHaveTextContent('Organization B')
    expect(screen.getByTestId('role')).toHaveTextContent('employee')
    expect(screen.getByTestId('permissions')).not.toHaveTextContent('organization.update')
    expect(screen.getByTestId('route-organization')).toHaveTextContent('2')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('2')
  })

  it('discards an inaccessible remembered organization and chooses an accessible fallback', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '999')
    api.list.mockResolvedValue([adminOrganization])
    renderContext()

    expect(await screen.findByTestId('current')).toHaveTextContent('Organization A')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('1')
  })

  it('uses the first API organization as the deterministic fallback among multiple choices', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '1')
    api.list.mockResolvedValue([employeeOrganization, managerOrganization])
    renderContext()

    expect(await screen.findByTestId('current')).toHaveTextContent('Organization B')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('2')
  })

  it('rejects an organization preference left by a different user', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '1')
    api.list.mockResolvedValue([employeeOrganization])
    renderContext()

    expect(await screen.findByTestId('current')).toHaveTextContent('Organization B')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('2')
  })

  it('revalidates access and drops a selected organization removed by the server', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '2')
    api.list.mockResolvedValueOnce([adminOrganization, employeeOrganization]).mockResolvedValueOnce([adminOrganization])
    renderContext()
    expect(await screen.findByTestId('current')).toHaveTextContent('Organization B')

    await userEvent.click(screen.getByRole('button', { name: 'Refresh organizations' }))

    await waitFor(() => expect(screen.getByTestId('current')).toHaveTextContent('Organization A'))
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('1')
  })

  it('clears the active organization when runtime access is lost without a fallback', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '1')
    api.list.mockResolvedValueOnce([adminOrganization]).mockResolvedValueOnce([])
    renderContext()
    expect(await screen.findByTestId('current')).toHaveTextContent('Organization A')

    await userEvent.click(screen.getByRole('button', { name: 'Refresh organizations' }))

    await waitFor(() => expect(screen.getByTestId('current')).toHaveTextContent('none'))
    expect(screen.getByTestId('count')).toHaveTextContent('0')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBeNull()
  })

  it('selects a newly available organization after an empty successful response', async () => {
    api.list.mockResolvedValueOnce([]).mockResolvedValueOnce([managerOrganization])
    renderContext()
    expect(await screen.findByTestId('current')).toHaveTextContent('none')

    await userEvent.click(screen.getByRole('button', { name: 'Refresh organizations' }))

    await waitFor(() => expect(screen.getByTestId('current')).toHaveTextContent('Organization C'))
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('3')
  })

  it('preserves the last confirmed organization after a network error', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '1')
    api.list
      .mockResolvedValueOnce([adminOrganization])
      .mockRejectedValueOnce(new ApiError('Unable to reach the server'))
    renderContext()
    expect(await screen.findByTestId('current')).toHaveTextContent('Organization A')

    await userEvent.click(screen.getByRole('button', { name: 'Refresh organizations' }))

    await waitFor(() => expect(screen.getByTestId('error-message')).toHaveTextContent('Unable to reach the server'))
    expect(screen.getByTestId('count')).toHaveTextContent('1')
    expect(screen.getByTestId('current')).toHaveTextContent('Organization A')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('1')
  })

  it('preserves the last confirmed organization after a server error', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '1')
    api.list
      .mockResolvedValueOnce([adminOrganization])
      .mockRejectedValueOnce(new ApiError('Server error', 500))
    renderContext()
    expect(await screen.findByTestId('current')).toHaveTextContent('Organization A')

    await userEvent.click(screen.getByRole('button', { name: 'Refresh organizations' }))

    await waitFor(() => expect(screen.getByTestId('error')).toHaveTextContent('500'))
    expect(screen.getByTestId('count')).toHaveTextContent('1')
    expect(screen.getByTestId('current')).toHaveTextContent('Organization A')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('1')
  })

  it('ignores an older organization response that resolves after a newer refresh', async () => {
    let resolveOlder!: (organizations: Organization[]) => void
    let resolveNewer!: (organizations: Organization[]) => void
    const older = new Promise<Organization[]>((resolve) => { resolveOlder = resolve })
    const newer = new Promise<Organization[]>((resolve) => { resolveNewer = resolve })
    api.list
      .mockResolvedValueOnce([adminOrganization])
      .mockReturnValueOnce(older)
      .mockReturnValueOnce(newer)
    renderContext()
    expect(await screen.findByTestId('current')).toHaveTextContent('Organization A')

    const refresh = screen.getByRole('button', { name: 'Refresh organizations' })
    await userEvent.click(refresh)
    await userEvent.click(refresh)
    resolveNewer([employeeOrganization])

    await waitFor(() => expect(screen.getByTestId('current')).toHaveTextContent('Organization B'))
    resolveOlder([adminOrganization])
    await older
    expect(screen.getByTestId('current')).toHaveTextContent('Organization B')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('2')
  })

  it('clears tenant state when the organization list returns 401', async () => {
    window.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '2')
    api.list.mockRejectedValue(new ApiError('Session expired', 401))
    renderContext()

    expect(await screen.findByTestId('error')).toHaveTextContent('401')
    expect(screen.getByTestId('current')).toHaveTextContent('none')
    expect(window.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBeNull()
  })
})
