import { cleanPermissions, defaultPermissions } from '~/data/permissions'
import type { AdminRole, RoleFormErrors, RoleFormValues, StaffRole } from '~/types/admin'

export const ROLE_LIMITS = { name: 40, nameMin: 2, description: 160 } as const

export const ROLE_LEVELS: { id: StaffRole; label: string; hint: string }[] = [
  { id: 'employee', label: 'Équipe', hint: 'Travaille au salon : rendez-vous, passages, clients, stock. Pas de montants ni de contenu du site.' },
  { id: 'admin', label: 'Gérance', hint: 'Peut accéder aux parties de la gestion que vous cochez.' }
]

export function roleLevelLabel(level: StaffRole): string {
  return level === 'admin' ? 'Gérance' : 'Équipe'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload) && 'data' in payload) return payload.data
  return payload
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Lit un rôle reçu du serveur. Null s'il est inutilisable (pas d'identifiant, de nom ou de niveau). */
export function normalizeRole(payload: unknown): AdminRole | null {
  const record = unwrap(payload)
  if (!isRecord(record)) return null

  const id = Number(record.id)
  const name = text(record.name)
  const level = record.level ?? record.role
  if (!Number.isInteger(id) || id <= 0 || !name) return null
  if (level !== 'admin' && level !== 'employee') return null

  const isSystem = record.is_system === true
  const permissions = Array.isArray(record.permissions)
    ? cleanPermissions(record.permissions, level)
    : defaultPermissions(level)
  const count = Number(record.users_count)

  return {
    id,
    name,
    description: text(record.description),
    level,
    permissions,
    // Un rôle sans information « actif » est considéré actif (on ne coupe pas l'accès par erreur de lecture).
    is_active: record.is_active !== false,
    is_system: isSystem,
    users_count: Number.isInteger(count) && count > 0 ? count : 0
  }
}

/** Liste de rôles. Null si ce n'est pas une liste ou si aucun rôle n'est lisible. */
export function normalizeRoleList(payload: unknown): AdminRole[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  const roles = list.map(normalizeRole).filter((role): role is AdminRole => role !== null)
  if (list.length > 0 && roles.length === 0) return null
  return roles
}

/** Rôles de départ d'abord, puis par nom. */
export function sortRoles(roles: AdminRole[]): AdminRole[] {
  return [...roles].sort((a, b) => {
    if (a.is_system !== b.is_system) return a.is_system ? -1 : 1
    if (a.level !== b.level) return a.level === 'admin' ? -1 : 1
    return a.name.localeCompare(b.name, 'fr')
  })
}

export function sameRoleName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

/** `taken` = les noms déjà utilisés par les autres rôles. */
export function validateRoleForm(values: RoleFormValues, taken: string[] = []): RoleFormErrors {
  const errors: RoleFormErrors = {}

  const name = values.name.trim()
  if (!name) errors.name = 'Donnez un nom au rôle.'
  else if (name.length < ROLE_LIMITS.nameMin) errors.name = 'Ce nom est trop court.'
  else if (name.length > ROLE_LIMITS.name) errors.name = `Ce nom est trop long (${ROLE_LIMITS.name} caractères au maximum).`
  else if (taken.some(other => sameRoleName(other, name))) errors.name = 'Un rôle porte déjà ce nom.'

  if (values.description.trim().length > ROLE_LIMITS.description) errors.description = `Au plus ${ROLE_LIMITS.description} caractères.`

  if (values.level !== 'admin' && values.level !== 'employee') errors.level = 'Choisissez un niveau.'
  else if (values.permissions.length === 0) errors.permissions = 'Cochez au moins une partie de l’administration.'

  return errors
}

export function mapRoleApiErrors(fieldErrors: Record<string, string[]>): RoleFormErrors {
  const errors: RoleFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'level') errors.level ??= message
    else if (key === 'name' || key === 'description' || key === 'permissions' || key === 'is_active') errors[key] ??= message
  }

  return errors
}

/** Corps envoyé au serveur (les permissions sont nettoyées pour le niveau choisi). */
export function roleForApi(values: RoleFormValues) {
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    level: values.level,
    permissions: cleanPermissions(values.permissions, values.level),
    is_active: values.is_active
  }
}
