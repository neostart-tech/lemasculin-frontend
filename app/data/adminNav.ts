import type { StaffRole } from '~/types/admin'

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
 * - Équipe : les comptes qui se connectent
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
      { label: 'Rapports', to: adminPath('/rapports'), roles: adminOnly }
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
      { label: 'Planning', to: adminPath('/rendez-vous/planning'), roles: both },
      { label: 'Rendez-vous', to: adminPath('/rendez-vous'), roles: both },
      { label: 'Disponibilités', to: adminPath('/disponibilites'), roles: both }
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
      { label: 'Clients', to: adminPath('/clients'), roles: both },
      { label: 'Comptes en ligne', to: adminPath('/comptes'), roles: adminOnly },
      { label: 'Passages', to: adminPath('/passages'), roles: both },
      { label: 'Commandes', to: adminPath('/commandes'), roles: both },
      { label: 'Factures', to: adminPath('/factures'), roles: adminOnly },
      { label: 'Abonnements', to: adminPath('/abonnements'), roles: adminOnly },
      { label: 'Parrainage', to: adminPath('/parrainage'), roles: adminOnly }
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
      { label: 'Soins', to: adminPath('/soins'), roles: both },
      { label: 'Forfaits', to: adminPath('/forfaits'), roles: adminOnly },
      { label: 'Produits', to: adminPath('/produits'), roles: both }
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
      { label: 'Galerie', to: adminPath('/galerie'), roles: adminOnly },
      { label: 'Journal', to: adminPath('/conseils'), roles: adminOnly },
      { label: 'Avis', to: adminPath('/avis'), roles: adminOnly },
      { label: 'Messages', to: adminPath('/messages'), roles: adminOnly },
      { label: 'Infos du site', to: adminPath('/site'), roles: adminOnly }
    ]
  },
  { label: 'Équipe', to: adminPath('/utilisateurs'), icon: 'users', group: 'Gestion', ready: true, roles: adminOnly }
]

/** Vrai si l'adresse `path` est la page `to` ou une page dessous (le tableau de bord ne compte que pour lui-même). */
export function pathMatches(path: string, to: string) {
  return to === adminPath() ? path === to : path === to || path.startsWith(`${to}/`)
}

/**
 * Raccourcis du menu latéral : les deux actions qu'on fait le plus souvent dans la journée.
 * Ce ne sont pas des pages du menu : elles ouvrent directement un formulaire de création.
 */
export const adminShortcuts: { label: string; to: string; roles: StaffRole[] }[] = [
  { label: 'Ajouter un rendez-vous', to: adminPath('/rendez-vous/nouveau'), roles: both },
  { label: 'Enregistrer un passage', to: adminPath('/passages/nouveau'), roles: both }
]
