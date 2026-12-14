import type { Measurement, Parameter, QualityThreshold, WqiMethod } from '../types/domain.ts'
import { clamp } from './waterMath.ts'

export interface WqiTerm {
  parameterId: string
  name: string
  value: number | null
  score: number | null
  weight: number
  explanation: string
}

export interface WqiResult {
  score: number | null
  fictitious: true
  missingRatio: number
  terms: WqiTerm[]
  explanation: string
}

function latestValue(measurements: Measurement[], parameterId: string, resourceId: string): number | null {
  const rows = measurements.filter(
    (measurement) =>
      measurement.parameterId === parameterId &&
      measurement.resourceId === resourceId &&
      measurement.validationStatus === 'validated' &&
      !measurement.suspect,
  )
  rows.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  return rows[rows.length - 1]?.value ?? null
}

function normalize(
  parameter: Parameter,
  value: number,
  threshold: QualityThreshold | undefined,
): { score: number; explanation: string } {
  if (parameter.direction === 'range') {
    const [low, high] = parameter.rangeIdeal ?? [6.5, 8.5]
    if (value >= low && value <= high) {
      return { score: 100, explanation: `Dans la plage de démonstration ${low}–${high}.` }
    }
    const distance = value < low ? low - value : value - high
    return {
      score: clamp(100 - distance * 40, 0, 100),
      explanation: `Écart de ${distance.toFixed(2)} à la plage de démonstration ${low}–${high}.`,
    }
  }
  if (parameter.direction === 'lower_worse') {
    const minimum = threshold?.min ?? parameter.plausibleMin
    const score = clamp((value / Math.max(minimum, 0.0001)) * 100, 0, 100)
    return {
      score,
      explanation: `Plus la valeur est basse, plus le score fictif baisse. Référence de démonstration : ${minimum} ${parameter.unit}.`,
    }
  }
  const maximum = threshold?.max ?? parameter.plausibleMax
  const score = clamp(100 * (1 - value / Math.max(maximum, 0.0001)), 0, 100)
  const basis = threshold?.max != null ? 'seuil fictif' : 'borne vraisemblable, faute de seuil'
  return {
    score,
    explanation: `Normalisation de démonstration sur le ${basis} ${maximum} ${parameter.unit}.`,
  }
}

export function computeWqi(input: {
  method: WqiMethod
  parameters: Parameter[]
  measurements: Measurement[]
  thresholds: QualityThreshold[]
  resourceId: string
  standardId: string | null
}): WqiResult {
  const terms: WqiTerm[] = input.method.parameterIds.map((parameterId) => {
    const parameter = input.parameters.find((item) => item.id === parameterId)
    const value = latestValue(input.measurements, parameterId, input.resourceId)
    const weight = input.method.weights[parameterId] ?? 0
    if (!parameter || value == null) {
      return {
        parameterId,
        name: parameter?.name ?? parameterId,
        value,
        score: null,
        weight,
        explanation: 'Valeur validée absente. Le paramètre est traité comme manquant.',
      }
    }
    const threshold = input.thresholds.find(
      (item) => item.parameterId === parameterId && item.standardId === input.standardId,
    )
    const normalized = normalize(parameter, value, threshold)
    return {
      parameterId,
      name: parameter.name,
      value,
      score: normalized.score,
      weight,
      explanation: normalized.explanation,
    }
  })
  const missing = terms.filter((term) => term.score == null).length
  const missingRatio = terms.length === 0 ? 1 : missing / terms.length
  if (terms.length === 0 || (input.method.missingPolicy === 'insufficient_if_over_40' && missingRatio > 0.4)) {
    return {
      score: null,
      fictitious: true,
      missingRatio,
      terms,
      explanation:
        'Score fictif non calculé : la part de données manquantes dépasse la règle de la méthode de démonstration, ou aucun paramètre n\'est sélectionné.',
    }
  }
  const available = terms.filter((term) => term.score != null)
  const weightSum = available.reduce((sum, term) => sum + term.weight, 0)
  if (weightSum <= 0) {
    return {
      score: null,
      fictitious: true,
      missingRatio,
      terms,
      explanation: 'Score fictif non calculé : les pondérations des paramètres disponibles sont nulles.',
    }
  }
  const weighted = available.reduce((sum, term) => sum + (term.score ?? 0) * term.weight, 0) / weightSum
  const limiting = Math.min(...available.map((term) => term.score ?? 0))
  const score = input.method.aggregation === 'limiting' ? limiting : weighted
  return {
    score,
    fictitious: true,
    missingRatio,
    terms,
    explanation:
      'Score fictif IQE-DEMO : moyenne pondérée de notes normalisées. Ce n\'est pas un indice de qualité validé scientifiquement et il ne qualifie pas l\'eau comme potable.',
  }
}
