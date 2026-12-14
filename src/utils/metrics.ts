import type { DemoDatabase, Infrastructure, UsageCode } from '../types/domain.ts'
import { evaluatePoint } from './compliance.ts'
import { inPeriod, periodStart } from './dates.ts'
import { assessFill, autonomyDays, usableVolume } from './waterMath.ts'
import { computeWqi } from './wqi.ts'

export interface GlobalFilters {
  regionId: string
  resourceId: string
  periodDays: 7 | 30 | 60
}

export const defaultFilters: GlobalFilters = {
  regionId: 'all',
  resourceId: 'all',
  periodDays: 30,
}

export function regionName(db: DemoDatabase, id: string | null | undefined): string {
  if (!id) return '—'
  return db.regions.find((region) => region.id === id)?.name ?? id
}

export function resourceName(db: DemoDatabase, id: string | null | undefined): string {
  if (!id) return '—'
  return db.resources.find((resource) => resource.id === id)?.name ?? id
}

export function infraName(db: DemoDatabase, id: string | null | undefined): string {
  if (!id) return '—'
  return db.infrastructures.find((infra) => infra.id === id)?.name ?? id
}

export function parameterName(db: DemoDatabase, id: string | null | undefined): string {
  if (!id) return '—'
  return db.parameters.find((parameter) => parameter.id === id)?.name ?? id
}

export function userName(db: DemoDatabase, id: string | null | undefined): string {
  if (!id) return '—'
  return db.users.find((user) => user.id === id)?.name ?? id
}

export function visibleResources(db: DemoDatabase, filters: GlobalFilters) {
  return db.resources.filter((resource) => {
    if (filters.regionId !== 'all' && resource.regionId !== filters.regionId) return false
    if (filters.resourceId !== 'all' && resource.id !== filters.resourceId) return false
    return true
  })
}

export function visibleInfras(db: DemoDatabase, filters: GlobalFilters) {
  const resourceIds = new Set(visibleResources(db, filters).map((resource) => resource.id))
  return db.infrastructures.filter((infra) => resourceIds.has(infra.resourceId))
}

export function visibleMeasurements(db: DemoDatabase, filters: GlobalFilters) {
  const resourceIds = new Set(visibleResources(db, filters).map((resource) => resource.id))
  return db.measurements.filter(
    (measurement) => resourceIds.has(measurement.resourceId) && inPeriod(measurement.timestamp, db.asOf, filters.periodDays),
  )
}

export function visibleStorageDays(db: DemoDatabase, filters: GlobalFilters) {
  const ids = new Set(visibleInfras(db, filters).map((infra) => infra.id))
  const start = periodStart(db.asOf, filters.periodDays)
  return db.storageDays.filter((day) => ids.has(day.infrastructureId) && day.date >= start && day.date <= db.asOf)
}

export function affectedVolume(db: DemoDatabase, infra: Infrastructure): number {
  const open = db.contaminations.filter(
    (event) => event.infrastructureId === infra.id && event.resolutionStatus !== 'resolved',
  )
  const sum = open.reduce((total, event) => total + event.affectedVolumeM3, 0)
  return Math.min(infra.volumeStoredM3, Math.max(0, sum))
}

export interface UsageRow {
  infraId: string
  name: string
  kind: Infrastructure['kind']
  storedM3: number
  mobilizableM3: number
  usableM3: number
  fill: number | null
  status: 'usable' | 'conditional' | 'excluded' | 'incomplete' | 'cleared'
  detail: string
}

export function usageRows(db: DemoDatabase, filters: GlobalFilters, usage: UsageCode): UsageRow[] {
  const start = periodStart(db.asOf, filters.periodDays)
  return visibleInfras(db, filters).map((infra) => {
    const resource = db.resources.find((item) => item.id === infra.resourceId)
    const affected = affectedVolume(db, infra)
    const hydraulic = usableVolume({
      storedM3: infra.volumeStoredM3,
      deadStorageM3: infra.deadStorageM3,
      reservedM3: infra.reservedM3,
      contaminatedM3: usage === 'ecological' ? 0 : affected,
      otherUnavailableM3: infra.operationalStatus === 'out_of_service' ? infra.volumeStoredM3 : 0,
    })
    const fill = assessFill(infra.volumeStoredM3, infra.capacityMaxM3).rate
    const standard = db.standards.find((item) => item.usage === usage)
    const point = db.samplingPoints.find((item) => item.resourceId === infra.resourceId && item.stationId === `st-${infra.resourceId}`)
    if (!resource || !standard || !point) {
      return row(infra, hydraulic.mobilizableM3, 0, fill, 'incomplete', 'Point principal ou référentiel fictif indisponible pour cet usage.')
    }
    const report = evaluatePoint({
      standard,
      thresholds: db.thresholds,
      parameters: db.parameters,
      measurements: db.measurements,
      resourceType: resource.type,
      pointId: point.id,
      periodStart: start,
      periodEnd: db.asOf,
    })
    const clearance = infra.clearances.find((item) => item.usage === usage)
    if (report.blockedReason) {
      return row(infra, hydraulic.mobilizableM3, 0, fill, 'incomplete', report.blockedReason)
    }
    if (clearance && report.verdict === 'non_compliant') {
      return row(
        infra,
        hydraulic.mobilizableM3,
        hydraulic.usableM3,
        fill,
        'cleared',
        'Validation simulée après traitement : le volume redevient compté pour cet usage. La conformité du point brut n\'est pas modifiée.',
      )
    }
    if (report.verdict === 'non_compliant') {
      return row(
        infra,
        hydraulic.mobilizableM3,
        0,
        fill,
        'excluded',
        'Écarté pour cet usage : au moins un paramètre du référentiel fictif est non conforme. Ce n\'est pas une conclusion d\'interdiction réglementaire.',
      )
    }
    if (report.verdict === 'compliant') {
      const note = affected > 0 && usage !== 'ecological'
        ? `Conforme au référentiel fictif. ${affected.toLocaleString('fr-FR')} m³ estimés affectés ont été retirés sans double soustraction.`
        : 'Conforme aux seuils fictifs couverts. Cela ne signifie pas que l\'eau est potable.'
      return row(infra, hydraulic.mobilizableM3, hydraulic.usableM3, fill, 'usable', note)
    }
    if (report.verdict === 'to_verify') {
      return row(infra, hydraulic.mobilizableM3, hydraulic.usableM3, fill, 'conditional', 'Sous réserve : valeur proche d\'un seuil fictif ou évaluation incomplète.')
    }
    return row(infra, hydraulic.mobilizableM3, 0, fill, 'incomplete', 'Données insuffisantes pour compter ce volume comme utilisable.')
  })
}

function row(
  infra: Infrastructure,
  mobilizableM3: number,
  usableM3: number,
  fill: number | null,
  status: UsageRow['status'],
  detail: string,
): UsageRow {
  return { infraId: infra.id, name: infra.name, kind: infra.kind, storedM3: infra.volumeStoredM3, mobilizableM3, usableM3, fill, status, detail }
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}

export interface Supervision {
  resources: number
  dams: number
  reservoirs: number
  capacityM3: number
  storedM3: number
  fill: number | null
  mobilizableM3: number
  usableM3: number
  conditionalM3: number
  evaluatedM3: number
  affectedM3: number
  stations: number
  analyses: number
  wqi: number | null
  wqiCount: number
  anomalies: number
  alerts: number
  criticalReserves: number
  shortestAutonomy: string
}

export function supervision(db: DemoDatabase, filters: GlobalFilters, usage: UsageCode): Supervision {
  const infras = visibleInfras(db, filters)
  const resources = visibleResources(db, filters)
  const resourceIds = new Set(resources.map((resource) => resource.id))
  const rows = usageRows(db, filters, usage)
  const capacityM3 = sum(infras.map((infra) => infra.capacityMaxM3))
  const storedM3 = sum(infras.map((infra) => infra.volumeStoredM3))
  const method = db.wqiMethods.find((item) => item.id === 'wqi-mean')
  const scores = method
    ? resources
        .map((resource) => computeWqi({ method, parameters: db.parameters, measurements: db.measurements, thresholds: db.thresholds, resourceId: resource.id, standardId: 'std-aep' }).score)
        .filter((score): score is number => score != null)
    : []
  const evaluatedIds = new Set(
    db.samplingPoints
      .filter((point) => point.stationId === `st-${point.resourceId}` && db.measurements.some((measurement) => measurement.samplingPointId === point.id && measurement.validationStatus === 'validated'))
      .map((point) => point.resourceId),
  )
  const autonomies = infras.map((infra) => {
    const days = visibleStorageDays(db, { ...filters, resourceId: infra.resourceId }).slice(-7)
    const inflow = days.length ? sum(days.map((day) => day.balance.totalIn)) / days.length : 0
    const outflow = days.length ? sum(days.map((day) => day.balance.totalOut)) / days.length : 0
    const loss = days.length ? sum(days.map((day) => day.balance.totalLoss)) / days.length : 0
    const mobilizable = Math.max(0, infra.volumeStoredM3 - infra.deadStorageM3)
    return autonomyDays({ mobilizableM3: mobilizable, dailyDemandM3: outflow, dailyInflowM3: inflow, dailyLossM3: loss })
  })
  const finite = autonomies.map((item) => item.days).filter((days): days is number => days != null)
  return {
    resources: resources.length,
    dams: infras.filter((infra) => infra.kind === 'dam').length,
    reservoirs: infras.filter((infra) => infra.kind !== 'dam').length,
    capacityM3,
    storedM3,
    fill: assessFill(storedM3, capacityM3).rate,
    mobilizableM3: sum(rows.map((item) => item.mobilizableM3)),
    usableM3: sum(rows.filter((item) => item.status === 'usable' || item.status === 'cleared').map((item) => item.usableM3)),
    conditionalM3: sum(rows.filter((item) => item.status === 'conditional').map((item) => item.usableM3)),
    evaluatedM3: sum(infras.filter((infra) => evaluatedIds.has(infra.resourceId)).map((infra) => infra.volumeStoredM3)),
    affectedM3: sum(infras.map((infra) => affectedVolume(db, infra))),
    stations: db.stations.filter((station) => resourceIds.has(station.resourceId) && station.status === 'active').length,
    analyses: db.analyses.filter((analysis) => {
      const sample = db.samples.find((item) => item.id === analysis.sampleId)
      return sample && resourceIds.has(sample.resourceId) && inPeriod(sample.collectedAt, db.asOf, filters.periodDays)
    }).length,
    wqi: scores.length ? sum(scores) / scores.length : null,
    wqiCount: scores.length,
    anomalies: db.anomalies.filter((anomaly) => anomaly.status === 'open' && resourceIds.has(anomaly.resourceId)).length,
    alerts: db.alerts.filter((alert) => alert.status !== 'resolved' && (alert.resourceId == null || resourceIds.has(alert.resourceId))).length,
    criticalReserves: infras.filter((infra) => infra.critical || (assessFill(infra.volumeStoredM3, infra.capacityMaxM3).rate ?? 100) < 25).length,
    shortestAutonomy: finite.length === 0 ? 'Aucune échéance calculée : bilans journaliers non négatifs' : `${Math.round(Math.min(...finite))} jours (extrapolation de démonstration)`,
  }
}

export function volumeSeries(db: DemoDatabase, filters: GlobalFilters): { date: string; stored: number; inflow: number; outflow: number; loss: number }[] {
  const days = visibleStorageDays(db, filters)
  const byDate = new Map<string, { stored: number; inflow: number; outflow: number; loss: number }>()
  for (const day of days) {
    const current = byDate.get(day.date) ?? { stored: 0, inflow: 0, outflow: 0, loss: 0 }
    current.stored += day.volumeM3
    current.inflow += day.balance.totalIn
    current.outflow += day.balance.totalOut
    current.loss += day.balance.totalLoss
    byDate.set(day.date, current)
  }
  return [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, value]) => ({ date, ...value }))
}

export function qualitySeries(db: DemoDatabase, filters: GlobalFilters): { date: string; turbidity: number | null; oxygen: number | null }[] {
  const measurements = visibleMeasurements(db, filters).filter((measurement) => measurement.validationStatus === 'validated')
  const byDate = new Map<string, { turb: number[]; oxygen: number[] }>()
  for (const measurement of measurements) {
    const date = measurement.timestamp.slice(0, 10)
    const bucket = byDate.get(date) ?? { turb: [], oxygen: [] }
    if (measurement.parameterId === 'par-turb') bucket.turb.push(measurement.value)
    if (measurement.parameterId === 'par-do') bucket.oxygen.push(measurement.value)
    byDate.set(date, bucket)
  }
  return [...byDate.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, bucket]) => ({
      date,
      turbidity: bucket.turb.length ? sum(bucket.turb) / bucket.turb.length : null,
      oxygen: bucket.oxygen.length ? sum(bucket.oxygen) / bucket.oxygen.length : null,
    }))
}

export function recommendations(db: DemoDatabase, filters: GlobalFilters): { title: string; text: string; to: string }[] {
  const infras = visibleInfras(db, filters)
  const items: { title: string; text: string; to: string }[] = []
  const rif = infras.find((infra) => infra.id === 'dam-rif')
  if (rif && (assessFill(rif.volumeStoredM3, rif.capacityMaxM3).rate ?? 100) < 30) {
    items.push({
      title: 'Surveiller Rif Est',
      text: 'Le remplissage est bas. La qualité du point principal reste à consulter avant d\'envisager un report d\'usage. Recommandation simulée, à valider.',
      to: '/storage/dams/dam-rif',
    })
  }
  const sidi = infras.find((infra) => infra.id === 'res-sidi')
  if (sidi && affectedVolume(db, sidi) > 0) {
    items.push({
      title: 'Ne pas compter Sidi Démo comme disponible',
      text: 'Un incident de contamination est ouvert. Le volume affecté est une estimation de démonstration, pas un modèle de dispersion.',
      to: '/integrated',
    })
  }
  const lumen = infras.find((infra) => infra.id === 'dam-lumen')
  if (lumen) {
    items.push({
      title: 'Vérifier le traitement à Oued Lumen',
      text: 'Les apports simulés et la turbidité augmentent ensemble. Ce rapprochement ne démontre pas une causalité.',
      to: '/quality/forecasts',
    })
  }
  if (items.length === 0) {
    items.push({
      title: 'Aucune recommandation sur le filtre courant',
      text: 'Les règles de démonstration ne produisent pas de message pour cette sélection.',
      to: '/scenarios',
    })
  }
  return items
}
