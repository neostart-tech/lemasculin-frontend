/**
 * Démonstration seulement (NUXT_PUBLIC_ADMIN_MOCK=true) : comptes de l'équipe, rôles et tâches gardés dans ce navigateur.
 * Aucun mot de passe n'est gardé : en démonstration, tous les comptes de la liste s'ouvrent avec le mot de passe d'exemple.
 * Avec le vrai serveur, rien de tout cela n'est utilisé : le back garde les comptes, les rôles et les tâches.
 */
import { defaultPermissions, cleanPermissions } from '~/data/permissions'
import type { AdminIntegration, AdminRole, AdminTask, AdminUser, PermissionKey, StaffRole } from '~/types/admin'
import { normalizeIntegration } from '~/utils/integrations'

export const MOCK_USERS_KEY = 'masc-admin-mock-users'
export const MOCK_ROLES_KEY = 'masc-admin-mock-roles'
export const MOCK_TASKS_KEY = 'masc-admin-mock-tasks'
/** Services connectés de la démonstration : on ne garde JAMAIS une clé, seulement « •••• » et ses 4 derniers caractères. */
export const MOCK_INTEGRATIONS_KEY = 'masc-admin-mock-integrations'

/** Rôles de départ : toujours présents, ni supprimés, ni désactivés. */
export const ROLE_MANAGER_ID = 1
export const ROLE_STAFF_ID = 2

export const SUPER_ADMIN_EMAIL = 'superadmin@lemasculin.local'

export const MOCK_ROLES_SEED: AdminRole[] = [
  {
    id: ROLE_MANAGER_ID,
    name: 'Gérant',
    description: 'Accède à toute la gestion du salon, sauf les rôles.',
    level: 'admin',
    permissions: defaultPermissions('admin'),
    is_active: true,
    is_system: true,
    users_count: 0
  },
  {
    id: ROLE_STAFF_ID,
    name: 'Employé',
    description: 'Travaille au salon : rendez-vous, passages, clients, commandes à préparer, stock.',
    level: 'employee',
    permissions: defaultPermissions('employee'),
    is_active: true,
    is_system: true,
    users_count: 0
  }
]

export const MOCK_USERS_SEED: AdminUser[] = [
  { id: 1, name: 'Gérant', email: 'gerant@lemasculin.local', role: 'admin', job_title: '', service_ids: [] },
  { id: 2, name: 'Employé A', email: 'employee-a@lemasculin.local', role: 'employee', job_title: 'Coiffeur', service_ids: [] },
  { id: 3, name: 'Employé B', email: 'employee-b@lemasculin.local', role: 'employee', job_title: 'Barbier', service_ids: [] },
  { id: 5, name: 'Super admin', email: SUPER_ADMIN_EMAIL, role: 'admin', job_title: '', service_ids: [], is_super_admin: true }
]

function readList<T>(key: string): T[] | null {
  if (!import.meta.client) return null

  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw) as unknown
      if (Array.isArray(parsed)) return parsed as T[]
    }
  } catch {
    // Données illisibles : on repart des exemples.
  }

  return null
}

function writeList<T>(key: string, items: T[]) {
  if (!import.meta.client) return

  try {
    localStorage.setItem(key, JSON.stringify(items))
  } catch {
    // Pas de place : la démonstration continue sans garder ce changement.
  }
}

/** Rôles gardés dans le navigateur. Les rôles de départ sont toujours là, avec leurs permissions de départ. */
export function readMockRoles(): AdminRole[] {
  const stored = readList<AdminRole>(MOCK_ROLES_KEY)
  const custom = (stored ?? [])
    .filter(role => role && !role.is_system && Number.isInteger(role.id) && role.id > ROLE_STAFF_ID && (role.level === 'admin' || role.level === 'employee'))
    .map(role => ({
      ...role,
      name: String(role.name ?? '').trim() || `Rôle ${role.id}`,
      description: typeof role.description === 'string' ? role.description : '',
      permissions: cleanPermissions(role.permissions, role.level),
      is_active: role.is_active !== false,
      is_system: false,
      users_count: 0
    }))

  return [...structuredClone(MOCK_ROLES_SEED), ...custom]
}

export function writeMockRoles(roles: AdminRole[]) {
  writeList(MOCK_ROLES_KEY, roles.filter(role => !role.is_system))
}

/**
 * Comptes de l'équipe gardés dans le navigateur. Ceux d'une ancienne version peuvent manquer de `job_title` ou de `service_ids` :
 * on les complète. Le compte « Super admin » est toujours présent (il ne se supprime pas).
 */
export function readMockUsers(): AdminUser[] {
  const stored = readList<AdminUser>(MOCK_USERS_KEY)
  const items: AdminUser[] = (stored ?? structuredClone(MOCK_USERS_SEED)).map(item => ({
    ...item,
    job_title: typeof item.job_title === 'string' ? item.job_title : '',
    service_ids: Array.isArray(item.service_ids) ? item.service_ids : []
  }))

  if (!items.some(item => item.email.toLowerCase() === SUPER_ADMIN_EMAIL)) {
    const seed = MOCK_USERS_SEED.find(item => item.email === SUPER_ADMIN_EMAIL)!
    const taken = items.some(item => item.id === seed.id)
    items.push({ ...seed, id: taken ? items.reduce((max, item) => Math.max(max, item.id), 0) + 1 : seed.id })
  }

  return items
}

export function writeMockUsers(items: AdminUser[]) {
  writeList(MOCK_USERS_KEY, items)
}

export function readMockTasks(): AdminTask[] {
  return (readList<AdminTask>(MOCK_TASKS_KEY) ?? []).filter(task => task && Number.isInteger(task.id) && Number.isInteger(task.assignee_id))
}

export function writeMockTasks(items: AdminTask[]) {
  writeList(MOCK_TASKS_KEY, items)
}

/** Le rôle d'un compte : celui qu'on lui a attribué, sinon le rôle de départ de son niveau. */
export function roleOfUser(account: Pick<AdminUser, 'role' | 'role_id'>, roles: AdminRole[]): AdminRole {
  const assigned = account.role_id ? roles.find(role => role.id === account.role_id) : undefined
  if (assigned) return assigned
  return roles.find(role => role.id === (account.role === 'admin' ? ROLE_MANAGER_ID : ROLE_STAFF_ID)) ?? roles[0]!
}

export type MockAccess = {
  role: StaffRole
  role_name: string
  role_active: boolean
  permissions: PermissionKey[]
  is_super_admin: boolean
}

/** Ce qu'un compte d'exemple a le droit de faire, d'après son rôle (lu à chaque appel : un rôle désactivé coupe l'accès tout de suite). */
export function mockAccessOf(account: Pick<AdminUser, 'role' | 'role_id' | 'is_super_admin'>): MockAccess {
  const role = roleOfUser(account, readMockRoles())

  return {
    role: role.level,
    role_name: role.name,
    role_active: role.is_active,
    permissions: role.permissions,
    is_super_admin: account.is_super_admin === true
  }
}

/** Compte d'exemple correspondant à cette adresse (liste de l'équipe du navigateur). */
export function findMockUserByEmail(email: string): AdminUser | null {
  const wanted = email.trim().toLowerCase()
  return readMockUsers().find(item => item.email.trim().toLowerCase() === wanted) ?? null
}

export function findMockUserById(id: number): AdminUser | null {
  return readMockUsers().find(item => item.id === id) ?? null
}

/** Services connectés gardés dans le navigateur (relus par `normalizeIntegration` : même une clé collée à la main serait masquée). */
export function readMockIntegrations(): AdminIntegration[] {
  return (readList<unknown>(MOCK_INTEGRATIONS_KEY) ?? []).map(normalizeIntegration).filter((item): item is AdminIntegration => item !== null)
}

export function writeMockIntegrations(items: AdminIntegration[]) {
  writeList(MOCK_INTEGRATIONS_KEY, items)
}
