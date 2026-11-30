import { SERVICE_CATEGORIES } from '~/data/serviceCategories'
import type { Service } from '~/types/service'

const FALLBACK_IMAGE = '/images/masculin/salon-cuir-1320.webp'
const FALLBACK_IMAGE_ALT = 'Espace d’accueil du Masculin'

type Record_ = Record<string, unknown>

function isRecord(value: unknown): value is Record_ {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

type ConvertOptions = {
  /** Autorise les photos « data: » (mode démonstration : photos choisies dans l'admin, gardées dans le navigateur). */
  allowDataImages?: boolean
  /** Catégorie du groupe, si l'API range les soins par catégorie sans la répéter dans chaque soin. */
  groupCategory?: string
}

/**
 * Convertit un soin tel que décrit par le contrat d'API (champs en snake_case) vers le soin affiché par le site.
 * Renvoie null si le soin est inutilisable (identifiant, nom, slug ou catégorie manquants) : il est alors ignoré.
 */
export function serviceFromRecord(record: unknown, options: ConvertOptions = {}): Service | null {
  if (!isRecord(record)) return null

  const id = Number(record.id)
  const slug = text(record.slug)
  const name = text(record.name)
  const category = SERVICE_CATEGORIES.find(item => item.id === (text(record.category) || options.groupCategory))

  if (!Number.isInteger(id) || id < 1 || !slug || !name || !category) return null

  const minutes = Number(record.duration_minutes)
  const price = Number(record.price)
  const rawImage = text(record.image)
  const isDataImage = options.allowDataImages === true && /^data:image\/(png|jpe?g|webp);base64,/i.test(rawImage)
  const image = rawImage ? (isDataImage ? rawImage : normalizeImageUrl(rawImage, FALLBACK_IMAGE)) : FALLBACK_IMAGE
  const position = text(record.image_position)

  return {
    id,
    slug,
    name,
    description: text(record.description),
    // 0 = « Tarif sur demande » : le site n'affiche aucun prix pour l'instant.
    price: Number.isFinite(price) && price > 0 ? price : 0,
    durationMinutes: Number.isFinite(minutes) && minutes > 0 ? minutes : 60,
    isActive: record.is_active !== false,
    category: category.id,
    categoryName: category.label,
    categorySubtitle: category.subtitle,
    featured: record.featured === true,
    image,
    imageAlt: rawImage ? (text(record.image_alt) || name) : FALLBACK_IMAGE_ALT,
    imagePosition: /^\d{1,3}% \d{1,3}%$/.test(position) ? position : undefined
  }
}

/**
 * Lit la réponse de GET /public/services. Le contrat dit « groupés par catégorie » sans fixer la forme exacte :
 * on accepte une liste de soins, une liste de groupes { category, services: [...] }, ou l'un ou l'autre dans { data: [...] }.
 */
export function parsePublicServices(payload: unknown, options: ConvertOptions = {}): Service[] {
  const result: { service: Service; position: number }[] = []

  function visit(node: unknown, groupCategory?: string) {
    if (Array.isArray(node)) {
      node.forEach(item => visit(item, groupCategory))
      return
    }

    if (!isRecord(node)) return

    if (Array.isArray(node.services)) {
      const group = text(node.category) || text(node.slug) || groupCategory
      node.services.forEach(item => visit(item, group))
      return
    }

    if (Array.isArray(node.data) && node.id === undefined) {
      visit(node.data, groupCategory)
      return
    }

    const service = serviceFromRecord(node, { ...options, groupCategory })
    const position = Number(node.position)

    if (service) result.push({ service, position: Number.isFinite(position) ? position : Number.POSITIVE_INFINITY })
  }

  visit(payload)

  // Ordre d'affichage choisi dans l'admin (champ position) ; sans position, l'ordre de la réponse est gardé (tri stable).
  return result
    .sort((a, b) => (a.position === b.position ? 0 : a.position < b.position ? -1 : 1))
    .map(entry => entry.service)
    // Un même soin ne doit pas apparaître deux fois.
    .filter((service, index, all) => all.findIndex(other => other.slug === service.slug) === index)
}
