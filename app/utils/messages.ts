import type { AdminMessage, MessageFormErrors, MessageInput, MessageKind, MessageStatus } from '~/types/admin'
import { normalizePhoneHref, normalizeWhatsAppUrl } from '~/utils/safeContactUrl'

export const MESSAGE_LIMITS = { name: 80, email: 120, phone: 30, subject: 120, message: 2000, messageMin: 5 } as const

export const MESSAGE_STATUSES: { id: MessageStatus; label: string }[] = [
  { id: 'new', label: 'Nouveau' },
  { id: 'read', label: 'Lu' },
  { id: 'answered', label: 'Répondu' }
]

/** « Répondu » pour un message ; « Traité » pour une inscription à la lettre (il n'y a personne à qui répondre). */
export function messageStatusLabel(status: MessageStatus, kind: MessageKind = 'contact'): string {
  if (status === 'answered' && kind === 'newsletter') return 'Traité'
  return MESSAGE_STATUSES.find(item => item.id === status)?.label ?? 'Nouveau'
}

export function messageKindLabel(kind: MessageKind): string {
  return kind === 'newsletter' ? 'Lettre d’information' : 'Message'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload)) {
    for (const key of ['data', 'message_item', 'contact_message']) {
      if (key in payload) return payload[key]
    }
  }
  return payload
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function readStatus(value: unknown): MessageStatus {
  return value === 'read' || value === 'answered' ? value : 'new'
}

/**
 * Lit un message reçu du serveur. Null s'il est inutilisable (pas d'identifiant, d'adresse e-mail ou de texte).
 * Le texte d'un message d'inscription à la lettre peut être vide : le serveur n'en fabrique pas.
 */
export function normalizeMessage(payload: unknown): AdminMessage | null {
  const record = unwrap(payload)
  if (!isRecord(record)) return null

  const id = Number(record.id)
  const email = text(record.email)
  const kind: MessageKind = record.kind === 'newsletter' ? 'newsletter' : 'contact'
  const message = text(record.message ?? record.body)
  if (!Number.isInteger(id) || id <= 0 || !email || (kind === 'contact' && !message)) return null

  const accountId = Number(record.account_id ?? record.user_id)

  return {
    id,
    kind,
    name: text(record.name),
    email,
    phone: text(record.phone),
    subject: text(record.subject),
    message,
    status: readStatus(record.status),
    account_id: Number.isInteger(accountId) && accountId > 0 ? accountId : null,
    created_at: text(record.created_at)
  }
}

/** Liste de messages reçue du serveur. Null si ce n'est pas une liste ou si aucun message n'est lisible. */
export function normalizeMessageList(payload: unknown): AdminMessage[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  const messages = list.map(entry => normalizeMessage(entry)).filter((item): item is AdminMessage => item !== null)
  if (list.length > 0 && messages.length === 0) return null
  return messages
}

/** Les plus récents d'abord. */
export function sortMessages(items: AdminMessage[]): AdminMessage[] {
  return [...items].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id)
}

export function unreadMessageCount(items: AdminMessage[]): number {
  return items.filter(item => item.status === 'new').length
}

/** « 29 nov. à 14:35 », ou « aujourd'hui à 14:35 ». Vide si la date est illisible. */
export function formatMessageDate(value: string, now = new Date()): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(date)
  const sameDay = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate()
  if (sameDay) return `aujourd’hui à ${time}`

  const day = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}) }).format(date)
  return `${day} à ${time}`
}

/** Début du texte, pour la liste (une ligne). */
export function messageSnippet(item: AdminMessage, max = 90): string {
  const flat = (item.kind === 'newsletter' ? 'Demande d’inscription à la lettre d’information.' : item.message).replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat
}

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/** Vérifie ce que la visiteuse a écrit avant l'envoi (le serveur refait ces contrôles). */
export function validateMessageForm(values: MessageInput): MessageFormErrors {
  const errors: MessageFormErrors = {}
  const name = values.name.trim()
  const email = values.email.trim()
  const phone = values.phone.trim()
  const message = values.message.trim()

  if (values.kind === 'contact' && !name) errors.name = 'Écrivez votre nom.'
  else if (name.length > MESSAGE_LIMITS.name) errors.name = `Au plus ${MESSAGE_LIMITS.name} caractères.`

  if (!email) errors.email = 'Écrivez votre adresse e-mail.'
  else if (!EMAIL_SHAPE.test(email) || email.length > MESSAGE_LIMITS.email) errors.email = 'Cette adresse e-mail n’est pas valide.'

  if (phone && !normalizePhoneHref(phone)) errors.phone = 'Ce numéro n’est pas valide. Exemple : +228 90 00 00 00.'

  if (values.kind === 'contact') {
    if (message.length < MESSAGE_LIMITS.messageMin) errors.message = 'Écrivez votre message.'
    else if (message.length > MESSAGE_LIMITS.message) errors.message = `Au plus ${MESSAGE_LIMITS.message} caractères.`
  }

  return errors
}

/** Erreurs de champ renvoyées par le serveur (422) : on garde seulement celles que le formulaire sait afficher. */
export function mapMessageApiErrors(fieldErrors: Record<string, string[]>): MessageFormErrors {
  const errors: MessageFormErrors = {}
  for (const key of ['name', 'email', 'phone', 'message'] as const) {
    const first = fieldErrors[key]?.[0]
    if (first) errors[key] = first
  }
  return errors
}

/** « mailto: » sûr pour une adresse écrite par un visiteur : le texte est encodé, pour qu'un « ?cc=… » glissé dans l'adresse ne devienne pas un en-tête. */
export function mailtoHref(email: string): string {
  return `mailto:${encodeURIComponent(email.trim()).replace('%40', '@')}`
}

/** Lien « Répondre par e-mail » (côté admin) : l'application de messagerie s'ouvre avec la réponse déjà adressée. */
export function replyMailto(item: AdminMessage, siteName: string): string {
  const subject = item.subject ? `Re : ${item.subject}` : `Votre message à ${siteName}`
  const body = item.name ? `Bonjour ${item.name},\n\n` : 'Bonjour,\n\n'
  return `${mailtoHref(item.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/** Lien WhatsApp vers la personne, si elle a laissé un numéro valide (sinon vide). */
export function replyWhatsApp(item: AdminMessage): string {
  return item.phone ? normalizeWhatsAppUrl(item.phone) : ''
}
