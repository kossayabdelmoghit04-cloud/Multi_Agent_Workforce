import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { agentsApi } from '../../api/agents'
import { ApiError } from '../../api/client'
import { FormAlert } from '../../components/auth/FormAlert'
import { AlertTriangleIcon, PlusIcon, RobotIcon } from '../../components/common/Icons'
import { Skeleton } from '../../components/common/Skeleton'
import { useLanguage } from '../../i18n/LanguageContext'
import { useOrganizations } from '../../organizations/OrganizationContext'
import { hasOrganizationPermission, organizationPermissions } from '../../permissions/organizationPermissions'
import type { Agent } from '../../types/agent'

function AgentListSkeleton() {
  const { t } = useLanguage()

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" role="status" aria-busy="true" aria-label={t('agents.loading')}>
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="card p-5" aria-hidden="true">
          <div className="flex items-start justify-between gap-4">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-6 w-16" />
          </div>
          <Skeleton className="mt-4 h-4 w-full" />
          <Skeleton className="mt-2 h-4 w-4/5" />
          <div className="mt-5 flex gap-2">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-6 w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function AgentsPage() {
  const { organizationId } = useParams()
  const location = useLocation()
  const { t } = useLanguage()
  const {
    organizations,
    currentOrganization,
    isLoading: organizationsLoading,
    error: organizationsError,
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
  const [agents, setAgents] = useState<Agent[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const latestRequestId = useRef(0)
  const successMessage = (location.state as { message?: string } | null)?.message

  const loadAgents = useCallback(async () => {
    if (!organization) return
    const requestId = ++latestRequestId.current
    setIsLoading(true)
    setError(null)
    try {
      const result = await agentsApi.list(organization.id)
      if (requestId === latestRequestId.current) setAgents(result)
    } catch (caught) {
      if (requestId !== latestRequestId.current) return
      setAgents([])
      setError(caught instanceof ApiError
        ? caught
        : new ApiError(t('agents.errorFallback')))
    } finally {
      if (requestId === latestRequestId.current) setIsLoading(false)
    }
  }, [organization, t])

  useEffect(() => {
    if (!organization || currentOrganization?.id === organization.id) return
    // Keep the shared tenant context aligned with a directly visited tenant URL.
    const frame = requestAnimationFrame(() => selectOrganization(organization.id))
    return () => cancelAnimationFrame(frame)
  }, [currentOrganization?.id, organization, selectOrganization])

  useEffect(() => {
    // Initial and tenant-change fetching is the purpose of this effect.
    // oxlint-disable-next-line react/set-state-in-effect
    void loadAgents()
    return () => { latestRequestId.current += 1 }
  }, [loadAgents])

  if (organizationsLoading) {
    return <div className="max-w-[1600px] mx-auto"><AgentListSkeleton /></div>
  }

  if (organizationsError && !organization) {
    return (
      <section className="max-w-[1600px] mx-auto card p-6" aria-labelledby="agents-context-error-title">
        <div role="alert" className="flex items-start gap-3">
          <AlertTriangleIcon size={22} className="mt-0.5 flex-shrink-0 text-status-error" />
          <div>
            <h1 id="agents-context-error-title" className="font-bold ui-text-primary">{t('agents.errorTitle')}</h1>
            <p className="mt-1 text-sm ui-text-secondary">{organizationsError.message}</p>
          </div>
        </div>
        <button type="button" onClick={() => void refreshOrganizations().catch(() => undefined)} className="mt-5 rounded-lg border ui-border-strong px-4 py-2 text-sm font-semibold ui-text-primary ui-hover">
          {t('common.retry')}
        </button>
      </section>
    )
  }

  if (!organization) {
    return (
      <section className="max-w-[1600px] mx-auto card p-6 sm:p-8 text-center" aria-labelledby="agents-not-found-title">
        <AlertTriangleIcon size={32} className="mx-auto text-status-warning" />
        <h1 id="agents-not-found-title" className="mt-4 text-xl font-bold ui-text-primary">{t('agents.organizationNotFound')}</h1>
        <p className="mt-2 text-sm ui-text-secondary">{t('agents.organizationNotFoundDescription')}</p>
        <Link className="mt-5 inline-flex font-semibold text-[var(--color-primary)]" to="/organizations">{t('agents.backToOrganizations')}</Link>
      </section>
    )
  }

  return (
    <section className="max-w-[1600px] mx-auto space-y-6" aria-labelledby="agents-page-title">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between animate-slide-up">
        <div>
          <div className="flex items-center gap-2 text-blue-400">
            <RobotIcon size={16} />
            <p className="text-xs font-semibold uppercase tracking-widest">{organization.name}</p>
          </div>
          <h1 id="agents-page-title" className="mt-1 text-2xl sm:text-3xl font-bold ui-text-primary tracking-tight">{t('agents.title')}</h1>
          <p className="mt-1 text-sm ui-text-secondary">{t('agents.description')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {!isLoading && !error && (
            <p className="text-sm font-medium ui-text-muted" aria-live="polite">
              {t(agents.length === 1 ? 'agents.countOne' : 'agents.countMany', { count: agents.length })}
            </p>
          )}
          {hasOrganizationPermission(organization, organizationPermissions.createAgents) && (
            <Link
              to={`/organizations/${organization.id}/agents/new`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--color-primary-strong)] px-4 py-2 text-sm font-bold text-white transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-focus)]"
            >
              <PlusIcon size={17} />
              {t('agents.create.action')}
            </Link>
          )}
        </div>
      </header>

      <FormAlert message={successMessage} success />

      {isLoading ? <AgentListSkeleton /> : error ? (
        <div role="alert" className="card p-6">
          <div className="flex items-start gap-3">
            <AlertTriangleIcon size={22} className="mt-0.5 flex-shrink-0 text-status-error" />
            <div>
              <h2 className="font-bold ui-text-primary">{t('agents.errorTitle')}</h2>
              <p className="mt-1 text-sm ui-text-secondary">{error.message}</p>
            </div>
          </div>
          <button type="button" onClick={() => void loadAgents()} className="mt-5 rounded-lg border ui-border-strong px-4 py-2 text-sm font-semibold ui-text-primary ui-hover">
            {t('common.retry')}
          </button>
        </div>
      ) : agents.length === 0 ? (
        <div className="card border-dashed p-8 sm:p-12 text-center">
          <div className="mx-auto grid h-12 w-12 place-items-center rounded-xl ui-surface-soft text-blue-400"><RobotIcon size={24} /></div>
          <h2 className="mt-4 text-xl font-bold ui-text-primary">{t('agents.emptyTitle')}</h2>
          <p className="mt-2 text-sm ui-text-secondary">{t('agents.emptyDescription')}</p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => (
            <li key={agent.id} className="card p-5 min-w-0">
              <article aria-labelledby={`agent-${agent.id}-name`}>
                <div className="flex items-start justify-between gap-4">
                  <h2 id={`agent-${agent.id}-name`} className="min-w-0 text-lg font-bold ui-text-primary break-words">{agent.name}</h2>
                  <span className={`badge ${agent.status === 'active' ? 'badge--completed' : 'badge--queued'}`}>
                    <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                    {t(agent.status === 'active' ? 'agents.status.active' : 'agents.status.inactive')}
                  </span>
                </div>
                {agent.description && <p className="mt-3 text-sm leading-6 ui-text-secondary break-words">{agent.description}</p>}
                {(agent.language || agent.tone) && (
                  <dl className="mt-5 flex flex-wrap gap-2 text-xs">
                    {agent.language && <div className="rounded-md ui-surface-soft px-2.5 py-1.5"><dt className="sr-only">{t('agents.language')}</dt><dd className="font-medium ui-text-secondary">{t(`agents.language.${agent.language}`)}</dd></div>}
                    {agent.tone && <div className="rounded-md ui-surface-soft px-2.5 py-1.5"><dt className="sr-only">{t('agents.tone')}</dt><dd className="font-medium ui-text-secondary">{t(`agents.tone.${agent.tone}`)}</dd></div>}
                  </dl>
                )}
              </article>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
