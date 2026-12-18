import type {
  AdminUser,
  StaffRole,
  UserFormErrors,
  UserFormValues
} from '~/types/admin'

export const USER_LIMITS = { name: 80, email: 120, jobTitle: 60, passwordMin: 8, passwordMax: 72 } as const

/** Idées de postes proposées dans le champ (le gérant peut écrire autre chose). */
export const JOB_TITLE_SUGGESTIONS = ['Coiffeur', 'Barbier', 'Coiffeur-barbier', 'Responsable du salon', 'Accueil'] as const

export const USER_ROLES: { id: StaffRole; label: string; hint: string }[] = [
  { id: 'employee', label: 'Employé', hint: 'Gère les rendez-vous et le stock. Ne change ni les prix ni le contenu du site.' },
  { id: 'admin', label: 'Gérant', hint: 'Peut tout faire, y compris gérer les comptes.' }
]

export function userRoleLabel(role: StaffRole): string {
  return role === 'admin' ? 'Gérant' : 'Employé'
}

/** Le rôle d'un compte pour l'affichage : « Super admin », le nom du rôle attribué, ou le rôle de départ de son niveau. */
export function userRoleName(account: Pick<AdminUser, 'role' | 'role_name' | 'is_super_admin'>): string {
  if (account.is_super_admin) return 'Super admin'
  return account.role_name?.trim() || userRoleLabel(account.role)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload)) {
    for (const key of ['data', 'user']) {
      if (key in payload) return payload[key]
    }
  }
  return payload
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Lit un compte reçu du serveur. Null s'il est inutilisable (pas d'identifiant, de nom ou d'adresse). */
function readUser(payload: unknown): { user: AdminUser | null; staff: boolean } {
  const record = unwrap(payload)
  if (!isRecord(record)) return { user: null, staff: false }

  const id = Number(record.id)
  const name = text(record.name)
  const email = text(record.email)
  if (!Number.isInteger(id) || id <= 0 || !name || !email) return { user: null, staff: false }

  // Seuls les comptes de l'équipe sont gérés ici : un autre rôle (un client, par exemple) est ignoré.
  if (record.role !== 'admin' && record.role !== 'employee') return { user: null, staff: false }

  const serviceIds = Array.isArray(record.service_ids)
    ? [...new Set(record.service_ids.map(Number).filter(value => Number.isInteger(value) && value > 0))]
    : Array.isArray(record.services)
      ? [...new Set(record.services.map(entry => Number(isRecord(entry) ? entry.id : entry)).filter(value => Number.isInteger(value) && value > 0))]
      : []

  const roleId = Number(record.role_id)

  return {
    user: {
      id,
      name,
      email,
      role: record.role,
      job_title: text(record.job_title ?? record.title),
      service_ids: serviceIds,
      role_id: Number.isInteger(roleId) && roleId > 0 ? roleId : null,
      role_name: text(record.role_name),
      // Sans information, le rôle est considéré actif (on n'affiche pas « désactivé » par erreur de lecture).
      role_active: record.role_active !== false,
      is_super_admin: record.is_super_admin === true
    },
    staff: true
  }
}

export function normalizeUser(payload: unknown): AdminUser | null {
  return readUser(payload).user
}

/** Liste de comptes de l'équipe. Null si ce n'est pas une liste ou si aucun compte n'est lisible. */
export function normalizeUserList(payload: unknown): AdminUser[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  const users = list
    .map(entry => readUser(entry).user)
    .filter((user): user is AdminUser => user !== null)

  if (list.length > 0 && users.length === 0) return null
  return users
}

/** Le super administrateur, puis les gérants, puis l'équipe ; par nom ensuite. */
export function sortUsers(users: AdminUser[]): AdminUser[] {
  return [...users].sort((a, b) => {
    if (Boolean(a.is_super_admin) !== Boolean(b.is_super_admin)) return a.is_super_admin ? -1 : 1
    if (a.role !== b.role) return a.role === 'admin' ? -1 : 1
    return a.name.localeCompare(b.name, 'fr')
  })
}

/** « Coiffeur · Coupe, Barbe +1 » : le poste et les premiers soins, pour une ligne de liste. `names` = noms des soins connus. */
export function userWorkSummary(account: AdminUser, names: Map<number, string>, max = 2): { title: string; services: string } {
  const labels = (account.service_ids ?? []).map(id => names.get(id)).filter((name): name is string => Boolean(name))
  const more = labels.length - max
  return {
    title: account.job_title,
    services: labels.length ? `${labels.slice(0, max).join(', ')}${more > 0 ? ` +${more}` : ''}` : ''
  }
}

export function sameEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function validateUserForm(values: UserFormValues, isNew: boolean): UserFormErrors {
  const errors: UserFormErrors = {}

  const name = values.name.trim()
  if (!name) errors.name = 'Indiquez le nom.'
  else if (name.length < 2) errors.name = 'Ce nom est trop court.'
  else if (name.length > USER_LIMITS.name) errors.name = `Ce nom est trop long (${USER_LIMITS.name} caractères au maximum).`

  const email = values.email.trim()
  if (!email) errors.email = 'Indiquez l’adresse e-mail.'
  else if (email.length > USER_LIMITS.email) errors.email = `Cette adresse est trop longue (${USER_LIMITS.email} caractères au maximum).`
  else if (!EMAIL_PATTERN.test(email)) errors.email = 'Cette adresse e-mail n’est pas valide.'

  if (values.role !== 'admin' && values.role !== 'employee') errors.role = 'Choisissez un rôle.'

  if (values.job_title.trim().length > USER_LIMITS.jobTitle) errors.job_title = `Au plus ${USER_LIMITS.jobTitle} caractères.`

  // Le mot de passe n'est ni rogné ni modifié : les espaces comptent.
  const password = values.password
  if (!password) {
    if (isNew) errors.password = 'Choisissez un mot de passe.'
  } else if (password.length < USER_LIMITS.passwordMin) {
    errors.password = `Au moins ${USER_LIMITS.passwordMin} caractères.`
  } else if (password.length > USER_LIMITS.passwordMax) {
    errors.password = `Au plus ${USER_LIMITS.passwordMax} caractères.`
  }

  return errors
}

export function mapUserApiErrors(fieldErrors: Record<string, string[]>): UserFormErrors {
  const errors: UserFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'name' || key === 'email' || key === 'role' || key === 'role_id' || key === 'password' || key === 'job_title' || key === 'service_ids') errors[key] ??= message
  }

  return errors
}
