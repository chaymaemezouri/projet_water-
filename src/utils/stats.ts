export interface DescriptiveStats {
  count: number
  min: number | null
  max: number | null
  mean: number | null
}

/** Moyenne arithmétique des valeurs disponibles. Ce n'est pas un indicateur réglementaire. */
export function descriptive(values: number[]): DescriptiveStats {
  const finite = values.filter((value) => Number.isFinite(value))
  if (finite.length === 0) return { count: 0, min: null, max: null, mean: null }
  const sum = finite.reduce((total, value) => total + value, 0)
  return {
    count: finite.length,
    min: Math.min(...finite),
    max: Math.max(...finite),
    mean: sum / finite.length,
  }
}

/** Corrélation de Pearson. Une corrélation n'établit pas une causalité. */
export function pearson(xs: number[], ys: number[]): number | null {
  const n = Math.min(xs.length, ys.length)
  if (n < 5) return null
  let sumX = 0
  let sumY = 0
  for (let index = 0; index < n; index += 1) {
    sumX += xs[index] ?? 0
    sumY += ys[index] ?? 0
  }
  const meanX = sumX / n
  const meanY = sumY / n
  let num = 0
  let denX = 0
  let denY = 0
  for (let index = 0; index < n; index += 1) {
    const dx = (xs[index] ?? 0) - meanX
    const dy = (ys[index] ?? 0) - meanY
    num += dx * dy
    denX += dx * dx
    denY += dy * dy
  }
  const den = Math.sqrt(denX * denY)
  if (den === 0) return null
  return num / den
}

export interface ForecastPoint {
  step: number
  label: string
  value: number
  low: number
  high: number
  kind: 'history' | 'forecast'
}

/**
 * Extrapolation linéaire de démonstration. Ce n'est pas un modèle scientifique validé.
 * La bande d'incertitude est un écart simulé, pas un intervalle de confiance statistique.
 */
export function demoLinearForecast(values: number[], labels: string[], horizon: number): ForecastPoint[] {
  const n = values.length
  if (n === 0) return []
  let sumX = 0
  let sumY = 0
  let sumXY = 0
  let sumXX = 0
  for (let index = 0; index < n; index += 1) {
    const y = values[index] ?? 0
    sumX += index
    sumY += y
    sumXY += index * y
    sumXX += index * index
  }
  const den = n * sumXX - sumX * sumX
  const slope = den === 0 ? 0 : (n * sumXY - sumX * sumY) / den
  const intercept = (sumY - slope * sumX) / n
  const residuals = values.map((value, index) => Math.abs(value - (intercept + slope * index)))
  const spread = residuals.reduce((total, value) => total + value, 0) / n
  const history: ForecastPoint[] = values.map((value, index) => ({
    step: index,
    label: labels[index] ?? String(index),
    value,
    low: value,
    high: value,
    kind: 'history',
  }))
  const future: ForecastPoint[] = []
  for (let step = 1; step <= horizon; step += 1) {
    const index = n - 1 + step
    const value = intercept + slope * index
    const band = Math.max(spread, Math.abs(value) * 0.05) * (1 + step / horizon)
    future.push({
      step: index,
      label: `+${step} j`,
      value,
      low: value - band,
      high: value + band,
      kind: 'forecast',
    })
  }
  return [...history, ...future]
}
