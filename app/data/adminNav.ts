import type { PermissionKey, StaffRole } from '~/types/admin'

export type AdminNavChild = {
  id: string
  label: string
  to: string
  roles: StaffRole[]
}

export type AdminNavTab = {
  label: string
  to: string
  roles: StaffRole[]
  /** Permission demandée pour voir cette page. Absente = tout compte de l'équipe. */
  permission?: PermissionKey
}

export type AdminNavItem = {
  label: string
  /** Page d'arrivée. Si l'entrée a des onglets, le premier onglet autorisé pour le rôle la remplace. */
  to: string
  icon: string
  group: string
  /** Faux = écran pas encore construit : le menu l'affiche avec « Bientôt ». */
  ready: boolean
  roles: StaffRole[]
  /** Permission demandée (entrée sans onglets). Avec des onglets, c'est celle de chaque onglet qui compte. */
  permission?: PermissionKey
  /** Vrai = onglet de la barre du bas sur téléphone (seulement quand l'écran existe). Les autres entrées sont dans « Plus ». */
  tab?: boolean
  tabLabel?: string
  /** Sous-menu (affiché sous l'entrée quand on est dans la section, ou en bulle quand le menu est réduit). Plus utilisé depuis le regroupement en onglets. */
  children?: AdminNavChild[]
  /** Pages réunies sous cette entrée : elles s'affichent en onglets en haut de chaque page de la section. */
  tabs?: AdminNavTab[]
}

const both: StaffRole[] = ['admin', 'employee']
const adminOnly: StaffRole[] = ['admin']

/**
 * Menu en 6 entrées (au lieu de 16). Chaque entrée regroupe des pages du même métier :
 * - Tableau de bord : aperçu du jour et rapports
 * - Agenda : rendez-vous et disponibilités
 * - Clients : fiches, passages, factures, abonnements (ce que le client détient) et parrainage
 * - Catalogue : soins, forfaits (ce que le salon vend) et produits
 * - Site : galerie, articles, avis, messages et infos du site
 * - Tâches : ce que chacun a à faire (pour tous les comptes)
 * - Équipe : les comptes qui se connectent, leurs rôles et (super admin) les services connectés
 * Les adresses des pages ne changent pas.
 */
export const adminNav: AdminNavItem[] = [
  {
    label: 'Tableau de bord',
    to: adminPath(),
    icon: 'dashboard',
    group: 'Au quotidien',
    ready: true,
    roles: both,
    tab: true,
    tabLabel: 'Accueil',
    tabs: [
      { label: 'Aperçu', to: adminPath(), roles: both },
      { label: 'Rapports', to: adminPath('/rapports'), roles: adminOnly, permission: 'reports' }
    ]
  },
  {
    label: 'Agenda',
    to: adminPath('/rendez-vous/planning'),
    icon: 'calendar',
    group: 'Au quotidien',
    ready: true,
    roles: both,
    tab: true,
    tabs: [
      { label: 'Planning', to: adminPath('/rendez-vous/planning'), roles: both, permission: 'appointments' },
      { label: 'Rendez-vous', to: adminPath('/rendez-vous'), roles: both, permission: 'appointments' },
      { label: 'Disponibilités', to: adminPath('/disponibilites'), roles: both, permission: 'availability' }
    ]
  },
  {
    label: 'Clients',
    to: adminPath('/clients'),
    icon: 'user',
    group: 'Au quotidien',
    ready: true,
    roles: both,
    tab: true,
    tabs: [
      { label: 'Clients', to: adminPath('/clients'), roles: both, permission: 'clients' },
      { label: 'Comptes en ligne', to: adminPath('/comptes'), roles: adminOnly, permission: 'accounts' },
      { label: 'Passages', to: adminPath('/passages'), roles: both, permission: 'visits' },
      { label: 'Commandes', to: adminPath('/commandes'), roles: both, permission: 'orders' },
      { label: 'Factures', to: adminPath('/factures'), roles: adminOnly, permission: 'invoices' },
      { label: 'Abonnements', to: adminPath('/abonnements'), roles: adminOnly, permission: 'subscriptions' },
      { label: 'Parrainage', to: adminPath('/parrainage'), roles: adminOnly, permission: 'referral' }
    ]
  },
  {
    label: 'Catalogue',
    to: adminPath('/soins'),
    icon: 'box',
    group: 'Gestion',
    ready: true,
    roles: both,
    tab: true,
    tabs: [
      { label: 'Soins', to: adminPath('/soins'), roles: both, permission: 'services' },
      { label: 'Forfaits', to: adminPath('/forfaits'), roles: adminOnly, permission: 'packages' },
      { label: 'Produits', to: adminPath('/produits'), roles: both, permission: 'products' }
    ]
  },
  {
    label: 'Site',
    to: adminPath('/galerie'),
    icon: 'image',
    group: 'Gestion',
    ready: true,
    roles: adminOnly,
    tabs: [
      { label: 'Galerie', to: adminPath('/galerie'), roles: adminOnly, permission: 'gallery' },
      { label: 'Journal', to: adminPath('/conseils'), roles: adminOnly, permission: 'articles' },
      { label: 'Avis', to: adminPath('/avis'), roles: adminOnly, permission: 'reviews' },
      { label: 'Messages', to: adminPath('/messages'), roles: adminOnly, permission: 'messages' },
      { label: 'Infos du site', to: adminPath('/site'), roles: adminOnly, permission: 'site' }
    ]
  },
  {
    label: 'Tâches',
    to: adminPath('/taches'),
    icon: 'tasks',
    group: 'Au quotidien',
    ready: true,
    roles: both
  },
  {
    label: 'Équipe',
    to: adminPath('/utilisateurs'),
    icon: 'users',
    group: 'Gestion',
    ready: true,
    roles: adminOnly,
    tabs: [
      { label: 'Comptes', to: adminPath('/utilisateurs'), roles: adminOnly, permission: 'users' },
      { label: 'Rôles', to: adminPath('/roles'), roles: adminOnly, permission: 'roles' },
      { label: 'Services connectés', to: adminPath('/integrations'), roles: adminOnly, permission: 'integrations' }
    ]
  }
]

type CanFn = (key: PermissionKey | undefined) => boolean

/** Un onglet est visible si le niveau du compte le permet ET que son rôle donne la permission. */
export function tabVisible(tab: AdminNavTab, role: StaffRole, can: CanFn): boolean {
  return tab.roles.includes(role) && can(tab.permission)
}

/** Une entrée du menu est visible si elle l'est pour le niveau, et si au moins un de ses onglets (ou elle-même) est permis. */
export function itemVisible(item: AdminNavItem, role: StaffRole, can: CanFn): boolean {
  if (!item.roles.includes(role)) return false
  if (item.tabs?.length) return item.tabs.some(tab => tabVisible(tab, role, can))
  return can(item.permission)
}

/** La permission que demande une page : celle de l'onglet (ou de l'entrée) le plus précis qui la contient. Undefined = pas de permission. */
export function permissionForPath(path: string): PermissionKey | undefined {
  const entries: { to: string; permission?: PermissionKey }[] = []

  for (const item of adminNav) {
    if (item.tabs?.length) entries.push(...item.tabs)
    else entries.push(item)
  }

  const found = entries
    .filter(entry => pathMatches(path, entry.to))
    .sort((a, b) => b.to.length - a.to.length)[0]

  return found?.permission
}

/** Vrai si l'adresse `path` est la page `to` ou une page dessous (le tableau de bord ne compte que pour lui-même). */
export function pathMatches(path: string, to: string) {
  return to === adminPath() ? path === to : path === to || path.startsWith(`${to}/`)
}

/**
 * Raccourcis du menu latéral : les deux actions qu'on fait le plus souvent dans la journée.
 * Ce ne sont pas des pages du menu : elles ouvrent directement un formulaire de création.
 */
export const adminShortcuts: { label: string; to: string; roles: StaffRole[]; permission?: PermissionKey }[] = [
  { label: 'Ajouter un rendez-vous', to: adminPath('/rendez-vous/nouveau'), roles: both, permission: 'appointments' },
  { label: 'Enregistrer un passage', to: adminPath('/passages/nouveau'), roles: both, permission: 'visits' }
]
