import { galleryFilters, galleryPhotos } from '~/data/gallery'
import type { GalleryPhoto, GalleryStyle } from '~/data/gallery'
import type { AdminGalleryPhoto } from '~/types/admin'
import { normalizeImageUrl } from '~/utils/safeImageUrl'

/** Valeur rendue par normalizeImageUrl pour une adresse refusée (jamais une adresse valide, qui commence par « / » ou « https »). */
const REJECTED_URL = 'rejected'

/** Photo intégrée (mode démonstration : la photo ajoutée reste dans le navigateur). Jamais de SVG, seulement JPG, PNG ou WebP. */
const EMBEDDED_IMAGE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/

/** Adresse d'image sûre (chemin local, https ou photo intégrée de la démo), ou chaîne vide si elle est refusée. */
export function safeImageSource(value: unknown): string {
  if (typeof value === 'string' && EMBEDDED_IMAGE.test(value.trim())) return value.trim()

  const safe = normalizeImageUrl(value, REJECTED_URL)
  return safe === REJECTED_URL ? '' : safe
}

export const MAX_ALT_LENGTH = 160

/** Les styles possibles d'une photo (contrat : nude, french, rouge, nail-art, couleurs, pieds). */
export const GALLERY_STYLES: { id: GalleryStyle; label: string }[] = galleryFilters
  .filter((filter): filter is { id: GalleryStyle; label: string } => filter.id !== 'all')

const STYLE_IDS = new Set<string>(GALLERY_STYLES.map(style => style.id))

export function styleLabel(id: string): string {
  return GALLERY_STYLES.find(style => style.id === id)?.label ?? id
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function readStyles(value: unknown): GalleryStyle[] {
  if (!Array.isArray(value)) return []
  const seen = new Set<string>()
  const styles: GalleryStyle[] = []

  for (const entry of value) {
    if (typeof entry !== 'string' || !STYLE_IDS.has(entry) || seen.has(entry)) continue
    seen.add(entry)
    styles.push(entry as GalleryStyle)
  }
  return styles
}

function positive(value: unknown, fallback: number): number {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? Math.round(number) : fallback
}

/**
 * Liste de déclinaisons « 480w, 960w » prête pour l'attribut srcset :
 * chaque adresse passe par le contrôle d'image sûre, une déclinaison douteuse est écartée.
 */
export function sanitizeSrcset(value: unknown): string {
  if (typeof value !== 'string') return ''

  const candidates: string[] = []
  for (const part of value.split(',')) {
    const [url, descriptor] = part.trim().split(/\s+/)
    if (!url || !descriptor || !/^\d{2,5}w$/.test(descriptor)) continue

    const safe = safeImageSource(url)
    if (safe) candidates.push(`${safe} ${descriptor}`)
  }
  return candidates.join(', ')
}

/** Réponse de POST /admin/media : `variants` (liste de { width, url }) devient un srcset. */
export function srcsetFromVariants(variants: unknown): string {
  if (!Array.isArray(variants)) return ''

  const parts = variants
    .filter(isRecord)
    .map(item => (typeof item.url === 'string' && Number(item.width) > 0 ? `${item.url} ${Math.round(Number(item.width))}w` : ''))
    .filter(Boolean)

  return sanitizeSrcset(parts.join(', '))
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload)) {
    for (const key of ['data', 'photo', 'gallery']) {
      if (key in payload) return payload[key]
    }
  }
  return payload
}

/** Lecture tolérante d'une photo (admin). Renvoie null si elle est inutilisable (pas d'identifiant ou pas d'image). */
export function normalizeGalleryPhoto(payload: unknown, fallbackPosition = 0): AdminGalleryPhoto | null {
  const record = unwrap(payload)
  if (!isRecord(record)) return null

  const id = Number(record.id)
  const src = safeImageSource(record.src ?? record.url)
  if (!Number.isInteger(id) || id <= 0 || !src) return null

  return {
    id,
    src,
    srcset: sanitizeSrcset(record.srcset) || srcsetFromVariants(record.variants),
    width: positive(record.width, 480),
    height: positive(record.height, 600),
    alt: typeof record.alt === 'string' ? record.alt.trim() : '',
    styles: readStyles(record.styles),
    position: positive(record.position, fallbackPosition),
    is_visible: record.is_visible === undefined ? true : !(record.is_visible === false || record.is_visible === 0 || record.is_visible === '0')
  }
}

/** Liste de photos (admin) dans l'ordre d'affichage. Renvoie null si la réponse n'est pas une liste. */
export function normalizeGalleryList(payload: unknown): AdminGalleryPhoto[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  const photos = list
    .map((entry, index) => normalizeGalleryPhoto(entry, index + 1))
    .filter((photo): photo is AdminGalleryPhoto => photo !== null)

  // Une liste non vide dont aucune photo n'est lisible est une réponse illisible, pas une galerie vide.
  if (list.length > 0 && photos.length === 0) return null

  return photos
    .map((photo, index) => ({ photo, index }))
    .sort((a, b) => a.photo.position - b.photo.position || a.index - b.index)
    .map(item => item.photo)
}

/** Lecture pour le site public : seules les photos visibles, dans l'ordre. Null = réponse illisible (le site garde ses photos d'origine). */
export function normalizePublicGallery(payload: unknown): GalleryPhoto[] | null {
  const photos = normalizeGalleryList(payload)
  if (!photos) return null

  return photos
    .filter(photo => photo.is_visible)
    .map(photo => ({
      id: String(photo.id),
      src: photo.src,
      srcset: photo.srcset,
      width: photo.width,
      height: photo.height,
      alt: photo.alt,
      styles: photo.styles
    }))
}

/** Les photos d'origine du site (celles du code), sous la forme de l'admin : point de départ de la démonstration. */
export function seedGalleryPhotos(): AdminGalleryPhoto[] {
  return galleryPhotos.map((photo, index) => ({
    id: index + 1,
    src: photo.src,
    srcset: photo.srcset,
    width: photo.width,
    height: photo.height,
    alt: photo.alt,
    styles: [...photo.styles],
    position: index + 1,
    is_visible: true
  }))
}

export type GalleryFormErrors = Partial<Record<'file' | 'alt' | 'styles', string>>

/** Contrôles avant envoi (la photo n'est exigée qu'à l'ajout). */
export function validateGalleryForm(form: { alt: string; styles: string[] }, options: { requireFile: boolean; hasFile: boolean }): GalleryFormErrors {
  const errors: GalleryFormErrors = {}
  const alt = form.alt.trim()

  if (options.requireFile && !options.hasFile) errors.file = 'Choisissez une photo.'

  if (!alt) errors.alt = 'Décrivez la photo en quelques mots. Cette description sert aux personnes qui ne voient pas l’image.'
  else if (alt.length < 3) errors.alt = 'Cette description est trop courte.'
  else if (alt.length > MAX_ALT_LENGTH) errors.alt = `La description ne peut pas dépasser ${MAX_ALT_LENGTH} caractères.`

  if (form.styles.some(style => !STYLE_IDS.has(style))) errors.styles = 'Un des styles choisis n’existe pas.'

  return errors
}

/** Range les erreurs 422 de l'API (image, file, media_id, alt, styles) sous les champs du formulaire. */
export function mapGalleryApiErrors(fieldErrors: Record<string, string[]>): GalleryFormErrors {
  const errors: GalleryFormErrors = {}

  for (const [key, messages] of Object.entries(fieldErrors)) {
    const message = messages?.[0]
    if (!message) continue

    if (/^(image|file|media|media_id)$/.test(key)) errors.file = message
    else if (key === 'alt') errors.alt = message
    else if (key === 'styles' || key.startsWith('styles.')) errors.styles = message
  }

  return errors
}
