export type Id = string

export type UsageCode = 'aep' | 'irrigation' | 'industry' | 'ecological' | 'reuse'

export type ResourceType = 'reservoir' | 'river' | 'lake' | 'groundwater' | 'treated_effluent'

export type InfraKind = 'dam' | 'reservoir' | 'cistern' | 'basin'

export type OperationalStatus = 'operational' | 'restricted' | 'maintenance' | 'out_of_service'

export type ValidationStatus = 'raw' | 'pending' | 'validated' | 'rejected' | 'suspect'

export type MeasureNature = 'measured' | 'simulated'

export type MeasureSource = 'sensor' | 'laboratory' | 'manual' | 'import'

export type AlertSeverity = 'info' | 'watch' | 'warning' | 'critical'

export type AlertStatus = 'open' | 'acknowledged' | 'assigned' | 'resolved'

export type AlertDomain =
  | 'quality'
  | 'contamination'
  | 'storage'
  | 'level'
  | 'shortage'
  | 'technical'
  | 'cross'

export type ComplianceVerdict =
  | 'compliant'
  | 'non_compliant'
  | 'to_verify'
  | 'insufficient_data'
  | 'not_evaluated'

export type SampleStatus =
  | 'created'
  | 'identified'
  | 'collected'
  | 'sent'
  | 'received'
  | 'in_analysis'
  | 'results_received'
  | 'validated'
  | 'archived'
  | 'rejected'

export type ParameterCategory = 'physical' | 'chemical' | 'microbiological' | 'contaminant'

export type QualityDirection = 'higher_worse' | 'lower_worse' | 'range'

export type RoleId = 'admin' | 'quality_analyst' | 'storage_operator' | 'lab_tech' | 'viewer'

export interface GeoPoint {
  lat: number
  lng: number
  label: string
}

export interface Region {
  id: Id
  name: string
  code: string
}

export interface Organization {
  id: Id
  name: string
  type: string
}

export interface Team {
  id: Id
  organizationId: Id
  name: string
  memberIds: Id[]
}

export interface User {
  id: Id
  organizationId: Id
  teamId: Id
  name: string
  email: string
  role: RoleId
  title: string
}

export interface UnitOfMeasure {
  symbol: string
  name: string
  dimension: string
}

export interface WaterResource {
  id: Id
  code: string
  name: string
  type: ResourceType
  regionId: Id
  location: GeoPoint
  usages: UsageCode[]
  infrastructureIds: Id[]
  basin: string
  description: string
}

export interface CapacityPoint {
  levelM: number
  volumeM3: number
}

export interface TreatmentClearance {
  usage: UsageCode
  at: string
  by: string
  standardId: Id
  note: string
}

export interface InfraDocument {
  id: Id
  name: string
  kind: string
  updatedAt: string
}

export interface Infrastructure {
  id: Id
  code: string
  name: string
  kind: InfraKind
  regionId: Id
  resourceId: Id
  location: GeoPoint
  basin: string
  damType: string | null
  capacityMaxM3: number
  deadStorageM3: number
  reservedM3: number
  volumeStoredM3: number
  levelM: number
  curve: CapacityPoint[]
  operationalStatus: OperationalStatus
  usages: UsageCode[]
  commissionedYear: number
  critical: boolean
  notes: string
  /** Coût unitaire fictif, absent lorsqu'il n'est pas renseigné. */
  costPerM3: number | null
  documents: InfraDocument[]
  clearances: TreatmentClearance[]
}

export interface Station {
  id: Id
  code: string
  name: string
  regionId: Id
  resourceId: Id
  infrastructureId: Id | null
  location: GeoPoint
  domain: 'quality' | 'storage' | 'mixed'
  status: 'active' | 'inactive' | 'maintenance'
  primary: boolean
}

export interface Sensor {
  id: Id
  code: string
  name: string
  stationId: Id
  kind:
    | 'multiparameter'
    | 'level_radar'
    | 'flowmeter'
    | 'rain_gauge'
    | 'turbidimeter'
    | 'ph_probe'
    | 'conductivity'
  parameterIds: Id[]
  frequencyMin: number
  connection: 'online' | 'degraded' | 'offline'
  batteryPct: number | null
  status: 'ok' | 'warning' | 'fault'
}

export interface Parameter {
  id: Id
  code: string
  name: string
  symbol: string
  category: ParameterCategory
  description: string
  unit: string
  method: string
  status: 'active' | 'draft' | 'retired'
  plausibleMin: number
  plausibleMax: number
  direction: QualityDirection
  rangeIdeal: [number, number] | null
  history: { at: string; note: string }[]
}

export interface SamplingPoint {
  id: Id
  code: string
  name: string
  resourceId: Id
  stationId: Id
  infrastructureId: Id | null
  location: GeoPoint
  parameterIds: Id[]
  frequency: string
  status: 'active' | 'inactive' | 'anomaly'
  equipment: string[]
}

export interface Measurement {
  id: Id
  parameterId: Id
  value: number
  unit: string
  timestamp: string
  resourceId: Id
  stationId: Id
  samplingPointId: Id | null
  infrastructureId: Id | null
  location: GeoPoint
  source: MeasureSource
  validationStatus: ValidationStatus
  nature: MeasureNature
  suspect: boolean
}

export interface FlowParts {
  natural: number
  precipitation: number
  transferIn: number
  other: number
}

export interface OutflowParts {
  withdrawal: number
  release: number
  transferOut: number
  technical: number
}

export interface UsageSplit {
  aep: number
  irrigation: number
  industry: number
  ecological: number
  reuse: number
}

export interface LossParts {
  evaporation: number
  infiltration: number
  leak: number
  unexplained: number
}

export interface StorageDay {
  infrastructureId: Id
  date: string
  volumeM3: number
  levelM: number
  /** Volume recalculé à partir du niveau mesuré et de la courbe de capacité. */
  volumeFromCurveM3: number
  inflows: FlowParts
  outflows: OutflowParts
  /** Répartition du prélèvement uniquement. N'est pas ajoutée au total des sorties. */
  usageOfWithdrawal: UsageSplit
  losses: LossParts
  lossMethod: {
    evaporation: 'estimated' | 'measured'
    infiltration: 'estimated' | 'measured'
    leak: 'estimated' | 'measured'
    unexplained: 'estimated'
  }
  balance: {
    volumeInitialM3: number
    totalIn: number
    totalOut: number
    totalLoss: number
    volumeFinalEstimatedM3: number
    volumeFinalObservedM3: number
    gapM3: number
  }
  edited?: boolean
}

export interface QualityStandard {
  id: Id
  name: string
  fictitious: true
  issuer: string
  document: string
  version: string
  effectiveDate: string
  usage: UsageCode
  waterTypes: ResourceType[]
  disclaimer: string
}

export interface QualityThreshold {
  id: Id
  standardId: Id
  parameterId: Id
  unit: string
  min: number | null
  max: number | null
  condition: string
}

export interface Laboratory {
  id: Id
  name: string
  organizationId: Id
  regionId: Id
  city: string
  accreditation: string
  status: 'active' | 'suspended'
}

export interface StatusChange {
  at: string
  status: string
  by: string
  note: string
}

export interface WaterSample {
  id: Id
  code: string
  resourceId: Id
  samplingPointId: Id
  infrastructureId: Id | null
  collectedAt: string
  responsibleId: Id
  conditions: string
  requestedParameterIds: Id[]
  laboratoryId: Id | null
  status: SampleStatus
  history: StatusChange[]
}

export interface AnalysisResult {
  id: Id
  sampleId: Id
  laboratoryId: Id
  parameterId: Id
  rawValue: number | null
  unit: string
  lod: number | null
  method: string
  validationStatus: 'raw' | 'validated' | 'rejected'
  validatedValue: number | null
  validatedBy: string | null
  validatedAt: string | null
  documentName: string | null
}

export interface ParameterVerdict {
  parameterId: Id
  verdict: ComplianceVerdict
  value: number | null
  thresholdLabel: string
  gap: number | null
}

export interface QualityAssessment {
  id: Id
  resourceId: Id
  samplingPointId: Id
  standardId: Id
  usage: UsageCode
  assessedAt: string
  verdict: ComplianceVerdict
  rows: ParameterVerdict[]
  note: string
}

export interface WqiMethod {
  id: Id
  name: string
  fictitious: true
  description: string
  parameterIds: Id[]
  weights: Record<string, number>
  normalization: string
  missingPolicy: 'renormalize' | 'insufficient_if_over_40'
  aggregation: 'weighted_mean' | 'limiting'
}

export interface Anomaly {
  id: Id
  fingerprint: string
  detectedAt: string
  rule: 'threshold' | 'jump' | 'plausible' | 'gap' | 'inconsistency'
  parameterId: Id | null
  resourceId: Id
  stationId: Id | null
  infrastructureId: Id | null
  measurementId: Id | null
  severity: AlertSeverity
  summary: string
  status: 'open' | 'confirmed' | 'rejected'
  simulated: true
}

export interface ContaminationEvent {
  id: Id
  incidentId: Id
  type: string
  resourceId: Id
  infrastructureId: Id | null
  parameterIds: Id[]
  location: GeoPoint
  severity: AlertSeverity
  detectedAt: string
  radiusKm: number
  affectedVolumeM3: number
  estimationMethod: string
  responsibleId: Id
  correctiveActions: string
  resolutionStatus: 'open' | 'in_progress' | 'resolved'
  history: { at: string; note: string }[]
}

export interface TreatmentFacility {
  id: Id
  name: string
  kind: 'drinking' | 'wastewater' | 'industrial'
  regionId: Id
  resourceId: Id
  infrastructureId: Id | null
  location: GeoPoint
  processSteps: string[]
  status: OperationalStatus
  capacityM3PerDay: number
}

export interface TreatmentReading {
  parameterId: Id
  value: number
  unit: string
}

export interface TreatmentOperation {
  id: Id
  facilityId: Id
  date: string
  before: TreatmentReading[]
  after: TreatmentReading[]
  performanceNote: string
  incident: string | null
}

export interface Alert {
  id: Id
  domain: AlertDomain
  severity: AlertSeverity
  status: AlertStatus
  title: string
  message: string
  createdAt: string
  resourceId: Id | null
  infrastructureId: Id | null
  stationId: Id | null
  incidentId: Id | null
  assigneeId: Id | null
  acknowledgedAt: string | null
  resolvedAt: string | null
  simulated: boolean
}

export interface Incident {
  id: Id
  code: string
  domain: 'quality' | 'storage' | 'technical' | 'cross'
  title: string
  description: string
  severity: AlertSeverity
  status: 'open' | 'in_progress' | 'resolved'
  resourceId: Id | null
  infrastructureId: Id | null
  detectedAt: string
  ownerId: Id
  contaminationId: Id | null
  history: StatusChange[]
}

export interface Intervention {
  id: Id
  incidentId: Id | null
  infrastructureId: Id | null
  stationId: Id | null
  title: string
  type: 'preventive' | 'corrective' | 'inspection'
  status: 'planned' | 'assigned' | 'in_progress' | 'done' | 'cancelled'
  assigneeId: Id
  scheduledAt: string
  notes: string
}

export interface Equipment {
  id: Id
  infrastructureId: Id | null
  stationId: Id | null
  name: string
  kind: string
  status: OperationalStatus
  installedAt: string
}

export interface MaintenanceTask {
  id: Id
  equipmentId: Id
  infrastructureId: Id | null
  title: string
  kind: 'preventive' | 'corrective'
  status: 'planned' | 'in_progress' | 'done'
  dueAt: string
  assigneeId: Id
}

export interface DatasetMeta {
  id: Id
  name: string
  domain: 'quality' | 'storage' | 'shared'
  sourceId: Id
  format: 'csv' | 'json' | 'xlsx' | 'internal'
  records: number
  updatedAt: string
  provenance: string
  simulated: boolean
  description: string
}

export interface DataSource {
  id: Id
  name: string
  kind: 'sensor' | 'laboratory' | 'manual' | 'import' | 'simulation'
  description: string
}

export interface ImportJob {
  id: Id
  filename: string
  format: string
  domain: 'quality' | 'storage' | 'shared'
  importedAt: string
  rows: number
  rejected: number
  status: 'committed' | 'failed'
  note: string
}

export interface AuditEvent {
  id: Id
  at: string
  userId: Id
  action: string
  detail: string
}

export interface ScenarioRecord {
  id: Id
  name: string
  kind: string
  createdAt: string
  assumptions: Record<string, number | string>
  results: Record<string, number | string>
}

export interface PredictionRecord {
  id: Id
  modelId: string
  targetType: 'quality' | 'volume' | 'shortage'
  targetId: Id
  parameterId: Id | null
  createdAt: string
  horizonDays: number
  summary: string
  fictitious: true
  uncertainty: string
  validatedBy: string | null
}

export interface ReportRecord {
  id: Id
  title: string
  kind: string
  domain: 'quality' | 'storage' | 'combined'
  createdAt: string
  resourceId: Id | null
  infrastructureId: Id | null
  periodLabel: string
  summary: string
}

export interface SampleStatusDef {
  id: SampleStatus
  label: string
}

export interface IntegrationDef {
  id: string
  name: string
  status: 'not_connected' | 'simulated'
  note: string
}

export interface DemoDatabase {
  revision: string
  asOf: string
  regions: Region[]
  organization: Organization
  teams: Team[]
  users: User[]
  currentUserId: Id
  units: UnitOfMeasure[]
  resources: WaterResource[]
  infrastructures: Infrastructure[]
  stations: Station[]
  sensors: Sensor[]
  parameters: Parameter[]
  samplingPoints: SamplingPoint[]
  measurements: Measurement[]
  storageDays: StorageDay[]
  standards: QualityStandard[]
  thresholds: QualityThreshold[]
  laboratories: Laboratory[]
  samples: WaterSample[]
  analyses: AnalysisResult[]
  assessments: QualityAssessment[]
  wqiMethods: WqiMethod[]
  anomalies: Anomaly[]
  contaminations: ContaminationEvent[]
  facilities: TreatmentFacility[]
  treatmentOps: TreatmentOperation[]
  alerts: Alert[]
  incidents: Incident[]
  interventions: Intervention[]
  equipment: Equipment[]
  maintenance: MaintenanceTask[]
  datasets: DatasetMeta[]
  sources: DataSource[]
  imports: ImportJob[]
  audit: AuditEvent[]
  scenarios: ScenarioRecord[]
  predictions: PredictionRecord[]
  reports: ReportRecord[]
  sampleStatuses: SampleStatusDef[]
  notificationPrefs: { email: boolean; inApp: boolean; criticalOnly: boolean }
  integrations: IntegrationDef[]
}
