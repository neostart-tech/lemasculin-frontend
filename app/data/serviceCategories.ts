import type { ServiceCategory } from '~/types/service'

/**
 * Catégories de soins du Masculin : source unique pour le site public et pour l'admin.
 * Proposition à valider avec le back (le Masculin a aujourd'hui des catégories libres, `GET /service-categories`) :
 * ici elles sont fixes, comme dans le contrat d'API (Brief back).
 */
export const SERVICE_CATEGORIES: { id: ServiceCategory; label: string; subtitle: string }[] = [
  { id: 'coiffure', label: 'Coiffure', subtitle: 'Une coupe adaptée à votre morphologie' },
  { id: 'barbe', label: 'Barbe', subtitle: 'Taille, rasage et coloration' },
  { id: 'visage', label: 'Soins du visage', subtitle: 'Une peau masculine rafraîchie' },
  { id: 'forfait', label: 'Rituels', subtitle: 'Le forfait ultime' }
]
