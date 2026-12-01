import { siteContent } from '~/data/site'
import type { SiteSettings, SiteSettingsErrors } from '~/types/siteSettings'
import { normalizePhoneHref, normalizeWhatsAppUrl } from '~/utils/safeContactUrl'
import { normalizeSocialUrl } from '~/utils/safeSocialUrl'
import type { SocialPlatform } from '~/utils/safeSocialUrl'

/* Limites du formulaire : des garde-fous de mise en page (le contrat n'en fixe pas), à ajuster avec le back. */
export const MAX_ADDRESS_LENGTH = 200
export const MAX_SHORT_ADDRESS_LENGTH = 80
export const MAX_PHONE_LENGTH = 30

export const SOCIAL_PLATFORMS: { id: SocialPlatform; label: string; example: string }[] = [
  { id: 'instagram', label: 'Instagram', example: 'https://www.instagram.com/votre_compte/' },
  { id: 'facebook', label: 'Facebook', example: 'https://www.facebook.com/votre.page' },
  { id: 'tiktok', label: 'TikTok', example: 'https://www.tiktok.com/@votre_compte' }
]

type PublicConfigPart = {
  contactPhone?: unknown
  whatsappPhone?: unknown
  instagramUrl?: unknown
  facebookUrl?: unknown
  tiktokUrl?: unknown
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

/** Les valeurs d'origine du site (celles du code et de la configuration) : ce qu'il affiche tant que rien n'est réglé dans l'admin. */
export function defaultSiteSettings(config: PublicConfigPart): SiteSettings {
  return {
    address: siteContent.address,
    short_address: siteContent.shortAddress,
    phone: text(config.contactPhone),
    whatsapp_phone: text(config.whatsappPhone),
    social: {
      facebook: text(config.facebookUrl),
      instagram: text(config.instagramUrl),
      tiktok: text(config.tiktokUrl)
    }
  }
}

function unwrap(payload: unknown): Record<string, unknown> | null {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null

  const record = payload as Record<string, unknown>
  for (const key of ['data', 'site', 'settings']) {
    const inner = record[key]
    if (inner && typeof inner === 'object' && !Array.isArray(inner)) return inner as Record<string, unknown>
  }
  return record
}

const KNOWN_KEYS = ['address', 'short_address', 'phone', 'whatsapp_phone', 'social']

/**
 * Lecture pour l'admin : ce que l'API renvoie, sans rien inventer. Renvoie null si la réponse n'a aucun champ connu
 * (l'admin affiche alors une erreur plutôt qu'un formulaire vide que le gérant pourrait enregistrer par erreur).
 */
export function normalizeSiteSettings(payload: unknown): SiteSettings | null {
  const record = unwrap(payload)
  if (!record || !KNOWN_KEYS.some(key => key in record)) return null

  const social = (record.social && typeof record.social === 'object' ? record.social : {}) as Record<string, unknown>

  return {
    address: text(record.address),
    short_address: text(record.short_address),
    phone: text(record.phone),
    whatsapp_phone: text(record.whatsapp_phone),
    social: {
      facebook: text(social.facebook),
      instagram: text(social.instagram),
      tiktok: text(social.tiktok)
    }
  }
}

function usablePhone(value: unknown, check: (value: unknown) => string): string | null {
  const candidate = text(value)
  return candidate && check(candidate) ? candidate : null
}

/**
 * Lecture pour le site public : le champ de l'API s'il est exploitable, sinon la valeur d'origine du site.
 * Un texte vide ou illisible ne vide jamais l'adresse, et un numéro inutilisable ne remplace pas le numéro d'origine. Seuls les réseaux sociaux peuvent être vides
 * (adresse vide = pas d'icône, c'est voulu).
 */
export function mergePublicSiteSettings(payload: unknown, fallback: SiteSettings): SiteSettings {
  const record = unwrap(payload)
  if (!record) return fallback

  const social = record.social && typeof record.social === 'object' ? (record.social as Record<string, unknown>) : null

  return {
    address: text(record.address) || fallback.address,
    short_address: text(record.short_address) || fallback.short_address,
    // Un numéro que le site ne saurait pas utiliser (illisible, douteux) ne remplace pas le numéro d'origine : mieux vaut un lien qui marche que pas de lien.
    phone: usablePhone(record.phone, normalizePhoneHref) ?? fallback.phone,
    whatsapp_phone: usablePhone(record.whatsapp_phone, normalizeWhatsAppUrl) ?? fallback.whatsapp_phone,
    social: {
      facebook: social && typeof social.facebook === 'string' ? social.facebook.trim() : fallback.social.facebook,
      instagram: social && typeof social.instagram === 'string' ? social.instagram.trim() : fallback.social.instagram,
      tiktok: social && typeof social.tiktok === 'string' ? social.tiktok.trim() : fallback.social.tiktok
    }
  }
}

/** Ce qui est envoyé à l'API : textes nettoyés, adresses de réseaux sous leur forme normalisée. */
export function prepareSiteSettings(form: SiteSettings): SiteSettings {
  const social = (platform: SocialPlatform) => {
    const value = form.social[platform].trim()
    return normalizeSocialUrl(value, platform) || value
  }

  return {
    address: form.address.trim(),
    short_address: form.short_address.trim(),
    phone: form.phone.trim(),
    whatsapp_phone: form.whatsapp_phone.trim(),
    social: { facebook: social('facebook'), instagram: social('instagram'), tiktok: social('tiktok') }
  }
}

export function siteSettingsEqual(a: SiteSettings, b: SiteSettings): boolean {
  return JSON.stringify(prepareSiteSettings(a)) === JSON.stringify(prepareSiteSettings(b))
}

/** Contrôles avant envoi. Renvoie un objet vide si tout est correct. */
export function validateSiteSettings(form: SiteSettings): SiteSettingsErrors {
  const errors: SiteSettingsErrors = {}
  const data = prepareSiteSettings(form)

  if (!data.address) errors.address = 'Indiquez l’adresse complète.'
  else if (data.address.length > MAX_ADDRESS_LENGTH) errors.address = `L’adresse ne peut pas dépasser ${MAX_ADDRESS_LENGTH} caractères.`

  if (!data.short_address) errors.short_address = 'Indiquez l’adresse courte.'
  else if (data.short_address.length > MAX_SHORT_ADDRESS_LENGTH) errors.short_address = `L’adresse courte ne peut pas dépasser ${MAX_SHORT_ADDRESS_LENGTH} caractères.`

  if (!data.phone) errors.phone = 'Indiquez le numéro de téléphone.'
  else if (data.phone.length > MAX_PHONE_LENGTH || !normalizePhoneHref(data.phone)) errors.phone = 'Ce numéro n’est pas valide. Exemple : +228 91 49 46 50.'

  if (!data.whatsapp_phone) errors.whatsapp_phone = 'Indiquez le numéro WhatsApp.'
  else if (data.whatsapp_phone.length > MAX_PHONE_LENGTH || !normalizeWhatsAppUrl(data.whatsapp_phone)) errors.whatsapp_phone = 'Ce numéro n’est pas valide. Exemple : +228 91 49 46 50.'

  for (const platform of SOCIAL_PLATFORMS) {
    const value = form.social[platform.id].trim()
    if (value && !normalizeSocialUrl(value, platform.id)) {
      errors[platform.id] = `Cette adresse n’est pas valide. Elle doit ressembler à ${platform.example}`
    }
  }

  return errors
}

/** Range les erreurs 422 de l'API (`social.instagram`, `whatsapp_phone`…) sous les champs du formulaire. */
export function mapSiteApiErrors(fieldErrors: Record<string, string[]>): SiteSettingsErrors {
  const errors: SiteSettingsErrors = {}

  for (const [key, messages] of Object.entries(fieldErrors)) {
    const message = messages?.[0]
    if (!message) continue

    const social = /^social[._](facebook|instagram|tiktok)$/.exec(key)
    errors[social ? (social[1] as string) : key.replace(/\[(\d+)\]/g, '.$1')] = message
  }

  return errors
}

/** Clé du premier champ en erreur, dans l'ordre de la page (pour y placer le clavier). */
export function firstSiteErrorKey(errors: SiteSettingsErrors): string | null {
  const order = ['address', 'short_address', 'phone', 'whatsapp_phone', 'instagram', 'facebook', 'tiktok']
  return order.find(key => errors[key]) ?? Object.keys(errors)[0] ?? null
}
