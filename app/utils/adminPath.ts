/**
 * Adresse de l'administration (la partie réservée à l'équipe).
 *
 * Elle n'est PAS « /admin » : cette adresse est la première qu'un robot ou un curieux essaie.
 * Elle est fixée à la construction du site avec NUXT_PUBLIC_ADMIN_PATH (voir nuxt.config.ts), par exemple /masculin/administrateur.
 * Toutes les pages et tous les liens de l'admin passent par `adminPath()` : pour changer d'adresse, on change seulement cette variable,
 * puis on reconstruit le site.
 *
 * Attention : cacher l'adresse ne remplace pas la sécurité. Ce qui protège vraiment l'admin, c'est la connexion et le contrôle du rôle
 * fait par l'API à chaque requête (403 si le compte n'a pas le droit). L'adresse discrète évite seulement le bruit des robots.
 * Ne l'écrivez ni dans robots.txt (il est public), ni dans un lien du site public.
 */
declare const __ADMIN_BASE__: string | undefined

/** Adresse par défaut de ce site si NUXT_PUBLIC_ADMIN_PATH n'est pas défini. */
export const DEFAULT_ADMIN_BASE = '/masculin/administrateur'

/** Premiers mots d'adresse déjà pris par le site public : une administration placée là cacherait ces pages. */
const TAKEN_BY_THE_SITE = new Set([
  'a-propos', 'api', 'boutique', 'club', 'conseils', 'confidentialite', 'connexion', 'contact', 'inscription', 'mentions-legales',
  'mon-espace', 'mot-de-passe-oublie', 'paiement', 'panier', 'reinitialiser-mot-de-passe', 'reservation', 'services', '_nuxt', 'images'
])

/**
 * Nettoie la valeur saisie : une à quatre parties en minuscules, lettres, chiffres, tirets (ex. « masculin/administrateur »).
 * Une valeur vide ou invalide donne l'adresse par défaut (jamais une adresse qui casserait le site).
 */
export function resolveAdminBase(raw?: string | null): string {
  const value = `/${String(raw ?? '').trim().replace(/^\/+|\/+$/g, '')}`.toLowerCase()
  const first = value.split('/')[1] ?? ''

  if (!/^\/[a-z0-9][a-z0-9_-]*(\/[a-z0-9][a-z0-9_-]*){0,3}$/.test(value) || TAKEN_BY_THE_SITE.has(first)) {
    return DEFAULT_ADMIN_BASE
  }

  return value
}

/** Adresse de l'administration pour ce site (valeur remplacée à la construction ; sans cela, l'adresse par défaut). */
export const ADMIN_BASE: string = typeof __ADMIN_BASE__ === 'string' && __ADMIN_BASE__ ? __ADMIN_BASE__ : DEFAULT_ADMIN_BASE

/**
 * Adresse d'une page de l'admin. `adminPath()` = le tableau de bord ; `adminPath('/rendez-vous?statut=pending')` = une page de la section.
 * (Les adresses de l'API, elles, restent « /admin/... » : elles sont chez le serveur, pas dans ce site.)
 */
export function adminPath(sub = ''): string {
  if (!sub) return ADMIN_BASE
  return `${ADMIN_BASE}${sub.startsWith('/') || sub.startsWith('?') ? '' : '/'}${sub}`
}

/** Vrai si l'adresse est une page de l'administration (le tableau de bord ou une page dessous). */
export function isAdminPath(path: string): boolean {
  const clean = path.split(/[?#]/)[0] ?? ''
  return clean === ADMIN_BASE || clean.startsWith(`${ADMIN_BASE}/`)
}
