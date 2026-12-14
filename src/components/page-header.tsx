import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { crumbsFor } from '../config/navigation.ts'

export function PageHeader({
  title,
  description,
  actions,
  extra,
}: {
  title: string
  description?: string
  actions?: ReactNode
  extra?: ReactNode
}) {
  const { pathname } = useLocation()
  const crumbs = crumbsFor(pathname)
  return (
    <div className="mb-5">
      <nav aria-label="Fil d'Ariane" className="mb-2 text-xs text-muted">
        <ol className="flex flex-wrap items-center gap-1">
          <li><Link to="/" className="hover:text-brand">Accueil</Link></li>
          {crumbs.map((crumb) => (
            <li key={crumb.label} className="flex items-center gap-1">
              <span aria-hidden="true">/</span>
              {crumb.to ? <Link to={crumb.to} className="hover:text-brand">{crumb.label}</Link> : <span className="text-ink">{crumb.label}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-3xl">
          <h1 className="font-serif text-2xl font-semibold text-ink">{title}</h1>
          {description ? <p className="mt-1 text-sm leading-6 text-muted">{description}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {extra ? <div className="mt-3">{extra}</div> : null}
    </div>
  )
}

export function KpiCard({ label, value, hint, tone = 'default' }: { label: string; value: string; hint?: string; tone?: 'default' | 'danger' | 'warn' | 'storage' | 'quality' }) {
  const color = tone === 'danger' ? 'text-danger' : tone === 'warn' ? 'text-warn' : tone === 'storage' ? 'text-storage' : tone === 'quality' ? 'text-quality' : 'text-ink'
  return (
    <article className="rounded-xl border border-line bg-surface px-4 py-3 shadow-card">
      <p className="text-xs font-medium text-muted">{label}</p>
      <p className={`mt-1 font-serif text-xl font-semibold tabular-nums ${color}`}>{value}</p>
      {hint ? <p className="mt-1 text-xs leading-5 text-muted">{hint}</p> : null}
    </article>
  )
}

export function Panel({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-line bg-surface shadow-card ${className}`}>
      {title ? (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-sm font-semibold">{title}</h2>
          {action}
        </div>
      ) : null}
      <div className="p-4">{children}</div>
    </section>
  )
}

export function EmptyState({ title, text }: { title: string; text?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center">
      <span className="mx-auto mb-3 block h-1 w-10 rounded-full bg-ink/15" aria-hidden="true" />
      <p className="font-semibold">{title}</p>
      {text ? <p className="mt-1 text-sm text-muted">{text}</p> : null}
    </div>
  )
}

export function Notice({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-5 text-muted">{children}</p>
}
