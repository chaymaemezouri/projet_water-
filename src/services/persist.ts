import type { DemoDatabase, Measurement, StorageDay } from '../types/domain.ts'

const sliceKeys = [
  'currentUserId',
  'organization',
  'teams',
  'users',
  'resources',
  'infrastructures',
  'stations',
  'sensors',
  'parameters',
  'samplingPoints',
  'standards',
  'thresholds',
  'laboratories',
  'samples',
  'analyses',
  'assessments',
  'wqiMethods',
  'anomalies',
  'contaminations',
  'facilities',
  'treatmentOps',
  'alerts',
  'incidents',
  'interventions',
  'equipment',
  'maintenance',
  'datasets',
  'imports',
  'audit',
  'scenarios',
  'predictions',
  'reports',
  'sampleStatuses',
  'notificationPrefs',
  'integrations',
] as const

export interface PersistedDemo {
  revision: string
  slices: Partial<DemoDatabase>
  addedMeasurements: Measurement[]
  editedStorageDays: StorageDay[]
}

export function extractPersisted(db: DemoDatabase): PersistedDemo {
  const slices: Partial<DemoDatabase> = {}
  for (const key of sliceKeys) {
    slices[key] = db[key] as never
  }
  return {
    revision: db.revision,
    slices,
    addedMeasurements: db.measurements.filter((measurement) => measurement.id.startsWith('usr-')),
    editedStorageDays: db.storageDays.filter((day) => day.edited),
  }
}

export function applyPersisted(base: DemoDatabase, saved: PersistedDemo): DemoDatabase {
  if (saved.revision !== base.revision) return base
  const next: DemoDatabase = {
    ...base,
    ...saved.slices,
    measurements: base.measurements,
    storageDays: base.storageDays,
  }
  const known = new Set(base.measurements.map((measurement) => measurement.id))
  next.measurements = base.measurements.concat(saved.addedMeasurements.filter((measurement) => !known.has(measurement.id)))
  const edited = new Map(saved.editedStorageDays.map((day) => [`${day.infrastructureId}|${day.date}`, day]))
  const merged = base.storageDays.map((day) => edited.get(`${day.infrastructureId}|${day.date}`) ?? day)
  const knownDays = new Set(base.storageDays.map((day) => `${day.infrastructureId}|${day.date}`))
  for (const day of saved.editedStorageDays) {
    if (!knownDays.has(`${day.infrastructureId}|${day.date}`)) merged.push(day)
  }
  merged.sort((a, b) => a.date.localeCompare(b.date) || a.infrastructureId.localeCompare(b.infrastructureId))
  next.storageDays = merged
  return next
}
