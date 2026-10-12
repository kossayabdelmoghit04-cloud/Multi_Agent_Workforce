import { useEffect } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { agentsApi } from '../../api/agents'
import { AgentForm } from '../../components/agents/AgentForm'
import { AlertTriangleIcon, RobotIcon } from '../../components/common/Icons'
import { useLanguage } from '../../i18n/LanguageContext'
import { useOrganizations } from '../../organizations/OrganizationContext'
import { hasOrganizationPermission, organizationPermissions } from '../../permissions/organizationPermissions'
import type { CreateAgentPayload } from '../../types/agent'

export function CreateAgentPage() {
  const { organizationId } = useParams()
  const navigate = useNavigate()
  const { t } = useLanguage()
  const {
    organizations,
    currentOrganization,
    isLoading,
    error,
    selectOrganization,
    refreshOrganizations,
  } = useOrganizations()
  const parsedOrganizationId = Number(organizationId)
  const validOrganizationId = Number.isSafeInteger(parsedOrganizationId) && parsedOrganizationId > 0
    ? parsedOrganizationId
    : null
  const organization = validOrganizationId === null
    ? undefined
    : organizations.find((item) => item.id === validOrganizationId)

  useEffect(() => {
    if (!organization || currentOrganization?.id === organization.id) return
    const frame = requestAnimationFrame(() => selectOrganization(organization.id))
    return () => cancelAnimationFrame(frame)
  }, [currentOrganization?.id, organization, selectOrganization])

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl" role="status" aria-busy="true" aria-label={t('agents.create.loading')}>
        <div className="card h-80 animate-pulse" aria-hidden="true" />
      </div>
    )
  }

  if (error && !organization) {
    return (
      <section className="card mx-auto max-w-3xl p-6" aria-labelledby="agent-create-context-error-title">
        <div role="alert" className="flex items-start gap-3">
          <AlertTriangleIcon size={22} className="mt-0.5 flex-shrink-0 text-status-error" />
          <div>
            <h1 id="agent-create-context-error-title" className="font-bold ui-text-primary">{t('agents.create.contextErrorTitle')}</h1>
            <p className="mt-1 text-sm ui-text-secondary">{error.message}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void refreshOrganizations().catch(() => undefined)}
          className="mt-5 rounded-lg border ui-border-strong px-4 py-2 text-sm font-semibold ui-text-primary ui-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
        >
          {t('common.retry')}
        </button>
      </section>
    )
  }

  if (!organization) {
    return (
      <section className="card mx-auto max-w-3xl p-6 text-center sm:p-8" aria-labelledby="agent-create-not-found-title">
        <AlertTriangleIcon size={32} className="mx-auto text-status-warning" />
        <h1 id="agent-create-not-found-title" className="mt-4 text-xl font-bold ui-text-primary">{t('agents.organizationNotFound')}</h1>
        <p className="mt-2 text-sm ui-text-secondary">{t('agents.organizationNotFoundDescription')}</p>
        <Link className="mt-5 inline-flex font-semibold text-[var(--color-primary)]" to="/organizations">{t('agents.backToOrganizations')}</Link>
      </section>
    )
  }

  const activeOrganizationId = organization.id
  const agentsPath = `/organizations/${activeOrganizationId}/agents`

  if (!hasOrganizationPermission(organization, organizationPermissions.createAgents)) {
    return (
      <section className="card mx-auto max-w-3xl p-6 text-center sm:p-8" aria-labelledby="agent-create-forbidden-title">
        <AlertTriangleIcon size={32} className="mx-auto text-status-warning" />
        <h1 id="agent-create-forbidden-title" className="mt-4 text-xl font-bold ui-text-primary">{t('agents.create.forbiddenTitle')}</h1>
        <p className="mt-2 text-sm ui-text-secondary">{t('agents.create.forbiddenDescription')}</p>
        <Link className="mt-5 inline-flex font-semibold text-[var(--color-primary)]" to={agentsPath}>{t('agents.create.backToAgents')}</Link>
      </section>
    )
  }

  async function createAgent(payload: CreateAgentPayload) {
    await agentsApi.create(activeOrganizationId, payload)
    navigate(agentsPath, {
      replace: true,
      state: { message: t('agents.create.success') },
    })
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6" aria-labelledby="agent-create-title">
      <header className="animate-slide-up">
        <div className="flex items-center gap-2 text-blue-400">
          <RobotIcon size={16} />
          <p className="text-xs font-semibold uppercase tracking-widest">{organization.name}</p>
        </div>
        <h1 id="agent-create-title" className="mt-1 text-2xl font-bold tracking-tight ui-text-primary sm:text-3xl">{t('agents.create.title')}</h1>
        <p className="mt-1 text-sm ui-text-secondary">{t('agents.create.description')}</p>
      </header>

      <div className="card min-w-0 p-5 sm:p-8">
        <AgentForm key={activeOrganizationId} onSubmit={createAgent} />
        <Link
          to={agentsPath}
          className="mt-5 inline-flex min-h-11 items-center rounded-lg px-1 text-sm font-semibold ui-text-secondary hover:text-[var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
        >
          {t('agents.create.cancel')}
        </Link>
      </div>
    </section>
  )
}
