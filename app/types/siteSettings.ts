/**
 * Infos du site : un seul bloc de réglages, lu par le site public et modifié par le gérant.
 * Les noms des champs suivent le contrat d'API (GET /public/site, PUT /admin/site).
 * Les horaires n'en font pas partie : ils viennent de /public/opening-hours.
 * La phrase d'accueil et « Notre façon de faire » ne se modifient pas dans l'admin : ils restent dans le code (data/site.ts).
 */

export type SiteSocial = {
  facebook: string
  instagram: string
  tiktok: string
}

export type SiteSettings = {
  /** Adresse complète (pied de page, accueil, Contact). */
  address: string
  /** Version courte (haut de l'accueil), par exemple « Quartier, Lomé ». */
  short_address: string
  phone: string
  whatsapp_phone: string
  /** Adresse vide = pas d'icône sur le site. */
  social: SiteSocial
}

/**
 * Erreurs par champ. Clés : address, short_address, phone, whatsapp_phone, facebook, instagram, tiktok.
 */
export type SiteSettingsErrors = Record<string, string>
