const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])

/**
 * Adresse du site « frère » (Sab Esthétique ↔ Le Masculin), écrite dans le réglage du site.
 * Acceptée seulement en https (ou en http sur la machine locale, pour les essais), sans identifiant ni mot de passe.
 * Tout le reste (javascript:, //hôte, adresse relative, texte) donne une chaîne vide : le bouton annonce alors « bientôt ».
 */
export function normalizeSiteUrl(value: unknown): string {
  if (typeof value !== 'string') return ''

  const candidate = value.trim()
  if (!candidate || candidate.startsWith('//') || candidate.includes('\\') || CONTROL_CHARACTER_PATTERN.test(candidate)) return ''

  try {
    const url = new URL(candidate)
    if (url.username || url.password) return ''

    const secure = url.protocol === 'https:'
    const local = url.protocol === 'http:' && LOCAL_HOSTS.has(url.hostname)
    if (!secure && !local) return ''

    return url.toString()
  } catch {
    return ''
  }
}
