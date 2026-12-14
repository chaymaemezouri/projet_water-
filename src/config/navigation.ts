export interface NavChild {
  label: string
  to: string
}

export interface NavGroup {
  id: string
  label: string
  icon: string
  accent?: 'quality' | 'storage'
  to?: string
  children?: NavChild[]
}

export const navigation: { title: string; items: NavGroup[] }[] = [
  {
    title: 'Pilotage',
    items: [{ id: 'dashboard', label: 'Tableau de bord', icon: 'dashboard', to: '/app' }],
  },
  {
    title: 'Modules',
    items: [
      {
        id: 'quality',
        label: 'Qualité de l\'eau',
        icon: 'quality',
        accent: 'quality',
        children: [
          { label: 'Tableau de bord', to: '/quality' },
          { label: 'Ressources', to: '/quality/resources' },
          { label: 'Points de surveillance', to: '/quality/points' },
          { label: 'Paramètres', to: '/quality/parameters' },
          { label: 'Mesures', to: '/quality/measurements' },
          { label: 'Prélèvements', to: '/quality/samples' },
          { label: 'Laboratoires', to: '/quality/laboratories' },
          { label: 'Analyses', to: '/quality/analyses' },
          { label: 'Référentiels fictifs', to: '/quality/standards' },
          { label: 'Conformité', to: '/quality/compliance' },
          { label: 'Indices', to: '/quality/indices' },
          { label: 'Anomalies', to: '/quality/anomalies' },
          { label: 'Contaminations', to: '/quality/contaminations' },
          { label: 'Traitement', to: '/quality/treatment' },
          { label: 'Eaux usées et réutilisation', to: '/quality/reuse' },
          { label: 'Prévisions', to: '/quality/forecasts' },
          { label: 'Rapports', to: '/quality/reports' },
        ],
      },
      {
        id: 'storage',
        label: 'Stockage et réserves',
        icon: 'storage',
        accent: 'storage',
        children: [
          { label: 'Tableau de bord', to: '/storage' },
          { label: 'Barrages', to: '/storage/dams' },
          { label: 'Réservoirs', to: '/storage/reservoirs' },
          { label: 'Niveaux', to: '/storage/levels' },
          { label: 'Volumes', to: '/storage/volumes' },
          { label: 'Apports', to: '/storage/inflows' },
          { label: 'Sorties', to: '/storage/outflows' },
          { label: 'Bilan', to: '/storage/balance' },
          { label: 'Pertes', to: '/storage/losses' },
          { label: 'Disponibilité', to: '/storage/availability' },
          { label: 'Autonomie', to: '/storage/autonomy' },
          { label: 'Prévisions', to: '/storage/forecasts' },
          { label: 'Pénuries', to: '/storage/shortages' },
          { label: 'Optimisation', to: '/storage/optimization' },
          { label: 'Simulation', to: '/storage/simulation' },
          { label: 'Maintenance', to: '/storage/maintenance' },
          { label: 'Rapports', to: '/storage/reports' },
        ],
      },
    ],
  },
  {
    title: 'Transversal',
    items: [
      { id: 'integrated', label: 'Vue intégrée', icon: 'integrated', to: '/integrated' },
      { id: 'data', label: 'Data Center', icon: 'data', to: '/data-center' },
      { id: 'map', label: 'Cartographie', icon: 'map', to: '/map' },
      { id: 'iot', label: 'Stations et capteurs', icon: 'iot', to: '/iot' },
      { id: 'analytics', label: 'Analyses et statistiques', icon: 'analytics', to: '/analytics' },
      { id: 'ai', label: 'Intelligence artificielle', icon: 'ai', to: '/ai' },
      { id: 'scenarios', label: 'Simulation décision', icon: 'scenarios', to: '/scenarios' },
      { id: 'alerts', label: 'Alertes', icon: 'alerts', to: '/alerts' },
      { id: 'incidents', label: 'Incidents', icon: 'incidents', to: '/incidents' },
      { id: 'reports', label: 'Rapports', icon: 'reports', to: '/reports' },
      { id: 'assistant', label: 'Assistant', icon: 'assistant', to: '/assistant' },
    ],
  },
  {
    title: 'Système',
    items: [{ id: 'admin', label: 'Administration', icon: 'admin', to: '/admin' }],
  },
]

export function crumbsFor(pathname: string): { label: string; to?: string }[] {
  if (pathname === '/app') return [{ label: 'Tableau de bord' }]
  const all = navigation.flatMap((group) => group.items)
  for (const item of all) {
    if (item.to === pathname) return [{ label: item.label }]
    const child = item.children
      ?.filter((entry) => pathname === entry.to || pathname.startsWith(`${entry.to}/`))
      .sort((a, b) => b.to.length - a.to.length)[0]
    if (child) return [{ label: item.label, to: item.children?.[0]?.to }, { label: child.label, to: child.to }]
  }
  return [{ label: 'Application', to: '/app' }]
}
