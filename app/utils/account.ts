import type {
  AccountOverview,
  AccountProfile,
  AddressErrors,
  AddressInput,
  AdminAccount,
  AdminAccountRow,
  ClientAccounts,
  DeliveryAddress,
  LoginIdentifier,
  PasswordErrors,
  PasswordInput,
  ProfileErrors,
  ProfileInput,
  RegisterErrors,
  RegisterInput,
  ResetErrors,
  SignupAddress
} from '~/types/account'
import type { AdminInvoice, AdminReservation, AdminSubscription } from '~/types/admin'
import { normalizeInvoice } from '~/utils/invoices'
import { normalizeReferral } from '~/utils/referral'
import { normalizeReservation } from '~/utils/reservations'
import { normalizeSubscription } from '~/utils/subscriptions'
import { normalizeBadgeSettings } from '~/utils/clients'
import { normalizePhoneHref } from '~/utils/safeContactUrl'

export const ACCOUNT_LIMITS = { name: 100, email: 150, passwordMin: 8, passwordMax: 72 } as const

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const PHONE_EXAMPLE = 'Exemple : +228 90 00 00 00.'

/* ---------- Contrôle des formulaires (le serveur recontrôle toujours) ---------- */

export function validateName(value: string): string {
  const name = value.trim()
  if (!name) return 'Indiquez votre nom.'
  if (name.length < 2) return 'Ce nom est trop court.'
  if (name.length > ACCOUNT_LIMITS.name) return `Ce nom est trop long (${ACCOUNT_LIMITS.name} caractères au maximum).`
  return ''
}

export function validatePhoneValue(value: string): string {
  const phone = value.trim()
  if (!phone) return 'Indiquez votre numéro de téléphone.'
  if (!normalizePhoneHref(phone)) return `Ce numéro n’est pas valide. ${PHONE_EXAMPLE}`
  return ''
}

export function validateEmailValue(value: string): string {
  const email = value.trim()
  if (!email) return 'Indiquez votre adresse e-mail.'
  if (email.length > ACCOUNT_LIMITS.email || !EMAIL_PATTERN.test(email)) return 'Cette adresse e-mail n’est pas valide. Exemple : prenom@exemple.com.'
  return ''
}

/**
 * Champ unique de connexion « adresse e-mail ou numéro de téléphone » (client et équipe) :
 * un « @ » veut dire adresse e-mail, sinon c'est un numéro. Le serveur recontrôle toujours.
 */
export function readLoginIdentifier(raw: string): { identifier: LoginIdentifier | null; error: string } {
  const value = raw.trim()
  if (!value) return { identifier: null, error: 'Indiquez votre adresse e-mail ou votre numéro de téléphone.' }

  if (value.includes('@')) {
    const error = validateEmailValue(value)
    return error ? { identifier: null, error } : { identifier: { kind: 'email', value }, error: '' }
  }

  if (/[a-z]/i.test(value)) return { identifier: null, error: 'Écrivez une adresse e-mail (avec @) ou un numéro de téléphone.' }

  const error = validatePhoneValue(value)
  return error ? { identifier: null, error } : { identifier: { kind: 'phone', value }, error: '' }
}

export function validateNewPassword(value: string): string {
  if (!value) return 'Choisissez un mot de passe.'
  if (value.length < ACCOUNT_LIMITS.passwordMin) return `Votre mot de passe doit avoir au moins ${ACCOUNT_LIMITS.passwordMin} caractères.`
  if (value.length > ACCOUNT_LIMITS.passwordMax) return `Votre mot de passe est trop long (${ACCOUNT_LIMITS.passwordMax} caractères au maximum).`
  return ''
}

export function validateConfirmation(password: string, confirmation: string): string {
  if (!confirmation) return 'Écrivez de nouveau votre mot de passe.'
  if (password !== confirmation) return 'Les deux mots de passe ne sont pas identiques.'
  return ''
}

function compact<T extends Record<string, string>>(errors: T): Partial<T> {
  return Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as Partial<T>
}

export function validateRegister(values: RegisterInput): RegisterErrors {
  return compact({
    name: validateName(values.name),
    phone: validatePhoneValue(values.phone),
    email: validateEmailValue(values.email),
    password: validateNewPassword(values.password),
    password_confirmation: validateConfirmation(values.password, values.password_confirmation)
  })
}

export function validateProfile(values: ProfileInput): ProfileErrors {
  return compact({ name: validateName(values.name), phone: validatePhoneValue(values.phone) })
}

/* ---------- Adresses de livraison ---------- */

export const ADDRESS_LIMITS = { label: 40, recipient: 100, city: 80, district: 80, details: 200, count: 5 } as const

function required(value: string, message: string, max: number, tooLong: string): string {
  const clean = value.trim()
  if (!clean) return message
  if (clean.length > max) return tooLong
  return ''
}

/** Contrôle du formulaire d'adresse (le serveur recontrôle toujours). Le nom de l'adresse est facultatif. */
export function validateAddress(values: AddressInput): AddressErrors {
  return compact({
    label: values.label.trim().length > ADDRESS_LIMITS.label ? `Ce nom est trop long (${ADDRESS_LIMITS.label} caractères au maximum).` : '',
    recipient: validateName(values.recipient).replace('Indiquez votre nom.', 'Indiquez le nom de la personne qui recevra la commande.'),
    phone: validatePhoneValue(values.phone).replace('Indiquez votre numéro de téléphone.', 'Indiquez un numéro pour joindre le livreur.'),
    city: required(values.city, 'Indiquez la ville.', ADDRESS_LIMITS.city, 'Ce nom de ville est trop long.'),
    district: required(values.district, 'Indiquez le quartier.', ADDRESS_LIMITS.district, 'Ce nom de quartier est trop long.'),
    details: required(values.details, 'Donnez un repère pour le livreur (rue, bâtiment, pharmacie ou carrefour proche…).', ADDRESS_LIMITS.details, `Ce texte est trop long (${ADDRESS_LIMITS.details} caractères au maximum).`)
  })
}

let signupAddressUid = 0

/** Nouveau bloc d'adresse à l'inscription : le nom et le numéro de la personne sont proposés. */
export function newSignupAddress(recipient: string, phone: string, isDefault: boolean): SignupAddress {
  signupAddressUid += 1
  return { uid: signupAddressUid, label: '', recipient: recipient.trim(), phone: phone.trim(), city: '', district: '', details: '', is_default: isDefault }
}

/** Un bloc sans ville, quartier, repère ni nom d'adresse est ignoré à l'envoi (le nom et le numéro sont seulement proposés). */
export function isBlankSignupAddress(address: SignupAddress): boolean {
  return !address.label.trim() && !address.city.trim() && !address.district.trim() && !address.details.trim()
}

/** Les adresses à enregistrer, l'adresse par défaut en premier (le serveur donne « par défaut » à la première), sans le suivi d'écran. */
export function signupAddressesToSave(addresses: SignupAddress[]): AddressInput[] {
  const filled = addresses.filter(address => !isBlankSignupAddress(address))
  const chosen = filled.find(address => address.is_default) ?? filled[0]
  return [...(chosen ? [chosen] : []), ...filled.filter(address => address !== chosen)].map(({ uid: _uid, ...rest }, index) => ({ ...rest, is_default: index === 0 }))
}

export function normalizeAddress(payload: unknown): DeliveryAddress | null {
  const item = payload && typeof payload === 'object' && !Array.isArray(payload) ? (payload as Record<string, unknown>) : null
  if (!item) return null
  const id = Number(item.id)
  const city = text(item.city)
  const district = text(item.district)
  if (!Number.isInteger(id) || id < 1 || !city || !district) return null
  return {
    id,
    label: text(item.label),
    recipient: text(item.recipient),
    phone: text(item.phone),
    city,
    district,
    details: text(item.details),
    is_default: item.is_default === true || item.is_default === 1 || item.is_default === '1'
  }
}

/** Accepte une liste directe ou { data: [...] }. La première adresse par défaut est la seule gardée. */
export function normalizeAddresses(payload: unknown): DeliveryAddress[] {
  const raw = Array.isArray(payload) ? payload : payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown }).data) ? (payload as { data: unknown[] }).data : []
  const items = raw.map(normalizeAddress).filter((item): item is DeliveryAddress => item !== null)
  let seen = false
  return items.map((item) => {
    if (!item.is_default) return item
    if (seen) return { ...item, is_default: false }
    seen = true
    return item
  })
}

export const addressTitle = (address: DeliveryAddress) => address.label.trim() || 'Adresse'

/** « Quartier, Ville — repère ». */
export const addressLine = (address: DeliveryAddress) => `${address.district}, ${address.city}${address.details ? ` — ${address.details}` : ''}`

/** Adresse par défaut en premier, puis les autres dans l'ordre reçu. */
export const sortAddresses = (items: DeliveryAddress[]) => [...items].sort((a, b) => Number(b.is_default) - Number(a.is_default))

export function validatePasswordChange(values: PasswordInput): PasswordErrors {
  return compact({
    current_password: values.current_password ? '' : 'Écrivez votre mot de passe actuel.',
    password: validateNewPassword(values.password),
    password_confirmation: validateConfirmation(values.password, values.password_confirmation)
  })
}

export function validateReset(values: { password: string; password_confirmation: string }): ResetErrors {
  return compact({
    password: validateNewPassword(values.password),
    password_confirmation: validateConfirmation(values.password, values.password_confirmation)
  })
}

/** Erreurs de champ envoyées par le serveur → messages sous les champs (les clés inconnues sont ignorées). */
export function mapAccountApiErrors<K extends string>(fieldErrors: Record<string, string[]>, keys: readonly K[]): Partial<Record<K, string>> {
  const errors: Partial<Record<K, string>> = {}
  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    const key = (rawKey.split('.')[0] ?? rawKey) as K
    if (message && keys.includes(key)) errors[key] ??= message
  }
  return errors
}

/** « Awa Koffi » → « Awa ». */
export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? ''
}

/* ---------- Lecture tolérante de l'API ---------- */

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : ''
}

function record(payload: unknown): Record<string, unknown> | null {
  const raw = payload && typeof payload === 'object' && 'data' in payload && (payload as { data: unknown }).data && typeof (payload as { data: unknown }).data === 'object' && !Array.isArray((payload as { data: unknown }).data)
    ? (payload as { data: unknown }).data
    : payload
  return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null
}

export function normalizeProfile(payload: unknown): AccountProfile | null {
  const item = record(payload)
  if (!item) return null

  const id = Number(item.id)
  const name = text(item.name)
  const email = text(item.email)
  if (!Number.isInteger(id) || id < 1 || !name || !email) return null

  const clientId = Number(item.client_id)
  return {
    id,
    name,
    email,
    phone: text(item.phone),
    client_id: Number.isInteger(clientId) && clientId > 0 ? clientId : null,
    created_at: text(item.created_at) || null
  }
}

function list<T>(value: unknown, normalize: (item: unknown) => T | null): T[] {
  return Array.isArray(value) ? value.map(normalize).filter((item): item is T => item !== null) : []
}

export function normalizeOverview(payload: unknown): AccountOverview | null {
  const item = record(payload)
  if (!item) return null

  const profile = normalizeProfile(item.profile ?? item.user)
  if (!profile) return null

  const visits = Number(item.visits_count)

  return {
    profile,
    visits_count: Number.isFinite(visits) && visits > 0 ? Math.floor(visits) : 0,
    badge_settings: normalizeBadgeSettings(item.badge_settings),
    reservations: list<AdminReservation>(item.reservations, normalizeReservation),
    subscriptions: list<AdminSubscription>(item.subscriptions, normalizeSubscription),
    invoices: list<AdminInvoice>(item.invoices, normalizeInvoice),
    referral: item.referral ? normalizeReferral(item.referral) : null
  }
}

export function normalizeAdminAccount(payload: unknown): AdminAccount | null {
  const item = record(payload)
  if (!item) return null

  const id = Number(item.id)
  const email = text(item.email)
  if (!Number.isInteger(id) || id < 1 || !email) return null

  return {
    id,
    name: text(item.name) || email,
    email,
    phone: text(item.phone),
    active: item.active !== false,
    created_at: text(item.created_at) || null
  }
}

/** Un compte de la liste « Comptes en ligne ». `client_id` / `client_name` : la fiche reliée, absente = pas encore reliée. */
export function normalizeAdminAccountRow(payload: unknown): AdminAccountRow | null {
  const base = normalizeAdminAccount(payload)
  const item = record(payload)
  if (!base || !item) return null

  const clientId = Number(item.client_id)
  const linked = Number.isInteger(clientId) && clientId > 0

  return { ...base, client_id: linked ? clientId : null, client_name: linked ? text(item.client_name) : '' }
}

/** Liste de comptes (avec ou sans enveloppe `data`). Null si ce n'est pas une liste ou si aucun compte n'est lisible. */
export function normalizeAdminAccountList(payload: unknown): AdminAccountRow[] | null {
  const raw = record(payload) && 'data' in (payload as Record<string, unknown>) ? (payload as Record<string, unknown>).data : payload
  if (!Array.isArray(raw)) return null

  const rows = raw.map(entry => normalizeAdminAccountRow(entry)).filter((row): row is AdminAccountRow => row !== null)
  if (raw.length > 0 && rows.length === 0) return null
  return rows
}

export function normalizeClientAccounts(payload: unknown): ClientAccounts | null {
  const item = record(payload)
  if (!item) return null
  return {
    linked: list(item.linked, normalizeAdminAccount),
    pending: list(item.pending, normalizeAdminAccount)
  }
}
