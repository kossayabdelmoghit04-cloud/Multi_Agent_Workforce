import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export function OrganizationLayout({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return <main className="min-h-screen bg-slate-950 px-4 py-8 text-slate-100 sm:py-12">
    <section className="mx-auto w-full max-w-4xl">
      <nav aria-label="Breadcrumb" className="mb-8">
        <Link to="/dashboard" className="text-sm font-semibold text-cyan-400 hover:text-cyan-300 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-300">← Dashboard</Link>
      </nav>
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-400">Organizations</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
          {description && <p className="mt-2 max-w-2xl text-slate-400">{description}</p>}
        </div>
        {action}
      </header>
      <div className="mt-8">{children}</div>
    </section>
  </main>
}
