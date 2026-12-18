import type { PermissionKey, StaffRole } from '~/types/admin'

/**
 * Les permissions de l'administration : une par partie du menu.
 * `staff` = une personne de l'équipe (niveau « employee ») peut l'avoir. Les autres sont réservées à la gérance :
 * c'est le même partage qu'avant l'arrivée des rôles (l'équipe ne voit ni les montants, ni le contenu du site, ni les comptes).
 */
export type PermissionDef = {
  key: PermissionKey
  label: string
  hint: string
  group: string
  staff: boolean
}

export const PERMISSIONS: PermissionDef[] = [
  { key: 'appointments', label: 'Rendez-vous', hint: 'Planning et demandes de rendez-vous (l’équipe : ceux du jour).', group: 'Au quotidien', staff: true },
  { key: 'availability', label: 'Disponibilités', hint: 'Horaires d’ouverture et jours fermés.', group: 'Au quotidien', staff: true },
  { key: 'clients', label: 'Clients', hint: 'Fiches clients.', group: 'Au quotidien', staff: true },
  { key: 'visits', label: 'Passages', hint: 'Enregistrer et consulter les passages.', group: 'Au quotidien', staff: true },
  { key: 'orders', label: 'Commandes', hint: 'Préparer les commandes (l’équipe : celles qui lui sont attribuées, sans les montants).', group: 'Au quotidien', staff: true },
  { key: 'accounts', label: 'Comptes en ligne', hint: 'Comptes que les clients créent sur le site.', group: 'Clients', staff: false },
  { key: 'invoices', label: 'Factures', hint: 'Créer et consulter les factures.', group: 'Clients', staff: false },
  { key: 'subscriptions', label: 'Abonnements', hint: 'Abonnements des clients.', group: 'Clients', staff: false },
  { key: 'referral', label: 'Parrainage', hint: 'Paliers et récompenses de parrainage.', group: 'Clients', staff: false },
  { key: 'services', label: 'Soins', hint: 'Catalogue des soins.', group: 'Catalogue', staff: true },
  { key: 'packages', label: 'Forfaits', hint: 'Forfaits proposés aux clients.', group: 'Catalogue', staff: false },
  { key: 'products', label: 'Produits', hint: 'Produits de la boutique et leur stock.', group: 'Catalogue', staff: true },
  { key: 'reports', label: 'Rapports', hint: 'Chiffres et rapports du salon.', group: 'Gestion', staff: false },
  { key: 'gallery', label: 'Galerie', hint: 'Photos affichées sur le site.', group: 'Site', staff: false },
  { key: 'articles', label: 'Journal', hint: 'Articles du site.', group: 'Site', staff: false },
  { key: 'reviews', label: 'Avis', hint: 'Avis des clients.', group: 'Site', staff: false },
  { key: 'messages', label: 'Messages', hint: 'Messages reçus par le site.', group: 'Site', staff: false },
  { key: 'site', label: 'Infos du site', hint: 'Coordonnées, horaires et textes du site.', group: 'Site', staff: false },
  { key: 'users', label: 'Comptes de l’équipe', hint: 'Créer et modifier les comptes de l’équipe (pas leur rôle).', group: 'Gestion', staff: false },
  { key: 'tasks', label: 'Gérer les tâches', hint: 'Créer des tâches et les attribuer. Chacun voit et met à jour les siennes sans cette permission.', group: 'Gestion', staff: false }
]

/** Permission réservée au super administrateur : gérer les rôles. Elle ne s'attribue pas. */
export const ROLES_PERMISSION: PermissionKey = 'roles'
/** Permission réservée au super administrateur : gérer les services connectés (SMS, paiement…) et leurs clés. Elle ne s'attribue pas. */
export const INTEGRATIONS_PERMISSION: PermissionKey = 'integrations'

/** Les permissions que seul le super administrateur a, et qu'aucun rôle ne peut recevoir. */
const SUPER_ONLY = new Set<string>([ROLES_PERMISSION, INTEGRATIONS_PERMISSION])

export function isSuperOnlyPermission(key: PermissionKey | undefined): boolean {
  return key !== undefined && SUPER_ONLY.has(key)
}

const ALL_KEYS = new Set<string>([...PERMISSIONS.map(permission => permission.key), ...SUPER_ONLY])
const GRANTABLE = new Set<string>(PERMISSIONS.map(permission => permission.key))
const STAFF_KEYS = new Set<string>(PERMISSIONS.filter(permission => permission.staff).map(permission => permission.key))

export function isPermissionKey(value: unknown): value is PermissionKey {
  return typeof value === 'string' && ALL_KEYS.has(value)
}

/** Les permissions qu'un rôle de ce niveau peut recevoir. */
export function grantablePermissions(level: StaffRole): PermissionDef[] {
  return level === 'admin' ? PERMISSIONS : PERMISSIONS.filter(permission => permission.staff)
}

/** Permissions de départ d'un niveau : gérance = tout sauf « roles » ; équipe = ce que l'équipe avait déjà. */
export function defaultPermissions(level: StaffRole): PermissionKey[] {
  return grantablePermissions(level).map(permission => permission.key)
}

/**
 * Nettoie une liste de permissions reçue du serveur ou d'un formulaire :
 * clés connues seulement, sans doublon, sans « roles », et limitées à ce que le niveau permet.
 */
export function cleanPermissions(value: unknown, level: StaffRole): PermissionKey[] {
  if (!Array.isArray(value)) return []

  const allowed = level === 'admin' ? GRANTABLE : STAFF_KEYS
  return [...new Set(value.filter((entry): entry is PermissionKey => typeof entry === 'string' && allowed.has(entry)))]
}

export function permissionLabel(key: PermissionKey): string {
  if (key === ROLES_PERMISSION) return 'Gérer les rôles'
  if (key === INTEGRATIONS_PERMISSION) return 'Gérer les services connectés'
  return PERMISSIONS.find(permission => permission.key === key)?.label ?? key
}

/** Permissions regroupées pour l'affichage (ordre du menu). */
export function permissionGroups(level: StaffRole): { name: string; items: PermissionDef[] }[] {
  const groups: { name: string; items: PermissionDef[] }[] = []

  for (const permission of grantablePermissions(level)) {
    const found = groups.find(group => group.name === permission.group)
    if (found) found.items.push(permission)
    else groups.push({ name: permission.group, items: [permission] })
  }

  return groups
}
