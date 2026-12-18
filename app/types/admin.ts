/**
 * Types de l'admin. Ils suivent le contrat d'API (document « Contrat d'API et plan de l'admin »).
 * Les champs de produit reprennent ceux que GET /stock renvoie déjà.
 */

import type { GalleryStyle } from '~/data/gallery'

import { SERVICE_CATEGORIES } from '~/data/serviceCategories'
import type { ServiceCategory } from '~/types/service'

export type StaffRole = 'admin' | 'employee'

export type AdminProduct = {
  id: number
  name: string
  category: string | null
  brand: string | null
  description: string | null
  sku: string
  current_stock: number
  /** Texte numérique en FCFA, comme unit_price aujourd'hui. */
  unit_price: string
  /** Vrai = visible sur le site. */
  is_active: boolean
  status: string
  /** Adresse de l'image, ou null. */
  image: string | null
}

export type AdminProductInput = {
  name: string
  category: string
  brand: string
  description: string
  unit_price: string
  current_stock: number
  is_active: boolean
  /** Nouveau fichier choisi par l'utilisateur. */
  image?: File | null
  /** Vrai = retirer la photo actuelle. */
  remove_image?: boolean
}

export type ProductAvailabilityFilter = 'all' | 'visible' | 'hidden' | 'out'

export type ProductListQuery = {
  search?: string
  category?: string
  availability?: ProductAvailabilityFilter
  page?: number
  per_page?: number
}

export type Paginated<T> = {
  data: T[]
  meta: {
    current_page: number
    last_page: number
    per_page: number
    total: number
  }
}

export type ProductState = 'available' | 'out' | 'hidden'

/** Règle du contrat : disponible = visible et stock > 0. */
export function productState(product: Pick<AdminProduct, 'is_active' | 'current_stock'>): ProductState {
  if (!product.is_active) return 'hidden'
  if (product.current_stock <= 0) return 'out'
  return 'available'
}

/* ---------- Soins ---------- */

// Les catégories (noms et sous-titres) sont définies une seule fois dans app/data/serviceCategories.ts.
export { SERVICE_CATEGORIES } from '~/data/serviceCategories'

export function serviceCategoryLabel(id: string): string {
  return SERVICE_CATEGORIES.find(category => category.id === id)?.label ?? id
}

export type AdminService = {
  id: number
  name: string
  slug: string
  description: string
  /** Texte numérique en FCFA. Null = « Tarif sur demande » (0 ne veut pas dire gratuit). */
  price: string | null
  duration_minutes: number
  category: ServiceCategory
  /** Vrai = mis en avant sur l'accueil. */
  featured: boolean
  /** Vrai = visible et réservable. */
  is_active: boolean
  image: string | null
  image_alt: string | null
  /** Point de cadrage de la photo, par exemple « 50% 40% ». */
  image_position: string | null
  /** Ordre d'affichage. */
  position: number
}

export type AdminServiceInput = {
  name: string
  description: string
  /** Vide = « Tarif sur demande ». */
  price: string
  duration_minutes: number
  category: ServiceCategory
  featured: boolean
  is_active: boolean
  image_alt: string
  image_position: string
  image?: File | null
  remove_image?: boolean
  /** Ordre d'affichage (change avec les boutons monter / descendre). */
  position?: number
}

export type ServiceAvailabilityFilter = 'all' | 'visible' | 'hidden'

export type ServiceListQuery = {
  search?: string
  category?: string
  availability?: ServiceAvailabilityFilter
  page?: number
  per_page?: number
}

/* ---------- Disponibilités : horaires de la semaine et jours fermés ---------- */

/** Une plage d'ouverture, en heures 24 h « HH:MM » (comme les créneaux de la réservation). */
export type TimeRange = { start: string; end: string }

/** Un jour de la semaine : 1 = lundi … 7 = dimanche (norme ISO). Fermé = pas de plage. */
export type OpeningDay = {
  day_of_week: number
  is_open: boolean
  ranges: TimeRange[]
}

/** Un jour fermé exceptionnellement (congés, jour férié…). `date` au format AAAA-MM-JJ. */
export type ClosedDay = {
  id: number
  date: string
  reason: string
}

export type ClosedDayInput = {
  date: string
  reason: string
}

/* ---------- Rendez-vous ---------- */

/** Statuts proposés par le contrat (à confirmer avec le back : question 3). */
export type ReservationStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled' | 'no_show'

/**
 * Un rendez-vous (une demande du client ou un rendez-vous saisi par l'équipe).
 * `scheduled_at` : date et heure du salon (fuseau de Lomé). Le front lit la date et l'heure telles qu'elles sont écrites,
 * sans les convertir dans le fuseau de l'appareil.
 */
export type AdminReservation = {
  id: number
  service_id: number | null
  service_name: string
  nom: string
  tel: string
  scheduled_at: string
  /** Texte numérique en FCFA. Null ou 0 = « Tarif sur demande ». */
  total_price: string | null
  /** Un des statuts connus ; une valeur inconnue de l'API est affichée telle quelle. */
  status: string
  /** Note interne, visible seulement par l'équipe. */
  note: string | null
  /** Date de la demande (ISO), si l'API la donne. */
  created_at: string | null
  /** Code promo ajouté à la demande du site (voir le contrat). */
  promo_code: string | null
  /** Proposition à valider avec l'API : durée totale du rendez-vous (plusieurs soins = durées additionnées). Absent = durée du soin. */
  duration_minutes?: number | null
  /** Proposition à valider avec l'API : le coiffeur (ou membre de l'équipe) qui s'en occupe. Null = pas encore affecté. */
  staff_id?: number | null
  staff_name?: string | null
  /** Proposition à valider avec l'API : état du dernier SMS envoyé à la cliente pour ce rendez-vous. Absent ou null = rien d'envoyé. */
  sms_status?: 'queued' | 'sent' | 'failed' | 'skipped' | null
  /** Date d'envoi (ISO) du dernier SMS, si l'API la donne. */
  sms_sent_at?: string | null
}

export type ReservationPeriod = 'today' | 'upcoming' | 'past' | 'all'

export type ReservationListQuery = {
  /** AAAA-MM-JJ, inclus. */
  from?: string
  /** AAAA-MM-JJ, inclus. */
  to?: string
  status?: ReservationStatus
  service_id?: number
  search?: string
  page?: number
  per_page?: number
  /** Tri par date du rendez-vous (proposé : le contrat ne le décrit pas). */
  order?: 'asc' | 'desc'
}

/** Rendez-vous saisi par l'équipe (téléphone, WhatsApp). */
export type AdminReservationInput = {
  service_id: number
  /** AAAA-MM-JJ */
  date: string
  /** HH:MM */
  time: string
  nom: string
  tel: string
  note?: string
  status?: ReservationStatus
  /** Coiffeur à qui on affecte le rendez-vous (facultatif). */
  staff_id?: number | null
}

/** Changements possibles sur un rendez-vous existant (contrat : statut, date ou heure, note). */
export type AdminReservationPatch = {
  status?: ReservationStatus
  date?: string
  time?: string
  note?: string
  /** Affecter le rendez-vous à un coiffeur (null = retirer l'affectation). Proposition à valider avec l'API. */
  staff_id?: number | null
}

/* ---------- Galerie ---------- */

/** Photo de la galerie (contrat : id, src, srcset, width, height, alt, styles + position et is_visible). */
export type AdminGalleryPhoto = {
  id: number
  src: string
  srcset: string
  width: number
  height: number
  alt: string
  styles: GalleryStyle[]
  /** Place dans la galerie : 1 = première. */
  position: number
  is_visible: boolean
}

export type AdminGalleryInput = {
  /** Fichier choisi (JPG, PNG ou WebP). */
  file: File
  alt: string
  styles: GalleryStyle[]
  is_visible: boolean
}

export type AdminGalleryPatch = {
  alt?: string
  styles?: GalleryStyle[]
  is_visible?: boolean
  position?: number
}

/* ---------------------------------- Articles ---------------------------------- */

export type ArticleStatus = 'draft' | 'published'

export type AdminArticle = {
  id: number
  title: string
  slug: string
  category: string
  excerpt: string
  /** Texte de l'article : titres (## ), listes (- ), **gras**, paragraphes séparés par une ligne vide. */
  body: string
  image: string | null
  image_alt: string
  status: ArticleStatus
  /** Date de publication au format AAAA-MM-JJ. */
  published_at: string | null
}

export type AdminArticleInput = {
  title: string
  slug: string
  category: string
  excerpt: string
  body: string
  image: File | null
  remove_image: boolean
  image_alt: string
  status: ArticleStatus
  published_at: string | null
}

/** Valeurs du formulaire d'un article (l'image est suivie à part : fichier choisi, image existante, retrait). */
export type ArticleFormValues = {
  title: string
  slug: string
  category: string
  excerpt: string
  body: string
  image_alt: string
  status: ArticleStatus
  published_at: string
  image_file: File | null
  remove_image: boolean
}

export type ArticleFormErrors = Partial<Record<'title' | 'slug' | 'category' | 'excerpt' | 'body' | 'image' | 'image_alt' | 'published_at', string>>

/** Article tel que le site public l'affiche. */
export type PublicArticle = {
  id: number
  title: string
  slug: string
  category: string
  excerpt: string
  body: string
  image: string
  image_alt: string
  published_at: string | null
}

/* -------------------------------------------------------------------------- */
/* Avis de clients : écrits par les visiteuses sur le site, relus (et supprimés) dans l'admin */
/* -------------------------------------------------------------------------- */

export type ReviewStatus = 'draft' | 'published'

export type AdminReview = {
  id: number
  /** Prénom (ou nom) du client, tel qu'il s'affiche sur le site. */
  author: string
  quote: string
  /** Soin concerné (facultatif, vide si non précisé). */
  service: string
  status: ReviewStatus
  /** Date d'envoi (YYYY-MM-DD), si le serveur la donne. */
  created_at: string | null
}

/** Ce que la visiteuse envoie depuis le site. */
export type ReviewInput = {
  author: string
  quote: string
  service: string
}

export type ReviewFormErrors = Partial<Record<keyof ReviewInput, string>>

export type PublicReview = {
  id: number
  author: string
  quote: string
  service: string
}

/* ---------- Utilisateurs (comptes de l'équipe) ---------- */

export type AdminUser = {
  id: number
  name: string
  email: string
  /** Niveau du compte : « admin » (gérance) ou « employee » (équipe). Il vient du rôle attribué. */
  role: StaffRole
  /** Poste dans le salon (« Coiffeur », « Barbier »…) : dit « employé de quoi ». Vide = non précisé. */
  job_title: string
  /** Soins que cette personne réalise (identifiants du catalogue). Vide = non précisé. */
  service_ids: number[]
  /** Rôle attribué (voir Rôles). Null = rôle par défaut du niveau (Gérant ou Employé). */
  role_id?: number | null
  /** Nom du rôle attribué, pour l'affichage. */
  role_name?: string
  /** Faux = le rôle de cette personne est désactivé : son accès est suspendu. */
  role_active?: boolean
  /** Vrai = super administrateur (seul à gérer les rôles). Jamais modifiable depuis l'interface. */
  is_super_admin?: boolean
}

export type UserFormValues = {
  name: string
  email: string
  role: StaffRole
  /** Rôle attribué (seul le super administrateur le choisit). Null = rôle par défaut du niveau. */
  role_id: number | null
  job_title: string
  service_ids: number[]
  /** Mot de passe : obligatoire pour un nouveau compte ; à la modification, vide = inchangé. */
  password: string
}

export type UserFormErrors = Partial<Record<keyof UserFormValues, string>>

/** Ce que le front envoie à l'API (à la modification, seulement les champs changés). */
export type AdminUserInput = UserFormValues

/* ---------- Rôles, permissions et tâches (super administrateur) ---------- */

/** Une permission = une partie de l'administration. « roles » (gérer les rôles) et « integrations » (services connectés) ne sont jamais données : elles sont réservées au super administrateur. */
export type PermissionKey =
  | 'appointments'
  | 'availability'
  | 'clients'
  | 'accounts'
  | 'visits'
  | 'orders'
  | 'invoices'
  | 'subscriptions'
  | 'referral'
  | 'services'
  | 'packages'
  | 'products'
  | 'reports'
  | 'gallery'
  | 'articles'
  | 'reviews'
  | 'messages'
  | 'site'
  | 'users'
  | 'tasks'
  | 'roles'
  | 'integrations'

export type AdminRole = {
  id: number
  name: string
  description: string
  /** Niveau : « admin » (gérance) ou « employee » (équipe). Une équipe ne peut recevoir que les permissions d'équipe. */
  level: StaffRole
  permissions: PermissionKey[]
  /** Faux = rôle désactivé : les personnes qui l'ont n'accèdent plus à l'administration (leur compte reste). */
  is_active: boolean
  /** Rôles de départ (Gérant, Employé) : ni supprimés, ni désactivés, permissions figées. */
  is_system: boolean
  /** Nombre de comptes qui ont ce rôle. */
  users_count: number
}

export type RoleFormValues = {
  name: string
  description: string
  level: StaffRole
  permissions: PermissionKey[]
  is_active: boolean
}

export type RoleFormErrors = Partial<Record<keyof RoleFormValues, string>>

export type AdminRoleInput = RoleFormValues

export type TaskStatus = 'todo' | 'doing' | 'done'

export type AdminTask = {
  id: number
  title: string
  description: string
  assignee_id: number
  assignee_name: string
  /** Date limite (AAAA-MM-JJ) ou vide. */
  due_date: string
  status: TaskStatus
  created_by_name: string
  created_at: string
  completed_at: string | null
}

export type TaskFormValues = {
  title: string
  description: string
  assignee_id: number | null
  due_date: string
}

export type TaskFormErrors = Partial<Record<keyof TaskFormValues, string>>

export type AdminTaskInput = {
  title: string
  description: string
  assignee_id: number
  due_date: string
}

/* ---------- Services connectés (SMS, WhatsApp, paiement, e-mail) : super administrateur ---------- */

export type IntegrationCategory = 'sms' | 'whatsapp' | 'payment' | 'email'
export type IntegrationEnvironment = 'production' | 'test'
/** `untested` = jamais vérifié (ou résultat inconnu). */
export type IntegrationCheckStatus = 'ok' | 'failed' | 'untested'

/**
 * Un service extérieur que le SERVEUR utilise. Les clés (secrets) sont en écriture seule : le navigateur les envoie une fois,
 * le serveur les garde chiffrées et ne les renvoie jamais. On ne reçoit que `secret_hints` (« ••••a3f9 »).
 */
export type AdminIntegration = {
  id: number
  category: IntegrationCategory
  /** Identifiant du fournisseur (voir `app/data/integrations.ts`). */
  provider: string
  name: string
  description: string
  environment: IntegrationEnvironment
  is_active: boolean
  notes: string
  /** Réglages qui ne sont pas des secrets (expéditeur, pays, serveur SMTP…), par clé de champ. */
  settings: Record<string, string>
  /** Pour chaque secret : « ••••a3f9 » s'il est enregistré, null sinon. Jamais la valeur. */
  secret_hints: Record<string, string | null>
  last_check_at: string | null
  last_check_status: IntegrationCheckStatus
  last_check_message: string
}

export type IntegrationFormValues = {
  category: IntegrationCategory
  provider: string
  name: string
  description: string
  environment: IntegrationEnvironment
  is_active: boolean
  notes: string
  settings: Record<string, string>
  /** Secrets saisis (écriture seule). Vide = ne rien changer. Jamais gardés par le front après l'envoi. */
  secrets: Record<string, string>
}

/** Erreurs par champ : name, description, notes, provider, category, environment, is_active, ou la clé d'un champ technique (api_key, sender_name…). */
export type IntegrationFormErrors = Record<string, string | undefined>

export type AdminIntegrationInput = IntegrationFormValues

/** Modification : la catégorie et le fournisseur ne changent pas après la création. Seuls les champs modifiés sont envoyés. */
export type AdminIntegrationPatch = Partial<Omit<IntegrationFormValues, 'category' | 'provider'>>

export type IntegrationTestInput = Pick<IntegrationFormValues, 'category' | 'provider' | 'environment' | 'settings' | 'secrets'> & {
  /** Service déjà enregistré : le serveur complète avec les secrets gardés (ceux qu'on n'a pas retapés) et note le résultat. */
  id?: number
}

export type IntegrationTestResult = {
  ok: boolean
  message: string
  checked_at: string | null
  /** Vrai en démonstration : rien n'a été envoyé au fournisseur, ce n'est ni un succès ni un échec. */
  demo?: boolean
}

/* -------------------------------------------------------------------------- */
/* Clients et passages (propositions de contrat à valider avec le back)       */
/* -------------------------------------------------------------------------- */

/**
 * Un client (sa fiche). `visits_count`, `total_spent` et `last_visit_on` sont calculés par le serveur à partir des passages.
 * `total_spent` vaut null quand le serveur ne le donne pas (compte employé : seul le gérant voit les chiffres passés).
 */
export type AdminClient = {
  id: number
  name: string
  phone: string
  /** Note interne (allergies connues, préférences…), visible seulement par l'équipe. */
  note: string | null
  /** Nombre de passages enregistrés. Sert à calculer le badge. */
  visits_count: number
  /** Texte numérique en FCFA, ou null si le serveur ne le donne pas. */
  total_spent: string | null
  /** Date du dernier passage (AAAA-MM-JJ), ou null si aucun. */
  last_visit_on: string | null
  created_at: string | null
  /** Proposition à valider avec l'API : le coiffeur qui suit habituellement ce client (référent). */
  staff_id?: number | null
  staff_name?: string | null
}

export type AdminClientInput = {
  name: string
  phone: string
  note: string
  /** Le client qui l'a parrainé (facultatif). Null = personne ; absent = on ne change pas. */
  referrer_id?: number | null
  /** Le coiffeur référent (facultatif). Null = aucune ; absent = on ne change pas. */
  staff_id?: number | null
}

export type ClientFormErrors = Partial<Record<keyof AdminClientInput, string>>

export type ClientSort = 'name' | 'visits' | 'spent' | 'recent'

export type ClientListQuery = {
  search?: string
  /** Bornes sur le nombre de passages (servent au filtre « Fidèles » et « VIP »). */
  visits_min?: number
  visits_max?: number
  /** Clients suivis par ce coiffeur (proposition à valider avec l'API). */
  staff_id?: number
  sort?: ClientSort
  page?: number
  per_page?: number
}

/** Un passage : un client est venu pour un soin, avec un employé, et a payé un montant. */
export type AdminVisit = {
  id: number
  client_id: number
  client_name: string
  client_phone: string
  service_id: number | null
  service_name: string
  /** Employé qui a fait le soin. */
  staff_id: number | null
  staff_name: string
  /** Texte numérique en FCFA. */
  amount: string
  /** Jour du passage, AAAA-MM-JJ. */
  visited_on: string
  /** Rendez-vous d'où vient le passage, s'il y en a un. */
  reservation_id: number | null
  /** Abonnement dont une séance a été utilisée pour ce passage (le montant est alors 0), sinon null. */
  subscription_id: number | null
  /** Réduction de parrainage accordée à ce passage (texte numérique en FCFA), sinon null. `amount` est alors déjà net. */
  discount_amount: string | null
  /** Palier de parrainage utilisé pour ce passage, sinon null. */
  referral_tier_id: number | null
  /** Comment le client a payé (proposition à valider avec l'API), ou null si non noté. */
  payment_method?: PaymentMethodId | null
  created_at: string | null
}

export type AdminVisitInput = {
  client_id: number
  service_id: number
  staff_id: number
  /** Montant en FCFA (nombre entier, texte). */
  amount: string
  /** AAAA-MM-JJ */
  date: string
  reservation_id?: number | null
  /** Utilise une séance de cet abonnement (le montant est alors 0). */
  subscription_id?: number | null
  /** Utilise une réduction de parrainage : `amount` est alors le prix AVANT réduction, le serveur calcule la réduction. */
  referral_tier_id?: number | null
  /** Comment le client a payé (facultatif). */
  payment_method?: PaymentMethodId | null
}

export type VisitFormErrors = Partial<Record<'client' | 'name' | 'phone' | 'service_id' | 'staff_id' | 'amount' | 'date' | 'subscription_id' | 'referral_tier_id', string>>

export type VisitListQuery = {
  /** AAAA-MM-JJ, inclus. */
  from?: string
  /** AAAA-MM-JJ, inclus. */
  to?: string
  client_id?: number
  staff_id?: number
  service_id?: number
  reservation_id?: number
  subscription_id?: number
  order?: 'asc' | 'desc'
  page?: number
  per_page?: number
}

/** Liste de passages : comme les autres listes, plus le total des montants de TOUS les passages filtrés (pas seulement la page). */
export type VisitPage = {
  data: AdminVisit[]
  meta: Paginated<AdminVisit>['meta'] & { total_amount: string | null }
}

/* -------------------------------------------------------------------------- */
/* Forfaits et abonnements                                                     */
/* -------------------------------------------------------------------------- */

/** Un soin cité dans un forfait ou un abonnement (identifiant + nom, pour l'affichage). */
export type PackageService = { id: number; name: string }

/**
 * Un forfait : ce que le salon vend. Un prix donne droit à un nombre de séances sur une durée.
 * Une « séance » = une venue du client (plusieurs soins le même jour comptent pour une seule séance).
 * Un forfait d'une seule séance couvre aussi les offres combinées (un soin + un autre soin à un prix).
 */
export type AdminPackage = {
  id: number
  name: string
  /** Précisions facultatives, par exemple « une séance par semaine ». */
  description: string
  /** Soins couverts : pendant une séance, le client peut recevoir n'importe lesquels. */
  services: PackageService[]
  /** Nombre de séances comprises (1 = offre « une seule séance »). */
  sessions: number
  /** Nombre de jours de validité à partir du début de l'abonnement. */
  validity_days: number
  /** Texte numérique en FCFA, ou null = prix à indiquer au moment de la vente (rien n'est inventé). */
  price: string | null
  /** Vrai = proposé à la vente. Faux = masqué (les abonnements déjà vendus continuent). */
  is_active: boolean
  /** Vrai = affiché sur le site public (autant de forfaits que le gérant veut, mais seulement s'il est en vente). */
  show_on_site: boolean
  created_at: string | null
}

export type AdminPackageInput = {
  name: string
  description: string
  service_ids: number[]
  sessions: number
  validity_days: number
  /** Montant en FCFA (nombre entier, texte) ou chaîne vide si le prix n'est pas fixé. */
  price: string
  is_active: boolean
  show_on_site: boolean
}

export type PackageFormErrors = Partial<Record<'name' | 'description' | 'service_ids' | 'sessions' | 'validity_days' | 'price' | 'show_on_site', string>>

/** Un forfait tel que le montre le site public (aucune donnée de gestion). */
export type PublicPackage = {
  id: number
  name: string
  description: string
  /** Noms des soins compris. */
  services: string[]
  sessions: number
  validity_days: number
  /** Texte numérique en FCFA, ou null = prix non affiché (« nous contacter »). */
  price: string | null
}

export type PackageListQuery = {
  search?: string
  /** « visible » = proposés à la vente, « hidden » = masqués. Vide = tous. */
  availability?: 'visible' | 'hidden'
  page?: number
  per_page?: number
}

/** Ce qui est affiché pour un abonnement. Calculé d'après les dates, les séances et l'annulation (voir utils/subscriptions.ts). */
export type SubscriptionState = 'active' | 'used_up' | 'expired' | 'cancelled'

/** Un abonnement : un forfait vendu à un client. Les conditions du forfait sont recopiées au moment de la vente. */
export type AdminSubscription = {
  id: number
  client_id: number
  client_name: string
  client_phone: string
  package_id: number | null
  package_name: string
  /** Soins couverts, recopiés du forfait à la vente. */
  services: PackageService[]
  sessions_total: number
  /** Séances déjà utilisées (une venue = une séance, même avec plusieurs soins le même jour). */
  sessions_used: number
  /** Jours où une séance a été utilisée (AAAA-MM-JJ), sans doublon. */
  used_on: string[]
  /** Jour de la vente (AAAA-MM-JJ). */
  sold_on: string
  /** Premier jour valable. */
  starts_on: string
  /** Dernier jour valable, inclus. */
  ends_on: string
  /** Montant payé en FCFA (texte), ou null si le serveur ne le donne pas (compte employé). */
  amount: string | null
  /** Date d'annulation si l'abonnement a été annulé. */
  cancelled_on: string | null
  note: string | null
  created_at: string | null
}

export type AdminSubscriptionInput = {
  client_id: number
  package_id: number
  /** AAAA-MM-JJ : premier jour valable (aujourd'hui par défaut, jamais dans le futur). */
  starts_on: string
  /** Montant payé en FCFA (nombre entier, texte). « 0 » = offert. */
  amount: string
  note?: string
}

export type SubscriptionFormErrors = Partial<Record<'client' | 'package_id' | 'starts_on' | 'amount' | 'note', string>>

export type SubscriptionListQuery = {
  search?: string
  client_id?: number
  /** « active » = en cours ; « ended » = terminés, expirés ou annulés. Vide = tous. */
  status?: 'active' | 'ended'
  /** Bornes sur le jour de la vente (AAAA-MM-JJ, inclus) : servent à la carte « Abonnements vendus ». */
  sold_from?: string
  sold_to?: string
  page?: number
  per_page?: number
}

/** Liste d'abonnements : comme les autres, plus le total des montants de TOUS les abonnements filtrés. */
export type SubscriptionPage = {
  data: AdminSubscription[]
  meta: Paginated<AdminSubscription>['meta'] & { total_amount: string | null }
}

/* -------------------------------------------------------------------------- */
/* Rapports et statistiques (gérant seulement)                                */
/* -------------------------------------------------------------------------- */

/** Une journée d'activité. Les montants sont des nombres de FCFA. */
export type ReportDay = {
  date: string
  /** Passages (séances d'abonnement comprises). */
  visits_count: number
  /** Argent encaissé aux passages. */
  visits_amount: number
  /** Abonnements vendus ce jour-là. */
  subscriptions_count: number
  /** Argent encaissé pour ces abonnements. */
  subscriptions_amount: number
  /** Commandes de la boutique payées en ligne ce jour-là. */
  orders_count: number
  /** Argent encaissé pour ces commandes (frais de livraison compris). */
  orders_amount: number
}

export type ReportService = {
  service_id: number | null
  name: string
  visits_count: number
  amount: number
}

export type ReportStaff = {
  staff_id: number | null
  name: string
  visits_count: number
  amount: number
  /** Clients différentes servies. */
  clients_count: number
  /** Jours où il a eu au moins un passage. */
  days_count: number
  /** Ses passages, soin par soin. */
  services: ReportService[]
}

/** Un produit vendu par la boutique (commandes payées en ligne). */
export type ReportProduct = {
  product_id: number | null
  name: string
  /** Quantité vendue. */
  quantity: number
  /** Montant des lignes de ce produit (sans les frais de livraison). */
  amount: number
}

export type ReportPackage = {
  package_id: number | null
  name: string
  sold_count: number
  amount: number
}

/**
 * Chiffres d'une période (jours inclus aux deux bouts).
 * Chiffre d'affaires = `visits_amount` + `subscriptions_sold_amount` + `orders_amount` (un abonnement est compté le jour de la vente ;
 * les séances d'abonnement valent 0 F CFA dans les passages ; une commande de la boutique est comptée le jour où elle est payée).
 * Les ventes faites au salon avec une simple facture ne sont pas dans ces chiffres.
 */
export type AdminReport = {
  from: string
  to: string
  visits_count: number
  visits_amount: number
  /** Séances d'abonnement utilisées (une venue = une séance). */
  subscription_sessions_count: number
  /** Clients différentes venues. */
  clients_count: number
  subscriptions_sold_count: number
  subscriptions_sold_amount: number
  /** Commandes de la boutique payées dans la période (payées, prêtes ou remises ; jamais les annulées ni les non payées). */
  orders_count: number
  /** Argent encaissé pour ces commandes (frais de livraison compris). */
  orders_amount: number
  days: ReportDay[]
  services: ReportService[]
  staff: ReportStaff[]
  packages: ReportPackage[]
  /** Produits vendus par la boutique, les plus vendus d'abord. */
  products: ReportProduct[]
}

export type ReportQuery = {
  /** AAAA-MM-JJ, inclus. */
  from: string
  /** AAAA-MM-JJ, inclus. */
  to: string
}

/* ---------- Badges des clients (seuils réglés par le gérant) ---------- */

export type ClientBadgeSettings = {
  /** Nombre de passages à partir duquel un client est « Fidèle ». */
  loyal_min_visits: number
  /** Nombre de passages à partir duquel un client est « VIP » (toujours plus que « Fidèle »). */
  vip_min_visits: number
}

export type ClientBadgeErrors = Partial<Record<keyof ClientBadgeSettings, string>>

/* -------------------------------------------------------------------------- */
/* Parrainage                                                                  */
/* -------------------------------------------------------------------------- */

/** « percent » = pourcentage du prix du soin ; « amount » = somme fixe en FCFA. */
export type ReferralDiscountKind = 'percent' | 'amount'

/**
 * Un palier de parrainage, défini par le gérant : quand un client a parrainé N clients
 * (venues au moins une fois), il a droit à une réduction, une seule fois par palier.
 */
export type AdminReferralTier = {
  id: number
  /** Nombre de clients parrainés (avec au moins un passage) à atteindre. */
  referrals_required: number
  kind: ReferralDiscountKind
  /** Pourcentage (1 à 100) ou montant en FCFA, selon `kind`. */
  value: number
  created_at: string | null
}

export type AdminReferralTierInput = {
  referrals_required: number
  kind: ReferralDiscountKind
  value: number
}

export type ReferralTierErrors = Partial<Record<'referrals_required' | 'kind' | 'value', string>>

export type ClientReferrer = { id: number; name: string }

/** Un client parrainé. `visits_count` = 0 : il n'est pas encore venu, il ne compte pas encore. */
export type ClientReferee = { id: number; name: string; visits_count: number }

/** « locked » : pas encore atteint ; « available » : le client peut l'utiliser ; « used » : déjà utilisé. */
export type ClientRewardStatus = 'locked' | 'available' | 'used'

export type ClientReward = {
  tier_id: number
  referrals_required: number
  kind: ReferralDiscountKind
  value: number
  status: ClientRewardStatus
  /** Jour où la réduction a servi (AAAA-MM-JJ), si `status` = « used ». */
  used_on: string | null
}

/** Le parrainage vu depuis la fiche d'un client. Calculé par le serveur. */
export type ClientReferral = {
  referrer: ClientReferrer | null
  referees: ClientReferee[]
  /** Nombre de clients parrainés qui comptent (au moins un passage). */
  counted: number
  rewards: ClientReward[]
  /** Faux = le parrain ne peut plus être changée par ce compte (le client est déjà venu : seul le gérant peut). */
  can_change_referrer: boolean
}

/* ---------- Facturation (propositions à valider avec l'API) ---------- */

/** Moyens de paiement acceptés. `cash` (espèces) est un ajout : il reste le plus courant au salon. */
export type PaymentMethodId = 'mixx' | 'moov' | 'xpress' | 'card' | 'cash'

export type InvoiceStatus = 'unpaid' | 'paid' | 'cancelled'

/** Les deux documents tirés d'une même facturation : facture, et reçu une fois payée. */
export type InvoiceDocKind = 'facture' | 'recu'

/** Soin = durée et prix, jamais de quantité. Produit (pommade, achat…) = quantité × prix unitaire. */
export type InvoiceLineKind = 'service' | 'product'

export type InvoiceLine = {
  kind: InvoiceLineKind
  label: string
  /** Toujours 1 pour un soin. */
  quantity: number
  /** Durée en minutes : seulement pour un soin (null pour un produit). */
  duration_minutes: number | null
  /** FCFA. Pour un soin, c'est le prix du soin. */
  unit_price: number
}

export type InvoiceDelivery = {
  address: string
  /** Numéro à appeler pour la livraison. */
  phone: string
}

export type AdminInvoice = {
  id: number
  /** Numéro de la facture, attribué par le serveur (ex. FA-2026-0001). Le reçu en reprend le chiffre. */
  number: string
  /** AAAA-MM-JJ. */
  issued_on: string
  client_id: number | null
  client_name: string
  client_phone: string
  lines: InvoiceLine[]
  /** Réduction en FCFA, déjà retirée du total. */
  discount: number
  /** Net à payer, en FCFA. */
  total: number
  status: InvoiceStatus
  payment_method: PaymentMethodId | null
  /** Référence de la transaction (SMS de Mixx by Yas ou Moov Money, n° d'autorisation du terminal). Jamais un numéro de carte. */
  payment_reference: string | null
  paid_on: string | null
  delivery: InvoiceDelivery | null
  note: string | null
  /** Passage d'où vient cette facturation, s'il y en a un. */
  visit_id: number | null
  /** Commande de la boutique d'où vient cette facture, s'il y en a une. */
  order_id?: number | null
  created_at: string | null
}

export type AdminInvoiceInput = {
  client_id: number | null
  client_name: string
  client_phone: string
  issued_on: string
  lines: InvoiceLine[]
  discount: number
  note: string
  /** Null = pas de livraison. */
  delivery: { address: string; phone: string } | null
  visit_id: number | null
  /** Commande de la boutique à facturer : le serveur la relie à la facture. */
  order_id?: number | null
}

export type AdminInvoicePayment = {
  method: PaymentMethodId
  reference: string
  paid_on: string
}

export type InvoiceFormErrors = Partial<Record<'client_name' | 'client_phone' | 'issued_on' | 'lines' | 'discount' | 'delivery_address' | 'delivery_phone' | 'note', string>>

export type InvoiceListQuery = {
  status?: InvoiceStatus
  search?: string
  page?: number
  per_page?: number
}

/* ---------- Messages reçus par le site (formulaire de contact, inscription à la lettre d'information) ---------- */

export type MessageKind = 'contact' | 'newsletter'
export type MessageStatus = 'new' | 'read' | 'answered'

export type AdminMessage = {
  id: number
  kind: MessageKind
  name: string
  email: string
  phone: string
  subject: string
  message: string
  status: MessageStatus
  /** Compte en ligne de la personne qui a écrit (connectée au moment de l'envoi) ; null = visiteur sans compte. */
  account_id: number | null
  /** Date et heure d'envoi (ISO 8601). */
  created_at: string
}

/** Ce que le site envoie (le visiteur ne choisit ni l'état ni la date). */
export type MessageInput = {
  kind: MessageKind
  name: string
  email: string
  phone: string
  subject: string
  message: string
}

export type MessageFormErrors = Partial<Record<'name' | 'email' | 'phone' | 'message', string>>
