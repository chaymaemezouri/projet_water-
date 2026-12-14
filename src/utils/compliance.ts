import type {
  ComplianceVerdict,
  Measurement,
  Parameter,
  ParameterVerdict,
  QualityStandard,
  QualityThreshold,
  ResourceType,
  UsageCode,
} from '../types/domain.ts'
import { classifyAgainstThreshold, overallVerdict } from './waterMath.ts'

export interface ComplianceRow extends ParameterVerdict {
  unit: string
}

export interface ComplianceReport {
  verdict: ComplianceVerdict
  rows: ComplianceRow[]
  blockedReason: string | null
  disclaimer: string
}

function latestValidated(
  measurements: Measurement[],
  parameterId: string,
  pointId: string,
  periodStart: string,
  periodEnd: string,
): Measurement | null {
  const candidates = measurements.filter((measurement) => {
    const day = measurement.timestamp.slice(0, 10)
    return (
      measurement.parameterId === parameterId &&
      measurement.samplingPointId === pointId &&
      measurement.validationStatus === 'validated' &&
      !measurement.suspect &&
      day >= periodStart &&
      day <= periodEnd
    )
  })
  candidates.sort((a, b) => a.timestamp.localeCompare(b.timestamp))
  return candidates[candidates.length - 1] ?? null
}

export function evaluatePoint(input: {
  standard: QualityStandard | undefined
  thresholds: QualityThreshold[]
  parameters: Parameter[]
  measurements: Measurement[]
  resourceType: ResourceType
  pointId: string
  periodStart: string
  periodEnd: string
}): ComplianceReport {
  if (!input.standard) {
    return {
      verdict: 'not_evaluated',
      rows: [],
      blockedReason: 'Aucun référentiel sélectionné.',
      disclaimer: '',
    }
  }
  if (!input.standard.waterTypes.includes(input.resourceType)) {
    return {
      verdict: 'not_evaluated',
      rows: [],
      blockedReason: `Le référentiel fictif « ${input.standard.name} » ne s'applique pas au type d'eau « ${input.resourceType} ».`,
      disclaimer: input.standard.disclaimer,
    }
  }
  const applicable = input.thresholds.filter((threshold) => threshold.standardId === input.standard?.id)
  const rows: ComplianceRow[] = applicable.map((threshold) => {
    const parameter = input.parameters.find((item) => item.id === threshold.parameterId)
    const measurement = latestValidated(
      input.measurements,
      threshold.parameterId,
      input.pointId,
      input.periodStart,
      input.periodEnd,
    )
    const unitsMatch = !measurement || !parameter || measurement.unit === parameter.unit
    const verdict = classifyAgainstThreshold(
      measurement?.value ?? null,
      { min: threshold.min, max: threshold.max },
      unitsMatch,
    )
    const bounds = [threshold.min != null ? `min ${threshold.min}` : null, threshold.max != null ? `max ${threshold.max}` : null]
      .filter(Boolean)
      .join(' · ')
    let gap: number | null = null
    if (measurement && threshold.max != null && measurement.value > threshold.max) gap = measurement.value - threshold.max
    if (measurement && threshold.min != null && measurement.value < threshold.min) gap = threshold.min - measurement.value
    return {
      parameterId: threshold.parameterId,
      verdict,
      value: measurement?.value ?? null,
      thresholdLabel: `${bounds || 'sans seuil'} ${threshold.unit}`.trim(),
      gap,
      unit: threshold.unit,
    }
  })
  return {
    verdict: overallVerdict(rows.map((row) => row.verdict)),
    rows,
    blockedReason: null,
    disclaimer: input.standard.disclaimer,
  }
}

export function standardForUsage(standards: QualityStandard[], usage: UsageCode): QualityStandard | undefined {
  return standards.find((standard) => standard.usage === usage)
}
