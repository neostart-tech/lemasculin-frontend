export type ServiceCategory = 'coiffure' | 'barbe' | 'visage' | 'forfait'

export type Service = {
  id: number | null
  slug: string
  name: string
  description: string
  price: number
  durationMinutes: number
  isActive: boolean
  category: ServiceCategory
  categoryName: string
  categorySubtitle?: string
  featured?: boolean
  image: string
  imageAlt: string
  /** Point focal de la photo dans une carte paysage (valeur CSS object-position). Les sources sont verticales 9:16. */
  imagePosition?: string
}
