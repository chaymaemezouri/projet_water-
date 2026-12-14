/** Modules prévus, non développés dans cette version. */
export const futureModules = [
  { id: 'climate', name: 'Intelligence climatique', note: 'Emplacement réservé. Aucun écran n\'est livré dans cette version.' },
  { id: 'hydrology', name: 'Hydrologie', note: 'Emplacement réservé. Aucun écran n\'est livré dans cette version.' },
  { id: 'distribution', name: 'Distribution et consommation', note: 'Emplacement réservé. Aucun écran n\'est livré dans cette version.' },
] as const

export const activeModules = [
  { id: 'quality', name: 'Qualité de l\'eau', accent: 'quality' },
  { id: 'storage', name: 'Stockage et réserves', accent: 'storage' },
] as const
