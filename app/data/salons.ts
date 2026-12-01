/**
 * Présentation des salons dans l'écran « Quel salon ouvrir ? » (connexion de l'équipe). Seule l'apparence est ici :
 * les salons auxquels un compte a accès viennent du back (`user.salons`, voir app/types/salon.ts).
 */
export type SalonIdentity = {
  slug: string
  name: string
  tagline: string
  /** Logo à afficher sur le fond de la carte. */
  logo: string
  /** Fond de la carte : clair (logo foncé) ou sombre (logo clair). */
  tone: 'light' | 'dark'
}

export const SALON_IDENTITIES: SalonIdentity[] = [
  { slug: 'sab-esthetic', name: 'Sab Esthétique', tagline: 'Ongles et soins du visage', logo: '/brand/logo-sab.svg', tone: 'light' },
  { slug: 'le-masculin', name: 'Le Masculin', tagline: 'Coiffure, barbe et soins', logo: '/brand/logo-masculin-clair.png', tone: 'dark' }
]

export function salonIdentity(slug: string, fallbackName = ''): SalonIdentity {
  return SALON_IDENTITIES.find(salon => salon.slug === slug)
    ?? { slug, name: fallbackName || slug, tagline: '', logo: '', tone: 'light' }
}
