/**
 * Textes propres à ce site pour la page « Le Club » (la page elle-même est la même dans Le Masculin et dans Sab Esthétique).
 * Rien ici n'est un chiffre : les seuils et les paliers viennent des réglages du gérant (voir useClubProgram).
 */
export const clubConfig = {
  brand: 'Le Masculin',
  eyebrow: 'La fidélité récompensée',
  lead: 'Un programme privilège pour les clients qui nous font confiance.',
  /** « au salon », « le salon » : le vocabulaire de ce site. */
  atPlace: 'au salon',
  thePlace: 'le salon',
  hero: {
    src: '/images/masculin/salon-cuir-1320.webp',
    alt: 'Fauteuils en cuir de l’espace d’accueil du Masculin'
  },
  closing: {
    src: '/images/masculin/accueil-1320.webp'
  },
  /** Paragraphes d'introduction (texte du site actuel du client). */
  intro: [
    'Parce que votre fidélité mérite ce qu’il y a de mieux, nous avons conçu un programme privilège exclusif. Chaque passage au salon n’est plus seulement un moment de détente, c’est aussi un pas de plus vers des avantages uniques.'
  ],
  /** Les avantages annoncés par le client sur son site actuel, à valider avec lui. Vide = la section n'apparaît pas. */
  perksTitle: 'Vos avantages',
  perksAccent: 'exclusifs',
  perks: [
    {
      title: 'Soins offerts',
      text: 'Des prestations offertes aux clients du Club : contours, soins du visage ou massages crâniens.'
    },
    {
      title: 'Priorité réservation',
      text: 'En tant que membre, bénéficiez de créneaux réservés même lors de nos périodes de forte affluence (week-ends et fêtes).'
    },
    {
      title: 'Accueil premium',
      text: 'Boissons chaudes ou fraîches offertes à chaque visite, et invitations privées lors de la sortie de nouveaux produits.'
    }
  ]
}
