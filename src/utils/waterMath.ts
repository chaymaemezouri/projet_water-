import type { CapacityPoint, ComplianceVerdict } from '../types/domain.ts'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function roundTo(value: number, digits: number): number {
  const p = 10 ** digits
  return Math.round(value * p) / p
}

/** Répartit un total entier selon des poids, sans reste. Les parts sont exclusives. */
export function splitExact(total: number, weights: number[]): number[] {
  if (weights.length === 0) return []
  const roundedTotal = Math.max(0, Math.round(total))
  if (roundedTotal === 0) return weights.map(() => 0)
  const safe = weights.map((weight) => (Number.isFinite(weight) ? Math.max(0, weight) : 0))
  const weightSum = safe.reduce((sum, weight) => sum + weight, 0)
  if (weightSum <= 0) {
    const fallback = safe.map(() => 0)
    fallback[0] = roundedTotal
    return fallback
  }
  const parts = safe.map((weight) => Math.floor((roundedTotal * weight) / weightSum))
  let remainder = roundedTotal - parts.reduce((sum, part) => sum + part, 0)
  let index = 0
  while (remainder > 0 && index < roundedTotal + safe.length) {
    const slot = index % parts.length
    parts[slot] = (parts[slot] ?? 0) + 1
    remainder -= 1
    index += 1
  }
  while (remainder < 0) {
    const slot = parts.findIndex((part) => (part ?? 0) > 0)
    if (slot < 0) break
    parts[slot] = (parts[slot] ?? 0) - 1
    remainder += 1
  }
  return parts
}

export interface FillAssessment {
  rate: number | null
  valid: boolean
  reason: string | null
}

/** Taux de remplissage = volume stocké / capacité maximale × 100. */
export function assessFill(storedM3: number, capacityM3: number): FillAssessment {
  if (!Number.isFinite(storedM3) || !Number.isFinite(capacityM3)) {
    return { rate: null, valid: false, reason: 'Valeur non numérique' }
  }
  if (capacityM3 <= 0) {
    return { rate: null, valid: false, reason: 'Capacité maximale nulle ou négative' }
  }
  if (storedM3 < 0) {
    return { rate: null, valid: false, reason: 'Volume stocké négatif' }
  }
  const rate = (storedM3 / capacityM3) * 100
  if (storedM3 > capacityM3 + 0.5) {
    return { rate, valid: false, reason: 'Volume stocké supérieur à la capacité maximale' }
  }
  return { rate, valid: true, reason: null }
}

export function fillRate(storedM3: number, capacityM3: number): number | null {
  return assessFill(storedM3, capacityM3).rate
}

/**
 * Courbe de capacité non linéaire : le volume ne croît pas proportionnellement au niveau.
 * L'interpolation entre deux points de la courbe est linéaire, mais la courbe elle-même ne l'est pas.
 */
export function makeCapacityCurve(capacityM3: number, maxLevelM: number): CapacityPoint[] {
  const levelFractions = [0, 0.15, 0.3, 0.45, 0.6, 0.8, 1]
  const volumeFractions = [0, 0.05, 0.14, 0.28, 0.46, 0.72, 1]
  return levelFractions.map((levelFraction, index) => ({
    levelM: roundTo(maxLevelM * levelFraction, 2),
    volumeM3: Math.round(capacityM3 * (volumeFractions[index] ?? 0)),
  }))
}

export function volumeAtLevel(curve: CapacityPoint[], levelM: number): number {
  if (curve.length === 0) return 0
  const first = curve[0]
  const last = curve[curve.length - 1]
  if (!first || !last) return 0
  if (levelM <= first.levelM) return first.volumeM3
  if (levelM >= last.levelM) return last.volumeM3
  for (let index = 1; index < curve.length; index += 1) {
    const right = curve[index]
    const left = curve[index - 1]
    if (!right || !left) continue
    if (levelM <= right.levelM) {
      const span = right.levelM - left.levelM
      if (span === 0) return right.volumeM3
      const ratio = (levelM - left.levelM) / span
      return left.volumeM3 + ratio * (right.volumeM3 - left.volumeM3)
    }
  }
  return last.volumeM3
}

export function levelAtVolume(curve: CapacityPoint[], volumeM3: number): number {
  if (curve.length === 0) return 0
  const first = curve[0]
  const last = curve[curve.length - 1]
  if (!first || !last) return 0
  if (volumeM3 <= first.volumeM3) return first.levelM
  if (volumeM3 >= last.volumeM3) return last.levelM
  for (let index = 1; index < curve.length; index += 1) {
    const right = curve[index]
    const left = curve[index - 1]
    if (!right || !left) continue
    if (volumeM3 <= right.volumeM3) {
      const span = right.volumeM3 - left.volumeM3
      if (span === 0) return right.levelM
      const ratio = (volumeM3 - left.volumeM3) / span
      return left.levelM + ratio * (right.levelM - left.levelM)
    }
  }
  return last.levelM
}

export interface BalanceResult {
  estimatedM3: number
  gapM3: number
}

/** Volume final estimé = volume initial + entrées − sorties − pertes. */
export function closeBalance(input: {
  volumeInitialM3: number
  totalInM3: number
  totalOutM3: number
  totalLossM3: number
  volumeFinalObservedM3: number
}): BalanceResult {
  const estimatedM3 = input.volumeInitialM3 + input.totalInM3 - input.totalOutM3 - input.totalLossM3
  return {
    estimatedM3,
    gapM3: input.volumeFinalObservedM3 - estimatedM3,
  }
}

export function balanceNeedsReview(gapM3: number, capacityM3: number): boolean {
  return Math.abs(gapM3) > Math.max(1, capacityM3 * 0.002)
}

export interface UsableVolume {
  mobilizableM3: number
  reservedAppliedM3: number
  contaminatedInPoolM3: number
  /** Chevauchement maximal supposé entre réservé et contaminé, pour éviter une double soustraction. */
  overlapM3: number
  usableM3: number
  /** Estimation si les catégories étaient disjointes. */
  usableIfDisjointM3: number
  note: string
}

export function usableVolume(input: {
  storedM3: number
  deadStorageM3: number
  reservedM3: number
  contaminatedM3: number
  otherUnavailableM3: number
}): UsableVolume {
  const stored = Math.max(0, input.storedM3)
  const dead = clamp(input.deadStorageM3, 0, stored)
  const mobilizable = stored - dead
  const other = clamp(input.otherUnavailableM3, 0, mobilizable)
  const pool = mobilizable - other
  const reserved = clamp(input.reservedM3, 0, pool)
  const contaminatedInPool = Math.min(Math.max(0, input.contaminatedM3), pool)
  const overlap = Math.min(reserved, contaminatedInPool)
  const usable = Math.max(0, pool - reserved - contaminatedInPool + overlap)
  const usableIfDisjoint = Math.max(0, pool - reserved - contaminatedInPool)
  const note =
    overlap > 0
      ? 'Hypothèse de démonstration : le volume réservé et le volume contaminé se chevauchent au maximum. Ils ne sont pas soustraits deux fois. Si ces volumes sont en réalité disjoints, le volume utilisable est plus faible.'
      : 'Aucune superposition entre volume réservé et volume contaminé dans ce calcul.'
  return {
    mobilizableM3: mobilizable,
    reservedAppliedM3: reserved,
    contaminatedInPoolM3: contaminatedInPool,
    overlapM3: overlap,
    usableM3: usable,
    usableIfDisjointM3: usableIfDisjoint,
    note,
  }
}

export interface AutonomyResult {
  days: number | null
  unbounded: boolean
  exhausted: boolean
  increasing: boolean
  netDailyM3: number
  label: string
}

/**
 * Autonomie à partir du volume mobilisable et du bilan journalier.
 * Un bilan positif ou nul n'épuise pas la réserve. Une demande nulle reste un cas explicite.
 */
export function autonomyDays(input: {
  mobilizableM3: number
  dailyDemandM3: number
  dailyInflowM3: number
  dailyLossM3: number
}): AutonomyResult {
  const mobilizable = Math.max(0, input.mobilizableM3)
  const net = input.dailyInflowM3 - input.dailyLossM3 - input.dailyDemandM3
  if (mobilizable <= 0 && net < 0) {
    return {
      days: 0,
      unbounded: false,
      exhausted: true,
      increasing: false,
      netDailyM3: net,
      label: 'Réserve mobilisable déjà épuisée',
    }
  }
  if (mobilizable <= 0 && net === 0) {
    return {
      days: 0,
      unbounded: false,
      exhausted: true,
      increasing: false,
      netDailyM3: net,
      label: 'Réserve vide et bilan journalier nul',
    }
  }
  if (mobilizable <= 0 && net > 0) {
    return {
      days: null,
      unbounded: false,
      exhausted: false,
      increasing: true,
      netDailyM3: net,
      label: 'Réserve vide, reconstitution en cours sous ces hypothèses',
    }
  }
  if (net >= 0) {
    return {
      days: null,
      unbounded: true,
      exhausted: false,
      increasing: net > 0,
      netDailyM3: net,
      label:
        net > 0
          ? 'Non épuisable sous ces hypothèses : le bilan journalier est positif'
          : 'Non épuisable sous ces hypothèses : le bilan journalier est nul',
    }
  }
  return {
    days: mobilizable / Math.abs(net),
    unbounded: false,
    exhausted: false,
    increasing: false,
    netDailyM3: net,
    label: 'Durée estimée avant épuisement du volume mobilisable',
  }
}

export interface StorageSimulationPoint {
  day: number
  volumeM3: number
  fillRate: number | null
}

export interface StorageSimulation {
  series: StorageSimulationPoint[]
  finalVolumeM3: number
  finalFill: number | null
  variationM3: number
  shortage: boolean
  surplus: boolean
  autonomy: AutonomyResult
  assumptions: string[]
}

export function simulateStorage(input: {
  capacityM3: number
  initialM3: number
  dailyInflowM3: number
  dailyOutflowM3: number
  dailyLossM3: number
  days: number
  shortageFillPct: number
  surplusFillPct: number
}): StorageSimulation {
  const capacity = Math.max(0, input.capacityM3)
  const days = Math.max(0, Math.round(input.days))
  let volume = capacity > 0 ? clamp(input.initialM3, 0, capacity) : Math.max(0, input.initialM3)
  const series: StorageSimulationPoint[] = []
  for (let day = 0; day <= days; day += 1) {
    series.push({
      day,
      volumeM3: volume,
      fillRate: fillRate(volume, capacity),
    })
    if (day < days) {
      const next = volume + input.dailyInflowM3 - input.dailyOutflowM3 - input.dailyLossM3
      volume = capacity > 0 ? clamp(next, 0, capacity) : Math.max(0, next)
    }
  }
  const finalPoint = series[series.length - 1]
  const finalVolume = finalPoint?.volumeM3 ?? volume
  const finalFill = fillRate(finalVolume, capacity)
  const autonomy = autonomyDays({
    mobilizableM3: finalVolume,
    dailyDemandM3: input.dailyOutflowM3,
    dailyInflowM3: input.dailyInflowM3,
    dailyLossM3: input.dailyLossM3,
  })
  return {
    series,
    finalVolumeM3: finalVolume,
    finalFill,
    variationM3: finalVolume - (series[0]?.volumeM3 ?? finalVolume),
    shortage: finalFill != null && finalFill < input.shortageFillPct,
    surplus: finalFill != null && finalFill > input.surplusFillPct,
    autonomy,
    assumptions: [
      'Les débits journaliers sont constants sur toute la durée.',
      'Le volume est borné par zéro et par la capacité maximale.',
      'Le calcul ne représente pas une prévision hydrologique.',
      'Les seuils de pénurie et d\'excédent sont des seuils de démonstration.',
    ],
  }
}

export function classifyAgainstThreshold(
  value: number | null,
  bounds: { min: number | null; max: number | null } | null,
  unitsMatch: boolean,
): ComplianceVerdict {
  if (!bounds) return 'not_evaluated'
  if (!unitsMatch) return 'not_evaluated'
  if (value == null || !Number.isFinite(value)) return 'insufficient_data'
  const { min, max } = bounds
  if (max != null && value > max) return 'non_compliant'
  if (min != null && value < min) return 'non_compliant'
  if (max != null && max !== 0 && value <= max && (max - value) / Math.abs(max) <= 0.1) return 'to_verify'
  if (min != null && value >= min && (value - min) / Math.abs(min === 0 ? 1 : min) <= 0.1 && value !== min) {
    return 'to_verify'
  }
  return 'compliant'
}

export function overallVerdict(items: ComplianceVerdict[]): ComplianceVerdict {
  const applicable = items.filter((item) => item !== 'not_evaluated')
  if (applicable.length === 0) return 'not_evaluated'
  if (applicable.some((item) => item === 'non_compliant')) return 'non_compliant'
  if (applicable.some((item) => item === 'insufficient_data')) {
    const known = applicable.filter((item) => item === 'compliant' || item === 'to_verify')
    if (known.length === 0) return 'insufficient_data'
    return 'to_verify'
  }
  if (applicable.some((item) => item === 'to_verify')) return 'to_verify'
  return 'compliant'
}
