import type { DemoDatabase } from '../types/domain.ts'
import { apiConfig } from '../config/api.ts'
import { loadDemoDatabase, resetDemoDatabase, saveDemoDatabase } from './mockProvider.ts'

export interface DataProvider {
  mode: 'mock' | 'api'
  load(): Promise<DemoDatabase>
  save(db: DemoDatabase): Promise<string | null>
  reset(): Promise<DemoDatabase>
}

export const mockDataProvider: DataProvider = {
  mode: 'mock',
  async load() {
    return loadDemoDatabase()
  },
  async save(db) {
    return saveDemoDatabase(db).warning
  },
  async reset() {
    return resetDemoDatabase()
  },
}

export function getDataProvider(): DataProvider {
  if (apiConfig.mode === 'api') {
    return {
      mode: 'api',
      async load() {
        throw new Error('Le mode API est préparé mais aucun backend n\'est branché. Repassez VITE_DATA_MODE=mock.')
      },
      async save() {
        throw new Error('Écriture API non disponible.')
      },
      async reset() {
        throw new Error('Réinitialisation API non disponible.')
      },
    }
  }
  return mockDataProvider
}
