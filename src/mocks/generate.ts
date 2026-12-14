import { infraSeeds, parameters, profiles, regions, resourceSeeds, standards, thresholds } from './catalog.ts'
import type { Profile } from './catalog.ts'
import type {
  Alert,
  Anomaly,
  ContaminationEvent,
  DemoDatabase,
  Equipment,
  Incident,
  Infrastructure,
  Measurement,
  SamplingPoint,
  Sensor,
  Station,
  StorageDay,
  UsageCode,
  UsageSplit,
  WaterResource,
  WaterSample,
} from '../types/domain.ts'
import { DATA_REVISION, DEMO_AS_OF, historyDates } from '../utils/dates.ts'
import { detectAnomalies } from '../utils/anomalies.ts'
import { evaluatePoint } from '../utils/compliance.ts'
import {
  closeBalance,
  levelAtVolume,
  makeCapacityCurve,
  roundTo,
  splitExact,
  volumeAtLevel,
} from '../utils/waterMath.ts'

function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function sumParts(parts: number[]): number {
  return parts.reduce((total, value) => total + value, 0)
}

function noiseOf(parameterId: string, baseline: number): number {
  if (parameterId === 'par-ph') return 0.06
  if (parameterId === 'par-temp') return 0.35
  if (parameterId === 'par-ecoli' || parameterId === 'par-coli' || parameterId === 'par-ent') return 0
  if (parameterId === 'par-turb') return 0.18
  if (parameterId === 'par-cond') return 18
  if (parameterId === 'par-sal') return 0.015
  if (parameterId === 'par-pb') return 0.15
  return Math.max(0.01, Math.abs(baseline) * 0.025)
}

function roundValue(parameterId: string, value: number): number {
  const positive = Math.max(0, value)
  if (parameterId === 'par-ecoli' || parameterId === 'par-coli' || parameterId === 'par-ent') return Math.round(positive)
  if (parameterId === 'par-ph' || parameterId === 'par-sal') return roundTo(positive, 2)
  if (parameterId === 'par-turb' || parameterId === 'par-do' || parameterId === 'par-pb') return roundTo(positive, 2)
  return roundTo(positive, 2)
}

function profileValue(profile: Profile, parameterId: string, dayIndex: number, days: number, rand: () => number): number {
  const baseline = profile.baselines[parameterId] ?? 0
  const drift = profile.drift?.[parameterId] ?? 0
  let value = baseline + drift * (dayIndex / Math.max(1, days - 1))
  value += (rand() - 0.5) * noiseOf(parameterId, baseline)
  for (const spike of profile.spikes ?? []) {
    if (spike.parameterId !== parameterId) continue
    if (dayIndex < days - spike.lastDays) continue
    const progress = (dayIndex - (days - spike.lastDays) + 1) / spike.lastDays
    value += spike.add * progress
  }
  return roundValue(parameterId, value)
}

function inflowWeights(kind: Infrastructure['kind'], resourceId: string): number[] {
  if (resourceId === 'wr-reuse') return [0, 0.02, 0.08, 0.9]
  if (kind === 'cistern') return [0, 0, 0.15, 0.85]
  if (kind === 'basin') return [0.55, 0.15, 0.25, 0.05]
  if (kind === 'reservoir') return [0.4, 0.1, 0.4, 0.1]
  return [0.72, 0.18, 0.06, 0.04]
}

function usageWeights(usages: UsageCode[]): number[] {
  const keys: UsageCode[] = ['aep', 'irrigation', 'industry', 'ecological', 'reuse']
  const weights = keys.map((key) => (usages.includes(key) ? 1 : 0))
  if (weights.every((weight) => weight === 0)) return [0, 0, 0, 1, 0]
  return weights
}

function toUsageSplit(values: number[]): UsageSplit {
  return {
    aep: values[0] ?? 0,
    irrigation: values[1] ?? 0,
    industry: values[2] ?? 0,
    ecological: values[3] ?? 0,
    reuse: values[4] ?? 0,
  }
}

interface BuiltStorage {
  days: StorageDay[]
  latest: Map<string, { volumeM3: number; levelM: number }>
}

function buildStorage(curves: Map<string, Infrastructure['curve']>): BuiltStorage {
  const dates = historyDates()
  const rand = mulberry32(20261213)
  const days: StorageDay[] = []
  const latest = new Map<string, { volumeM3: number; levelM: number }>()

  for (const seed of infraSeeds) {
    const curve = curves.get(seed.id) ?? makeCapacityCurve(seed.capacity, seed.maxLevel)
    const volumes = dates.map((_, index) => {
      const progress = dates.length === 1 ? 1 : index / (dates.length - 1)
      const fill = seed.startFill + (seed.targetFill - seed.startFill) * progress
      const wobble = Math.sin(index * 0.65 + seed.phase) * seed.capacity * 0.006
      return Math.round(Math.min(seed.capacity, Math.max(0, seed.capacity * fill + wobble)))
    })

    dates.forEach((date, index) => {
      const observed = volumes[index] ?? 0
      const initial = index === 0 ? observed : (volumes[index - 1] ?? observed)
      let turnover = Math.round(seed.capacity * (0.0032 + rand() * 0.0012))
      let evaporation = Math.round(seed.capacity * 0.00008 * (0.75 + rand() * 0.4))
      if (seed.story === 'evaporation' && index >= dates.length - 20) evaporation = Math.round(evaporation * 3)
      if (seed.story === 'drawdown' && index >= dates.length - 25) turnover = Math.round(turnover * 1.45)
      const infiltration = Math.round(seed.capacity * 0.00003 * (0.6 + rand()))
      const leak = rand() > 0.985 ? Math.round(seed.capacity * 0.00008) : 0
      let totalLoss = evaporation + infiltration + leak
      let totalOut = turnover
      let totalIn = observed - initial + totalOut + totalLoss
      if (totalIn < 0) {
        totalOut += -totalIn
        totalIn = 0
      }
      if (seed.story === 'inflow_surge' && index >= dates.length - 14 && index > 0) {
        const extra = Math.round(seed.capacity * 0.0045)
        totalIn += extra
        totalOut += extra
      }
      if (seed.story === 'balance_gap' && (index === 40 || index === 41)) {
        totalIn += Math.round(seed.capacity * 0.003)
      }
      const inParts = splitExact(totalIn, inflowWeights(seed.kind, seed.resourceId))
      const outParts = splitExact(totalOut, [0.46, 0.28, 0.16, 0.1])
      const lossParts = splitExact(totalLoss, [
        evaporation,
        infiltration,
        leak,
        0,
      ])
      const withdrawal = outParts[0] ?? 0
      const usage = toUsageSplit(splitExact(withdrawal, usageWeights(seed.usages)))
      const balance = closeBalance({
        volumeInitialM3: initial,
        totalInM3: sumParts(inParts),
        totalOutM3: sumParts(outParts),
        totalLossM3: sumParts(lossParts),
        volumeFinalObservedM3: observed,
      })
      const levelTrue = levelAtVolume(curve, observed)
      const levelM = roundTo(Math.max(0, levelTrue + (rand() - 0.5) * 0.1), 2)
      const volumeFromCurveM3 = Math.round(volumeAtLevel(curve, levelM))
      days.push({
        infrastructureId: seed.id,
        date,
        volumeM3: observed,
        levelM,
        volumeFromCurveM3,
        inflows: {
          natural: inParts[0] ?? 0,
          precipitation: inParts[1] ?? 0,
          transferIn: inParts[2] ?? 0,
          other: inParts[3] ?? 0,
        },
        outflows: {
          withdrawal,
          release: outParts[1] ?? 0,
          transferOut: outParts[2] ?? 0,
          technical: outParts[3] ?? 0,
        },
        usageOfWithdrawal: usage,
        losses: {
          evaporation: lossParts[0] ?? 0,
          infiltration: lossParts[1] ?? 0,
          leak: lossParts[2] ?? 0,
          unexplained: lossParts[3] ?? 0,
        },
        lossMethod: {
          evaporation: 'estimated',
          infiltration: 'estimated',
          leak: leak > 0 ? 'measured' : 'estimated',
          unexplained: 'estimated',
        },
        balance: {
          volumeInitialM3: initial,
          totalIn: balance.estimatedM3 - initial + sumParts(outParts) + sumParts(lossParts),
          totalOut: sumParts(outParts),
          totalLoss: sumParts(lossParts),
          volumeFinalEstimatedM3: balance.estimatedM3,
          volumeFinalObservedM3: observed,
          gapM3: balance.gapM3,
        },
      })
    })

    const last = days.filter((day) => day.infrastructureId === seed.id).at(-1)
    if (last) latest.set(seed.id, { volumeM3: last.volumeM3, levelM: last.levelM })
  }
  return { days, latest }
}

export function generateDemoData(): DemoDatabase {
  const rand = mulberry32(77)
  const dates = historyDates()
  const resources: WaterResource[] = resourceSeeds.map((seed) => ({
    id: seed.id,
    code: seed.code,
    name: seed.name,
    type: seed.type,
    regionId: seed.regionId,
    location: { lat: seed.lat, lng: seed.lng, label: seed.place },
    usages: seed.usages,
    infrastructureIds: infraSeeds.filter((infra) => infra.resourceId === seed.id).map((infra) => infra.id),
    basin: seed.basin,
    description: seed.description,
  }))

  const curves = new Map(infraSeeds.map((seed) => [seed.id, makeCapacityCurve(seed.capacity, seed.maxLevel)]))
  const storage = buildStorage(curves)
  const infrastructures: Infrastructure[] = infraSeeds.map((seed) => {
    const current = storage.latest.get(seed.id)
    return {
      id: seed.id,
      code: seed.code,
      name: seed.name,
      kind: seed.kind,
      regionId: seed.regionId,
      resourceId: seed.resourceId,
      location: { lat: seed.lat, lng: seed.lng, label: seed.place },
      basin: seed.basin,
      damType: seed.damType,
      capacityMaxM3: seed.capacity,
      deadStorageM3: Math.round(seed.capacity * seed.deadFraction),
      reservedM3: Math.round(seed.capacity * seed.reservedFraction),
      volumeStoredM3: current?.volumeM3 ?? Math.round(seed.capacity * seed.targetFill),
      levelM: current?.levelM ?? 0,
      curve: curves.get(seed.id) ?? [],
      operationalStatus: seed.status,
      usages: seed.usages,
      commissionedYear: seed.year,
      critical: seed.critical,
      notes: seed.notes,
      costPerM3: seed.costPerM3,
      documents:
        seed.kind === 'dam'
          ? [
              { id: `${seed.id}-doc-1`, name: `Note de synthèse ${seed.name}.txt`, kind: 'Note', updatedAt: '2026-11-02' },
              { id: `${seed.id}-doc-2`, name: `Courbe de capacité ${seed.code}.txt`, kind: 'Courbe', updatedAt: '2026-08-19' },
            ]
          : [{ id: `${seed.id}-doc-1`, name: `Fiche ${seed.code}.txt`, kind: 'Fiche', updatedAt: '2026-10-01' }],
      clearances: [],
    }
  })

  const stations: Station[] = []
  const samplingPoints: SamplingPoint[] = []
  resourceSeeds.forEach((resource, index) => {
    const infra = infraSeeds.find((item) => item.resourceId === resource.id) ?? null
    stations.push({
      id: `st-${resource.id}`,
      code: `ST-${String(index + 1).padStart(3, '0')}`,
      name: `Station ${resource.place}`,
      regionId: resource.regionId,
      resourceId: resource.id,
      infrastructureId: infra?.id ?? null,
      location: { lat: resource.lat, lng: resource.lng, label: resource.place },
      domain: infra ? 'mixed' : 'quality',
      status: 'active',
      primary: true,
    })
  })

  const extras: { id: string; resourceId: string; name: string; domain: Station['domain']; profile: string; dlat: number; dlng: number }[] = [
    { id: 'st-safwa-out', resourceId: 'wr-safwa', name: 'Sortie traitement Aïn Safwa', domain: 'quality', profile: 'outlet', dlat: 0.03, dlng: 0.02 },
    { id: 'st-safwa-up', resourceId: 'wr-safwa', name: 'Amont Aïn Safwa', domain: 'quality', profile: 'safwa', dlat: -0.04, dlng: 0.03 },
    { id: 'st-lumen-down', resourceId: 'wr-lumen', name: 'Aval Oued Lumen', domain: 'quality', profile: 'lumen', dlat: 0.04, dlng: -0.03 },
    { id: 'st-tamesna-up', resourceId: 'wr-tamesna', name: 'Amont Tamesna', domain: 'quality', profile: 'tamesna', dlat: -0.03, dlng: 0.04 },
    { id: 'st-atlas-down', resourceId: 'wr-atlas', name: 'Aval Atlas Vert', domain: 'quality', profile: 'atlas', dlat: 0.03, dlng: -0.02 },
    { id: 'st-souss-up', resourceId: 'wr-souss', name: 'Amont Souss El Jadid', domain: 'quality', profile: 'souss', dlat: -0.03, dlng: 0.02 },
    { id: 'st-sidi-down', resourceId: 'wr-sidi', name: 'Aval Sidi Démo', domain: 'quality', profile: 'sidi', dlat: 0.02, dlng: 0.03 },
    { id: 'st-haouz-down', resourceId: 'wr-haouz', name: 'Aval Haouz Central', domain: 'quality', profile: 'haouz', dlat: 0.03, dlng: -0.04 },
    { id: 'st-rif-level', resourceId: 'wr-rif', name: 'Niveau Rif Est — berge', domain: 'storage', profile: 'rif', dlat: 0.01, dlng: 0.01 },
    { id: 'st-souss-level', resourceId: 'wr-souss', name: 'Niveau Souss — tour', domain: 'storage', profile: 'souss', dlat: 0.01, dlng: -0.01 },
  ]
  extras.forEach((extra, index) => {
    const resource = resourceSeeds.find((item) => item.id === extra.resourceId)
    const infra = infraSeeds.find((item) => item.resourceId === extra.resourceId)
    if (!resource) return
    stations.push({
      id: extra.id,
      code: `ST-${String(21 + index).padStart(3, '0')}`,
      name: extra.name,
      regionId: resource.regionId,
      resourceId: resource.id,
      infrastructureId: infra?.id ?? null,
      location: { lat: resource.lat + extra.dlat, lng: resource.lng + extra.dlng, label: extra.name },
      domain: extra.domain,
      status: extra.id === 'st-rif-level' ? 'maintenance' : 'active',
      primary: false,
    })
  })

  const profileByStation = new Map<string, string>()
  for (const resource of resourceSeeds) profileByStation.set(`st-${resource.id}`, resource.profile)
  for (const extra of extras) profileByStation.set(extra.id, extra.profile)

  for (const station of stations) {
    if (station.domain === 'storage') continue
    const profile = profiles[profileByStation.get(station.id) ?? 'good']
    const parameterIds = Object.keys(profile?.baselines ?? {})
    samplingPoints.push({
      id: `sp-${station.id}`,
      code: station.code.replace('ST-', 'SP-'),
      name: `Point ${station.name}`,
      resourceId: station.resourceId,
      stationId: station.id,
      infrastructureId: station.infrastructureId,
      location: station.location,
      parameterIds,
      frequency: '1 série / jour',
      status: station.resourceId === 'wr-sidi' ? 'anomaly' : 'active',
      equipment: ['Préleveur de démonstration', 'Sonde multiparamètre'],
    })
  }

  const sensors: Sensor[] = []
  stations.forEach((station, index) => {
    const profile = profiles[profileByStation.get(station.id) ?? 'good']
    const parameterIds = Object.keys(profile?.baselines ?? {}).slice(0, 6)
    const firstKind = station.domain === 'storage' ? 'level_radar' : 'multiparameter'
    const secondKind =
      station.domain === 'storage' ? 'flowmeter' : station.domain === 'mixed' ? 'level_radar' : index % 2 === 0 ? 'turbidimeter' : 'ph_probe'
    const pair: Sensor['kind'][] = [firstKind, secondKind]
    pair.forEach((kind, offset) => {
      const offline = station.id === 'st-rif-level' && kind === 'level_radar'
      const degraded = station.id === 'st-wr-lumen' && kind === 'turbidimeter'
      sensors.push({
        id: `se-${station.id}-${offset + 1}`,
        code: `SE-${String(index * 2 + offset + 1).padStart(3, '0')}`,
        name: kind === 'multiparameter' ? `Sonde ${station.name}` : kind === 'level_radar' ? `Radar de niveau ${station.name}` : kind === 'flowmeter' ? `Débitmètre ${station.name}` : `Capteur ${station.name}`,
        stationId: station.id,
        kind,
        parameterIds: kind === 'level_radar' || kind === 'flowmeter' ? [] : parameterIds,
        frequencyMin: kind === 'level_radar' ? 15 : 60,
        connection: offline ? 'offline' : degraded ? 'degraded' : 'online',
        batteryPct: offline ? 8 : degraded ? 24 : 70 + ((index * 3 + offset) % 28),
        status: offline ? 'fault' : degraded ? 'warning' : 'ok',
      })
    })
  })

  const measurements: Measurement[] = []
  for (const point of samplingPoints) {
    const profile = profiles[profileByStation.get(point.stationId) ?? 'good']
    if (!profile) continue
    const station = stations.find((item) => item.id === point.stationId)
    if (!station) continue
    for (const parameterId of point.parameterIds) {
      dates.forEach((date, dayIndex) => {
        if (point.stationId === 'st-wr-tamesna' && parameterId === 'par-do' && dayIndex >= 30 && dayIndex <= 34) return
        if (dayIndex < dates.length - 1 && rand() < 0.012) return
        let value = profileValue(profile, parameterId, dayIndex, dates.length, rand)
        let suspect = false
        if (point.stationId === 'st-wr-lumen' && parameterId === 'par-turb' && dayIndex === 48) value = 28
        if (point.stationId === 'st-wr-meknes' && parameterId === 'par-turb' && dayIndex === 22) {
          value = 400
          suspect = true
        }
        if (point.stationId === 'st-wr-tamri' && dayIndex === 36 && parameterId === 'par-sal') value = 2.2
        if (point.stationId === 'st-wr-tamri' && dayIndex === 36 && parameterId === 'par-cond') value = 80
        const parameter = parameters.find((item) => item.id === parameterId)
        const roll = rand()
        let validationStatus: Measurement['validationStatus'] = 'validated'
        if (suspect) validationStatus = 'suspect'
        else if (dayIndex < dates.length - 2) {
          if (roll > 0.97) validationStatus = 'rejected'
          else if (roll > 0.93) validationStatus = 'raw'
          else if (roll > 0.86) validationStatus = 'pending'
        }
        measurements.push({
          id: `gen-${point.stationId}-${parameterId}-${date}`,
          parameterId,
          value,
          unit: parameter?.unit ?? '',
          timestamp: `${date}T09:00:00+01:00`,
          resourceId: point.resourceId,
          stationId: point.stationId,
          samplingPointId: point.id,
          infrastructureId: point.infrastructureId,
          location: point.location,
          source: dayIndex % 19 === 0 ? 'laboratory' : 'sensor',
          validationStatus,
          nature: point.stationId === 'st-wr-atlas' && dayIndex >= dates.length - 2 ? 'simulated' : 'measured',
          suspect,
        })
      })
    }
  }

  const sidi = infrastructures.find((item) => item.id === 'res-sidi')
  const affected = Math.round((sidi?.volumeStoredM3 ?? 0) * 0.62)
  const contaminations: ContaminationEvent[] = [
    {
      id: 'cont-sidi',
      incidentId: 'inc-sidi',
      type: 'Contamination microbiologique de démonstration',
      resourceId: 'wr-sidi',
      infrastructureId: 'res-sidi',
      parameterIds: ['par-ecoli', 'par-turb', 'par-coli'],
      location: { lat: 31.68, lng: -7.88, label: 'Sidi Démo' },
      severity: 'critical',
      detectedAt: '2026-12-09T08:40:00+01:00',
      radiusKm: 1.2,
      affectedVolumeM3: affected,
      estimationMethod: 'Fraction simulée du volume stocké (62 %). Ce n\'est pas un modèle de dispersion.',
      responsibleId: 'usr-quality',
      correctiveActions: 'Restriction d\'usage simulée, recontrôle du point aval, information de l\'équipe stockage.',
      resolutionStatus: 'open',
      history: [
        { at: '2026-12-09T08:40:00+01:00', note: 'Détection simulée à partir des séries E. coli et turbidité.' },
        { at: '2026-12-09T11:00:00+01:00', note: 'Volume affecté estimé pour la démonstration. Validation humaine requise.' },
      ],
    },
    {
      id: 'cont-azilal-old',
      incidentId: 'inc-azilal-old',
      type: 'Épisode ancien de turbidité (clos)',
      resourceId: 'wr-azilal',
      infrastructureId: 'res-azilal',
      parameterIds: ['par-turb'],
      location: { lat: 31.96, lng: -6.55, label: 'Azilal Démo' },
      severity: 'watch',
      detectedAt: '2026-10-02T10:00:00+01:00',
      radiusKm: 0.4,
      affectedVolumeM3: 0,
      estimationMethod: 'Épisode clos. Volume affecté remis à zéro après clôture de démonstration.',
      responsibleId: 'usr-quality',
      correctiveActions: 'Contrôle complémentaire archivé.',
      resolutionStatus: 'resolved',
      history: [
        { at: '2026-10-02T10:00:00+01:00', note: 'Ouverture.' },
        { at: '2026-10-18T16:00:00+01:00', note: 'Clôture après retour des valeurs dans la plage de démonstration.' },
      ],
    },
  ]

  const incidents: Incident[] = [
    {
      id: 'inc-sidi',
      code: 'INC-2026-014',
      domain: 'cross',
      title: 'Contamination du réservoir Sidi Démo',
      description: 'E. coli et turbidité au-dessus des seuils fictifs. Le volume affecté est une estimation de démonstration.',
      severity: 'critical',
      status: 'open',
      resourceId: 'wr-sidi',
      infrastructureId: 'res-sidi',
      detectedAt: '2026-12-09T08:40:00+01:00',
      ownerId: 'usr-quality',
      contaminationId: 'cont-sidi',
      history: [{ at: '2026-12-09T08:40:00+01:00', status: 'open', by: 'Youssef Amrani', note: 'Ouverture à partir de l\'anomalie de démonstration.' }],
    },
    {
      id: 'inc-rif',
      code: 'INC-2026-011',
      domain: 'storage',
      title: 'Baisse des réserves du barrage Rif Est',
      description: 'Le taux de remplissage de démonstration est passé sous le seuil de veille. La qualité mesurée reste favorable.',
      severity: 'warning',
      status: 'open',
      resourceId: 'wr-rif',
      infrastructureId: 'dam-rif',
      detectedAt: '2026-12-06T07:30:00+01:00',
      ownerId: 'usr-storage',
      contaminationId: null,
      history: [{ at: '2026-12-06T07:30:00+01:00', status: 'open', by: 'Sara El Idrissi', note: 'Alerte de stockage ouverte.' }],
    },
    {
      id: 'inc-lumen',
      code: 'INC-2026-015',
      domain: 'quality',
      title: 'Hausse de turbidité après augmentation des apports',
      description: 'Les apports simulés d\'Oued Lumen augmentent. La turbidité suit. Aucune causalité scientifique n\'est affirmée.',
      severity: 'warning',
      status: 'in_progress',
      resourceId: 'wr-lumen',
      infrastructureId: 'dam-lumen',
      detectedAt: '2026-12-08T09:15:00+01:00',
      ownerId: 'usr-quality',
      contaminationId: null,
      history: [
        { at: '2026-12-08T09:15:00+01:00', status: 'open', by: 'Youssef Amrani', note: 'Signalement.' },
        { at: '2026-12-10T14:00:00+01:00', status: 'in_progress', by: 'Amina Benali', note: 'Surveillance renforcée de démonstration.' },
      ],
    },
    {
      id: 'inc-souss',
      code: 'INC-2026-009',
      domain: 'cross',
      title: 'Pertes et salinité — Souss El Jadid',
      description: 'Les pertes estimées augmentent et la salinité dérive. Le lien est une hypothèse de scénario, pas une causalité établie.',
      severity: 'watch',
      status: 'open',
      resourceId: 'wr-souss',
      infrastructureId: 'dam-souss',
      detectedAt: '2026-12-01T08:00:00+01:00',
      ownerId: 'usr-storage',
      contaminationId: null,
      history: [{ at: '2026-12-01T08:00:00+01:00', status: 'open', by: 'Omar Tazi', note: 'Suivi de scénario ouvert.' }],
    },
    {
      id: 'inc-sensor',
      code: 'INC-2026-016',
      domain: 'technical',
      title: 'Radar de niveau hors ligne — Rif Est',
      description: 'Le capteur de berge ne répond plus. Les niveaux historiques restent disponibles, la dernière transmission est interrompue.',
      severity: 'warning',
      status: 'open',
      resourceId: 'wr-rif',
      infrastructureId: 'dam-rif',
      detectedAt: '2026-12-11T18:20:00+01:00',
      ownerId: 'usr-storage',
      contaminationId: null,
      history: [{ at: '2026-12-11T18:20:00+01:00', status: 'open', by: 'Système de démonstration', note: 'Perte de connexion simulée.' }],
    },
    {
      id: 'inc-azilal-old',
      code: 'INC-2026-004',
      domain: 'quality',
      title: 'Épisode de turbidité clos — Azilal',
      description: 'Incident archivé pour montrer un historique de résolution.',
      severity: 'watch',
      status: 'resolved',
      resourceId: 'wr-azilal',
      infrastructureId: 'res-azilal',
      detectedAt: '2026-10-02T10:00:00+01:00',
      ownerId: 'usr-quality',
      contaminationId: 'cont-azilal-old',
      history: [
        { at: '2026-10-02T10:00:00+01:00', status: 'open', by: 'Youssef Amrani', note: 'Ouverture.' },
        { at: '2026-10-18T16:00:00+01:00', status: 'resolved', by: 'Amina Benali', note: 'Clôture.' },
      ],
    },
  ]

  const alerts: Alert[] = [
    { id: 'alt-sidi', domain: 'contamination', severity: 'critical', status: 'open', title: 'Contamination — Sidi Démo', message: 'Incident microbiologique ouvert. Le volume stocké n\'est pas considéré comme utilisable pour les usages dont l\'évaluation est non conforme.', createdAt: '2026-12-09T08:45:00+01:00', resourceId: 'wr-sidi', infrastructureId: 'res-sidi', stationId: 'st-wr-sidi', incidentId: 'inc-sidi', assigneeId: 'usr-quality', acknowledgedAt: null, resolvedAt: null, simulated: true },
    { id: 'alt-sidi-cross', domain: 'cross', severity: 'critical', status: 'acknowledged', title: 'Volume affecté — Sidi Démo', message: `Estimation de démonstration : ${affected} m³ potentiellement affectés. Cette alerte est partagée entre la qualité et le stockage.`, createdAt: '2026-12-09T11:05:00+01:00', resourceId: 'wr-sidi', infrastructureId: 'res-sidi', stationId: null, incidentId: 'inc-sidi', assigneeId: 'usr-storage', acknowledgedAt: '2026-12-09T15:10:00+01:00', resolvedAt: null, simulated: true },
    { id: 'alt-rif', domain: 'shortage', severity: 'warning', status: 'open', title: 'Réserves basses — Rif Est', message: 'Taux de remplissage de démonstration sous 25 %. La qualité du point principal reste à consulter avant toute décision d\'usage.', createdAt: '2026-12-06T07:35:00+01:00', resourceId: 'wr-rif', infrastructureId: 'dam-rif', stationId: 'st-wr-rif', incidentId: 'inc-rif', assigneeId: 'usr-storage', acknowledgedAt: null, resolvedAt: null, simulated: true },
    { id: 'alt-atlas', domain: 'storage', severity: 'watch', status: 'open', title: 'Veille remplissage — Atlas Vert', message: 'Le remplissage est bas. Seuil de veille de démonstration : 40 %.', createdAt: '2026-12-04T08:00:00+01:00', resourceId: 'wr-atlas', infrastructureId: 'dam-atlas', stationId: null, incidentId: null, assigneeId: null, acknowledgedAt: null, resolvedAt: null, simulated: true },
    { id: 'alt-lumen', domain: 'quality', severity: 'warning', status: 'assigned', title: 'Turbidité en hausse — Oued Lumen', message: 'À rapprocher de la hausse simulée des apports. Ce rapprochement n\'est pas une démonstration de causalité.', createdAt: '2026-12-08T09:20:00+01:00', resourceId: 'wr-lumen', infrastructureId: 'dam-lumen', stationId: 'st-wr-lumen', incidentId: 'inc-lumen', assigneeId: 'usr-quality', acknowledgedAt: '2026-12-08T10:00:00+01:00', resolvedAt: null, simulated: true },
    { id: 'alt-souss', domain: 'cross', severity: 'watch', status: 'open', title: 'Salinité et pertes — Souss El Jadid', message: 'Scénario de démonstration : pertes estimées en hausse et salinité en dérive.', createdAt: '2026-12-01T08:10:00+01:00', resourceId: 'wr-souss', infrastructureId: 'dam-souss', stationId: 'st-wr-souss', incidentId: 'inc-souss', assigneeId: null, acknowledgedAt: null, resolvedAt: null, simulated: true },
    { id: 'alt-sensor', domain: 'technical', severity: 'warning', status: 'open', title: 'Capteur hors ligne — Rif Est', message: 'Radar de niveau en berge hors ligne. Batterie simulée à 8 %.', createdAt: '2026-12-11T18:22:00+01:00', resourceId: 'wr-rif', infrastructureId: 'dam-rif', stationId: 'st-rif-level', incidentId: 'inc-sensor', assigneeId: 'usr-storage', acknowledgedAt: null, resolvedAt: null, simulated: true },
    { id: 'alt-tamri', domain: 'level', severity: 'watch', status: 'open', title: 'Niveau en baisse — Tamri', message: 'Le bassin Tamri Démo perd du volume dans le scénario d\'évaporation.', createdAt: '2026-12-07T09:00:00+01:00', resourceId: 'wr-tamri', infrastructureId: 'res-tamri', stationId: 'st-wr-tamri', incidentId: null, assigneeId: null, acknowledgedAt: null, resolvedAt: null, simulated: true },
  ]

  const equipment: Equipment[] = infrastructures.flatMap((infra, index) => {
    const items: Equipment[] = [
      { id: `eq-${infra.id}-1`, infrastructureId: infra.id, stationId: null, name: infra.kind === 'dam' ? 'Vanne de restitution (démo)' : 'Organe de sortie (démo)', kind: 'vanne', status: infra.operationalStatus === 'out_of_service' ? 'out_of_service' : 'operational', installedAt: `${infra.commissionedYear}-06-01` },
    ]
    if (index % 2 === 0) {
      items.push({ id: `eq-${infra.id}-2`, infrastructureId: infra.id, stationId: null, name: 'Alimentation électrique de secours (démo)', kind: 'énergie', status: 'operational', installedAt: '2019-04-12' })
    }
    return items
  })

  const maintenance = [
    { id: 'mt-1', equipmentId: 'eq-dam-rif-1', infrastructureId: 'dam-rif', title: 'Contrôle de la vanne Rif Est', kind: 'preventive' as const, status: 'planned' as const, dueAt: '2026-12-20', assigneeId: 'usr-storage' },
    { id: 'mt-2', equipmentId: 'eq-dam-souss-1', infrastructureId: 'dam-souss', title: 'Inspection des pertes apparentes', kind: 'corrective' as const, status: 'in_progress' as const, dueAt: '2026-12-15', assigneeId: 'usr-chief' },
    { id: 'mt-3', equipmentId: 'eq-res-sidi-1', infrastructureId: 'res-sidi', title: 'Sécurisation du réservoir Sidi Démo', kind: 'corrective' as const, status: 'planned' as const, dueAt: '2026-12-14', assigneeId: 'usr-quality' },
    { id: 'mt-4', equipmentId: 'eq-dam-safwa-1', infrastructureId: 'dam-safwa', title: 'Maintenance préventive Aïn Safwa', kind: 'preventive' as const, status: 'done' as const, dueAt: '2026-11-28', assigneeId: 'usr-storage' },
  ]

  const samples = buildSamples(samplingPoints, measurements)
  const analyses = samples
    .filter((sample) => ['results_received', 'validated', 'archived'].includes(sample.status))
    .flatMap((sample) =>
      sample.requestedParameterIds.slice(0, 4).map((parameterId) => {
        const measurement = measurements.find(
          (item) =>
            item.samplingPointId === sample.samplingPointId &&
            item.parameterId === parameterId &&
            item.timestamp.slice(0, 10) === sample.collectedAt.slice(0, 10),
        )
        const parameter = parameters.find((item) => item.id === parameterId)
        const raw = measurement?.value ?? null
        const validated = sample.status === 'results_received' ? null : raw
        return {
          id: `an-${sample.id}-${parameterId}`,
          sampleId: sample.id,
          laboratoryId: sample.laboratoryId ?? 'lab-atlas',
          parameterId,
          rawValue: raw,
          unit: parameter?.unit ?? '',
          lod: parameterId === 'par-ecoli' ? 1 : 0.01,
          method: parameter?.method ?? 'Méthode de démonstration',
          validationStatus: sample.status === 'results_received' ? 'raw' as const : 'validated' as const,
          validatedValue: validated,
          validatedBy: validated == null ? null : 'Karim Berrada',
          validatedAt: validated == null ? null : '2026-12-12T11:00:00+01:00',
          documentName: validated == null ? null : `${sample.code}-bulletin.txt`,
        }
      }),
    )

  const organization = {
    id: 'org-demo',
    name: 'Établissement de démonstration WATER',
    type: 'Organisme fictif de supervision',
  }
  const teams = [
    { id: 'team-quality', organizationId: 'org-demo', name: 'Pôle qualité', memberIds: ['usr-admin', 'usr-quality'] },
    { id: 'team-storage', organizationId: 'org-demo', name: 'Pôle stockage', memberIds: ['usr-storage', 'usr-chief'] },
    { id: 'team-lab', organizationId: 'org-demo', name: 'Laboratoire de démonstration', memberIds: ['usr-lab'] },
  ]
  const users = [
    { id: 'usr-admin', organizationId: 'org-demo', teamId: 'team-quality', name: 'Amina Benali', email: 'amina.benali@demo.water', role: 'admin' as const, title: 'Responsable de la plateforme de démonstration' },
    { id: 'usr-quality', organizationId: 'org-demo', teamId: 'team-quality', name: 'Youssef Amrani', email: 'youssef.amrani@demo.water', role: 'quality_analyst' as const, title: 'Analyste qualité' },
    { id: 'usr-storage', organizationId: 'org-demo', teamId: 'team-storage', name: 'Sara El Idrissi', email: 'sara.elidrissi@demo.water', role: 'storage_operator' as const, title: 'Opératrice stockage' },
    { id: 'usr-lab', organizationId: 'org-demo', teamId: 'team-lab', name: 'Karim Berrada', email: 'karim.berrada@demo.water', role: 'lab_tech' as const, title: 'Technicien de laboratoire' },
    { id: 'usr-view', organizationId: 'org-demo', teamId: 'team-quality', name: 'Nadia Chraibi', email: 'nadia.chraibi@demo.water', role: 'viewer' as const, title: 'Consultation' },
    { id: 'usr-chief', organizationId: 'org-demo', teamId: 'team-storage', name: 'Omar Tazi', email: 'omar.tazi@demo.water', role: 'storage_operator' as const, title: 'Chef d\'équipe stockage' },
  ]

  const draft: DemoDatabase = {
    revision: DATA_REVISION,
    asOf: DEMO_AS_OF,
    regions,
    organization,
    teams,
    users,
    currentUserId: 'usr-admin',
    units: uniqueUnits(),
    resources,
    infrastructures,
    stations,
    sensors,
    parameters,
    samplingPoints,
    measurements,
    storageDays: storage.days,
    standards,
    thresholds,
    laboratories: [
      { id: 'lab-atlas', name: 'Laboratoire Démo Atlas', organizationId: 'org-demo', regionId: 'reg-ms', city: 'Marrakech', accreditation: 'Accréditation fictive DEMO-LAB-ATLAS. Aucun lien avec un organisme réel.', status: 'active' as const },
      { id: 'lab-rif', name: 'Laboratoire Démo Rif', organizationId: 'org-demo', regionId: 'reg-tta', city: 'Tétouan', accreditation: 'Accréditation fictive DEMO-LAB-RIF.', status: 'active' as const },
      { id: 'lab-souss', name: 'Laboratoire Démo Souss', organizationId: 'org-demo', regionId: 'reg-sm', city: 'Agadir', accreditation: 'Accréditation fictive DEMO-LAB-SOUSS.', status: 'active' as const },
    ],
    samples,
    analyses,
    assessments: [] as DemoDatabase['assessments'],
    wqiMethods: [
      {
        id: 'wqi-mean',
        name: 'IQE-DEMO moyenne pondérée',
        fictitious: true as const,
        description: 'Moyenne pondérée de notes normalisées. Méthode fictive, non validée scientifiquement.',
        parameterIds: ['par-ph', 'par-turb', 'par-do', 'par-no3', 'par-cond'],
        weights: { 'par-ph': 0.2, 'par-turb': 0.25, 'par-do': 0.2, 'par-no3': 0.2, 'par-cond': 0.15 },
        normalization: 'Chaque paramètre est ramené à une note de 0 à 100 à partir d\'un seuil fictif ou, à défaut, d\'une borne vraisemblable.',
        missingPolicy: 'insufficient_if_over_40' as const,
        aggregation: 'weighted_mean' as const,
      },
      {
        id: 'wqi-min',
        name: 'IQE-DEMO paramètre limitant',
        fictitious: true as const,
        description: 'Retient la plus faible des notes de démonstration. Méthode fictive.',
        parameterIds: ['par-ph', 'par-turb', 'par-do', 'par-no3', 'par-ecoli'],
        weights: { 'par-ph': 1, 'par-turb': 1, 'par-do': 1, 'par-no3': 1, 'par-ecoli': 1 },
        normalization: 'Même normalisation que la moyenne, puis conservation de la note minimale.',
        missingPolicy: 'renormalize' as const,
        aggregation: 'limiting' as const,
      },
    ],
    anomalies: [] as Anomaly[],
    contaminations,
    facilities: [
      { id: 'tf-safwa', name: 'Station de traitement Démo Aïn Safwa', kind: 'drinking' as const, regionId: 'reg-fm', resourceId: 'wr-safwa', infrastructureId: 'dam-safwa', location: { lat: 34.25, lng: -4.86, label: 'Traitement Aïn Safwa' }, processSteps: ['Dégrillage', 'Coagulation de démonstration', 'Décantation', 'Filtration', 'Désinfection de démonstration'], status: 'operational' as const, capacityM3PerDay: 180_000 },
      { id: 'tf-step', name: 'STEP Démo Agadir', kind: 'wastewater' as const, regionId: 'reg-sm', resourceId: 'wr-reuse', infrastructureId: 'res-reuse', location: { lat: 30.35, lng: -9.5, label: 'STEP Démo Agadir' }, processSteps: ['Prétraitement', 'Boues activées de démonstration', 'Clarification', 'Désinfection'], status: 'operational' as const, capacityM3PerDay: 40_000 },
      { id: 'tf-safi', name: 'Unité industrielle Démo Safi', kind: 'industrial' as const, regionId: 'reg-ms', resourceId: 'wr-safi', infrastructureId: 'res-safi', location: { lat: 32.26, lng: -9.16, label: 'Unité Safi' }, processSteps: ['Décantation', 'Filtration', 'Contrôle métaux de démonstration'], status: 'restricted' as const, capacityM3PerDay: 12_000 },
    ],
    treatmentOps: [
      { id: 'top-safwa-1', facilityId: 'tf-safwa', date: '2026-12-10', before: [{ parameterId: 'par-turb', value: 7.6, unit: 'NTU' }, { parameterId: 'par-ecoli', value: 4, unit: 'UFC/100 mL' }, { parameterId: 'par-mes', value: 14, unit: 'mg/L' }], after: [{ parameterId: 'par-turb', value: 0.4, unit: 'NTU' }, { parameterId: 'par-ecoli', value: 0, unit: 'UFC/100 mL' }, { parameterId: 'par-mes', value: 0.8, unit: 'mg/L' }], performanceNote: 'Abattement simulé. Les valeurs « après » correspondent au point de sortie de démonstration, pas à une garantie de traitement.', incident: null },
      { id: 'top-step-1', facilityId: 'tf-step', date: '2026-12-08', before: [{ parameterId: 'par-bod', value: 180, unit: 'mg/L' }, { parameterId: 'par-cod', value: 340, unit: 'mg/L' }, { parameterId: 'par-ecoli', value: 2_000_000, unit: 'UFC/100 mL' }], after: [{ parameterId: 'par-bod', value: 16, unit: 'mg/L' }, { parameterId: 'par-cod', value: 48, unit: 'mg/L' }, { parameterId: 'par-ecoli', value: 35, unit: 'UFC/100 mL' }], performanceNote: 'Comparaison simulée entrée / sortie de la STEP fictive.', incident: null },
      { id: 'top-safi-1', facilityId: 'tf-safi', date: '2026-12-05', before: [{ parameterId: 'par-pb', value: 28, unit: 'µg/L' }, { parameterId: 'par-hydro', value: 140, unit: 'µg/L' }], after: [{ parameterId: 'par-pb', value: 16, unit: 'µg/L' }, { parameterId: 'par-hydro', value: 62, unit: 'µg/L' }], performanceNote: 'Le plomb indicateur reste au-dessus du seuil fictif d\'alimentation après cette opération simulée.', incident: 'Résidu métallique encore visible dans le jeu de données.' },
    ],
    alerts,
    incidents,
    interventions: [
      { id: 'iv-sidi', incidentId: 'inc-sidi', infrastructureId: 'res-sidi', stationId: 'st-wr-sidi', title: 'Recontrôle et restriction d\'usage — Sidi Démo', type: 'corrective' as const, status: 'assigned' as const, assigneeId: 'usr-quality', scheduledAt: '2026-12-14T08:00:00+01:00', notes: 'Intervention de démonstration. Aucun ordre n\'est envoyé à un équipement.' },
      { id: 'iv-rif', incidentId: 'inc-sensor', infrastructureId: 'dam-rif', stationId: 'st-rif-level', title: 'Remplacement simulé du radar de niveau', type: 'corrective' as const, status: 'planned' as const, assigneeId: 'usr-storage', scheduledAt: '2026-12-16T09:00:00+01:00', notes: 'Tâche de maintenance de démonstration.' },
      { id: 'iv-safwa', incidentId: null, infrastructureId: 'dam-safwa', stationId: 'st-safwa-out', title: 'Visite préventive de la station de traitement', type: 'preventive' as const, status: 'done' as const, assigneeId: 'usr-lab', scheduledAt: '2026-11-20T09:00:00+01:00', notes: 'Visite archivée.' },
    ],
    equipment,
    maintenance,
    datasets: [],
    sources: [
      { id: 'src-sensor', name: 'Capteurs de démonstration', kind: 'sensor' as const, description: 'Séries journalières produites par le générateur reproductible.' },
      { id: 'src-lab', name: 'Laboratoires fictifs', kind: 'laboratory' as const, description: 'Bulletins de démonstration rattachés aux prélèvements.' },
      { id: 'src-manual', name: 'Saisie manuelle', kind: 'manual' as const, description: 'Mesures ajoutées depuis les formulaires.' },
      { id: 'src-import', name: 'Imports de fichiers', kind: 'import' as const, description: 'Fichiers CSV, JSON ou Excel déposés dans le Data Center.' },
      { id: 'src-sim', name: 'Simulations', kind: 'simulation' as const, description: 'Prévisions, scénarios et valeurs marquées comme simulées.' },
    ],
    imports: [],
    audit: [
      { id: 'aud-seed-1', at: '2026-12-13T08:00:00+01:00', userId: 'usr-admin', action: 'Jeu de démonstration chargé', detail: 'Génération reproductible WATER-DEMO.' },
    ],
    scenarios: [],
    predictions: [
      { id: 'pred-rif', modelId: 'DEMO-VOL-FORECAST', targetType: 'volume' as const, targetId: 'dam-rif', parameterId: null, createdAt: '2026-12-12T18:00:00+01:00', horizonDays: 14, summary: 'Extrapolation linéaire de démonstration : le volume de Rif Est reste bas si les sorties ne diminuent pas.', fictitious: true as const, uncertainty: 'Bande simulée, pas un intervalle de confiance.', validatedBy: null },
      { id: 'pred-sidi', modelId: 'DEMO-WQ-FORECAST', targetType: 'quality' as const, targetId: 'wr-sidi', parameterId: 'par-ecoli', createdAt: '2026-12-12T18:05:00+01:00', horizonDays: 7, summary: 'Le niveau élevé d\'E. coli est prolongé par une extrapolation. Ce n\'est pas une prévision sanitaire.', fictitious: true as const, uncertainty: 'Écart résiduel simulé.', validatedBy: null },
    ],
    reports: [
      { id: 'rpt-1', title: 'Bilan de démonstration — semaine du 7 décembre', kind: 'Bilan périodique', domain: 'combined' as const, createdAt: '2026-12-12T17:00:00+01:00', resourceId: null, infrastructureId: null, periodLabel: '7–13 décembre 2026', summary: 'Sidi Démo reste non conforme au référentiel fictif. Rif Est et Atlas Vert sont en remplissage bas.' },
    ],
    sampleStatuses: [
      { id: 'created', label: 'Créé' },
      { id: 'identified', label: 'Identifié' },
      { id: 'collected', label: 'Prélevé' },
      { id: 'sent', label: 'Transmis au laboratoire' },
      { id: 'received', label: 'Réceptionné' },
      { id: 'in_analysis', label: 'En analyse' },
      { id: 'results_received', label: 'Résultats reçus' },
      { id: 'validated', label: 'Validé' },
      { id: 'archived', label: 'Archivé' },
      { id: 'rejected', label: 'Rejeté' },
    ],
    notificationPrefs: { email: false, inApp: true, criticalOnly: false },
    integrations: [
      { id: 'api', name: 'API FastAPI', status: 'not_connected' as const, note: 'Prévue. La maquette utilise le fournisseur de données simulées.' },
      { id: 'iot', name: 'Flux capteurs temps réel', status: 'not_connected' as const, note: 'Les mesures IoT sont simulées. Aucune passerelle n\'est connectée.' },
      { id: 'labs', name: 'Laboratoires externes', status: 'not_connected' as const, note: 'Les laboratoires du jeu sont fictifs.' },
      { id: 'internal', name: 'Jeu de données interne', status: 'simulated' as const, note: 'Source active de la maquette.' },
    ],
  }

  const pointMeknes = 'sp-st-wr-meknes'
  const pointSafwa = 'sp-st-wr-safwa'
  const pointSidi = 'sp-st-wr-sidi'
  for (const [pointId, resourceId, standardId] of [
    [pointMeknes, 'wr-meknes', 'std-aep'],
    [pointSafwa, 'wr-safwa', 'std-aep'],
    [pointSidi, 'wr-sidi', 'std-aep'],
  ] as const) {
    const resource = resources.find((item) => item.id === resourceId)
    const standard = standards.find((item) => item.id === standardId)
    if (!resource || !standard) continue
    const report = evaluatePoint({
      standard,
      thresholds,
      parameters,
      measurements,
      resourceType: resource.type,
      pointId,
      periodStart: '2026-11-14',
      periodEnd: DEMO_AS_OF,
    })
    draft.assessments.push({
      id: `ass-${pointId}`,
      resourceId,
      samplingPointId: pointId,
      standardId,
      usage: standard.usage,
      assessedAt: '2026-12-13T12:00:00+01:00',
      verdict: report.verdict,
      rows: report.rows,
      note: report.blockedReason ?? 'Évaluation de démonstration enregistrée à la date d\'arrêt. Elle ne conclut pas à la potabilité.',
    })
  }

  draft.anomalies = detectAnomalies(draft)
  draft.datasets = [
    { id: 'ds-measures', name: 'Mesures de qualité', domain: 'quality', sourceId: 'src-sensor', format: 'internal', records: measurements.length, updatedAt: DEMO_AS_OF, provenance: 'Générateur reproductible WATER-DEMO', simulated: true, description: 'Séries journalières rattachées aux stations, ressources et infrastructures.' },
    { id: 'ds-storage', name: 'Bilans journaliers de stockage', domain: 'storage', sourceId: 'src-sim', format: 'internal', records: storage.days.length, updatedAt: DEMO_AS_OF, provenance: 'Générateur reproductible WATER-DEMO', simulated: true, description: 'Volumes, niveaux, apports, sorties et pertes. Les apports sont des parts exclusives.' },
    { id: 'ds-samples', name: 'Prélèvements et analyses', domain: 'quality', sourceId: 'src-lab', format: 'internal', records: samples.length, updatedAt: DEMO_AS_OF, provenance: 'Laboratoires fictifs', simulated: true, description: 'Circuit de démonstration, du prélèvement à l\'archivage.' },
    { id: 'ds-assets', name: 'Référentiel des ouvrages et ressources', domain: 'shared', sourceId: 'src-manual', format: 'internal', records: infrastructures.length + resources.length, updatedAt: DEMO_AS_OF, provenance: 'Catalogue de démonstration', simulated: true, description: 'Identifiants partagés entre les modules Qualité et Stockage.' },
  ]
  return draft
}

function uniqueUnits(): DemoDatabase['units'] {
  const seen = new Map<string, DemoDatabase['units'][number]>()
  for (const parameter of parameters) {
    if (!seen.has(parameter.unit)) {
      seen.set(parameter.unit, { symbol: parameter.unit, name: parameter.unit, dimension: parameter.category })
    }
  }
  return [...seen.values()]
}

function buildSamples(points: SamplingPoint[], measurements: Measurement[]): WaterSample[] {
  const plan: { pointId: string; status: WaterSample['status']; daysAgo: number; lab: string }[] = [
    { pointId: 'sp-st-wr-sidi', status: 'in_analysis', daysAgo: 1, lab: 'lab-atlas' },
    { pointId: 'sp-st-wr-safwa', status: 'validated', daysAgo: 5, lab: 'lab-atlas' },
    { pointId: 'sp-st-safwa-out', status: 'validated', daysAgo: 3, lab: 'lab-atlas' },
    { pointId: 'sp-st-wr-lumen', status: 'results_received', daysAgo: 2, lab: 'lab-rif' },
    { pointId: 'sp-st-wr-rif', status: 'collected', daysAgo: 1, lab: 'lab-rif' },
    { pointId: 'sp-st-wr-souss', status: 'sent', daysAgo: 2, lab: 'lab-souss' },
    { pointId: 'sp-st-wr-meknes', status: 'archived', daysAgo: 20, lab: 'lab-atlas' },
    { pointId: 'sp-st-wr-khenifra', status: 'validated', daysAgo: 8, lab: 'lab-atlas' },
    { pointId: 'sp-st-wr-tensift', status: 'received', daysAgo: 1, lab: 'lab-atlas' },
    { pointId: 'sp-st-wr-safi', status: 'in_analysis', daysAgo: 3, lab: 'lab-atlas' },
    { pointId: 'sp-st-wr-reuse', status: 'validated', daysAgo: 4, lab: 'lab-souss' },
    { pointId: 'sp-st-wr-tamri', status: 'identified', daysAgo: 0, lab: 'lab-souss' },
    { pointId: 'sp-st-wr-atlas', status: 'created', daysAgo: 0, lab: 'lab-atlas' },
    { pointId: 'sp-st-wr-tamesna', status: 'rejected', daysAgo: 9, lab: 'lab-atlas' },
    { pointId: 'sp-st-wr-sebou', status: 'archived', daysAgo: 30, lab: 'lab-rif' },
    { pointId: 'sp-st-wr-haouz', status: 'results_received', daysAgo: 6, lab: 'lab-atlas' },
  ]
  const order: WaterSample['status'][] = ['created', 'identified', 'collected', 'sent', 'received', 'in_analysis', 'results_received', 'validated', 'archived']
  return plan.flatMap((item, index) => {
    const point = points.find((entry) => entry.id === item.pointId)
    if (!point) return []
    const collected = historyDates()[historyDates().length - 1 - item.daysAgo] ?? DEMO_AS_OF
    const endIndex = item.status === 'rejected' ? 4 : order.indexOf(item.status)
    const history = order.slice(0, Math.max(0, endIndex) + (item.status === 'rejected' ? 0 : 1)).map((status, step) => ({
      at: `${collected}T${String(8 + step).padStart(2, '0')}:00:00+01:00`,
      status,
      by: 'Karim Berrada',
      note: 'Transition de démonstration.',
    }))
    if (item.status === 'rejected') {
      history.push({ at: `${collected}T16:00:00+01:00`, status: 'rejected', by: 'Amina Benali', note: 'Échantillon rejeté dans le circuit de démonstration.' })
    }
    const requested = point.parameterIds.slice(0, 5)
    const hasMeasure = measurements.some((measurement) => measurement.samplingPointId === point.id)
    if (!hasMeasure) return []
    return [{
      id: `smp-${index + 1}`,
      code: `ECH-26-${String(index + 1).padStart(3, '0')}`,
      resourceId: point.resourceId,
      samplingPointId: point.id,
      infrastructureId: point.infrastructureId,
      collectedAt: `${collected}T08:30:00+01:00`,
      responsibleId: index % 2 === 0 ? 'usr-lab' : 'usr-quality',
      conditions: index % 3 === 0 ? 'Temps calme, prélèvement en berge.' : 'Conditions de démonstration, sans incident météo saisi.',
      requestedParameterIds: requested,
      laboratoryId: item.lab,
      status: item.status,
      history,
    }]
  })
}
