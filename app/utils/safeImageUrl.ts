const DEFAULT_IMAGE_URL = '/images/masculin/salon-cuir-1320.webp'

const SCHEME_PATTERN = /^[A-Za-z][A-Za-z\d+.-]*:/
// Photo envoyée depuis l'admin de démonstration (gardée dans le navigateur) : seulement une vraie image JPG, PNG ou WebP, jamais un SVG ni un autre type.
const RASTER_DATA_URL_PATTERN = /^data:image\/(?:png|jpe?g|webp);base64,[A-Za-z\d+/]+={0,2}$/
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/
const LOCAL_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1'
])

export function normalizeImageUrl(
  value: unknown,
  fallback = DEFAULT_IMAGE_URL
): string {
  const safeFallback =
    typeof fallback === 'string' && fallback.trim()
      ? fallback.trim()
      : DEFAULT_IMAGE_URL

  if (typeof value !== 'string') {
    return safeFallback
  }

  const candidate = value.trim()

  if (
    !candidate ||
    CONTROL_CHARACTER_PATTERN.test(candidate) ||
    candidate.includes('\\') ||
    candidate.startsWith('//')
  ) {
    return safeFallback
  }

  if (RASTER_DATA_URL_PATTERN.test(candidate)) {
    return candidate
  }

  if (!SCHEME_PATTERN.test(candidate)) {
    try {
      const normalized = new URL(
        candidate,
        'https://sabesthetic.invalid/'
      )

      return `${normalized.pathname}${normalized.search}${normalized.hash}`
    } catch {
      return safeFallback
    }
  }

  try {
    const normalized = new URL(candidate)

    if (normalized.username || normalized.password) {
      return safeFallback
    }

    if (normalized.protocol === 'https:') {
      return normalized.toString()
    }

    if (
      normalized.protocol === 'http:' &&
      LOCAL_HOSTS.has(normalized.hostname.toLowerCase())
    ) {
      return normalized.toString()
    }
  } catch {
    return safeFallback
  }

  return safeFallback
}

// Illustration par défaut d’un produit sans photo (une seule image neutre : aucun produit du Masculin n’est inventé).
export function productFallbackImage(_name?: string | null, _category?: string | null): string {
  return '/images/boutique/flacon.svg'
}

export function productImageUrl(
  image: unknown,
  name?: string | null,
  category?: string | null
): string {
  return normalizeImageUrl(image, productFallbackImage(name, category))
}
