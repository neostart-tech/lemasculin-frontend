export const siteContent = {
  eyebrow: 'Barbershop et salon de coiffure pour homme',
  heroText:
    'Un espace pensé exclusivement pour l’homme d’aujourd’hui, conjuguant l’art du toilettage traditionnel à une élégance contemporaine.',
  // Adresse : le site actuel du Masculin n'en donne que des exemples (« 123 Avenue de l'Élégance », « Rue du Commerce, Immeuble Horizon »).
  // Rien n'est repris : le gérant saisit la vraie adresse dans Infos du site.
  shortAddress: '',
  address: '',
  // Horaires repris du pied de page du site actuel du Masculin, à confirmer avec le salon
  openingHours: [
    'Lundi - vendredi : 09h00 - 20h00',
    'Samedi : 09h00 - 19h00',
    'Dimanche : fermé'
  ],
  commitments: [
    {
      title: 'Savoir-faire',
      text: 'Nos maîtres barbiers perpétuent les gestes nobles de la tradition pour un résultat impeccable.'
    },
    {
      title: 'Produits',
      text: 'Une sélection rigoureuse d’onguents et d’huiles artisanales pour un soin royal et durable.'
    },
    {
      title: 'Expérience',
      text: 'Chaque client bénéficie d’une attention personnalisée dans une ambiance feutrée et masculine.'
    },
    {
      title: 'Le Club',
      text: 'Rejoignez notre programme privilège et accédez à des avantages exclusifs et événements VIP.',
      to: '/club'
    }
  ] as { title: string, text: string, to?: string }[]
}
