import type { ReactNode } from 'react'
import { SimTag } from './ui/badge.tsx'

export function ChartFrame({ title, subtitle, simulated = false, children, height = 280 }: { title: string; subtitle?: string; simulated?: boolean; children: ReactNode; height?: number }) {
  return (
    <section className="rounded-xl border border-line bg-surface shadow-card">
      <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
        </div>
        {simulated ? <SimTag /> : null}
      </div>
      <div className="p-3" style={{ height }}>{children}</div>
    </section>
  )
}

export const axisTick = { fill: '#6b6b73', fontSize: 11 }
export const gridColor = '#e7e7eb'
