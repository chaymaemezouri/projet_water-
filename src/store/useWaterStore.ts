import { create } from 'zustand'
import type { DemoDatabase } from '../types/domain.ts'
import { getDataProvider } from '../services/provider.ts'
import { uid } from '../utils/ids.ts'
import { defaultFilters, type GlobalFilters } from '../utils/metrics.ts'
import { can, type Permission } from '../utils/permissions.ts'

interface WaterState {
  db: DemoDatabase | null
  ready: boolean
  loading: boolean
  error: string | null
  filters: GlobalFilters
  toast: string | null
  init: () => Promise<void>
  resetDemo: () => Promise<void>
  setFilters: (patch: Partial<GlobalFilters>) => void
  dismissToast: () => void
  notify: (message: string) => void
  commit: (permission: Permission, audit: string, mutate: (db: DemoDatabase) => void) => boolean
  setCurrentUser: (userId: string) => void
}

let starting = false

export const useWaterStore = create<WaterState>((set, get) => ({
  db: null,
  ready: false,
  loading: false,
  error: null,
  filters: defaultFilters,
  toast: null,
  async init() {
    if (get().ready || starting) return
    starting = true
    set({ loading: true, error: null })
    try {
      const db = await getDataProvider().load()
      set({ db, ready: true, loading: false })
    } catch (error) {
      starting = false
      set({ loading: false, error: error instanceof Error ? error.message : 'Chargement impossible' })
    }
  },
  async resetDemo() {
    const db = await getDataProvider().reset()
    set({ db, toast: 'Jeu de démonstration réinitialisé.' })
  },
  setFilters(patch) {
    set({ filters: { ...get().filters, ...patch } })
  },
  dismissToast() {
    set({ toast: null })
  },
  notify(message) {
    set({ toast: message })
  },
  commit(permission, audit, mutate) {
    const current = get().db
    if (!current) return false
    const user = current.users.find((item) => item.id === current.currentUserId)
    if (!user || !can(user.role, permission)) {
      set({ toast: 'Cette action n\'est pas autorisée pour le rôle de démonstration actif.' })
      return false
    }
    const next = structuredClone(current)
    mutate(next)
    next.audit.unshift({
      id: uid('aud'),
      at: new Date().toISOString(),
      userId: next.currentUserId,
      action: audit,
      detail: audit,
    })
    next.audit = next.audit.slice(0, 200)
    set({ db: next, toast: audit })
    void getDataProvider().save(next).then((warning) => {
      if (warning) set({ toast: warning })
    })
    return true
  },
  setCurrentUser(userId) {
    const current = get().db
    if (!current || !current.users.some((user) => user.id === userId)) return
    const next = structuredClone(current)
    next.currentUserId = userId
    next.audit.unshift({
      id: uid('aud'),
      at: new Date().toISOString(),
      userId,
      action: 'Changement de rôle de démonstration',
      detail: `Session basculée vers ${userId}. Le contrôle d'accès est simulé.`,
    })
    set({ db: next })
    void getDataProvider().save(next)
  },
}))

export function useDb(): DemoDatabase {
  const db = useWaterStore((state) => state.db)
  if (!db) throw new Error('Données de démonstration non chargées')
  return db
}
