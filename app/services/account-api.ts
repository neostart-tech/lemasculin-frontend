import type {
  AccountOverview,
  AccountProfile,
  AddressInput,
  AdminAccount,
  AdminAccountRow,
  ClientAccounts,
  DeliveryAddress,
  LoginIdentifier,
  PasswordInput,
  ProfileInput,
  RegisterInput,
  ResetInput
} from '~/types/account'
import type { AdminInvoice, AdminSubscription, AdminVisit } from '~/types/admin'
import {
  MOCK_BADGES_KEY,
  MOCK_CLIENTS_KEY,
  MOCK_INVOICES_KEY,
  MOCK_REFERRAL_KEY,
  MOCK_SUBSCRIPTIONS_KEY,
  MOCK_VISITS_KEY,
  mockReferees,
  mockUsedTiers,
  readStored,
  subscriptionUsage
} from '~/services/demo-data'
import type { MockClient, StoredSubscription } from '~/services/demo-data'
import { readDemoReservations } from '~/services/demo-reservations'
import {
  ADDRESS_LIMITS,
  normalizeAddresses,
  normalizeAdminAccount,
  normalizeAdminAccountList,
  normalizeClientAccounts,
  normalizeOverview,
  normalizeProfile,
  sortAddresses,
  validateAddress,
  validatePasswordChange,
  validateProfile,
  validateRegister,
  validateReset
} from '~/utils/account'
import { DEFAULT_BADGE_SETTINGS, normalizeBadgeSettings, samePhone } from '~/utils/clients'
import { normalizeInvoice } from '~/utils/invoices'
import { buildRewards, sortTiers } from '~/utils/referral'
import type { AdminReferralTier } from '~/types/admin'

/**
 * Compte en ligne des clients : inscription, connexion, mot de passe oublié, « Mon espace ».
 * Les routes ci-dessous sont des PROPOSITIONS à valider avec l'API (voir LISEZMOI-ADMIN.md).
 * En mode démonstration (NUXT_PUBLIC_ADMIN_MOCK=true), tout est gardé dans ce navigateur.
 */

export class AccountApiError extends Error {
  status: number
  fieldErrors: Record<string, string[]>

  constructor(message: string, status = 0, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'AccountApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export type SessionResponse = {
  token: string
  user: { id: number; name: string; email: string; role: string; phone?: string }
}

/* -------------------------------------------------------------------------- */
/* Appels réels                                                                */
/* -------------------------------------------------------------------------- */

function toApiError(error: unknown): AccountApiError {
  const err = error as { data?: { message?: string; errors?: Record<string, string[]> }; statusCode?: number; status?: number }
  const status = err?.statusCode ?? err?.status ?? 0
  const message = status === 429
    ? 'Trop d’essais. Patientez quelques minutes avant de réessayer.'
    : err?.data?.message || 'Le serveur ne répond pas pour le moment. Réessayez dans un instant.'
  return new AccountApiError(message, status, err?.data?.errors ?? {})
}

/** Appels sans connexion (inscription, mot de passe oublié) : seulement l'en-tête du salon. */
function useAnonymousCaller() {
  const { request } = useApi()
  return async function call<T>(path: string, body: Record<string, unknown>): Promise<T> {
    try {
      return await request<T>(path, { method: 'POST', body })
    } catch (error) {
      throw toApiError(error)
    }
  }
}

/** Appels du client connecté (jeton de sa session). */
function useSessionCaller() {
  const config = useRuntimeConfig()
  const { authHeaders } = useAuth()

  return async function call<T>(path: string, options: Record<string, unknown> = {}): Promise<T> {
    try {
      return await ($fetch as (url: string, options: Record<string, unknown>) => Promise<T>)(
        `${String(config.public.apiBaseUrl)}${path}`,
        { ...options, headers: authHeaders() }
      )
    } catch (error) {
      throw toApiError(error)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Démonstration : comptes gardés dans le navigateur                           */
/* -------------------------------------------------------------------------- */

const ACCOUNTS_KEY = 'masc-demo-accounts'
const RESETS_KEY = 'masc-demo-password-resets'
const DEMO_TOKEN_PREFIX = 'demo-account-'
const DEMO_RESET_MINUTES = 60
const PAUSE_MS = 120

type DemoAccount = {
  id: number
  name: string
  email: string
  phone: string
  salt: string
  hash: string
  active: boolean
  client_id: number | null
  created_at: string
}

type DemoReset = { email: string; token: string; expires_at: number }

const pause = () => new Promise<void>(resolve => setTimeout(resolve, PAUSE_MS))

/**
 * Empreinte de démonstration, seulement pour ne pas garder un mot de passe en clair dans le navigateur de test.
 * Ce n'est PAS un vrai chiffrement : le serveur réel doit hacher les mots de passe (bcrypt ou argon2).
 */
function demoHash(salt: string, password: string): string {
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  const text = `${salt}:${password}`
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index)
    h1 = Math.imul(h1 ^ code, 2654435761)
    h2 = Math.imul(h2 ^ code, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36)
}

function randomText(length: number): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz0123456789'
  return Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join('')
}

function readAccounts(): DemoAccount[] {
  return readStored<DemoAccount>(ACCOUNTS_KEY)
}

function writeAccounts(items: DemoAccount[]) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(items))
  } catch {
    throw new AccountApiError('Le navigateur n’a plus de place pour enregistrer vos modifications.', 507)
  }
}

function writeResets(items: DemoReset[]) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(RESETS_KEY, JSON.stringify(items))
  } catch {
    throw new AccountApiError('Le navigateur n’a plus de place pour enregistrer vos modifications.', 507)
  }
}

const sameEmailText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function fieldErrors(errors: Record<string, string | undefined>): never {
  const mapped: Record<string, string[]> = {}
  for (const [key, value] of Object.entries(errors)) if (value) mapped[key] = [value]
  throw new AccountApiError('Vérifiez les champs signalés.', 422, mapped)
}

function toProfile(account: DemoAccount): AccountProfile {
  return { id: account.id, name: account.name, email: account.email, phone: account.phone, client_id: account.client_id, created_at: account.created_at }
}

function sessionFor(account: DemoAccount): SessionResponse {
  return {
    token: `${DEMO_TOKEN_PREFIX}${account.id}`,
    user: { id: account.id, name: account.name, email: account.email, role: 'client', phone: account.phone }
  }
}

/** La personne connecté d'après le jeton de démonstration, ou null (compte absent ou désactivé). */
export function demoUserFromToken(token: string): SessionResponse['user'] | null {
  if (!token.startsWith(DEMO_TOKEN_PREFIX)) return null
  const id = Number(token.slice(DEMO_TOKEN_PREFIX.length))
  const account = readAccounts().find(item => item.id === id && item.active)
  return account ? sessionFor(account).user : null
}

export const isDemoToken = (token: string | null | undefined) => Boolean(token && token.startsWith(DEMO_TOKEN_PREFIX))

function demoAccountOf(userId: number | undefined): DemoAccount {
  const account = readAccounts().find(item => item.id === userId && item.active)
  if (!account) throw new AccountApiError('Votre session a expiré. Reconnectez-vous.', 401)
  return account
}

function demoOverview(account: DemoAccount): AccountOverview {
  const clients = readStored<MockClient>(MOCK_CLIENTS_KEY)
  const client = account.client_id ? clients.find(item => item.id === account.client_id) : undefined
  const visits = readStored<AdminVisit>(MOCK_VISITS_KEY)
  const clientVisits = client ? visits.filter(visit => visit.client_id === client.id) : []

  // Rendez-vous pris depuis ce compte, plus ceux de la fiche reliée (même numéro). La note interne n'est jamais montrée.
  const reservations = readDemoReservations()
    .filter(item => item.account_id === account.id || (client && samePhone(item.tel, client.phone)))
    .map(item => ({ ...item, note: null }))
    .sort((a, b) => b.scheduled_at.localeCompare(a.scheduled_at))

  const subscriptions: AdminSubscription[] = client
    ? readStored<StoredSubscription>(MOCK_SUBSCRIPTIONS_KEY)
        .filter(item => item.client_id === client.id)
        .map((item) => {
          const usedOn = subscriptionUsage(item.id, visits)
          return { ...item, sessions_used: usedOn.length, used_on: usedOn, amount: null, note: null }
        })
    : []

  const invoices: AdminInvoice[] = client
    ? readStored<AdminInvoice>(MOCK_INVOICES_KEY)
        .map(item => normalizeInvoice(item))
        .filter((item): item is AdminInvoice => item !== null && item.client_id === client.id)
        .sort((a, b) => b.issued_on.localeCompare(a.issued_on) || b.id - a.id)
    : []

  let referral: AccountOverview['referral'] = null
  if (client) {
    const referees = mockReferees(client.id, clients, visits)
    const counted = referees.filter(referee => referee.visits_count > 0).length
    const referrer = client.referrer_id ? clients.find(item => item.id === client.referrer_id) : undefined
    const tiers: AdminReferralTier[] = sortTiers(readStored<AdminReferralTier>(MOCK_REFERRAL_KEY))
    referral = {
      referrer: referrer ? { id: referrer.id, name: referrer.name } : null,
      referees,
      counted,
      rewards: buildRewards(tiers, counted, mockUsedTiers(client.id, visits)),
      can_change_referrer: false
    }
  }

  let settings = { ...DEFAULT_BADGE_SETTINGS }
  try {
    const raw = localStorage.getItem(MOCK_BADGES_KEY)
    settings = (raw ? normalizeBadgeSettings(JSON.parse(raw)) : null) ?? settings
  } catch {
    // Réglage illisible : seuils par défaut, comme dans l'admin de démonstration.
  }

  return { profile: toProfile(account), visits_count: clientVisits.length, badge_settings: settings, reservations, subscriptions, invoices, referral }
}

/* -------------------------------------------------------------------------- */
/* Inscription, connexion, mot de passe oublié                                 */
/* -------------------------------------------------------------------------- */

export function useAccountPublicApi() {
  const config = useRuntimeConfig()
  const call = useAnonymousCaller()
  const demo = Boolean(config.public.adminMock)

  return {
    /** Crée le compte et ouvre la session. Proposition : POST /auth/register → { token, user }. */
    async register(input: RegisterInput): Promise<SessionResponse> {
      const body = {
        name: input.name.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        password: input.password,
        password_confirmation: input.password_confirmation,
        device_name: 'lemasculin-web'
      }

      if (!demo) return await call<SessionResponse>('/auth/register', body)

      await pause()
      const errors: Record<string, string | undefined> = { ...validateRegister(input) }
      const items = readAccounts()
      if (!errors.email && items.some(item => sameEmailText(item.email, body.email))) {
        errors.email = 'Un compte existe déjà avec cette adresse e-mail. Connectez-vous, ou demandez un nouveau mot de passe.'
      }
      // Le numéro sert aussi à se connecter : un seul compte par numéro.
      if (!errors.phone && items.some(item => samePhone(item.phone, body.phone))) {
        errors.phone = 'Un compte existe déjà avec ce numéro. Connectez-vous, ou demandez un nouveau mot de passe.'
      }
      if (Object.values(errors).some(Boolean)) fieldErrors(errors)

      const salt = randomText(8)
      const created: DemoAccount = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        name: body.name,
        email: body.email,
        phone: body.phone,
        salt,
        hash: demoHash(salt, input.password),
        active: true,
        client_id: null,
        created_at: new Date().toISOString()
      }
      writeAccounts([...items, created])
      return sessionFor(created)
    },

    /** Connexion de démonstration, par adresse e-mail ou par numéro (la vraie passe par POST /auth/login). */
    async loginDemo(identifier: LoginIdentifier, password: string): Promise<SessionResponse> {
      await pause()
      const account = readAccounts().find(item => (identifier.kind === 'phone' ? samePhone(item.phone, identifier.value) : sameEmailText(item.email, identifier.value)))
      if (!account || account.hash !== demoHash(account.salt, password)) {
        throw new AccountApiError('Adresse e-mail, numéro ou mot de passe incorrect.', 422, { [identifier.kind]: ['Adresse e-mail, numéro ou mot de passe incorrect.'] })
      }
      if (!account.active) throw new AccountApiError('Ce compte est désactivé. Contactez le salon.', 403)
      return sessionFor(account)
    },

    /**
     * Demande un lien de réinitialisation. Proposition : POST /auth/forgot-password { email } → 200 TOUJOURS, avec le même message,
     * que l'adresse existe ou non (on ne révèle pas qui a un compte). Le lien part par e-mail.
     * En démonstration aucun e-mail ne part : le lien est renvoyé pour pouvoir l'essayer.
     */
    async forgotPassword(email: string): Promise<{ demoLink: string | null }> {
      if (!demo) {
        await call<unknown>('/auth/forgot-password', { email: email.trim() })
        return { demoLink: null }
      }

      await pause()
      const account = readAccounts().find(item => item.active && sameEmailText(item.email, email))
      if (!account) return { demoLink: null }
      return { demoLink: createDemoReset(account.email) }
    },

    /** Choisit un nouveau mot de passe. Proposition : POST /auth/reset-password { email, token, password, password_confirmation }. */
    async resetPassword(input: ResetInput): Promise<void> {
      if (!demo) {
        await call<unknown>('/auth/reset-password', { ...input, email: input.email.trim() })
        return
      }

      await pause()
      const errors = validateReset(input)
      if (Object.values(errors).some(Boolean)) fieldErrors(errors)

      const resets = readStored<DemoReset>(RESETS_KEY)
      const found = resets.find(item => item.token === input.token && sameEmailText(item.email, input.email))
      if (!found || found.expires_at < Date.now()) {
        throw new AccountApiError('Ce lien n’est plus valable. Demandez-en un nouveau.', 422)
      }

      const items = readAccounts()
      const account = items.find(item => sameEmailText(item.email, input.email))
      if (!account) throw new AccountApiError('Ce lien n’est plus valable. Demandez-en un nouveau.', 422)

      const salt = randomText(8)
      writeAccounts(items.map(item => (item.id === account.id ? { ...item, salt, hash: demoHash(salt, input.password) } : item)))
      writeResets(resets.filter(item => item.token !== input.token))
    }
  }
}

function createDemoReset(email: string): string {
  const token = randomText(32)
  const resets = readStored<DemoReset>(RESETS_KEY).filter(item => !sameEmailText(item.email, email) && item.expires_at > Date.now())
  writeResets([...resets, { email, token, expires_at: Date.now() + DEMO_RESET_MINUTES * 60_000 }])
  const link = `/reinitialiser-mot-de-passe?email=${encodeURIComponent(email)}&token=${token}`
  // Sans serveur, aucun e-mail ne part : le lien est seulement écrit dans la console du navigateur (F12), pour essayer la page.
  console.info(`Lien de réinitialisation (sans serveur) : ${link}`)
  return link
}

/* -------------------------------------------------------------------------- */
/* Adresses de livraison                                                       */
/* -------------------------------------------------------------------------- */

/** Texte nettoyé avant envoi : espaces retirés, nom vide autorisé. */
function cleanAddress(input: AddressInput): AddressInput {
  return {
    label: input.label.trim(),
    recipient: input.recipient.trim(),
    phone: input.phone.trim(),
    city: input.city.trim(),
    district: input.district.trim(),
    details: input.details.trim(),
    is_default: input.is_default
  }
}

const ADDRESSES_KEY = 'masc-demo-addresses'

type StoredAddress = DeliveryAddress & { account_id: number }

function readAddresses(): StoredAddress[] {
  return readStored<StoredAddress>(ADDRESSES_KEY)
}

function writeAddresses(items: StoredAddress[]) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(ADDRESSES_KEY, JSON.stringify(items))
  } catch {
    throw new AccountApiError('Le navigateur n’a plus de place pour enregistrer vos modifications.', 507)
  }
}

/** Pour la démonstration des commandes : le compte client connecté (identité et fiche reliée). */
export function demoAccountSummary(userId: number | undefined): { id: number; name: string; phone: string; client_id: number | null } | null {
  const account = readAccounts().find(item => item.id === userId && item.active)
  return account ? { id: account.id, name: account.name, phone: account.phone, client_id: account.client_id } : null
}

/** Pour la démonstration des commandes : une adresse du carnet de ce compte. */
export function demoAddressOf(accountId: number, addressId: number): DeliveryAddress | null {
  return demoAddressesOf(accountId).find(item => item.id === addressId) ?? null
}

function demoAddressesOf(accountId: number): DeliveryAddress[] {
  return sortAddresses(readAddresses().filter(item => item.account_id === accountId).map(({ account_id: _owner, ...address }) => address))
}

/* -------------------------------------------------------------------------- */
/* « Mon espace » : le client connecté                                       */
/* -------------------------------------------------------------------------- */

export type AccountApi = {
  /** GET /me/overview : profil, rendez-vous, abonnements, factures, parrainage, passages. */
  overview(): Promise<AccountOverview>
  /** GET /me/invoices/{id} : une facture du client (404 si ce n'est pas la sienne). */
  invoice(id: number): Promise<AdminInvoice>
  /** PATCH /me { name, phone }. */
  updateProfile(input: ProfileInput): Promise<AccountProfile>
  /** PUT /me/password { current_password, password, password_confirmation }. */
  changePassword(input: PasswordInput): Promise<void>
  /** GET /me/addresses : le carnet d'adresses de livraison (l'adresse par défaut en premier). */
  addresses(): Promise<DeliveryAddress[]>
  /**
   * POST /me/addresses (nouvelle) ou PUT /me/addresses/{id} (modification), même corps :
   * { label, recipient, phone, city, district, details, is_default }. Renvoie le carnet à jour.
   * Si is_default est vrai, le serveur retire « par défaut » aux autres adresses.
   */
  saveAddress(input: AddressInput, id?: number): Promise<DeliveryAddress[]>
  /** DELETE /me/addresses/{id}. Si c'était l'adresse par défaut, le serveur en choisit une autre. Renvoie le carnet à jour. */
  removeAddress(id: number): Promise<DeliveryAddress[]>
}

export function useAccountApi(): AccountApi {
  const config = useRuntimeConfig()
  const { user } = useAuth()

  if (!config.public.adminMock) {
    const call = useSessionCaller()

    return {
      async overview() {
        const overview = normalizeOverview(await call<unknown>('/me/overview', { method: 'GET' }))
        if (!overview) throw new AccountApiError('Votre espace ne peut pas être chargé pour le moment.', 502)
        return overview
      },
      async invoice(id) {
        const invoice = normalizeInvoice(await call<unknown>(`/me/invoices/${id}`, { method: 'GET' }))
        if (!invoice) throw new AccountApiError('Cette facture ne peut pas être chargée pour le moment.', 502)
        return invoice
      },
      async updateProfile(input) {
        const profile = normalizeProfile(await call<unknown>('/me', { method: 'PATCH', body: { name: input.name.trim(), phone: input.phone.trim() } }))
        if (!profile) throw new AccountApiError('Vos informations ont peut-être été enregistrées : rechargez la page pour le vérifier.', 502)
        return profile
      },
      async changePassword(input) {
        await call<unknown>('/me/password', { method: 'PUT', body: input })
      },
      async addresses() {
        return sortAddresses(normalizeAddresses(await call<unknown>('/me/addresses', { method: 'GET' })))
      },
      async saveAddress(input, id) {
        await call<unknown>(id ? `/me/addresses/${id}` : '/me/addresses', { method: id ? 'PUT' : 'POST', body: cleanAddress(input) })
        return sortAddresses(normalizeAddresses(await call<unknown>('/me/addresses', { method: 'GET' })))
      },
      async removeAddress(id) {
        await call<unknown>(`/me/addresses/${id}`, { method: 'DELETE' })
        return sortAddresses(normalizeAddresses(await call<unknown>('/me/addresses', { method: 'GET' })))
      }
    }
  }

  return {
    async overview() {
      await pause()
      return demoOverview(demoAccountOf(user.value?.id))
    },

    async invoice(id) {
      await pause()
      const overview = demoOverview(demoAccountOf(user.value?.id))
      const found = overview.invoices.find(item => item.id === id)
      if (!found) throw new AccountApiError('Cette facture n’existe pas.', 404)
      return found
    },

    async updateProfile(input) {
      await pause()
      const account = demoAccountOf(user.value?.id)
      const errors = validateProfile(input)
      if (Object.values(errors).some(Boolean)) fieldErrors(errors)

      if (readAccounts().some(item => item.id !== account.id && samePhone(item.phone, input.phone))) {
        fieldErrors({ phone: 'Un compte existe déjà avec ce numéro.' })
      }

      const updated = { ...account, name: input.name.trim(), phone: input.phone.trim() }
      writeAccounts(readAccounts().map(item => (item.id === account.id ? updated : item)))
      if (user.value) user.value = { ...user.value, name: updated.name, phone: updated.phone }
      return toProfile(updated)
    },

    async changePassword(input) {
      await pause()
      const account = demoAccountOf(user.value?.id)
      const errors: Record<string, string | undefined> = { ...validatePasswordChange(input) }
      if (!errors.current_password && account.hash !== demoHash(account.salt, input.current_password)) {
        errors.current_password = 'Ce mot de passe n’est pas le bon.'
      }
      if (Object.values(errors).some(Boolean)) fieldErrors(errors)

      const salt = randomText(8)
      writeAccounts(readAccounts().map(item => (item.id === account.id ? { ...item, salt, hash: demoHash(salt, input.password) } : item)))
    },

    async addresses() {
      await pause()
      return demoAddressesOf(demoAccountOf(user.value?.id).id)
    },

    async saveAddress(input, id) {
      await pause()
      const account = demoAccountOf(user.value?.id)
      const errors = validateAddress(input)
      if (Object.values(errors).some(Boolean)) fieldErrors(errors)

      const all = readAddresses()
      const mine = all.filter(item => item.account_id === account.id)
      if (!id && mine.length >= ADDRESS_LIMITS.count) {
        throw new AccountApiError(`Vous pouvez garder ${ADDRESS_LIMITS.count} adresses au maximum. Supprimez-en une pour en ajouter une autre.`, 422)
      }
      if (id && !mine.some(item => item.id === id)) throw new AccountApiError('Cette adresse n’existe pas.', 404)

      const clean = cleanAddress(input)
      // La première adresse du carnet est toujours celle par défaut.
      const makeDefault = clean.is_default || (!id && mine.length === 0)
      const nextId = all.reduce((max, item) => Math.max(max, item.id), 0) + 1
      const saved: StoredAddress = { id: id ?? nextId, account_id: account.id, ...clean, is_default: makeDefault }

      const others = all
        .filter(item => item.id !== saved.id)
        .map(item => (item.account_id === account.id && makeDefault ? { ...item, is_default: false } : item))
      // Si on retire « par défaut » à la seule adresse par défaut, la première prend le relais.
      const next = [...others, saved]
      const stillDefault = next.some(item => item.account_id === account.id && item.is_default)
      if (!stillDefault) {
        const first = next.find(item => item.account_id === account.id)
        if (first) first.is_default = true
      }
      writeAddresses(next)
      return demoAddressesOf(account.id)
    },

    async removeAddress(id) {
      await pause()
      const account = demoAccountOf(user.value?.id)
      const all = readAddresses()
      if (!all.some(item => item.id === id && item.account_id === account.id)) throw new AccountApiError('Cette adresse n’existe pas.', 404)

      const next = all.filter(item => item.id !== id)
      if (!next.some(item => item.account_id === account.id && item.is_default)) {
        const first = next.find(item => item.account_id === account.id)
        if (first) first.is_default = true
      }
      writeAddresses(next)
      return demoAddressesOf(account.id)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Admin : « Compte en ligne » sur la fiche d'un client (gérant seulement)  */
/* -------------------------------------------------------------------------- */

export type AdminAccountsApi = {
  /** GET /admin/accounts : tous les comptes en ligne (gérant seulement), avec la fiche client reliée s'il y en a une. */
  list(): Promise<AdminAccountRow[]>
  /** GET /admin/clients/{id}/accounts : comptes reliés + comptes en attente qui utilisent le même numéro. */
  forClient(clientId: number): Promise<ClientAccounts>
  /** POST /admin/accounts/{id}/link { client_id } : le gérant a vérifié qui est le client. */
  link(accountId: number, clientId: number): Promise<void>
  /** DELETE /admin/accounts/{id}/link */
  unlink(accountId: number): Promise<void>
  /** PATCH /admin/accounts/{id} { active } */
  setActive(accountId: number, active: boolean): Promise<void>
  /** POST /admin/accounts/{id}/password-reset : envoie le lien par e-mail. En démonstration, renvoie le lien pour l'essayer. */
  sendReset(accountId: number): Promise<{ demoLink: string | null }>
}

export function useAdminAccountsApi(): AdminAccountsApi {
  const config = useRuntimeConfig()
  const { user: me } = useAuth()

  if (!config.public.adminMock) {
    const call = useSessionCaller()

    return {
      async list() {
        const rows = normalizeAdminAccountList(await call<unknown>('/admin/accounts', { method: 'GET', query: { per_page: 100 } }))
        if (!rows) throw new AccountApiError('Les comptes en ligne ne peuvent pas être chargés pour le moment.', 502)
        return rows
      },
      async forClient(clientId) {
        const accounts = normalizeClientAccounts(await call<unknown>(`/admin/clients/${clientId}/accounts`, { method: 'GET' }))
        if (!accounts) throw new AccountApiError('Les comptes de ce client ne peuvent pas être chargés pour le moment.', 502)
        return accounts
      },
      async link(accountId, clientId) {
        await call<unknown>(`/admin/accounts/${accountId}/link`, { method: 'POST', body: { client_id: clientId } })
      },
      async unlink(accountId) {
        await call<unknown>(`/admin/accounts/${accountId}/link`, { method: 'DELETE' })
      },
      async setActive(accountId, active) {
        await call<unknown>(`/admin/accounts/${accountId}`, { method: 'PATCH', body: { active } })
      },
      async sendReset(accountId) {
        await call<unknown>(`/admin/accounts/${accountId}/password-reset`, { method: 'POST' })
        return { demoLink: null }
      }
    }
  }

  function assertAdmin() {
    if (me.value?.role !== 'admin') throw new AccountApiError('Seul le gérant peut gérer les comptes en ligne.', 403)
  }

  function change(accountId: number, patch: (account: DemoAccount) => DemoAccount): DemoAccount {
    const items = readAccounts()
    const account = items.find(item => item.id === accountId)
    if (!account) throw new AccountApiError('Ce compte n’existe plus.', 404)
    const updated = patch(account)
    writeAccounts(items.map(item => (item.id === accountId ? updated : item)))
    return updated
  }

  const toAdmin = (account: DemoAccount): AdminAccount =>
    normalizeAdminAccount({ id: account.id, name: account.name, email: account.email, phone: account.phone, active: account.active, created_at: account.created_at })!

  return {
    async list() {
      await pause()
      assertAdmin()
      const clients = readStored<MockClient>(MOCK_CLIENTS_KEY)
      return readAccounts()
        .map((account): AdminAccountRow => {
          const client = account.client_id === null ? undefined : clients.find(item => item.id === account.client_id)
          return { ...toAdmin(account), client_id: client ? client.id : null, client_name: client ? client.name : '' }
        })
        .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? '') || b.id - a.id)
    },

    async forClient(clientId) {
      await pause()
      assertAdmin()
      const client = readStored<MockClient>(MOCK_CLIENTS_KEY).find(item => item.id === clientId)
      if (!client) throw new AccountApiError('Ce client n’existe pas ou a été supprimée.', 404)

      const accounts = readAccounts()
      return {
        linked: accounts.filter(item => item.client_id === clientId).map(toAdmin),
        pending: accounts.filter(item => item.client_id === null && samePhone(item.phone, client.phone)).map(toAdmin)
      }
    },

    async link(accountId, clientId) {
      await pause()
      assertAdmin()
      if (!readStored<MockClient>(MOCK_CLIENTS_KEY).some(item => item.id === clientId)) throw new AccountApiError('Ce client n’existe pas ou a été supprimée.', 404)
      change(accountId, account => ({ ...account, client_id: clientId }))
    },

    async unlink(accountId) {
      await pause()
      assertAdmin()
      change(accountId, account => ({ ...account, client_id: null }))
    },

    async setActive(accountId, active) {
      await pause()
      assertAdmin()
      change(accountId, account => ({ ...account, active }))
    },

    async sendReset(accountId) {
      await pause()
      assertAdmin()
      const account = readAccounts().find(item => item.id === accountId)
      if (!account) throw new AccountApiError('Ce compte n’existe plus.', 404)
      return { demoLink: createDemoReset(account.email) }
    }
  }
}
