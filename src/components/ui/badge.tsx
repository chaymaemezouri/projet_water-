import type { ReactNode } from 'react'
import { cn } from '../../utils/cn.ts'

const tones = {
  neutral: 'border-line bg-canvas text-muted',
  brand: 'border-brand/20 bg-brand-soft text-brand',
  quality: 'border-quality/20 bg-quality-soft text-quality',
  storage: 'border-storage/20 bg-storage-soft text-storage',
  ok: 'border-ok/20 bg-ok-soft text-ok',
  warn: 'border-warn/20 bg-warn-soft text-warn',
  danger: 'border-danger/20 bg-danger-soft text-danger',
}

export function Badge({ tone = 'neutral', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={cn('inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>
}

export function SimTag() {
  return <span className="inline-flex items-center rounded-full border border-line bg-canvas px-2 py-0.5 text-xs font-medium text-muted">Simulé</span>
}

export function FutureTag() {
  return <span className="inline-flex items-center rounded-full border border-line bg-surface px-2 py-0.5 text-xs font-medium text-muted">Version ultérieure</span>
}
