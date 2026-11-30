import type { NavigationItem } from '~/types/site'

export const navigation: NavigationItem[] = [
  { label: 'Accueil', to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'Boutique', to: '/boutique' },
  { label: 'Journal', to: '/conseils' },
  { label: 'À propos', to: '/a-propos' },
  { label: 'Contact', to: '/contact' }
]

/** Pied de page : le menu, plus l'accès au compte (la page renvoie vers la connexion si besoin). */
export const footerNavigation: NavigationItem[] = [
  ...navigation,
  { label: 'Le Club', to: '/club' },
  { label: 'Mon espace', to: '/mon-espace' }
]
