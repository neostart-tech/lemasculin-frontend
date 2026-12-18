// Sans serveur (NUXT_PUBLIC_ADMIN_MOCK=true) seulement : trois comptes d'équipe pour essayer l'administration
// avec le formulaire de connexion de l'équipe (adresse de l'administration + /connexion, voir NUXT_PUBLIC_ADMIN_PATH). Adresses fictives en « .local ».
// Avec le vrai serveur ces comptes n'existent pas : c'est le back qui crée les vrais comptes du gérant et des employés.
// Import relatif : ce fichier est aussi lu par modules/dev-demo-check.ts (message de démarrage), où l'alias « ~ » n'existe pas.
import type { AccessibleSalon } from '../types/salon'

export type MockStaffRole = 'admin' | 'employee'

export type MockStaffAccount = {
  role: MockStaffRole
  id: number
  name: string
  email: string
  /** Salons auxquels le compte a accès (absent = un seul : celui de ce site). */
  salons?: AccessibleSalon[]
  /** Super administrateur : le seul compte qui gère les rôles. */
  superAdmin?: boolean
}

/** Mot de passe commun aux comptes d'exemple (sans serveur seulement). */
export const MOCK_STAFF_PASSWORD = 'Masculin12345'

// id 1 = gérant, id 2 = premier employé (comme dans la liste des utilisateurs d'exemple, pour « Me l'attribuer »).
export const MOCK_STAFF_ACCOUNTS: MockStaffAccount[] = [
  { role: 'admin', id: 1, name: 'Gérant', email: 'gerant@lemasculin.local' },
  { role: 'employee', id: 2, name: 'Employé A', email: 'employee-a@lemasculin.local' },
  // Super administrateur : crée les rôles, les active ou les désactive, et attribue rôle et tâches (id 5 : le 4 est la direction).
  { role: 'admin', id: 5, name: 'Super admin', email: 'superadmin@lemasculin.local', superAdmin: true }
]

/**
 * Prototype « connexion commune » : un compte de direction qui gère les deux salons (Sab et Le Masculin).
 * Il n'est pas dans la liste de l'équipe ; il sert à voir l'écran « Quel salon ouvrir ? ». Les deux comptes ci-dessus n'ont qu'un salon : ils entrent directement.
 */
export const MOCK_STAFF_DIRECTION: MockStaffAccount = {
  role: 'admin',
  id: 4,
  name: 'Direction',
  email: 'direction@lemasculin.local',
  salons: [
    { slug: 'sab-esthetic', name: 'Sab Esthétique', role: 'admin' },
    { slug: 'le-masculin', name: 'Le Masculin', role: 'admin' }
  ]
}

export function mockStaffByRole(role: MockStaffRole): MockStaffAccount {
  return MOCK_STAFF_ACCOUNTS.find(account => account.role === role) ?? MOCK_STAFF_ACCOUNTS[0]!
}

/** Retrouve le compte d'équipe d'exemple correspondant à une adresse e-mail et à ce mot de passe (sinon null). */
export function findMockStaff(email: string, password: string): MockStaffAccount | null {
  if (password !== MOCK_STAFF_PASSWORD) return null
  const wanted = email.trim().toLowerCase()
  return [...MOCK_STAFF_ACCOUNTS, MOCK_STAFF_DIRECTION].find(account => account.email === wanted) ?? null
}
