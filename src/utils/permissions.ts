import type { RoleId } from '../types/domain.ts'

export type Permission =
  | 'quality.write'
  | 'storage.write'
  | 'lab.write'
  | 'admin.write'
  | 'alert.manage'
  | 'simulate'
  | 'import'

const grants: Record<RoleId, Permission[]> = {
  admin: ['quality.write', 'storage.write', 'lab.write', 'admin.write', 'alert.manage', 'simulate', 'import'],
  quality_analyst: ['quality.write', 'alert.manage', 'simulate', 'import'],
  storage_operator: ['storage.write', 'alert.manage', 'simulate', 'import'],
  lab_tech: ['lab.write', 'import'],
  viewer: [],
}

export function can(role: RoleId, permission: Permission): boolean {
  return grants[role].includes(permission)
}

export const roleLabels: Record<RoleId, string> = {
  admin: 'Administration',
  quality_analyst: 'Analyse qualité',
  storage_operator: 'Exploitation du stockage',
  lab_tech: 'Laboratoire',
  viewer: 'Consultation',
}
