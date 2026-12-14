import type {
  AlertDomain,
  AlertSeverity,
  AlertStatus,
  ComplianceVerdict,
  InfraKind,
  OperationalStatus,
  ParameterCategory,
  ResourceType,
  SampleStatus,
  UsageCode,
  ValidationStatus,
} from '../types/domain.ts'

export const usageLabel: Record<UsageCode, string> = {
  aep: 'Alimentation (référentiel fictif)',
  irrigation: 'Irrigation',
  industry: 'Industrie',
  ecological: 'Soutien écologique',
  reuse: 'Réutilisation',
}

export const resourceTypeLabel: Record<ResourceType, string> = {
  reservoir: 'Retenue',
  river: 'Cours d\'eau',
  lake: 'Lac',
  groundwater: 'Eau souterraine',
  treated_effluent: 'Effluent traité',
}

export const infraKindLabel: Record<InfraKind, string> = {
  dam: 'Barrage',
  reservoir: 'Réservoir',
  cistern: 'Citerne',
  basin: 'Bassin',
}

export const complianceLabel: Record<ComplianceVerdict, string> = {
  compliant: 'Conforme',
  non_compliant: 'Non conforme',
  to_verify: 'À vérifier',
  insufficient_data: 'Données insuffisantes',
  not_evaluated: 'Non évalué',
}

export const severityLabel: Record<AlertSeverity, string> = {
  info: 'Information',
  watch: 'Veille',
  warning: 'Avertissement',
  critical: 'Critique',
}

export const alertStatusLabel: Record<AlertStatus, string> = {
  open: 'Ouverte',
  acknowledged: 'Accusée',
  assigned: 'Affectée',
  resolved: 'Résolue',
}

export const alertDomainLabel: Record<AlertDomain, string> = {
  quality: 'Qualité',
  contamination: 'Contamination',
  storage: 'Stockage',
  level: 'Niveau',
  shortage: 'Pénurie',
  technical: 'Technique',
  cross: 'Intermodules',
}

export const categoryLabel: Record<ParameterCategory, string> = {
  physical: 'Physique',
  chemical: 'Chimique',
  microbiological: 'Microbiologique',
  contaminant: 'Contaminant',
}

export const validationLabel: Record<ValidationStatus, string> = {
  raw: 'Brut',
  pending: 'En attente',
  validated: 'Validé',
  rejected: 'Rejeté',
  suspect: 'Suspect',
}

export const operationalLabel: Record<OperationalStatus, string> = {
  operational: 'Opérationnel',
  restricted: 'Restreint',
  maintenance: 'Maintenance',
  out_of_service: 'Hors service',
}

export const sampleStatusFallback: Record<SampleStatus, string> = {
  created: 'Créé',
  identified: 'Identifié',
  collected: 'Prélevé',
  sent: 'Transmis au laboratoire',
  received: 'Réceptionné',
  in_analysis: 'En analyse',
  results_received: 'Résultats reçus',
  validated: 'Validé',
  archived: 'Archivé',
  rejected: 'Rejeté',
}

export const anomalyRuleLabel = {
  threshold: 'Dépassement de seuil fictif',
  jump: 'Variation brusque',
  plausible: 'Hors plage vraisemblable',
  gap: 'Série interrompue',
  inconsistency: 'Incohérence entre paramètres',
} as const

export const FICTITIOUS_STANDARD_NOTICE =
  'Référentiel fictif de démonstration. Il ne correspond à aucune norme réglementaire réelle et ne permet pas de conclure qu\'une eau est potable.'
