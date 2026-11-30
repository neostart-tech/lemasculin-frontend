/**
 * Un salon auquel un compte d'équipe a accès (proposition pour le back : `user.salons` dans la réponse de POST /auth/login et de GET /auth/me).
 * Un compte qui n'a accès qu'à un salon n'a pas besoin de ce champ : il entre directement dans l'administration de ce salon.
 */
export type AccessibleSalon = {
  /** Identifiant du salon, le même que l'en-tête `X-Salon-Slug`. */
  slug: string
  name: string
  /** Rôle du compte dans CE salon : « admin » (gérance) ou « employee » (équipe). */
  role: 'admin' | 'employee'
}
