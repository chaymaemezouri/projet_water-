import { generateDemoData } from '../mocks/generate.ts'
import type { DemoDatabase } from '../types/domain.ts'
import { applyPersisted, extractPersisted, type PersistedDemo } from './persist.ts'

export const STORAGE_KEY = 'water-ecosystem-demo-v1'

function readSaved(): PersistedDemo | null {
  try {
    if (typeof localStorage === 'undefined') return null
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return JSON.parse(raw) as PersistedDemo
  } catch {
    return null
  }
}

export function loadDemoDatabase(): DemoDatabase {
  const base = generateDemoData()
  const saved = readSaved()
  if (!saved) return base
  return applyPersisted(base, saved)
}

export function saveDemoDatabase(db: DemoDatabase): { ok: boolean; warning: string | null } {
  try {
    if (typeof localStorage === 'undefined') return { ok: false, warning: 'Persistance locale indisponible.' }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(extractPersisted(db)))
    return { ok: true, warning: null }
  } catch {
    return { ok: false, warning: 'La sauvegarde locale a échoué. Les modifications restent visibles jusqu\'au rechargement.' }
  }
}

export function resetDemoDatabase(): DemoDatabase {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
  return generateDemoData()
}
