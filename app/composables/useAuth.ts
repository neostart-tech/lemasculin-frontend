import { AccountApiError, demoUserFromToken, isDemoToken, useAccountPublicApi } from '~/services/account-api'
import { cleanPermissions, defaultPermissions, isSuperOnlyPermission } from '~/data/permissions'
import { findMockUserByEmail, findMockUserById, mockAccessOf } from '~/services/demo-staff'
import type { LoginIdentifier } from '~/types/account'
import type { PermissionKey } from '~/types/admin'
import type { AccessibleSalon } from '~/types/salon'
import { findMockStaff, MOCK_STAFF_ACCOUNTS, MOCK_STAFF_DIRECTION, MOCK_STAFF_PASSWORD, mockStaffByRole } from '~/utils/mockStaff'
import type { MockStaffAccount } from '~/utils/mockStaff'

export type AuthUser = {
  id: number
  name: string
  email: string
  /** « admin » (gérant), « employee » (équipe) ou « client » (compte en ligne d'un client). */
  role: string
  phone?: string
  /** Salons auxquels ce compte d'équipe a accès. Plusieurs = l'écran « Quel salon ouvrir ? » s'affiche après la connexion. */
  salons?: AccessibleSalon[]
  /**
   * Parties de l'administration autorisées (clés de permission : « appointments », « orders »…). Donné par le serveur dans /auth/me.
   * Absent = le serveur ne les donne pas encore : on retombe sur les permissions de départ du niveau (gérant ou équipe).
   */
  permissions?: string[]
  /** Nom du rôle attribué (« Gérant », « Comptable »…), pour l'affichage. */
  role_name?: string
  /** Faux = le rôle de ce compte est désactivé : accès suspendu (le serveur répond 403). */
  role_active?: boolean
  /** Vrai = super administrateur : le seul à gérer les rôles. */
  is_super_admin?: boolean
}

type LoginResponse = {
  token: string
  user: AuthUser
  /** Variante acceptée : la liste des salons à côté de `user` plutôt que dedans. */
  salons?: AccessibleSalon[]
}

const TOKEN_KEY = 'lemasculin-auth-token'
const SALON_KEY = 'lemasculin-active-salon'

// Sans serveur seulement (NUXT_PUBLIC_ADMIN_MOCK=true) : jetons de la session d'exemple de l'équipe, gardés le temps de l'onglet.
const MOCK_TOKEN_ADMIN = 'mock-session'
const MOCK_TOKEN_EMPLOYEE = 'mock-session-employee'
const MOCK_TOKEN_DIRECTION = 'mock-session-direction'
const MOCK_TOKEN_SUPER = 'mock-session-super'
/** Autres comptes de la liste de l'équipe (créés dans l'admin) : « mock-session-user-<id> ». */
const MOCK_TOKEN_USER_PREFIX = 'mock-session-user-'
const isMockStaffToken = (value: string | null | undefined) =>
  value === MOCK_TOKEN_ADMIN || value === MOCK_TOKEN_EMPLOYEE || value === MOCK_TOKEN_DIRECTION || value === MOCK_TOKEN_SUPER ||
  (typeof value === 'string' && value.startsWith(MOCK_TOKEN_USER_PREFIX))

/** Un compte d'exemple devient l'utilisateur connecté, avec ses permissions lues dans son rôle (liste de l'équipe du navigateur). */
function mockStaffUser(account: MockStaffAccount): AuthUser {
  const stored = findMockUserByEmail(account.email)
  const access = mockAccessOf(stored ?? { role: account.role, role_id: null, is_super_admin: account.superAdmin === true })

  return {
    id: stored?.id ?? account.id,
    name: stored?.name ?? account.name,
    email: account.email,
    role: access.role,
    ...(account.salons ? { salons: account.salons } : {}),
    permissions: access.permissions,
    role_name: access.role_name,
    role_active: access.role_active,
    is_super_admin: access.is_super_admin
  }
}

/** Le compte d'exemple d'un jeton (null : le compte n'existe plus dans la liste, la session s'arrête). */
function mockAccountFromToken(value: string | null | undefined): MockStaffAccount | null {
  if (value === MOCK_TOKEN_DIRECTION) return MOCK_STAFF_DIRECTION
  if (value === MOCK_TOKEN_SUPER) return MOCK_STAFF_ACCOUNTS.find(account => account.superAdmin) ?? null
  if (typeof value === 'string' && value.startsWith(MOCK_TOKEN_USER_PREFIX)) {
    const stored = findMockUserById(Number(value.slice(MOCK_TOKEN_USER_PREFIX.length)))
    return stored ? { id: stored.id, name: stored.name, email: stored.email, role: stored.role, superAdmin: stored.is_super_admin === true } : null
  }
  return mockStaffByRole(value === MOCK_TOKEN_EMPLOYEE ? 'employee' : 'admin')
}

function mockTokenOf(account: MockStaffAccount): string {
  if (account.salons) return MOCK_TOKEN_DIRECTION
  if (account.superAdmin) return MOCK_TOKEN_SUPER
  if (account.email === 'gerant@lemasculin.local') return MOCK_TOKEN_ADMIN
  if (account.email === 'employee-a@lemasculin.local') return MOCK_TOKEN_EMPLOYEE
  return `${MOCK_TOKEN_USER_PREFIX}${account.id}`
}

/** Compte de la liste de l'équipe du navigateur (un autre que les comptes d'essai) : s'ouvre avec le mot de passe d'exemple. */
function findStoredMockStaff(email: string, password: string): MockStaffAccount | null {
  if (password !== MOCK_STAFF_PASSWORD) return null
  const stored = findMockUserByEmail(email)
  return stored ? { id: stored.id, name: stored.name, email: stored.email, role: stored.role, superAdmin: stored.is_super_admin === true } : null
}

/** Même message pour un mot de passe faux et pour un compte qui n'a pas sa place sur cette page. */
export const BAD_CREDENTIALS = 'Adresse e-mail, numéro ou mot de passe incorrect.'

export type LoginAudience = 'client' | 'staff'

const isStaffRole = (role: string | undefined) => role === 'admin' || role === 'employee'

export function useAuth() {
  const config = useRuntimeConfig()
  const { clearCart } = useCart()
  const user = useState<AuthUser | null>('masc-auth-user', () => null)
  const token = useState<string | null>('masc-auth-token', () => null)
  const loading = useState<boolean>('masc-auth-loading', () => false)
  const errorMessage = useState<string>('masc-auth-error', () => '')
  const initialized = useState<boolean>('masc-auth-initialized', () => false)
  /** Salon dont l'administration est ouverte (choisi sur l'écran « Quel salon ouvrir ? »). Gardé le temps de l'onglet. */
  const activeSalon = useState<string | null>('masc-active-salon', () => null)

  const isAuthenticated = computed(() => Boolean(token.value && user.value))
  const isClient = computed(() => isAuthenticated.value && user.value?.role === 'client')
  const isStaff = computed(() => isAuthenticated.value && (user.value?.role === 'admin' || user.value?.role === 'employee'))

  /** Salons accessibles avec ce compte (vide = un seul : celui de ce site). */
  const salons = computed<AccessibleSalon[]>(() => user.value?.salons ?? [])
  const hasSeveralSalons = computed(() => isStaff.value && salons.value.length > 1)
  /** Vrai tant qu'un compte à plusieurs salons n'a pas choisi lequel ouvrir. */
  const needsSalonChoice = computed(() => hasSeveralSalons.value && !salons.value.some(salon => salon.slug === activeSalon.value))

  /** Vrai = super administrateur (gère les rôles). */
  const isSuperAdmin = computed(() => isStaff.value && user.value?.is_super_admin === true)
  /** Vrai = le rôle de ce compte est désactivé : il n'accède plus à rien tant que le rôle n'est pas réactivé. */
  const isSuspended = computed(() => isStaff.value && user.value?.role_active === false)

  /**
   * Ce compte a-t-il le droit d'ouvrir cette partie de l'administration ? Sert à masquer le menu et à protéger les pages.
   * Ce n'est qu'un confort d'affichage : c'est le serveur qui refuse (403) ce qui n'est pas permis.
   * Sans liste de permissions dans /auth/me, on retombe sur celles du niveau (gérant : tout sauf les rôles ; équipe : ce qu'elle avait déjà).
   */
  function can(key: PermissionKey | undefined): boolean {
    if (!key) return true

    const me = user.value
    if (!isStaff.value || !me || me.role_active === false) return false
    if (me.is_super_admin) return true
    if (isSuperOnlyPermission(key)) return false

    const level = me.role === 'admin' ? 'admin' : 'employee'
    const granted = Array.isArray(me.permissions) ? cleanPermissions(me.permissions, level) : defaultPermissions(level)
    return granted.includes(key)
  }

  function persistSalon(slug: string | null) {
    activeSalon.value = slug

    if (!import.meta.client) {
      return
    }

    if (slug) {
      sessionStorage.setItem(SALON_KEY, slug)
    } else {
      sessionStorage.removeItem(SALON_KEY)
    }
  }

  /** Ouvre l'administration du salon choisi (sans se reconnecter). */
  function chooseSalon(slug: string) {
    persistSalon(slug)
  }

  /** Revient à l'écran « Quel salon ouvrir ? » (bouton « Changer de salon » de l'administration). */
  function clearSalon() {
    persistSalon(null)
  }

  function authHeaders() {
    return {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Salon-Slug': String(config.public.salonSlug),
      ...(token.value
        ? { Authorization: `Bearer ${token.value}` }
        : {})
    }
  }

  function persistToken(value: string | null) {
    token.value = value

    if (!import.meta.client) {
      return
    }

    if (value) {
      sessionStorage.setItem(TOKEN_KEY, value)
    } else {
      sessionStorage.removeItem(TOKEN_KEY)
      sessionStorage.removeItem(SALON_KEY)
      activeSalon.value = null
    }
  }

  async function loadCurrentUser() {
    if (!token.value) {
      user.value = null
      return
    }

    try {
      if (config.public.adminMock && isMockStaffToken(token.value)) {
        // Démonstration : la session d'exemple de l'équipe survit à un rechargement de la page (pas à la fermeture de l'onglet).
        const account = mockAccountFromToken(token.value)
        if (!account) throw new Error('demo-session-ended')
        user.value = mockStaffUser(account)
        return
      }

      if (config.public.adminMock && isDemoToken(token.value)) {
        // Démonstration : le compte est lu dans ce navigateur (un compte désactivé n'ouvre plus de session).
        const demoUser = demoUserFromToken(token.value as string)
        if (!demoUser) throw new Error('demo-session-ended')
        user.value = demoUser
        return
      }

      user.value = await $fetch<AuthUser>(
        `${config.public.apiBaseUrl}/auth/me`,
        { headers: authHeaders() }
      )
    } catch {
      persistToken(null)
      user.value = null
    }
  }

  /**
   * Relit le rôle et les permissions du compte connecté (un rôle a pu être modifié ou désactivé depuis l'ouverture de la session).
   * Une panne passagère ne déconnecte pas ; seul un refus du serveur (401) ferme la session.
   */
  async function refreshAccess() {
    if (!token.value || !user.value || !isStaff.value) return

    try {
      if (config.public.adminMock && isMockStaffToken(token.value)) {
        const account = mockAccountFromToken(token.value)
        if (account) user.value = { ...mockStaffUser(account), ...(user.value.salons ? { salons: user.value.salons } : {}) }
        return
      }

      if (config.public.adminMock && isDemoToken(token.value)) return

      const fresh = await $fetch<AuthUser>(`${config.public.apiBaseUrl}/auth/me`, { headers: authHeaders() })
      user.value = fresh.salons || !user.value.salons ? fresh : { ...fresh, salons: user.value.salons }
    } catch (error: any) {
      if ((error?.statusCode ?? error?.status) === 401) {
        persistToken(null)
        user.value = null
      }
    }
  }

  async function initialize() {
    if (initialized.value) {
      return
    }

    initialized.value = true

    if (import.meta.client) {
      const storedToken = sessionStorage.getItem(TOKEN_KEY)

      if (storedToken) {
        token.value = storedToken
        activeSalon.value = sessionStorage.getItem(SALON_KEY)
        await loadCurrentUser()
      }
    }
  }

  /** Libère un jeton que le serveur vient de créer pour un compte qui n'avait pas à se connecter ici (le serveur l'oublie). */
  async function revokeForeignToken(value: string) {
    if (config.public.adminMock || isDemoToken(value) || isMockStaffToken(value)) {
      return
    }

    try {
      await $fetch(`${config.public.apiBaseUrl}/auth/logout`, {
        method: 'POST',
        headers: { Accept: 'application/json', 'X-Salon-Slug': String(config.public.salonSlug), Authorization: `Bearer ${value}` }
      })
    } catch {
      // Le jeton n'est de toute façon pas gardé par le site.
    }
  }

  /**
   * Connexion par adresse e-mail OU par numéro de téléphone.
   * Deux entrées séparées : `audience` = 'client' (page /connexion) ou 'staff' (page de l'équipe). Un compte ne passe que par SA page :
   * l'équipe ne peut pas entrer par la page des clients, ni un client par celle de l'équipe. Dans les deux cas, même message qu'un mot de passe faux
   * (on ne révèle pas que l'identifiant existe). Le front n'est qu'un premier barrage : c'est le serveur qui doit refuser (voir `audience` ci-dessous).
   * Proposition : POST /auth/login avec { email, password, audience } (ou { phone, password, audience } quand c'est un numéro).
   */
  async function login(identifier: LoginIdentifier, password: string, audience: LoginAudience = 'client') {
    loading.value = true
    errorMessage.value = ''

    try {
      // Sans serveur : les comptes d'équipe d'exemple (voir app/utils/mockStaff.ts) ne s'ouvrent que par la page de l'équipe.
      const mockStaff = audience === 'staff' && config.public.adminMock && identifier.kind === 'email'
        ? findMockStaff(identifier.value, password) ?? findStoredMockStaff(identifier.value, password)
        : null
      if (mockStaff) {
        startMockStaffAccount(mockStaff)
        return true
      }

      const response = config.public.adminMock
        ? await useAccountPublicApi().loginDemo(identifier, password)
        : await $fetch<LoginResponse>(
          `${config.public.apiBaseUrl}/auth/login`,
          {
            method: 'POST',
            headers: authHeaders(),
            body: {
              [identifier.kind]: identifier.value,
              password,
              audience,
              device_name: 'lemasculin-web'
            }
          }
        )

      if (isStaffRole(response.user?.role) !== (audience === 'staff')) {
        await revokeForeignToken(response.token)
        errorMessage.value = BAD_CREDENTIALS
        return false
      }

      startSession(response)
      return true
    } catch (error: any) {
      // Serveur injoignable (aucune réponse du tout) : ce n'est pas un problème d'identifiants, on le dit.
      const unreachable = !(error instanceof AccountApiError) && !error?.response && !error?.statusCode && !error?.status
      const base =
        error?.data?.errors?.email?.[0] ||
        error?.data?.errors?.phone?.[0] ||
        error?.data?.message ||
        (error instanceof AccountApiError ? error.message : '') ||
        (unreachable ? 'Le serveur ne répond pas pour le moment. Réessayez dans un instant.' : 'Connexion impossible. Vérifiez vos identifiants.')
      errorMessage.value = base
      return false
    } finally {
      loading.value = false
    }
  }

  /**
   * Démonstration seulement : ouvre l'administration avec un profil d'exemple (gérant ou employé), sans serveur.
   * Sans effet quand le mode démonstration est coupé (en vrai, on passe par login()).
   * `remember` = la session survit à un rechargement de la page (sessionStorage) ; la connexion automatique ne la garde pas.
   */
  function startMockStaffSession(role: 'admin' | 'employee', remember = true) {
    startMockStaffAccount(mockStaffByRole(role), remember)
  }

  function startMockStaffAccount(account: MockStaffAccount, remember = true) {
    if (!config.public.adminMock) {
      return
    }

    const value = mockTokenOf(account)

    if (remember) {
      persistToken(value)
    } else {
      token.value = value
    }

    // Nouvelle connexion : le salon est à choisir de nouveau (un seul salon = rien à choisir).
    persistSalon(null)
    user.value = mockStaffUser(account)
  }

  /** Ouvre la session avec la réponse du serveur (connexion ou inscription). */
  function startSession(response: LoginResponse) {
    persistToken(response.token)
    persistSalon(null)
    user.value = response.salons ? { ...response.user, salons: response.salons } : response.user
  }

  async function logout() {
    try {
      if (token.value && !isDemoToken(token.value) && !isMockStaffToken(token.value)) {
        await $fetch(
          `${config.public.apiBaseUrl}/auth/logout`,
          {
            method: 'POST',
            headers: authHeaders()
          }
        )
      }
    } catch {
      // La session locale est supprimée même si le serveur est indisponible.
    } finally {
      persistToken(null)
      user.value = null
      clearCart()
    }
  }

  return {
    user,
    token,
    loading,
    errorMessage,
    initialized,
    isAuthenticated,
    isClient,
    isStaff,
    isSuperAdmin,
    isSuspended,
    can,
    refreshAccess,
    activeSalon,
    salons,
    hasSeveralSalons,
    needsSalonChoice,
    chooseSalon,
    clearSalon,
    authHeaders,
    initialize,
    loadCurrentUser,
    login,
    startSession,
    startMockStaffSession,
    logout
  }
}
