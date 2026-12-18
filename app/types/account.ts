/**
 * Compte en ligne d'un client (inscription, connexion, « Mon espace »).
 * Tous les contrats ci-dessous sont des PROPOSITIONS à valider avec l'API : le serveur reste maître des règles.
 */

import type { AdminInvoice, AdminReservation, AdminSubscription, ClientBadgeSettings, ClientReferral } from '~/types/admin'

/** Le compte du client connecté. */
export type AccountProfile = {
  id: number
  name: string
  email: string
  phone: string
  /**
   * Fiche du salon reliée à ce compte. Null = pas encore reliée : le client ne voit alors que les rendez-vous
   * pris depuis son compte. Le lien est confirmé par le salon (ou par un code envoyé au téléphone) :
   * un numéro de téléphone seul ne suffit pas, sinon n'importe qui pourrait lire l'historique d'un autre client.
   */
  client_id: number | null
  created_at: string | null
}

export type RegisterInput = {
  name: string
  phone: string
  email: string
  password: string
  password_confirmation: string
}

export type RegisterErrors = Partial<Record<keyof RegisterInput, string>>

/** Ce qu'une personne écrit dans le champ unique de connexion : une adresse e-mail ou un numéro de téléphone. */
export type LoginIdentifier = { kind: 'email' | 'phone'; value: string }

export type ProfileInput = { name: string; phone: string }
export type ProfileErrors = Partial<Record<keyof ProfileInput, string>>

/**
 * Une adresse du carnet « Mes adresses » : où le client veut être livré.
 * Au Togo, une adresse = ville + quartier + un repère (pas de code postal) : le repère aide le livreur.
 */
export type DeliveryAddress = {
  id: number
  /** Nom donné par le client (« Maison », « Bureau »…). Vide = « Adresse ». */
  label: string
  /** Personne qui recevra le colis. */
  recipient: string
  phone: string
  city: string
  district: string
  /** Repère ou indications pour le livreur. */
  details: string
  is_default: boolean
}

export type AddressInput = Omit<DeliveryAddress, 'id'>
/** Une adresse en cours de saisie à l'inscription : `uid` ne sert qu'à suivre le bloc à l'écran (il n'est jamais envoyé). */
export type SignupAddress = AddressInput & { uid: number }
export type AddressErrors = Partial<Record<'label' | 'recipient' | 'phone' | 'city' | 'district' | 'details', string>>

export type PasswordInput = { current_password: string; password: string; password_confirmation: string }
export type PasswordErrors = Partial<Record<keyof PasswordInput, string>>

export type ResetInput = { email: string; token: string; password: string; password_confirmation: string }
export type ResetErrors = Partial<Record<'password' | 'password_confirmation', string>>

/** Tout ce que « Mon espace » affiche, en un seul appel. Les montants des abonnements ne sont pas affichés. */
export type AccountOverview = {
  profile: AccountProfile
  /** Nombre de passages de la fiche reliée (0 si elle n'est pas reliée). Sert au badge. */
  visits_count: number
  /** Seuils des badges, pour calculer le badge. Null = illisibles : on n'affiche alors aucun badge plutôt qu'un seuil inventé. */
  badge_settings: ClientBadgeSettings | null
  reservations: AdminReservation[]
  subscriptions: AdminSubscription[]
  invoices: AdminInvoice[]
  /** Null tant que la fiche n'est pas reliée. */
  referral: ClientReferral | null
}

/** Un compte en ligne vu par le gérant, sur la fiche d'un client. */
export type AdminAccount = {
  id: number
  name: string
  email: string
  phone: string
  /** Faux = le compte ne peut plus se connecter. */
  active: boolean
  created_at: string | null
}

/** Un compte en ligne dans la liste du gérant : avec la fiche client à laquelle il est relié (aucune = pas encore reliée). */
export type AdminAccountRow = AdminAccount & {
  client_id: number | null
  client_name: string
}

/** Comptes reliés à une fiche, et comptes en attente qui utilisent le même numéro. */
export type ClientAccounts = {
  linked: AdminAccount[]
  pending: AdminAccount[]
}
