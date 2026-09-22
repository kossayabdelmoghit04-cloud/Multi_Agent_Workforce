import { Link, useNavigate } from 'react-router-dom'
import { organizationsApi } from '../../api/organizations'
import { ApiError } from '../../api/client'
import { OrganizationForm } from '../../components/organizations/OrganizationForm'
import { OrganizationLayout } from '../../components/organizations/OrganizationLayout'
import { useOrganizations } from '../../organizations/OrganizationContext'

export function CreateOrganizationPage() {
  const navigate = useNavigate()
  const { activateOrganization } = useOrganizations()
  return <OrganizationLayout title="Create an organization" description="Choose a name. The permanent slug is generated securely by the server.">
    <section className="max-w-xl rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8">
      <OrganizationForm submitLabel="Create organization" submittingLabel="Creating..." onSubmit={async (name) => {
        try {
          const organization = await organizationsApi.create({ name })
          activateOrganization(organization)
          navigate(`/organizations/${organization.id}`, { replace: true, state: { message: 'Organization created.' } })
        } catch (caught) {
          if (caught instanceof ApiError && caught.status === 401) { navigate('/login', { replace: true }); return }
          throw caught
        }
      }} />
      <Link to="/organizations" className="mt-5 inline-block text-sm font-semibold text-slate-400 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">Cancel</Link>
    </section>
  </OrganizationLayout>
}
