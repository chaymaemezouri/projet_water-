export const apiConfig = {
  mode: (import.meta.env.VITE_DATA_MODE ?? 'mock') as 'mock' | 'api',
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
  version: 'v1',
}

export const apiRoutes = {
  dashboard: '/api/v1/dashboard',
  resources: '/api/v1/resources',
  waterQuality: '/api/v1/water-quality',
  storage: '/api/v1/storage',
  infrastructures: '/api/v1/infrastructures',
  measurements: '/api/v1/measurements',
  samples: '/api/v1/samples',
  laboratories: '/api/v1/laboratories',
  standards: '/api/v1/standards',
  datasets: '/api/v1/datasets',
  stations: '/api/v1/stations',
  sensors: '/api/v1/sensors',
  alerts: '/api/v1/alerts',
  incidents: '/api/v1/incidents',
  scenarios: '/api/v1/scenarios',
  predictions: '/api/v1/predictions',
  reports: '/api/v1/reports',
  admin: '/api/v1/admin',
} as const

export class ApiNotConfiguredError extends Error {
  constructor() {
    super('Le fournisseur REST n\'est pas configuré. La maquette reste sur les données simulées.')
    this.name = 'ApiNotConfiguredError'
  }
}

export async function apiGet<T>(path: string): Promise<T> {
  if (!apiConfig.baseUrl || apiConfig.mode !== 'api') throw new ApiNotConfiguredError()
  const response = await fetch(`${apiConfig.baseUrl}${path}`)
  if (!response.ok) throw new Error(`Erreur API ${response.status} sur ${path}`)
  return response.json() as Promise<T>
}
