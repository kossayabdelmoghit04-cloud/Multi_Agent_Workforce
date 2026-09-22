import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ThemeToggle } from '../auth/ThemeToggle'
import { OrganizationSwitcher } from './OrganizationSwitcher'

export function OrganizationLayout({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return <main className="min-h-screen bg-[var(--color-bg)] px-4 py-8 text-[var(--color-text)] sm:py-12">
    <ThemeToggle />
    <section className="mx-auto w-full max-w-4xl">
      <nav aria-label="Breadcrumb" className="mb-8">
        <Link to="/dashboard" className="text-sm font-semibold text-[var(--color-primary)] hover:brightness-125 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--color-focus)]">← Dashboard</Link>
      </nav>
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-[var(--color-primary)]">Organizations</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-[var(--color-text-muted)]">{description}</p>}
        </div>
        {action}
      </header>
      <div className="mt-6 max-w-md"><OrganizationSwitcher navigateToOrganization /></div>
      <div className="mt-8">{children}</div>
    </section>
  </main>
}
