import type { ReactNode } from 'react'
import { AuthBackground } from './AuthBackground'
import { BrandLogo } from './BrandLogo'
import { ThemeToggle } from './ThemeToggle'

export function AuthLayout({ eyebrow, title, description, children, footer }: { eyebrow: string; title: string; description: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <main className="auth-shell">
      <AuthBackground />
      <ThemeToggle />
      <div className="auth-stage">
        <div className="auth-logo-wrap"><BrandLogo /></div>
        <section className="auth-card" aria-labelledby="auth-title">
          <header className="auth-card__header">
            <p className="auth-eyebrow">{eyebrow}</p>
            <h1 id="auth-title">{title}</h1>
            <p className="auth-description">{description}</p>
          </header>
          <div className="auth-card__content">{children}</div>
          {footer && <footer className="auth-card__footer">{footer}</footer>}
        </section>
        <p className="auth-trust"><span aria-hidden="true">●</span> Secure session powered by Laravel Sanctum</p>
      </div>
    </main>
  )
}
