import { formatPercent } from '../utils/format.ts'

export function FillGauge({ value, label }: { value: number | null; label: string }) {
  const width = value == null ? 0 : Math.max(0, Math.min(100, value))
  const color = width < 25 ? '#c72e3a' : width < 40 ? '#b85c12' : '#0f766e'
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
        <span className="truncate font-medium">{label}</span>
        <span className="tabular-nums text-muted">{formatPercent(value)}</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-canvas" role="img" aria-label={`${label} ${formatPercent(value)}`}>
        <div className="h-full rounded-full" style={{ width: `${width}%`, background: color }} />
      </div>
    </div>
  )
}
