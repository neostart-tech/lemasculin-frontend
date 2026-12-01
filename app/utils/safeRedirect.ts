import { adminPath } from './adminPath'

/**
 * Adresse de retour après connexion : seulement une page de ce site (jamais un autre site).
 * Renvoie une chaîne vide si l'adresse n'est pas sûre ou absente : l'appelant choisit alors la page par défaut.
 */
export function safeInternalRedirect(value: unknown): string {
  if (typeof value !== 'string') return ''

  let candidate = value.trim()
  if (!candidate) return ''

  try {
    for (let index = 0; index < 3; index += 1) {
      const decoded = decodeURIComponent(candidate)
      if (decoded === candidate) break
      candidate = decoded
    }
  } catch {
    return ''
  }

  if (
    !candidate.startsWith('/')
    || candidate.startsWith('//')
    || candidate.includes('\\')
    || /[\u0000-\u001f\u007f]/.test(candidate)
  ) {
    return ''
  }

  try {
    const baseUrl = new URL('https://sabesthetic.invalid')
    const targetUrl = new URL(candidate, baseUrl)
    if (targetUrl.origin !== baseUrl.origin) return ''
    return `${targetUrl.pathname}${targetUrl.search}${targetUrl.hash}`
  } catch {
    return ''
  }
}

/** Page par défaut après connexion : l'administration pour l'équipe, « Mon espace » pour un client. */
export function defaultLanding(role: string | undefined): string {
  return role === 'admin' || role === 'employee' ? adminPath() : '/mon-espace'
}
