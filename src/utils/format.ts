const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 })
const dateFormat = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})
const dateTimeFormat = new Intl.DateTimeFormat('fr-FR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatNumber(value: number, digits = 0): string {
  return new Intl.NumberFormat('fr-FR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value)
}

export function formatCompact(value: number): string {
  return numberFormat.format(value)
}

/** Affiche un volume en m³, avec une lecture en hm³ lorsque le volume est grand. 1 hm³ = 1 000 000 m³. */
export function formatVolume(m3: number): string {
  const abs = Math.abs(m3)
  if (abs >= 1_000_000) return `${formatNumber(m3 / 1_000_000, 2)} hm³`
  if (abs >= 10_000) return `${formatNumber(m3, 0)} m³`
  return `${formatNumber(m3, 0)} m³`
}

export function formatVolumePair(m3: number): string {
  if (Math.abs(m3) >= 1_000_000) {
    return `${formatNumber(m3 / 1_000_000, 2)} hm³ (${formatNumber(m3, 0)} m³)`
  }
  return `${formatNumber(m3, 0)} m³`
}

export function formatPercent(value: number | null, digits = 1): string {
  if (value == null || !Number.isFinite(value)) return '—'
  return `${formatNumber(value, digits)} %`
}

export function formatDate(iso: string): string {
  const d = new Date(iso.length <= 10 ? `${iso}T00:00:00Z` : iso)
  if (Number.isNaN(d.getTime())) return iso
  return dateFormat.format(d)
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return dateTimeFormat.format(d)
}

export function formatLevel(meters: number): string {
  return `${formatNumber(meters, 2)} m`
}
