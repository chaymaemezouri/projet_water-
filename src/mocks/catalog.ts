import type {
  InfraKind,
  OperationalStatus,
  Parameter,
  QualityStandard,
  QualityThreshold,
  Region,
  ResourceType,
  UsageCode,
} from '../types/domain.ts'

export const regions: Region[] = [
  { id: 'reg-tta', code: 'TTA', name: 'Tanger-Tétouan-Al Hoceïma' },
  { id: 'reg-fm', code: 'FM', name: 'Fès-Meknès' },
  { id: 'reg-bmk', code: 'BMK', name: 'Béni Mellal-Khénifra' },
  { id: 'reg-ms', code: 'MS', name: 'Marrakech-Safi' },
  { id: 'reg-sm', code: 'SM', name: 'Souss-Massa' },
]

export const standardDisclaimer =
  'Référentiel fictif WATER-DEMO. Il ne reprend aucune norme réglementaire réelle et ne permet pas de déclarer une eau potable.'

export const standards: QualityStandard[] = [
  {
    id: 'std-aep',
    name: 'WATER-DEMO-AEP-FICTIF',
    fictitious: true,
    issuer: 'Bureau fictif WATER-DEMO',
    document: 'Note interne WD-AEP-2024, non publiée, non réglementaire',
    version: '1.0-demo',
    effectiveDate: '2024-01-15',
    usage: 'aep',
    waterTypes: ['reservoir', 'river', 'lake', 'groundwater'],
    disclaimer: standardDisclaimer,
  },
  {
    id: 'std-irr',
    name: 'WATER-DEMO-IRR-FICTIF',
    fictitious: true,
    issuer: 'Bureau fictif WATER-DEMO',
    document: 'Note interne WD-IRR-2024, non publiée, non réglementaire',
    version: '1.0-demo',
    effectiveDate: '2024-03-01',
    usage: 'irrigation',
    waterTypes: ['reservoir', 'river', 'lake'],
    disclaimer: standardDisclaimer,
  },
  {
    id: 'std-ind',
    name: 'WATER-DEMO-IND-FICTIF',
    fictitious: true,
    issuer: 'Bureau fictif WATER-DEMO',
    document: 'Note interne WD-IND-2024, non publiée, non réglementaire',
    version: '1.0-demo',
    effectiveDate: '2024-06-01',
    usage: 'industry',
    waterTypes: ['reservoir', 'river', 'groundwater', 'treated_effluent'],
    disclaimer: standardDisclaimer,
  },
  {
    id: 'std-reut',
    name: 'WATER-DEMO-REUT-FICTIF',
    fictitious: true,
    issuer: 'Bureau fictif WATER-DEMO',
    document: 'Note interne WD-REUT-2024, non publiée, non réglementaire',
    version: '1.0-demo',
    effectiveDate: '2024-09-01',
    usage: 'reuse',
    waterTypes: ['treated_effluent'],
    disclaimer: standardDisclaimer,
  },
]

const parameterBase = {
  status: 'active' as const,
  history: [{ at: '2026-01-10T09:00:00+01:00', note: 'Paramètre ajouté au catalogue de démonstration.' }],
}

export const parameters: Parameter[] = [
  { ...parameterBase, id: 'par-temp', code: 'TEMP', name: 'Température', symbol: 'T', category: 'physical', description: 'Température de l\'eau au point de mesure.', unit: '°C', method: 'Sonde de démonstration', plausibleMin: 0, plausibleMax: 40, direction: 'range', rangeIdeal: [8, 25] },
  { ...parameterBase, id: 'par-turb', code: 'TURB', name: 'Turbidité', symbol: 'Turb.', category: 'physical', description: 'Turbidité de l\'eau.', unit: 'NTU', method: 'Néphélométrie de démonstration', plausibleMin: 0, plausibleMax: 80, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-cond', code: 'COND', name: 'Conductivité', symbol: 'σ', category: 'physical', description: 'Conductivité électrique à la température de mesure.', unit: 'µS/cm', method: 'Conductimétrie de démonstration', plausibleMin: 20, plausibleMax: 8000, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-color', code: 'COLOR', name: 'Couleur', symbol: 'Couleur', category: 'physical', description: 'Couleur apparente.', unit: 'mg Pt-Co/L', method: 'Comparaison visuelle de démonstration', plausibleMin: 0, plausibleMax: 200, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-mes', code: 'MES', name: 'Matières en suspension', symbol: 'MES', category: 'physical', description: 'Matières en suspension.', unit: 'mg/L', method: 'Filtration de démonstration', plausibleMin: 0, plausibleMax: 400, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-tds', code: 'TDS', name: 'Solides dissous', symbol: 'TDS', category: 'physical', description: 'Solides dissous totaux.', unit: 'mg/L', method: 'Estimation de démonstration', plausibleMin: 0, plausibleMax: 5000, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-ph', code: 'PH', name: 'pH', symbol: 'pH', category: 'chemical', description: 'Potentiel hydrogène.', unit: 'u. pH', method: 'Électrode de démonstration', plausibleMin: 5, plausibleMax: 9.5, direction: 'range', rangeIdeal: [6.5, 8.5] },
  { ...parameterBase, id: 'par-do', code: 'O2', name: 'Oxygène dissous', symbol: 'O₂', category: 'chemical', description: 'Oxygène dissous.', unit: 'mg/L', method: 'Sonde optique de démonstration', plausibleMin: 0, plausibleMax: 15, direction: 'lower_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-no3', code: 'NO3', name: 'Nitrates', symbol: 'NO₃', category: 'chemical', description: 'Nitrates.', unit: 'mg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 150, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-no2', code: 'NO2', name: 'Nitrites', symbol: 'NO₂', category: 'chemical', description: 'Nitrites.', unit: 'mg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 10, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-po4', code: 'PO4', name: 'Phosphates', symbol: 'PO₄', category: 'chemical', description: 'Phosphates.', unit: 'mg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 20, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-nh4', code: 'NH4', name: 'Ammonium', symbol: 'NH₄', category: 'chemical', description: 'Ammonium.', unit: 'mg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 30, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-sal', code: 'SAL', name: 'Salinité', symbol: 'Sal.', category: 'chemical', description: 'Salinité.', unit: 'g/L', method: 'Calcul de démonstration à partir de la conductivité, sauf valeur saisie', plausibleMin: 0, plausibleMax: 40, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-cl', code: 'CL2', name: 'Chlore résiduel', symbol: 'Cl₂', category: 'chemical', description: 'Chlore résiduel libre.', unit: 'mg/L', method: 'Colorimétrie de démonstration', plausibleMin: 0, plausibleMax: 5, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-pb', code: 'PB', name: 'Plomb (indicateur métaux lourds)', symbol: 'Pb', category: 'chemical', description: 'Plomb utilisé comme indicateur de démonstration des métaux lourds. Ce n\'est pas un bilan complet des métaux.', unit: 'µg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 200, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-bod', code: 'DBO5', name: 'DBO5', symbol: 'DBO₅', category: 'chemical', description: 'Demande biochimique en oxygène à 5 jours.', unit: 'mg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 400, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-cod', code: 'DCO', name: 'DCO', symbol: 'DCO', category: 'chemical', description: 'Demande chimique en oxygène.', unit: 'mg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 800, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-ecoli', code: 'ECOLI', name: 'E. coli', symbol: 'E. coli', category: 'microbiological', description: 'Escherichia coli.', unit: 'UFC/100 mL', method: 'Dénombrement de démonstration', plausibleMin: 0, plausibleMax: 100000, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-coli', code: 'COLI', name: 'Coliformes', symbol: 'CT', category: 'microbiological', description: 'Coliformes totaux.', unit: 'UFC/100 mL', method: 'Dénombrement de démonstration', plausibleMin: 0, plausibleMax: 100000, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-ent', code: 'ENT', name: 'Entérocoques', symbol: 'Ent.', category: 'microbiological', description: 'Entérocoques intestinaux.', unit: 'UFC/100 mL', method: 'Dénombrement de démonstration', plausibleMin: 0, plausibleMax: 100000, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-custom', code: 'IM-CFG', name: 'Indicateur microbiologique configurable', symbol: 'IM-CFG', category: 'microbiological', description: 'Indicateur libre, destiné à montrer qu\'un paramètre peut être ajouté sans modifier le code métier.', unit: 'UFC/100 mL', method: 'À définir', status: 'draft', plausibleMin: 0, plausibleMax: 100000, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-pest', code: 'PEST', name: 'Pesticides (indicateur)', symbol: 'Pest.', category: 'contaminant', description: 'Indicateur agrégé fictif de pesticides. Ce n\'est pas une somme réglementaire de substances.', unit: 'µg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 50, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-hydro', code: 'HCT', name: 'Hydrocarbures', symbol: 'HCT', category: 'contaminant', description: 'Indicateur fictif d\'hydrocarbures totaux.', unit: 'µg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 5000, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-micro', code: 'MP', name: 'Micropolluants', symbol: 'MP', category: 'contaminant', description: 'Indicateur agrégé fictif de micropolluants.', unit: 'µg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 200, direction: 'higher_worse', rangeIdeal: null },
  { ...parameterBase, id: 'par-ind', code: 'RI', name: 'Résidus industriels', symbol: 'RI', category: 'contaminant', description: 'Indicateur fictif de résidus industriels.', unit: 'mg/L', method: 'Méthode de démonstration', plausibleMin: 0, plausibleMax: 100, direction: 'higher_worse', rangeIdeal: null },
]

function threshold(
  id: string,
  standardId: string,
  parameterId: string,
  unit: string,
  min: number | null,
  max: number | null,
  condition: string,
): QualityThreshold {
  return { id, standardId, parameterId, unit, min, max, condition }
}

export const thresholds: QualityThreshold[] = [
  threshold('th-aep-ph', 'std-aep', 'par-ph', 'u. pH', 6.5, 8.5, 'Seuil fictif de démonstration'),
  threshold('th-aep-turb', 'std-aep', 'par-turb', 'NTU', null, 5, 'Seuil fictif de démonstration'),
  threshold('th-aep-no3', 'std-aep', 'par-no3', 'mg/L', null, 50, 'Seuil fictif de démonstration'),
  threshold('th-aep-no2', 'std-aep', 'par-no2', 'mg/L', null, 0.5, 'Seuil fictif de démonstration'),
  threshold('th-aep-ecoli', 'std-aep', 'par-ecoli', 'UFC/100 mL', null, 0, 'Seuil fictif de démonstration'),
  threshold('th-aep-do', 'std-aep', 'par-do', 'mg/L', 6, null, 'Seuil fictif de démonstration'),
  threshold('th-aep-nh4', 'std-aep', 'par-nh4', 'mg/L', null, 0.5, 'Seuil fictif de démonstration'),
  threshold('th-aep-cond', 'std-aep', 'par-cond', 'µS/cm', null, 2800, 'Seuil fictif de démonstration'),
  threshold('th-aep-pb', 'std-aep', 'par-pb', 'µg/L', null, 10, 'Seuil fictif de démonstration'),
  threshold('th-aep-mes', 'std-aep', 'par-mes', 'mg/L', null, 25, 'Seuil fictif de démonstration'),
  threshold('th-irr-ph', 'std-irr', 'par-ph', 'u. pH', 6.5, 8.5, 'Seuil fictif de démonstration'),
  threshold('th-irr-turb', 'std-irr', 'par-turb', 'NTU', null, 25, 'Seuil fictif de démonstration'),
  threshold('th-irr-ecoli', 'std-irr', 'par-ecoli', 'UFC/100 mL', null, 200, 'Seuil fictif de démonstration'),
  threshold('th-irr-sal', 'std-irr', 'par-sal', 'g/L', null, 1, 'Seuil fictif de démonstration'),
  threshold('th-irr-no3', 'std-irr', 'par-no3', 'mg/L', null, 80, 'Seuil fictif de démonstration'),
  threshold('th-irr-mes', 'std-irr', 'par-mes', 'mg/L', null, 50, 'Seuil fictif de démonstration'),
  threshold('th-ind-ph', 'std-ind', 'par-ph', 'u. pH', 6, 9, 'Seuil fictif de démonstration'),
  threshold('th-ind-cod', 'std-ind', 'par-cod', 'mg/L', null, 125, 'Seuil fictif de démonstration'),
  threshold('th-ind-pb', 'std-ind', 'par-pb', 'µg/L', null, 20, 'Seuil fictif de démonstration'),
  threshold('th-ind-hydro', 'std-ind', 'par-hydro', 'µg/L', null, 100, 'Seuil fictif de démonstration'),
  threshold('th-ind-turb', 'std-ind', 'par-turb', 'NTU', null, 40, 'Seuil fictif de démonstration'),
  threshold('th-ind-ecoli', 'std-ind', 'par-ecoli', 'UFC/100 mL', null, 1000, 'Seuil fictif de démonstration'),
  threshold('th-ind-nh4', 'std-ind', 'par-nh4', 'mg/L', null, 5, 'Seuil fictif de démonstration'),
  threshold('th-reut-ph', 'std-reut', 'par-ph', 'u. pH', 6.5, 8.5, 'Seuil fictif de démonstration'),
  threshold('th-reut-ecoli', 'std-reut', 'par-ecoli', 'UFC/100 mL', null, 100, 'Seuil fictif de démonstration'),
  threshold('th-reut-cod', 'std-reut', 'par-cod', 'mg/L', null, 90, 'Seuil fictif de démonstration'),
  threshold('th-reut-bod', 'std-reut', 'par-bod', 'mg/L', null, 30, 'Seuil fictif de démonstration'),
  threshold('th-reut-nh4', 'std-reut', 'par-nh4', 'mg/L', null, 4, 'Seuil fictif de démonstration'),
  threshold('th-reut-turb', 'std-reut', 'par-turb', 'NTU', null, 10, 'Seuil fictif de démonstration'),
  threshold('th-reut-mes', 'std-reut', 'par-mes', 'mg/L', null, 30, 'Seuil fictif de démonstration'),
]

export interface Profile {
  baselines: Record<string, number>
  drift?: Record<string, number>
  spikes?: { parameterId: string; add: number; lastDays: number }[]
}

const goodSurface: Record<string, number> = {
  'par-temp': 17.8,
  'par-turb': 1.3,
  'par-cond': 560,
  'par-ph': 7.4,
  'par-do': 8.3,
  'par-no3': 6,
  'par-no2': 0.02,
  'par-nh4': 0.05,
  'par-mes': 3.5,
  'par-ecoli': 0,
  'par-pb': 1.4,
  'par-sal': 0.22,
}

export const profiles: Record<string, Profile> = {
  good: { baselines: goodSurface },
  safwa: {
    baselines: { ...goodSurface, 'par-turb': 7.6, 'par-mes': 14, 'par-ecoli': 4, 'par-do': 7.3, 'par-no3': 9 },
  },
  lumen: {
    baselines: { ...goodSurface, 'par-turb': 3.1, 'par-mes': 7, 'par-cond': 690 },
    spikes: [
      { parameterId: 'par-turb', add: 11, lastDays: 12 },
      { parameterId: 'par-mes', add: 6, lastDays: 12 },
    ],
  },
  atlas: { baselines: { ...goodSurface, 'par-turb': 3.4, 'par-no3': 16, 'par-do': 7.6 } },
  souss: {
    baselines: { ...goodSurface, 'par-sal': 0.48, 'par-cond': 900, 'par-ph': 7.5 },
    drift: { 'par-sal': 0.85, 'par-cond': 650 },
  },
  tamesna: { baselines: { ...goodSurface, 'par-turb': 2.6, 'par-no3': 11 } },
  haouz: { baselines: { ...goodSurface, 'par-turb': 2.9, 'par-no3': 13 } },
  rif: { baselines: { ...goodSurface, 'par-turb': 1.8 } },
  sidi: {
    baselines: {
      ...goodSurface,
      'par-turb': 6,
      'par-do': 6.4,
      'par-nh4': 0.28,
      'par-ecoli': 20,
      'par-coli': 40,
      'par-ent': 6,
      'par-mes': 12,
    },
    spikes: [
      { parameterId: 'par-turb', add: 12, lastDays: 10 },
      { parameterId: 'par-ecoli', add: 200, lastDays: 10 },
      { parameterId: 'par-coli', add: 360, lastDays: 10 },
      { parameterId: 'par-ent', add: 30, lastDays: 10 },
    ],
  },
  port: {
    baselines: { 'par-temp': 19.2, 'par-ph': 7.35, 'par-cond': 1280, 'par-no3': 18, 'par-no2': 0.03, 'par-sal': 0.46, 'par-tds': 790, 'par-pb': 2 },
  },
  tensift: { baselines: { ...goodSurface, 'par-turb': 6.2, 'par-mes': 16, 'par-ecoli': 12, 'par-no3': 14 } },
  'souss-gw': {
    baselines: { 'par-temp': 21, 'par-ph': 7.3, 'par-cond': 1680, 'par-no3': 27, 'par-no2': 0.04, 'par-sal': 0.62, 'par-tds': 1020, 'par-pb': 2.4 },
  },
  azilal: { baselines: { ...goodSurface, 'par-turb': 2.4, 'par-do': 8 } },
  tamri: {
    baselines: { ...goodSurface, 'par-sal': 0.42, 'par-cond': 820, 'par-turb': 2.8 },
    drift: { 'par-sal': 0.72, 'par-cond': 480 },
  },
  'tetouan-gw': {
    baselines: { 'par-temp': 18.6, 'par-ph': 7.4, 'par-cond': 980, 'par-no3': 11, 'par-no2': 0.01, 'par-sal': 0.31, 'par-tds': 610, 'par-pb': 1.1 },
  },
  safi: {
    baselines: { ...goodSurface, 'par-pb': 16, 'par-cond': 1240, 'par-turb': 3.8, 'par-hydro': 62, 'par-cod': 78, 'par-ind': 1.6, 'par-ph': 7.2 },
  },
  oum: { baselines: { ...goodSurface, 'par-turb': 2.2, 'par-no3': 8 } },
  reuse: {
    baselines: {
      'par-ph': 7.45,
      'par-do': 6.2,
      'par-nh4': 0.9,
      'par-bod': 16,
      'par-cod': 48,
      'par-ecoli': 35,
      'par-mes': 8,
      'par-turb': 2.1,
      'par-no3': 9,
    },
  },
  outlet: {
    baselines: { ...goodSurface, 'par-turb': 0.4, 'par-mes': 0.8, 'par-ecoli': 0, 'par-do': 8.6, 'par-cond': 510, 'par-pb': 0.8 },
  },
}

export type Story = 'stable' | 'inflow_surge' | 'evaporation' | 'drawdown' | 'balance_gap' | 'contamination'

export interface InfraSeed {
  id: string
  code: string
  name: string
  kind: InfraKind
  regionId: string
  resourceId: string
  lat: number
  lng: number
  place: string
  basin: string
  capacity: number
  deadFraction: number
  reservedFraction: number
  startFill: number
  targetFill: number
  maxLevel: number
  story: Story
  critical: boolean
  status: OperationalStatus
  usages: UsageCode[]
  damType: string | null
  year: number
  costPerM3: number | null
  phase: number
  notes: string
}

export interface ResourceSeed {
  id: string
  code: string
  name: string
  type: ResourceType
  regionId: string
  lat: number
  lng: number
  place: string
  basin: string
  usages: UsageCode[]
  description: string
  profile: string
}

export const resourceSeeds: ResourceSeed[] = [
  { id: 'wr-safwa', code: 'RES-001', name: 'Retenue Aïn Safwa', type: 'reservoir', regionId: 'reg-fm', lat: 34.22, lng: -4.88, place: 'Aïn Safwa', basin: 'Bassin démo du Sebou', usages: ['aep', 'irrigation'], description: 'Retenue fictive associée au barrage Aïn Safwa. L\'eau brute de démonstration dépasse le référentiel fictif d\'alimentation sur la turbidité et E. coli.', profile: 'safwa' },
  { id: 'wr-lumen', code: 'RES-002', name: 'Retenue Oued Lumen', type: 'reservoir', regionId: 'reg-tta', lat: 35.18, lng: -5.32, place: 'Oued Lumen', basin: 'Bassin démo du Martil', usages: ['aep', 'irrigation'], description: 'Retenue fictive dont les apports simulés augmentent sur les deux dernières semaines, avec une hausse de turbidité.', profile: 'lumen' },
  { id: 'wr-tamesna', code: 'RES-003', name: 'Retenue Tamesna', type: 'reservoir', regionId: 'reg-bmk', lat: 32.58, lng: -6.02, place: 'Tamesna', basin: 'Bassin démo de l\'Oum Er-Rbia', usages: ['irrigation', 'aep'], description: 'Retenue fictive servant à illustrer un écart de bilan à vérifier.', profile: 'tamesna' },
  { id: 'wr-atlas', code: 'RES-004', name: 'Retenue Atlas Vert', type: 'reservoir', regionId: 'reg-ms', lat: 31.82, lng: -7.45, place: 'Atlas Vert', basin: 'Bassin démo du Tensift', usages: ['irrigation', 'aep'], description: 'Retenue fictive au remplissage bas, suivie pour le risque de pénurie de démonstration.', profile: 'atlas' },
  { id: 'wr-souss', code: 'RES-005', name: 'Retenue Souss El Jadid', type: 'reservoir', regionId: 'reg-sm', lat: 30.58, lng: -9.12, place: 'Souss El Jadid', basin: 'Bassin démo du Souss', usages: ['irrigation', 'aep'], description: 'Retenue fictive avec pertes par évaporation simulées en hausse et dérive de salinité.', profile: 'souss' },
  { id: 'wr-khenifra', code: 'RES-006', name: 'Retenue Khénifra Nord', type: 'reservoir', regionId: 'reg-bmk', lat: 33.08, lng: -5.66, place: 'Khénifra Nord', basin: 'Bassin démo de l\'Oum Er-Rbia', usages: ['aep', 'irrigation'], description: 'Retenue fictive au profil de qualité favorable sur le référentiel de démonstration.', profile: 'good' },
  { id: 'wr-rif', code: 'RES-007', name: 'Retenue Rif Est', type: 'reservoir', regionId: 'reg-tta', lat: 35.02, lng: -4.62, place: 'Rif Est', basin: 'Bassin démo du Loukkos', usages: ['aep', 'irrigation'], description: 'Retenue fictive en baisse marquée de volume. La qualité de démonstration reste favorable.', profile: 'rif' },
  { id: 'wr-haouz', code: 'RES-008', name: 'Retenue Haouz Central', type: 'reservoir', regionId: 'reg-ms', lat: 31.52, lng: -8.02, place: 'Haouz Central', basin: 'Bassin démo du Tensift', usages: ['irrigation', 'aep'], description: 'Retenue fictive de situation intermédiaire.', profile: 'haouz' },
  { id: 'wr-port', code: 'RES-009', name: 'Réserve portuaire Tanger Démo', type: 'groundwater', regionId: 'reg-tta', lat: 35.74, lng: -5.86, place: 'Tanger Démo', basin: 'Bassin démo du Martil', usages: ['industry'], description: 'Eau souterraine fictive stockée dans une citerne. Tous les paramètres du référentiel d\'alimentation ne sont pas mesurés.', profile: 'port' },
  { id: 'wr-meknes', code: 'RES-010', name: 'Bassin Meknès Est', type: 'river', regionId: 'reg-fm', lat: 33.92, lng: -5.42, place: 'Meknès Est', basin: 'Bassin démo du Sebou', usages: ['aep', 'irrigation'], description: 'Prise d\'eau et bassin fictifs, utilisés comme alternative de démonstration au profil favorable.', profile: 'good' },
  { id: 'wr-sidi', code: 'RES-011', name: 'Réserve Sidi Démo', type: 'reservoir', regionId: 'reg-ms', lat: 31.68, lng: -7.88, place: 'Sidi Démo', basin: 'Bassin démo du Tensift', usages: ['irrigation', 'industry'], description: 'Réservoir fictif avec un incident de contamination microbiologique ouvert.', profile: 'sidi' },
  { id: 'wr-tensift', code: 'RES-012', name: 'Oued Démo Tensift', type: 'river', regionId: 'reg-ms', lat: 31.6, lng: -7.98, place: 'Haouz irrigué', basin: 'Bassin démo du Tensift', usages: ['irrigation'], description: 'Cours d\'eau fictif stocké dans un bassin d\'irrigation. E. coli de démonstration dépasse le référentiel fictif d\'alimentation et reste sous le seuil fictif d\'irrigation.', profile: 'tensift' },
  { id: 'wr-souss-gw', code: 'RES-013', name: 'Nappe Souss côtière Démo', type: 'groundwater', regionId: 'reg-sm', lat: 30.4, lng: -9.56, place: 'Agadir Démo', basin: 'Bassin démo du Souss', usages: ['aep', 'industry'], description: 'Eau souterraine fictive. L\'évaluation d\'alimentation reste incomplète faute de paramètres microbiologiques.', profile: 'souss-gw' },
  { id: 'wr-sebou', code: 'RES-014', name: 'Oued Démo Sebou', type: 'river', regionId: 'reg-fm', lat: 34.26, lng: -5.08, place: 'Sebou aval', basin: 'Bassin démo du Sebou', usages: ['aep', 'irrigation', 'ecological'], description: 'Cours d\'eau fictif au profil de qualité favorable dans le jeu de démonstration.', profile: 'good' },
  { id: 'wr-azilal', code: 'RES-015', name: 'Lac collinaire Azilal Démo', type: 'lake', regionId: 'reg-bmk', lat: 31.96, lng: -6.55, place: 'Azilal Démo', basin: 'Bassin démo de l\'Oum Er-Rbia', usages: ['irrigation', 'ecological'], description: 'Plan d\'eau fictif de colline.', profile: 'azilal' },
  { id: 'wr-tamri', code: 'RES-016', name: 'Oued Démo Tamri', type: 'river', regionId: 'reg-sm', lat: 30.68, lng: -9.78, place: 'Tamri Démo', basin: 'Bassin démo du Souss', usages: ['irrigation'], description: 'Cours d\'eau fictif soumis à une hausse simulée des pertes et de la salinité.', profile: 'tamri' },
  { id: 'wr-tetouan-gw', code: 'RES-017', name: 'Nappe Tétouan Démo', type: 'groundwater', regionId: 'reg-tta', lat: 35.56, lng: -5.39, place: 'Tétouan Nord', basin: 'Bassin démo du Martil', usages: ['aep'], description: 'Eau souterraine fictive stockée en citerne. Paramètres microbiologiques non mesurés.', profile: 'tetouan-gw' },
  { id: 'wr-safi', code: 'RES-018', name: 'Réserve industrielle Safi Démo', type: 'reservoir', regionId: 'reg-ms', lat: 32.25, lng: -9.18, place: 'Safi Démo', basin: 'Bassin démo du Tensift', usages: ['industry'], description: 'Réserve fictive à usage industriel. Le plomb indicateur dépasse le référentiel fictif d\'alimentation et reste sous le seuil fictif industriel.', profile: 'safi' },
  { id: 'wr-oum', code: 'RES-019', name: 'Oued Démo Oum Démo', type: 'river', regionId: 'reg-bmk', lat: 32.93, lng: -5.67, place: 'Khénifra ville', basin: 'Bassin démo de l\'Oum Er-Rbia', usages: ['aep', 'irrigation'], description: 'Cours d\'eau fictif alimentant un bassin urbain de démonstration.', profile: 'oum' },
  { id: 'wr-reuse', code: 'RES-020', name: 'Effluent de réutilisation Démo', type: 'treated_effluent', regionId: 'reg-sm', lat: 30.36, lng: -9.52, place: 'Agadir réutilisation', basin: 'Bassin démo du Souss', usages: ['reuse', 'irrigation'], description: 'Effluent fictif après épuration, stocké pour un usage de réutilisation. Le référentiel fictif d\'alimentation ne s\'applique pas à ce type d\'eau.', profile: 'reuse' },
]

export const infraSeeds: InfraSeed[] = [
  { id: 'dam-safwa', code: 'DAM-SFW-01', name: 'Barrage Aïn Safwa', kind: 'dam', regionId: 'reg-fm', resourceId: 'wr-safwa', lat: 34.22, lng: -4.88, place: 'Aïn Safwa', basin: 'Bassin démo du Sebou', capacity: 186_000_000, deadFraction: 0.08, reservedFraction: 0.06, startFill: 0.74, targetFill: 0.76, maxLevel: 78, story: 'stable', critical: false, status: 'operational', usages: ['aep', 'irrigation'], damType: 'Poids (fiche fictive)', year: 1998, costPerM3: 1.4, phase: 0.4, notes: 'Ouvrage fictif. Aucune commande d\'équipement n\'est possible depuis cette maquette.' },
  { id: 'dam-lumen', code: 'DAM-LUM-02', name: 'Barrage Oued Lumen', kind: 'dam', regionId: 'reg-tta', resourceId: 'wr-lumen', lat: 35.18, lng: -5.32, place: 'Oued Lumen', basin: 'Bassin démo du Martil', capacity: 92_000_000, deadFraction: 0.07, reservedFraction: 0.05, startFill: 0.6, targetFill: 0.64, maxLevel: 62, story: 'inflow_surge', critical: false, status: 'operational', usages: ['aep', 'irrigation'], damType: 'Remblai (fiche fictive)', year: 2006, costPerM3: 1.1, phase: 1.1, notes: 'Les apports des 14 derniers jours sont volontairement majorés dans le jeu de données.' },
  { id: 'dam-tamesna', code: 'DAM-TAM-03', name: 'Barrage Tamesna', kind: 'dam', regionId: 'reg-bmk', resourceId: 'wr-tamesna', lat: 32.58, lng: -6.02, place: 'Tamesna', basin: 'Bassin démo de l\'Oum Er-Rbia', capacity: 240_000_000, deadFraction: 0.09, reservedFraction: 0.07, startFill: 0.5, targetFill: 0.52, maxLevel: 86, story: 'balance_gap', critical: false, status: 'operational', usages: ['irrigation', 'aep'], damType: 'Poids (fiche fictive)', year: 1987, costPerM3: 0.9, phase: 0.2, notes: 'Deux journées présentent un écart de bilan à vérifier.' },
  { id: 'dam-atlas', code: 'DAM-ATL-04', name: 'Barrage Atlas Vert', kind: 'dam', regionId: 'reg-ms', resourceId: 'wr-atlas', lat: 31.82, lng: -7.45, place: 'Atlas Vert', basin: 'Bassin démo du Tensift', capacity: 128_000_000, deadFraction: 0.08, reservedFraction: 0.04, startFill: 0.46, targetFill: 0.31, maxLevel: 70, story: 'drawdown', critical: true, status: 'restricted', usages: ['irrigation', 'aep'], damType: 'Remblai (fiche fictive)', year: 2001, costPerM3: 1.2, phase: 2.2, notes: 'Remplissage bas. Classement critique de démonstration.' },
  { id: 'dam-souss', code: 'DAM-SOU-05', name: 'Barrage Souss El Jadid', kind: 'dam', regionId: 'reg-sm', resourceId: 'wr-souss', lat: 30.58, lng: -9.12, place: 'Souss El Jadid', basin: 'Bassin démo du Souss', capacity: 154_000_000, deadFraction: 0.08, reservedFraction: 0.05, startFill: 0.58, targetFill: 0.44, maxLevel: 68, story: 'evaporation', critical: false, status: 'operational', usages: ['irrigation', 'aep'], damType: 'Remblai (fiche fictive)', year: 1994, costPerM3: 1.6, phase: 0.8, notes: 'Pertes par évaporation estimées, en hausse sur les 20 derniers jours.' },
  { id: 'dam-khenifra', code: 'DAM-KHN-06', name: 'Barrage Khénifra Nord', kind: 'dam', regionId: 'reg-bmk', resourceId: 'wr-khenifra', lat: 33.08, lng: -5.66, place: 'Khénifra Nord', basin: 'Bassin démo de l\'Oum Er-Rbia', capacity: 71_000_000, deadFraction: 0.07, reservedFraction: 0.05, startFill: 0.79, targetFill: 0.81, maxLevel: 54, story: 'stable', critical: false, status: 'operational', usages: ['aep', 'irrigation'], damType: 'Voûte (fiche fictive)', year: 2011, costPerM3: 1.3, phase: 1.7, notes: 'Alternative de démonstration à bon remplissage et profil favorable.' },
  { id: 'dam-rif', code: 'DAM-RIF-07', name: 'Barrage Rif Est', kind: 'dam', regionId: 'reg-tta', resourceId: 'wr-rif', lat: 35.02, lng: -4.62, place: 'Rif Est', basin: 'Bassin démo du Loukkos', capacity: 48_000_000, deadFraction: 0.08, reservedFraction: 0.04, startFill: 0.56, targetFill: 0.22, maxLevel: 46, story: 'drawdown', critical: true, status: 'restricted', usages: ['aep', 'irrigation'], damType: 'Remblai (fiche fictive)', year: 2009, costPerM3: 1.8, phase: 2.6, notes: 'Baisse marquée des réserves. Un capteur de niveau est hors ligne dans le jeu de démonstration.' },
  { id: 'dam-haouz', code: 'DAM-HAO-08', name: 'Barrage Haouz Central', kind: 'dam', regionId: 'reg-ms', resourceId: 'wr-haouz', lat: 31.52, lng: -8.02, place: 'Haouz Central', basin: 'Bassin démo du Tensift', capacity: 205_000_000, deadFraction: 0.09, reservedFraction: 0.06, startFill: 0.6, targetFill: 0.58, maxLevel: 80, story: 'stable', critical: false, status: 'operational', usages: ['irrigation', 'aep'], damType: 'Poids (fiche fictive)', year: 1991, costPerM3: 1, phase: 0.5, notes: 'Ouvrage fictif de situation intermédiaire.' },
  { id: 'res-port', code: 'RES-PRT-01', name: 'Citerne portuaire Démo', kind: 'cistern', regionId: 'reg-tta', resourceId: 'wr-port', lat: 35.74, lng: -5.86, place: 'Tanger Démo', basin: 'Bassin démo du Martil', capacity: 12_000, deadFraction: 0.05, reservedFraction: 0.1, startFill: 0.88, targetFill: 0.9, maxLevel: 6, story: 'stable', critical: false, status: 'operational', usages: ['industry'], damType: null, year: 2016, costPerM3: null, phase: 0.3, notes: 'Citerne fictive. Le coût unitaire n\'est pas renseigné.' },
  { id: 'res-meknes', code: 'RES-MEK-02', name: 'Bassin Meknès Est', kind: 'basin', regionId: 'reg-fm', resourceId: 'wr-meknes', lat: 33.92, lng: -5.42, place: 'Meknès Est', basin: 'Bassin démo du Sebou', capacity: 1_800_000, deadFraction: 0.06, reservedFraction: 0.08, startFill: 0.7, targetFill: 0.72, maxLevel: 14, story: 'stable', critical: false, status: 'operational', usages: ['aep', 'irrigation'], damType: null, year: 2014, costPerM3: 0.8, phase: 1.4, notes: 'Alternative de démonstration.' },
  { id: 'res-sidi', code: 'RES-SID-03', name: 'Réservoir Sidi Démo', kind: 'reservoir', regionId: 'reg-ms', resourceId: 'wr-sidi', lat: 31.68, lng: -7.88, place: 'Sidi Démo', basin: 'Bassin démo du Tensift', capacity: 2_400_000, deadFraction: 0.07, reservedFraction: 0.05, startFill: 0.52, targetFill: 0.48, maxLevel: 16, story: 'contamination', critical: true, status: 'restricted', usages: ['irrigation', 'industry'], damType: null, year: 2004, costPerM3: 1.5, phase: 0.9, notes: 'Incident de contamination ouvert. Le volume affecté est une estimation de démonstration, pas un modèle de transport.' },
  { id: 'res-haouz-irr', code: 'RES-HIR-04', name: 'Bassin irrigation Haouz', kind: 'basin', regionId: 'reg-ms', resourceId: 'wr-tensift', lat: 31.6, lng: -7.98, place: 'Haouz irrigué', basin: 'Bassin démo du Tensift', capacity: 900_000, deadFraction: 0.06, reservedFraction: 0.12, startFill: 0.4, targetFill: 0.35, maxLevel: 11, story: 'stable', critical: false, status: 'operational', usages: ['irrigation'], damType: null, year: 2008, costPerM3: 0.7, phase: 1.9, notes: 'Bassin fictif d\'irrigation.' },
  { id: 'res-agadir', code: 'RES-AGA-05', name: 'Citerne Agadir Démo', kind: 'cistern', regionId: 'reg-sm', resourceId: 'wr-souss-gw', lat: 30.4, lng: -9.56, place: 'Agadir Démo', basin: 'Bassin démo du Souss', capacity: 18_000, deadFraction: 0.04, reservedFraction: 0.08, startFill: 0.63, targetFill: 0.66, maxLevel: 7, story: 'stable', critical: false, status: 'operational', usages: ['aep', 'industry'], damType: null, year: 2018, costPerM3: null, phase: 0.6, notes: 'Citerne fictive alimentée par une nappe de démonstration.' },
  { id: 'res-sebou', code: 'RES-SEB-06', name: 'Bassin Sebou aval', kind: 'basin', regionId: 'reg-fm', resourceId: 'wr-sebou', lat: 34.26, lng: -5.08, place: 'Sebou aval', basin: 'Bassin démo du Sebou', capacity: 3_200_000, deadFraction: 0.06, reservedFraction: 0.07, startFill: 0.74, targetFill: 0.77, maxLevel: 18, story: 'stable', critical: false, status: 'operational', usages: ['aep', 'irrigation', 'ecological'], damType: null, year: 2012, costPerM3: 0.85, phase: 2.1, notes: 'Bassin fictif au profil favorable.' },
  { id: 'res-azilal', code: 'RES-AZI-07', name: 'Réservoir Azilal Démo', kind: 'reservoir', regionId: 'reg-bmk', resourceId: 'wr-azilal', lat: 31.96, lng: -6.55, place: 'Azilal Démo', basin: 'Bassin démo de l\'Oum Er-Rbia', capacity: 1_100_000, deadFraction: 0.07, reservedFraction: 0.05, startFill: 0.45, targetFill: 0.41, maxLevel: 15, story: 'stable', critical: false, status: 'operational', usages: ['irrigation', 'ecological'], damType: null, year: 2003, costPerM3: 0.95, phase: 1.2, notes: 'Réservoir fictif de colline.' },
  { id: 'res-tamri', code: 'RES-TMR-08', name: 'Bassin Tamri Démo', kind: 'basin', regionId: 'reg-sm', resourceId: 'wr-tamri', lat: 30.68, lng: -9.78, place: 'Tamri Démo', basin: 'Bassin démo du Souss', capacity: 640_000, deadFraction: 0.06, reservedFraction: 0.05, startFill: 0.44, targetFill: 0.28, maxLevel: 10, story: 'evaporation', critical: true, status: 'operational', usages: ['irrigation'], damType: null, year: 2007, costPerM3: 1.7, phase: 2.4, notes: 'Pertes estimées en hausse et salinité en dérive.' },
  { id: 'res-tetouan', code: 'RES-TET-09', name: 'Citerne Tétouan Nord', kind: 'cistern', regionId: 'reg-tta', resourceId: 'wr-tetouan-gw', lat: 35.56, lng: -5.39, place: 'Tétouan Nord', basin: 'Bassin démo du Martil', capacity: 9_500, deadFraction: 0.05, reservedFraction: 0.1, startFill: 0.8, targetFill: 0.84, maxLevel: 5.5, story: 'stable', critical: false, status: 'operational', usages: ['aep'], damType: null, year: 2019, costPerM3: null, phase: 0.15, notes: 'Citerne fictive.' },
  { id: 'res-safi', code: 'RES-SAF-10', name: 'Réservoir Safi industriel', kind: 'reservoir', regionId: 'reg-ms', resourceId: 'wr-safi', lat: 32.25, lng: -9.18, place: 'Safi Démo', basin: 'Bassin démo du Tensift', capacity: 420_000, deadFraction: 0.06, reservedFraction: 0.04, startFill: 0.57, targetFill: 0.55, maxLevel: 12, story: 'stable', critical: false, status: 'operational', usages: ['industry'], damType: null, year: 2005, costPerM3: 2.1, phase: 1.6, notes: 'Réserve fictive à contrainte industrielle.' },
  { id: 'res-khenifra-ville', code: 'RES-KHV-11', name: 'Bassin Khénifra ville', kind: 'basin', regionId: 'reg-bmk', resourceId: 'wr-oum', lat: 32.93, lng: -5.67, place: 'Khénifra ville', basin: 'Bassin démo de l\'Oum Er-Rbia', capacity: 760_000, deadFraction: 0.06, reservedFraction: 0.08, startFill: 0.6, targetFill: 0.63, maxLevel: 9, story: 'stable', critical: false, status: 'operational', usages: ['aep', 'irrigation'], damType: null, year: 2015, costPerM3: 0.75, phase: 0.7, notes: 'Bassin fictif urbain.' },
  { id: 'res-reuse', code: 'RES-REU-12', name: 'Réservoir réutilisation Démo', kind: 'reservoir', regionId: 'reg-sm', resourceId: 'wr-reuse', lat: 30.36, lng: -9.52, place: 'Agadir réutilisation', basin: 'Bassin démo du Souss', capacity: 250_000, deadFraction: 0.05, reservedFraction: 0.06, startFill: 0.66, targetFill: 0.7, maxLevel: 8, story: 'stable', critical: false, status: 'operational', usages: ['reuse'], damType: null, year: 2020, costPerM3: 2.4, phase: 1.3, notes: 'Stockage fictif d\'un effluent traité. Les apports sont classés hors eaux naturelles pour éviter un double comptage avec les cours d\'eau.' },
]
