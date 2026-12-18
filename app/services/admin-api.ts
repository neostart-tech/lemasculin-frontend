import { SERVICE_CATEGORIES } from '~/types/admin'
import type {
  AdminClient,
  AdminClientInput,
  AdminRole,
  AdminRoleInput,
  AdminTask,
  AdminTaskInput,
  TaskStatus,
  AdminMessage,
  AdminInvoice,
  AdminInvoiceInput,
  AdminInvoicePayment,
  MessageStatus,
  InvoiceListQuery,
  AdminPackage,
  AdminPackageInput,
  AdminProduct,
  AdminProductInput,
  AdminReport,
  AdminReservation,
  AdminReservationInput,
  AdminReservationPatch,
  AdminService,
  AdminServiceInput,
  AdminSubscription,
  AdminSubscriptionInput,
  AdminUser,
  AdminUserInput,
  AdminVisit,
  AdminVisitInput,
  ClientListQuery,
  ClosedDay,
  ClosedDayInput,
  OpeningDay,
  PackageListQuery,
  PackageService,
  Paginated,
  ProductListQuery,
  ReportQuery,
  ReservationListQuery,
  ServiceListQuery,
  SubscriptionListQuery,
  SubscriptionPage,
  VisitListQuery,
  VisitPage
} from '~/types/admin'
import {
  addDemoReservation,
  readDemoReservations,
  writeDemoReservations
} from '~/services/demo-reservations'
import type { DemoReservation } from '~/services/demo-reservations'
import {
  isKnownStatus,
  joinScheduledAt,
  normalizeReservation,
  normalizeReservations,
  splitScheduledAt,
  STAFF_TODAY_ONLY_MESSAGE,
  validateReservationForm
} from '~/utils/reservations'
import type { AdminGalleryInput, AdminGalleryPatch, AdminGalleryPhoto } from '~/types/admin'
import type { ClientBadgeSettings } from '~/types/admin'
import type { AdminReferralTier, AdminReferralTierInput, ClientReferee, ClientReferral } from '~/types/admin'
import { buildRewards, computeDiscount, normalizeReferral, normalizeTier, normalizeTiers, sortTiers, validateTierForm } from '~/utils/referral'
import type { AdminArticle, AdminArticleInput } from '~/types/admin'
import { readDemoMessages, writeDemoMessages } from '~/services/demo-messages'
import { normalizeMessage, normalizeMessageList, sortMessages } from '~/utils/messages'
import type { AdminReview } from '~/types/admin'
import { normalizeReviewList } from '~/utils/reviews'
import { normalizeUser, normalizeUserList, sameEmail, validateUserForm } from '~/utils/users'
import { normalizeRole, normalizeRoleList, roleForApi, validateRoleForm } from '~/utils/roles'
import { normalizeTask, normalizeTaskList, validateTaskForm } from '~/utils/tasks'
import { cleanPermissions } from '~/data/permissions'
import { integrationCategory, integrationFields } from '~/data/integrations'
import type {
  AdminIntegration,
  AdminIntegrationInput,
  AdminIntegrationPatch,
  IntegrationFormValues,
  IntegrationTestInput,
  IntegrationTestResult
} from '~/types/admin'
import {
  cleanSettings,
  integrationForApi,
  integrationToForm,
  maskSecret,
  normalizeIntegration,
  normalizeIntegrationList,
  normalizeTestResult,
  sortIntegrations,
  typedSecrets,
  validateIntegrationForm
} from '~/utils/integrations'
import {
  readMockIntegrations,
  readMockRoles,
  readMockTasks,
  readMockUsers,
  roleOfUser,
  writeMockIntegrations,
  writeMockRoles,
  writeMockTasks,
  writeMockUsers,
  ROLE_MANAGER_ID,
  ROLE_STAFF_ID
} from '~/services/demo-staff'
import { invoiceLineForApi, invoiceTotal, normalizeInvoice, validateInvoiceForm } from '~/utils/invoices'
import { DEFAULT_BADGE_SETTINGS, normalizeBadgeSettings, normalizeClient, normalizeClients, samePhone, validateBadgeSettings, validateClientForm, phoneKey } from '~/utils/clients'
import { cleanAmount, normalizeVisit, normalizeVisits, sumAmounts, validateVisitForm } from '~/utils/visits'
import { buildReport, isValidRange, normalizeReport, type PaidOrder } from '~/utils/reports'
import {
  lastValidDay,
  normalizePackage,
  normalizePackages,
  normalizeSubscription,
  normalizeSubscriptions,
  PACKAGE_LIMITS,
  subscriptionState,
  validatePackageForm,
  validateSubscriptionForm
} from '~/utils/subscriptions'
import { MOCK_REVIEWS_KEY, readDemoReviews } from '~/services/demo-reviews'
import {
  MOCK_BADGES_KEY,
  MOCK_CLIENTS_KEY,
  MOCK_INVOICES_KEY,
  MOCK_REFERRAL_KEY,
  MOCK_SUBSCRIPTIONS_KEY,
  MOCK_VISITS_KEY,
  DEMO_ORDERS_KEY,
  mockReferees,
  mockUsedTiers,
  subscriptionUsage, MOCK_PRODUCTS_KEY } from '~/services/demo-data'
import type { MockClient, StoredSubscription } from '~/services/demo-data'
import {
  mapArticleApiErrors,
  normalizeArticle,
  normalizeArticleList,
  seedArticles,
  validateArticleForm
} from '~/utils/articles'
import {
  mapGalleryApiErrors,
  normalizeGalleryList,
  normalizeGalleryPhoto,
  seedGalleryPhotos,
  srcsetFromVariants,
  validateGalleryForm
} from '~/utils/gallery'
import type { SiteSettings } from '~/types/siteSettings'
import {
  defaultSiteSettings,
  mapSiteApiErrors,
  normalizeSiteSettings,
  prepareSiteSettings,
  validateSiteSettings
} from '~/utils/siteSettings'
import {
  emptyWeek,
  normalizeClosedDays,
  normalizeOpeningHours,
  prepareOpeningHours,
  todayIso,
  validateClosedDayForm,
  isValidIsoDate,
  validateOpeningHours
} from '~/utils/openingHours'

/** Erreur lisible renvoyée par la couche d'API de l'admin (réelle ou simulée). */
export class AdminApiError extends Error {
  status: number
  fieldErrors: Record<string, string[]>

  constructor(message: string, status = 0, fieldErrors: Record<string, string[]> = {}) {
    super(message)
    this.name = 'AdminApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export type AdminProductsApi = {
  list(query?: ProductListQuery): Promise<Paginated<AdminProduct>>
  get(id: number): Promise<AdminProduct>
  create(input: AdminProductInput): Promise<AdminProduct>
  update(id: number, input: Partial<AdminProductInput>): Promise<AdminProduct>
  updateStock(id: number, currentStock: number): Promise<AdminProduct>
  remove(id: number): Promise<void>
}

export type AdminServicesApi = {
  list(query?: ServiceListQuery): Promise<Paginated<AdminService>>
  get(id: number): Promise<AdminService>
  create(input: AdminServiceInput): Promise<AdminService>
  update(id: number, input: Partial<AdminServiceInput>): Promise<AdminService>
  remove(id: number): Promise<void>
}

export type AdminAvailabilityApi = {
  /** Les 7 jours de la semaine, du lundi au dimanche. */
  getOpeningHours(): Promise<OpeningDay[]>
  saveOpeningHours(days: OpeningDay[]): Promise<OpeningDay[]>
  /** Tous les jours fermés, du plus proche au plus lointain. */
  listClosedDays(): Promise<ClosedDay[]>
  closeDay(input: ClosedDayInput): Promise<ClosedDay>
  reopenDay(id: number): Promise<void>
}

export type AdminGalleryApi = {
  /** Toutes les photos, visibles ou non, dans l'ordre d'affichage. */
  list(): Promise<AdminGalleryPhoto[]>
  /** Envoie la photo puis l'ajoute à la galerie. Renvoie null si le serveur ne renvoie pas la photo créée. */
  create(input: AdminGalleryInput): Promise<AdminGalleryPhoto | null>
  /** Renvoie null si le serveur ne renvoie pas la photo modifiée. */
  update(id: number, patch: AdminGalleryPatch): Promise<AdminGalleryPhoto | null>
  /** Nouvel ordre (liste d'identifiants) ; `previous` est l'ordre d'avant, pour n'envoyer que ce qui change. */
  reorder(next: number[], previous: number[]): Promise<void>
  remove(id: number): Promise<void>
}

export type AdminArticlesApi = {
  /** Tous les articles, publiés ou brouillons. */
  list(): Promise<AdminArticle[]>
  /** Renvoie null si le serveur ne renvoie pas l’article créé. */
  create(input: AdminArticleInput): Promise<AdminArticle | null>
  /** Renvoie null si le serveur ne renvoie pas l’article modifié. */
  update(id: number, patch: Partial<AdminArticleInput>): Promise<AdminArticle | null>
  remove(id: number): Promise<void>
}

export type AdminReviewsApi = {
  /** Tous les avis reçus, les plus récents d'abord. */
  list(): Promise<AdminReview[]>
  remove(id: number): Promise<void>
}

export type AdminMessagesApi = {
  /** Messages reçus, les plus récents d'abord. */
  list(): Promise<AdminMessage[]>
  /** « Nouveau », « Lu » ou « Répondu » : renvoie le message à jour. */
  setStatus(id: number, status: MessageStatus): Promise<AdminMessage | null>
  remove(id: number): Promise<void>
}

export type AdminUsersApi = {
  /** Comptes de l'équipe (gérant et employés). */
  list(): Promise<AdminUser[]>
  create(input: AdminUserInput): Promise<AdminUser | null>
  /** Seulement les champs modifiés. Le mot de passe n'est envoyé que s'il est changé. */
  update(id: number, patch: Partial<AdminUserInput>): Promise<AdminUser | null>
  remove(id: number): Promise<void>
}

export type AdminRolesApi = {
  /** Tous les rôles (de départ et créés), avec le nombre de comptes qui les ont. */
  list(): Promise<AdminRole[]>
  create(input: AdminRoleInput): Promise<AdminRole | null>
  /** Seulement les champs modifiés. `is_active` active ou désactive le rôle. Le niveau ne change pas après la création. */
  update(id: number, patch: Partial<Omit<AdminRoleInput, 'level'>>): Promise<AdminRole | null>
  remove(id: number): Promise<void>
}

export type TaskScope = 'mine' | 'all'

export type AdminTaskPatch = Partial<AdminTaskInput> & { status?: TaskStatus }

export type AdminTasksApi = {
  /** `mine` = les tâches de la personne connectée ; `all` = toutes (permission « tasks »). Par défaut : toutes si permis, sinon les siennes. */
  list(query?: { scope?: TaskScope }): Promise<AdminTask[]>
  create(input: AdminTaskInput): Promise<AdminTask | null>
  /** La personne qui a la tâche peut seulement changer son état ; le reste demande la permission « tasks ». */
  update(id: number, patch: AdminTaskPatch): Promise<AdminTask | null>
  remove(id: number): Promise<void>
}

export type AdminIntegrationsApi = {
  /** Tous les services connectés. Les clés ne sont jamais renvoyées : seulement `secret_hints`. */
  list(): Promise<AdminIntegration[]>
  /** Les secrets saisis partent une fois ; le front ne les garde pas. */
  create(input: AdminIntegrationInput): Promise<AdminIntegration | null>
  /** Seulement les champs modifiés. Un secret absent ou vide n'est pas modifié. La catégorie et le fournisseur ne changent pas. */
  update(id: number, patch: AdminIntegrationPatch): Promise<AdminIntegration | null>
  remove(id: number): Promise<void>
  /** Teste la connexion avec les valeurs saisies (rien n'est enregistré). Avec `id`, le serveur complète avec les secrets gardés. */
  test(input: IntegrationTestInput): Promise<IntegrationTestResult>
}

export type AdminClientsApi = {
  list(query?: ClientListQuery): Promise<Paginated<AdminClient>>
  get(id: number): Promise<AdminClient>
  /** Renvoie la fiche créée (l'identifiant sert tout de suite, par exemple pour un passage). */
  create(input: AdminClientInput): Promise<AdminClient>
  update(id: number, patch: Partial<AdminClientInput>): Promise<AdminClient>
}

export type AdminVisitsApi = {
  /** Compte employé : le serveur ne renvoie que les passages du jour, quoi qu'on demande. */
  list(query?: VisitListQuery): Promise<VisitPage>
  create(input: AdminVisitInput): Promise<AdminVisit>
  /** Gérant seulement (403 sinon). */
  remove(id: number): Promise<void>
}

export type AdminReportsApi = {
  /** Gérant seulement (403 sinon). Les chiffres de la période `from` → `to`, bornes comprises. */
  get(query: ReportQuery): Promise<AdminReport>
}

export type AdminPackagesApi = {
  /** Gérant seulement (403 sinon). */
  list(query?: PackageListQuery): Promise<Paginated<AdminPackage>>
  get(id: number): Promise<AdminPackage>
  /** Retourne le forfait créé, ou null si l'API a répondu sans le renvoyer (la création a bien eu lieu). */
  create(input: AdminPackageInput): Promise<AdminPackage | null>
  update(id: number, patch: Partial<AdminPackageInput>): Promise<AdminPackage>
}

export type AdminSubscriptionsApi = {
  /**
   * Gérant : tous les abonnements, avec les montants.
   * Compte employé : seulement les abonnements EN COURS d'un client (`client_id` obligatoire), sans montant ni historique.
   */
  list(query?: SubscriptionListQuery): Promise<SubscriptionPage>
  /** Gérant seulement. */
  get(id: number): Promise<AdminSubscription>
  /** Gérant seulement. Retourne l'abonnement créé, ou null si l'API a répondu sans le renvoyer. */
  create(input: AdminSubscriptionInput): Promise<AdminSubscription | null>
  /** Gérant seulement : change la note. */
  update(id: number, patch: { note: string }): Promise<AdminSubscription>
  /** Gérant seulement : annule l'abonnement (il reste dans l'historique). */
  cancel(id: number): Promise<AdminSubscription>
}

export type AdminReferralApi = {
  /** Les paliers, du plus bas au plus haut. Lisible par le gérant et l'équipe (pour proposer la réduction à la caisse). */
  listTiers(): Promise<AdminReferralTier[]>
  /** Gérant seulement (403 sinon). 422 si un palier existe déjà pour ce nombre de clients. */
  createTier(input: AdminReferralTierInput): Promise<AdminReferralTier>
  /** Gérant seulement (403 sinon). */
  updateTier(id: number, input: AdminReferralTierInput): Promise<AdminReferralTier>
  /** Gérant seulement (403 sinon). Les réductions déjà accordées restent dans les passages. */
  removeTier(id: number): Promise<void>
  /** Le parrainage d'un client : qui l'a parrainé, qui il a parrainé, et ses réductions (calculées par le serveur). */
  forClient(clientId: number): Promise<ClientReferral>
}

export type AdminClientBadgesApi = {
  /** Les seuils des badges (lisibles par le gérant et l'équipe). */
  get(): Promise<ClientBadgeSettings>
  /** Gérant seulement (403 sinon). */
  save(settings: ClientBadgeSettings): Promise<ClientBadgeSettings>
}

export type AdminSiteApi = {
  get(): Promise<SiteSettings>
  save(settings: SiteSettings): Promise<SiteSettings>
}

/** Facturation : réservée au gérant (403 sinon). Contrat proposé, à valider avec l'API. */
export type AdminInvoicesApi = {
  list(query?: InvoiceListQuery): Promise<Paginated<AdminInvoice>>
  get(id: number): Promise<AdminInvoice>
  create(input: AdminInvoiceInput): Promise<AdminInvoice>
  /** Enregistre le paiement d'une facture « à payer ». */
  pay(id: number, payment: AdminInvoicePayment): Promise<AdminInvoice>
  /** Note la remise du colis ou des produits au client. */
  /** Possible seulement tant que la facture n'est pas payée. */
  cancel(id: number): Promise<AdminInvoice>
}

export type AdminReservationsApi = {
  list(query?: ReservationListQuery): Promise<Paginated<AdminReservation>>
  get(id: number): Promise<AdminReservation>
  /** Retourne le rendez-vous créé, ou null si l'API a répondu sans le renvoyer (la création a bien eu lieu). */
  create(input: AdminReservationInput): Promise<AdminReservation | null>
  update(id: number, patch: AdminReservationPatch): Promise<AdminReservation>
  /**
   * Renvoie le SMS « votre rendez-vous est enregistré » à la cliente (PROPOSITION : POST /admin/reservations/{id}/notify).
   * En démonstration, rien n'est envoyé. Renvoie le rendez-vous à jour (état du SMS).
   */
  notify(id: number): Promise<AdminReservation>
}

/** Formats d'image acceptés dans le formulaire. La taille maximale est provisoire (à fixer avec le back). */
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_IMAGE_MB = 5

function validateProductInput(input: Partial<AdminProductInput>, partial: boolean) {
  const errors: Record<string, string[]> = {}

  if (!partial || input.name !== undefined) {
    if (!String(input.name ?? '').trim()) {
      errors.name = ['Le nom du produit est obligatoire.']
    }
  }

  if (!partial || input.unit_price !== undefined) {
    const price = Number(input.unit_price)
    if (String(input.unit_price ?? '').trim() === '' || !Number.isFinite(price) || price < 0) {
      errors.unit_price = ['Le prix doit être un nombre égal ou supérieur à 0.']
    }
  }

  if (!partial || input.current_stock !== undefined) {
    const stock = Number(input.current_stock)
    if (!Number.isInteger(stock) || stock < 0) {
      errors.current_stock = ['Le stock doit être un nombre entier égal ou supérieur à 0.']
    }
  }

  if (Object.keys(errors).length) {
    throw new AdminApiError('Les informations saisies sont incomplètes ou incorrectes.', 422, errors)
  }
}

const IMAGE_POSITION_PATTERN = /^\d{1,3}% \d{1,3}%$/

function validateServiceInput(input: Partial<AdminServiceInput>, partial: boolean) {
  const errors: Record<string, string[]> = {}

  if (!partial || input.name !== undefined) {
    if (!String(input.name ?? '').trim()) {
      errors.name = ['Le nom du soin est obligatoire.']
    }
  }

  if (!partial || input.description !== undefined) {
    if (!String(input.description ?? '').trim()) {
      errors.description = ['La description est obligatoire (une ou deux phrases).']
    }
  }

  if (!partial || input.category !== undefined) {
    if (!SERVICE_CATEGORIES.some(category => category.id === input.category)) {
      errors.category = ['Choisissez une catégorie.']
    }
  }

  // Prix vide = « Tarif sur demande ». Un prix renseigné doit être supérieur à 0 (0 ne veut pas dire gratuit).
  if (input.price !== undefined) {
    const text = String(input.price).trim()
    if (text !== '' && (!Number.isFinite(Number(text)) || Number(text) <= 0)) {
      errors.price = ['Indiquez un prix supérieur à 0, ou laissez vide pour « Tarif sur demande ».']
    }
  }

  if (!partial || input.duration_minutes !== undefined) {
    const minutes = Number(input.duration_minutes)
    if (!Number.isInteger(minutes) || minutes < 5 || minutes > 600) {
      errors.duration_minutes = ['La durée doit être un nombre entier de minutes, entre 5 et 600.']
    }
  }

  if (input.position !== undefined && (!Number.isInteger(input.position) || input.position < 1)) {
    errors.position = ['L’ordre d’affichage doit être un nombre entier supérieur ou égal à 1.']
  }

  if (input.image_position !== undefined && !IMAGE_POSITION_PATTERN.test(input.image_position)) {
    errors.image_position = ['Le cadrage de la photo est invalide.']
  }

  if (Object.keys(errors).length) {
    throw new AdminApiError('Les informations saisies sont incomplètes ou incorrectes.', 422, errors)
  }
}

/* -------------------------------------------------------------------------- */
/* Version réelle : appelle l'API selon le contrat (routes /admin/products).   */
/* -------------------------------------------------------------------------- */

/** Appel HTTP commun aux routes admin (en-têtes d'authentification, erreurs lisibles). */
function createCaller() {
  const config = useRuntimeConfig()
  const { authHeaders } = useAuth()
  const base = String(config.public.apiBaseUrl)

  function headers() {
    const result: Record<string, string> = { ...authHeaders() }
    // Le type de contenu est choisi automatiquement (JSON ou formulaire avec fichier).
    delete result['Content-Type']
    return result
  }

  async function call<T>(path: string, options: Record<string, unknown> = {}): Promise<T> {
    try {
      return await ($fetch as (url: string, options: Record<string, unknown>) => Promise<T>)(
        `${base}${path}`,
        { ...options, headers: headers() }
      )
    } catch (error: unknown) {
      const err = error as {
        data?: { message?: string; errors?: Record<string, string[]> }
        statusCode?: number
        status?: number
      }
      throw new AdminApiError(
        err?.data?.message || 'Le serveur ne répond pas pour le moment.',
        err?.statusCode ?? err?.status ?? 0,
        err?.data?.errors ?? {}
      )
    }
  }

  return call
}

function createRealProductsApi(): AdminProductsApi {
  const call = createCaller()

  function toBody(input: Partial<AdminProductInput>): FormData | Record<string, unknown> {
    const fields: Record<string, unknown> = {}
    if (input.name !== undefined) fields.name = input.name.trim()
    if (input.category !== undefined) fields.category = input.category.trim()
    if (input.brand !== undefined) fields.brand = input.brand.trim()
    if (input.description !== undefined) fields.description = input.description.trim()
    if (input.unit_price !== undefined) fields.unit_price = String(input.unit_price)
    if (input.current_stock !== undefined) fields.current_stock = input.current_stock
    if (input.is_active !== undefined) fields.is_active = input.is_active
    if (input.remove_image) fields.remove_image = true

    if (!input.image) return fields

    const form = new FormData()
    for (const [key, value] of Object.entries(fields)) {
      form.append(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value))
    }
    form.append('image', input.image)
    return form
  }

  return {
    list: query => call<Paginated<AdminProduct>>('/admin/products', { method: 'GET', query }),
    get: id => call<AdminProduct>(`/admin/products/${id}`, { method: 'GET' }),
    create: input => call<AdminProduct>('/admin/products', { method: 'POST', body: toBody(input) }),
    update: (id, input) => call<AdminProduct>(`/admin/products/${id}`, { method: 'PATCH', body: toBody(input) }),
    updateStock: (id, currentStock) =>
      call<AdminProduct>(`/admin/products/${id}/stock`, { method: 'PATCH', body: { current_stock: currentStock } }),
    remove: async id => {
      await call<unknown>(`/admin/products/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Version simulée : données gardées dans ce navigateur, au format du contrat. */
/* Active seulement avec NUXT_PUBLIC_ADMIN_MOCK=true.                          */
/* -------------------------------------------------------------------------- */

const MOCK_STORAGE_KEY = MOCK_PRODUCTS_KEY

// Aucun produit de démonstration : rien n'est inventé. Le gérant ajoute les produits du Masculin depuis la page Boutique de l'admin.
const MOCK_SEED: AdminProduct[] = []

function pause(ms = 140) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

function readMock<T>(key: string, seed: T[]): T[] {
  if (!import.meta.client) return structuredClone(seed)

  try {
    const raw = localStorage.getItem(key)
    if (raw) {
      const parsed = JSON.parse(raw) as T[]
      if (Array.isArray(parsed)) return parsed
    }
  } catch {
    // Données illisibles : on repart des exemples.
  }

  writeMock(key, seed)
  return structuredClone(seed)
}

function writeMock<T>(key: string, items: T[]) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(key, JSON.stringify(items))
  } catch {
    throw new AdminApiError('Le navigateur n’a plus de place pour enregistrer cette image.', 507)
  }
}

const readMockStore = () => readMock<AdminProduct>(MOCK_STORAGE_KEY, MOCK_SEED)
const writeMockStore = (items: AdminProduct[]) => writeMock(MOCK_STORAGE_KEY, items)

/** Réduit la photo choisie (800 px maximum) pour la garder dans le navigateur en mode simulé. */
async function fileToDataUrl(file: File, maxSide = 800): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (!context) throw new AdminApiError('Cette image ne peut pas être lue.', 422, { image: ['Image illisible.'] })
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL('image/webp', 0.82)
}

function createMockProductsApi(): AdminProductsApi {
  function findIndex(items: AdminProduct[], id: number) {
    const index = items.findIndex(item => item.id === id)
    if (index === -1) throw new AdminApiError('Ce produit n’existe pas ou a été supprimé.', 404)
    return index
  }

  return {
    async list(query = {}) {
      await pause()
      const search = (query.search ?? '').trim().toLowerCase()
      const perPage = Math.max(1, query.per_page ?? 10)

      let items = readMockStore()
      if (search) {
        items = items.filter(item =>
          [item.name, item.brand ?? '', item.sku, item.category ?? '']
            .some(value => value.toLowerCase().includes(search))
        )
      }
      if (query.category) items = items.filter(item => item.category === query.category)
      if (query.availability === 'visible') items = items.filter(item => item.is_active)
      if (query.availability === 'hidden') items = items.filter(item => !item.is_active)
      if (query.availability === 'out') items = items.filter(item => item.is_active && item.current_stock <= 0)

      items.sort((a, b) => a.name.localeCompare(b.name, 'fr'))

      const total = items.length
      const lastPage = Math.max(1, Math.ceil(total / perPage))
      const page = Math.min(Math.max(1, query.page ?? 1), lastPage)

      return {
        data: items.slice((page - 1) * perPage, page * perPage),
        meta: { current_page: page, last_page: lastPage, per_page: perPage, total }
      }
    },

    async get(id) {
      await pause()
      const items = readMockStore()
      return items[findIndex(items, id)] as AdminProduct
    },

    async create(input) {
      await pause()
      validateProductInput(input, false)
      const items = readMockStore()
      const nextId = items.reduce((max, item) => Math.max(max, item.id), 0) + 1

      const product: AdminProduct = {
        id: nextId,
        name: input.name.trim(),
        category: input.category.trim() || null,
        brand: input.brand.trim() || null,
        description: input.description.trim() || null,
        sku: `SAB-${String(nextId).padStart(4, '0')}`,
        current_stock: Number(input.current_stock),
        unit_price: String(Number(input.unit_price)),
        is_active: input.is_active,
        status: 'actif',
        image: input.image ? await fileToDataUrl(input.image) : null
      }

      items.push(product)
      writeMockStore(items)
      return product
    },

    async update(id, input) {
      await pause()
      validateProductInput(input, true)
      const items = readMockStore()
      const index = findIndex(items, id)
      const current = items[index] as AdminProduct
      const next: AdminProduct = { ...current }

      if (input.name !== undefined) next.name = input.name.trim()
      if (input.category !== undefined) next.category = input.category.trim() || null
      if (input.brand !== undefined) next.brand = input.brand.trim() || null
      if (input.description !== undefined) next.description = input.description.trim() || null
      if (input.unit_price !== undefined) next.unit_price = String(Number(input.unit_price))
      if (input.current_stock !== undefined) next.current_stock = Number(input.current_stock)
      if (input.is_active !== undefined) next.is_active = input.is_active
      if (input.remove_image) next.image = null
      if (input.image) next.image = await fileToDataUrl(input.image)

      items[index] = next
      writeMockStore(items)
      return next
    },

    async updateStock(id, currentStock) {
      await pause(80)
      validateProductInput({ current_stock: currentStock }, true)
      const items = readMockStore()
      const index = findIndex(items, id)
      const next: AdminProduct = { ...(items[index] as AdminProduct), current_stock: Number(currentStock) }
      items[index] = next
      writeMockStore(items)
      return next
    },

    async remove(id) {
      await pause()
      const items = readMockStore()
      const index = findIndex(items, id)
      items.splice(index, 1)
      writeMockStore(items)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Soins : version réelle (routes /admin/services du contrat)                  */
/* -------------------------------------------------------------------------- */

function createRealServicesApi(): AdminServicesApi {
  const call = createCaller()

  function toBody(input: Partial<AdminServiceInput>): FormData | Record<string, unknown> {
    const fields: Record<string, unknown> = {}
    if (input.name !== undefined) fields.name = input.name.trim()
    if (input.description !== undefined) fields.description = input.description.trim()
    if (input.category !== undefined) fields.category = input.category
    if (input.price !== undefined) fields.price = String(input.price).trim()
    if (input.duration_minutes !== undefined) fields.duration_minutes = input.duration_minutes
    if (input.featured !== undefined) fields.featured = input.featured
    if (input.is_active !== undefined) fields.is_active = input.is_active
    if (input.image_alt !== undefined) fields.image_alt = input.image_alt.trim()
    if (input.image_position !== undefined) fields.image_position = input.image_position
    if (input.position !== undefined) fields.position = input.position
    if (input.remove_image) fields.remove_image = true

    if (!input.image) {
      // En JSON, un prix vide s'envoie en null (« Tarif sur demande »).
      if (fields.price === '') fields.price = null
      return fields
    }

    const form = new FormData()
    for (const [key, value] of Object.entries(fields)) {
      form.append(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value))
    }
    form.append('image', input.image)
    return form
  }

  return {
    list: query => call<Paginated<AdminService>>('/admin/services', { method: 'GET', query }),
    get: id => call<AdminService>(`/admin/services/${id}`, { method: 'GET' }),
    create: input => call<AdminService>('/admin/services', { method: 'POST', body: toBody(input) }),
    update: (id, input) => call<AdminService>(`/admin/services/${id}`, { method: 'PATCH', body: toBody(input) }),
    remove: async id => {
      await call<unknown>(`/admin/services/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Soins : version simulée (mode démonstration)                                */
/* -------------------------------------------------------------------------- */

const MOCK_SERVICES_KEY = 'masc-admin-mock-services'

// Les six soins écrits dans le code du site (noms et descriptions du site actuel du Masculin, identifiants 1 à 6).
// Aucun prix : le site affiche « Tarif sur demande » tant que le salon n'en a pas saisi. Les durées sont des valeurs d'exemple de la démonstration.
const MOCK_SERVICES_SEED: AdminService[] = [
  {
    id: 1, name: 'Coupe Signature', slug: 'coupe-signature', category: 'coiffure', price: null, duration_minutes: 45,
    description: 'Une coupe personnalisée adaptée à votre morphologie et à votre style par nos maîtres coiffeurs.',
    featured: true, is_active: true, position: 1,
    image: '/images/attente/interieur-bois-1200.webp', image_alt: 'Photo d’illustration : intérieur d’un salon de coiffure pour homme (en attente des photos du salon)', image_position: '50% 50%'
  },
  {
    id: 2, name: 'Taille de Barbe', slug: 'taille-de-barbe', category: 'barbe', price: null, duration_minutes: 30,
    description: 'Sculpture précise aux ciseaux et tondeuse, finitions au rasoir et application d’huiles essentielles.',
    featured: true, is_active: true, position: 2,
    image: '/images/attente/interieur-vert-750.webp', image_alt: 'Photo d’illustration : intérieur d’un salon de coiffure pour homme (en attente des photos du salon)', image_position: '50% 50%'
  },
  {
    id: 3, name: 'Rasage Classique', slug: 'rasage-classique', category: 'barbe', price: null, duration_minutes: 30,
    description: 'Le rituel traditionnel au coupe-chou avec serviettes chaudes pour une peau incroyablement lisse.',
    featured: false, is_active: true, position: 3,
    image: '/images/masculin/tablier-1320.webp', image_alt: 'Tablier du salon, logo Le Masculin by Sab', image_position: '50% 50%'
  },
  {
    id: 4, name: 'Soin du Visage', slug: 'soin-du-visage', category: 'visage', price: null, duration_minutes: 45,
    description: 'Nettoyage profond, gommage et hydratation intense pour une peau masculine rafraîchie.',
    featured: false, is_active: true, position: 4,
    image: '/images/masculin/salon-cuir-1320.webp', image_alt: 'Fauteuils en cuir de l’espace d’accueil du Masculin', image_position: '50% 60%'
  },
  {
    id: 5, name: 'L’Expérience Royale', slug: 'experience-royale', category: 'forfait', price: null, duration_minutes: 90,
    description: 'Le forfait ultime incluant coupe premium, taille de barbe complète et massage crânien.',
    featured: true, is_active: true, position: 5,
    image: '/images/masculin/accueil-1320.webp', image_alt: 'Le salon Le Masculin vu depuis l’accueil', image_position: '50% 50%'
  },
  {
    id: 6, name: 'Coloration Barbe', slug: 'coloration-barbe', category: 'barbe', price: null, duration_minutes: 45,
    description: 'Uniformisez votre barbe et camouflez les poils blancs avec un résultat naturel et discret.',
    featured: false, is_active: true, position: 6,
    image: '/images/masculin/fauteuils-1320.webp', image_alt: 'Postes de coiffure du salon Le Masculin', image_position: '50% 55%'
  }
]

function slugify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'soin'
}

function createMockServicesApi(): AdminServicesApi {
  const read = () => readMock<AdminService>(MOCK_SERVICES_KEY, MOCK_SERVICES_SEED)
  const write = (items: AdminService[]) => writeMock(MOCK_SERVICES_KEY, items)

  function findIndex(items: AdminService[], id: number) {
    const index = items.findIndex(item => item.id === id)
    if (index === -1) throw new AdminApiError('Ce soin n’existe pas ou a été supprimé.', 404)
    return index
  }

  function uniqueSlug(items: AdminService[], name: string, ignoreId?: number) {
    const base = slugify(name)
    let slug = base
    let n = 2
    while (items.some(item => item.slug === slug && item.id !== ignoreId)) {
      slug = `${base}-${n++}`
    }
    return slug
  }

  return {
    async list(query = {}) {
      await pause()
      const search = (query.search ?? '').trim().toLowerCase()
      const perPage = Math.max(1, query.per_page ?? 10)

      let items = read()
      if (search) {
        items = items.filter(item => [item.name, item.description].some(value => value.toLowerCase().includes(search)))
      }
      if (query.category) items = items.filter(item => item.category === query.category)
      if (query.availability === 'visible') items = items.filter(item => item.is_active)
      if (query.availability === 'hidden') items = items.filter(item => !item.is_active)

      items.sort((a, b) => a.position - b.position || a.name.localeCompare(b.name, 'fr'))

      const total = items.length
      const lastPage = Math.max(1, Math.ceil(total / perPage))
      const page = Math.min(Math.max(1, query.page ?? 1), lastPage)

      return {
        data: items.slice((page - 1) * perPage, page * perPage),
        meta: { current_page: page, last_page: lastPage, per_page: perPage, total }
      }
    },

    async get(id) {
      await pause()
      const items = read()
      return items[findIndex(items, id)] as AdminService
    },

    async create(input) {
      await pause()
      validateServiceInput(input, false)
      const items = read()

      const service: AdminService = {
        id: items.reduce((max, item) => Math.max(max, item.id), 23) + 1,
        name: input.name.trim(),
        slug: uniqueSlug(items, input.name),
        description: input.description.trim(),
        price: String(input.price).trim() === '' ? null : String(Number(input.price)),
        duration_minutes: Number(input.duration_minutes),
        category: input.category,
        featured: input.featured,
        is_active: input.is_active,
        image: input.image ? await fileToDataUrl(input.image) : null,
        image_alt: input.image_alt.trim() || null,
        image_position: input.image_position,
        position: items.reduce((max, item) => Math.max(max, item.position), 0) + 1
      }

      items.push(service)
      write(items)
      return service
    },

    async update(id, input) {
      await pause()
      validateServiceInput(input, true)
      const items = read()
      const index = findIndex(items, id)
      const next: AdminService = { ...(items[index] as AdminService) }

      if (input.name !== undefined) {
        next.name = input.name.trim()
        next.slug = uniqueSlug(items, next.name, id)
      }
      if (input.description !== undefined) next.description = input.description.trim()
      if (input.category !== undefined) next.category = input.category
      if (input.price !== undefined) next.price = String(input.price).trim() === '' ? null : String(Number(input.price))
      if (input.duration_minutes !== undefined) next.duration_minutes = Number(input.duration_minutes)
      if (input.featured !== undefined) next.featured = input.featured
      if (input.is_active !== undefined) next.is_active = input.is_active
      if (input.image_alt !== undefined) next.image_alt = input.image_alt.trim() || null
      if (input.image_position !== undefined) next.image_position = input.image_position
      if (input.position !== undefined) next.position = Number(input.position)
      if (input.remove_image) next.image = null
      if (input.image) next.image = await fileToDataUrl(input.image)

      items[index] = next
      write(items)
      return next
    },

    async remove(id) {
      await pause()
      const items = read()
      const index = findIndex(items, id)
      items.splice(index, 1)
      write(items)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Disponibilités : version réelle (routes /admin/opening-hours et             */
/* /admin/closed-days du contrat)                                              */
/* -------------------------------------------------------------------------- */

function createRealAvailabilityApi(): AdminAvailabilityApi {
  const call = createCaller()

  // Une réponse illisible ne doit jamais devenir « semaine fermée » : le gérant pourrait l'enregistrer par-dessus ses vrais horaires.
  function readHours(payload: unknown): OpeningDay[] {
    const hours = normalizeOpeningHours(payload)
    if (!hours) throw new AdminApiError('Les horaires reçus du serveur sont illisibles. Réessayez dans un instant.', 502)
    return hours
  }

  return {
    async getOpeningHours() {
      return readHours(await call<unknown>('/admin/opening-hours', { method: 'GET' }))
    },

    async saveOpeningHours(days) {
      const body = { days: prepareOpeningHours(days) }
      const response = await call<unknown>('/admin/opening-hours', { method: 'PUT', body })
      // Si la réponse ne renvoie pas les horaires, on garde ce qui vient d'être accepté.
      return normalizeOpeningHours(response) ?? body.days
    },

    async listClosedDays() {
      const list = normalizeClosedDays(await call<unknown>('/admin/closed-days', { method: 'GET' }))
      if (!list) throw new AdminApiError('La liste des jours fermés reçue du serveur est illisible.', 502)
      return list
    },

    async closeDay(input) {
      const response = await call<unknown>('/admin/closed-days', {
        method: 'POST',
        body: { date: input.date, reason: input.reason.trim() }
      })

      const record = (response && typeof response === 'object' ? response : {}) as Record<string, unknown>
      const created = normalizeClosedDays([record.closed_day ?? record.data ?? record])?.[0]

      return created ?? { id: 0, date: input.date, reason: input.reason.trim() }
    },

    async reopenDay(id) {
      await call<unknown>(`/admin/closed-days/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Disponibilités : version démonstration (navigateur, aucune API)             */
/* -------------------------------------------------------------------------- */

const MOCK_HOURS_KEY = 'masc-admin-mock-hours'
const MOCK_CLOSED_DAYS_KEY = 'masc-admin-mock-closed-days'

/**
 * Horaires de départ de la démonstration : lundi au samedi de 9 h à 19 h, dimanche fermé.
 * Ce sont ceux de l'ancien site et de la page Réservation actuelle ; à remplacer par les vrais horaires du salon.
 */
function demoWeek(): OpeningDay[] {
  return emptyWeek().map(day => (day.day_of_week <= 6 ? { ...day, is_open: true, ranges: [{ start: '09:00', end: '19:00' }] } : day))
}

function createMockAvailabilityApi(): AdminAvailabilityApi {
  const readClosed = () => readMock<ClosedDay>(MOCK_CLOSED_DAYS_KEY, [])
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))

  return {
    async getOpeningHours() {
      await pause()
      return normalizeOpeningHours(readMock<OpeningDay>(MOCK_HOURS_KEY, demoWeek())) ?? demoWeek()
    },

    async saveOpeningHours(days) {
      await pause()
      const errors = validateOpeningHours(days)

      if (Object.keys(errors).length) {
        throw new AdminApiError('Les horaires saisis sont incorrects.', 422, Object.fromEntries(Object.entries(errors).map(([day, message]) => [`day_${day}`, [message]])))
      }

      const prepared = prepareOpeningHours(days)
      writeMock(MOCK_HOURS_KEY, prepared)
      return prepared
    },

    async listClosedDays() {
      await pause()
      return readClosed()
    },

    async closeDay(input) {
      await pause()
      const errors = validateClosedDayForm({ date: input.date, until: '', reason: input.reason }, todayIso())

      if (Object.keys(errors).length) {
        throw new AdminApiError('Ce jour ne peut pas être fermé.', 422, Object.fromEntries(Object.entries(errors).map(([field, message]) => [field, [message as string]])))
      }

      const items = readClosed()

      if (items.some(item => item.date === input.date)) {
        throw new AdminApiError('Ce jour est déjà fermé.', 422, { date: ['Ce jour est déjà fermé.'] })
      }

      const created: ClosedDay = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        date: input.date,
        reason: input.reason.trim()
      }

      writeMock(MOCK_CLOSED_DAYS_KEY, [...items, created])
      return created
    },

    async reopenDay(id) {
      await pause()
      const items = readClosed()
      if (!items.some(item => item.id === id)) throw new AdminApiError('Ce jour fermé n’existe plus.', 404)
      writeMock(MOCK_CLOSED_DAYS_KEY, items.filter(item => item.id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Rendez-vous : version réelle (routes /admin/reservations du contrat)        */
/* -------------------------------------------------------------------------- */

function unreadable(): never {
  throw new AdminApiError('La réponse du serveur est illisible. Réessayez dans un instant.', 502)
}

function createRealReservationsApi(): AdminReservationsApi {
  const call = createCaller()

  const get = async (id: number) => normalizeReservation(await call<unknown>(`/admin/reservations/${id}`, { method: 'GET' })) ?? unreadable()

  return {
    async list(query = {}) {
      const params: Record<string, string | number> = {}
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') params[key] = value as string | number
      }

      const payload = await call<unknown>('/admin/reservations', { method: 'GET', query: params })
      return normalizeReservations(payload, query.per_page) ?? unreadable()
    },

    get,

    async create(input) {
      const body: Record<string, unknown> = {
        service_id: input.service_id,
        date: input.date,
        time: input.time,
        nom: input.nom.trim(),
        tel: input.tel.trim()
      }
      if (input.note?.trim()) body.note = input.note.trim()
      if (input.status) body.status = input.status
      if (input.staff_id) body.staff_id = input.staff_id

      return normalizeReservation(await call<unknown>('/admin/reservations', { method: 'POST', body }))
    },

    async update(id, patch) {
      const response = await call<unknown>(`/admin/reservations/${id}`, { method: 'PATCH', body: patch })
      // Si l'API répond « OK » sans renvoyer le rendez-vous, on le relit plutôt que d'afficher une valeur périmée.
      return normalizeReservation(response) ?? get(id)
    },

    async notify(id) {
      await call<unknown>(`/admin/reservations/${id}/notify`, { method: 'POST' })
      // Le serveur donne l'état du SMS dans le rendez-vous : on le relit.
      return get(id)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Rendez-vous : version simulée (mode démonstration)                          */
/* -------------------------------------------------------------------------- */

function createMockReservationsApi(): AdminReservationsApi {
  const { user: me } = useAuth()
  const servicesApi = createMockServicesApi()
  const read = () => readDemoReservations()
  const write = (items: DemoReservation[]) => writeDemoReservations(items)
  const isAdmin = () => me.value?.role === 'admin'

  // Compte employé : seulement le jour en cours (la vraie protection est côté serveur).
  function assertVisible(item: DemoReservation) {
    if (isAdmin()) return
    if ((splitScheduledAt(item.scheduled_at)?.date ?? '') !== todayIso()) throw new AdminApiError(STAFF_TODAY_ONLY_MESSAGE, 403)
  }

  function toResult(item: DemoReservation): AdminReservation {
    return { ...item }
  }

  /** Comptes de l'équipe (gérant et employés) : un rendez-vous peut être affecté à l'un d'eux. */
  const staffMembers = () => readMockUsers()

  /** Coiffeur à affecter : doit exister ; l’employé ne peut s'affecter que lui-même (ou retirer l'affectation). */
  function resolveStaff(staffId: number | null | undefined): { staff_id: number | null; staff_name: string | null } {
    if (staffId === null || staffId === undefined) return { staff_id: null, staff_name: null }
    if (!isAdmin() && staffId !== me.value?.id) throw new AdminApiError('Seul le gérant peut affecter un rendez-vous à une autre personne.', 403)
    const member = staffMembers().find(item => item.id === staffId)
    if (!member) fieldErrors({ staff_id: 'Ce coiffeur n’existe plus.' })
    return { staff_id: member.id, staff_name: member.name }
  }

  function findIndex(items: DemoReservation[], id: number) {
    const index = items.findIndex(item => item.id === id)
    if (index === -1) throw new AdminApiError('Ce rendez-vous n’existe pas ou a été supprimé.', 404)
    return index
  }

  function fieldErrors(errors: Record<string, string | undefined>): never {
    const mapped: Record<string, string[]> = {}
    for (const [key, message] of Object.entries(errors)) {
      if (message) mapped[key] = [message]
    }
    throw new AdminApiError('Les informations saisies sont incomplètes ou incorrectes.', 422, mapped)
  }

  return {
    async list(query = {}) {
      await pause()
      const search = (query.search ?? '').trim().toLowerCase()
      const searchDigits = search.replace(/\D/g, '')
      const perPage = Math.max(1, query.per_page ?? 10)

      // Compte employé : la liste est limitée à aujourd'hui, quoi que la page demande (même avec une recherche).
      const today = todayIso()
      const from = isAdmin() ? query.from : today
      const to = isAdmin() ? query.to : today

      let items = read()
      if (from) items = items.filter(item => (splitScheduledAt(item.scheduled_at)?.date ?? '') >= from)
      if (to) items = items.filter(item => (splitScheduledAt(item.scheduled_at)?.date ?? '') <= to)
      if (query.status) items = items.filter(item => item.status === query.status)
      if (query.service_id) items = items.filter(item => item.service_id === query.service_id)
      if (search) {
        items = items.filter(item =>
          item.nom.toLowerCase().includes(search)
          || item.service_name.toLowerCase().includes(search)
          || (searchDigits.length >= 3 && item.tel.replace(/\D/g, '').includes(searchDigits))
        )
      }

      const direction = query.order === 'desc' ? -1 : 1
      items = [...items].sort((a, b) => direction * a.scheduled_at.localeCompare(b.scheduled_at))

      const total = items.length
      const lastPage = Math.max(1, Math.ceil(total / perPage))
      const currentPage = Math.min(Math.max(1, query.page ?? 1), lastPage)

      return {
        data: items.slice((currentPage - 1) * perPage, currentPage * perPage).map(toResult),
        meta: { current_page: currentPage, last_page: lastPage, per_page: perPage, total }
      }
    },

    async get(id) {
      await pause()
      const items = read()
      const found = items[findIndex(items, id)] as DemoReservation
      assertVisible(found)
      return toResult(found)
    },

    async create(input) {
      await pause()
      const errors = validateReservationForm({
        service_id: input.service_id,
        date: input.date,
        time: input.time,
        nom: input.nom,
        tel: input.tel,
        note: input.note ?? ''
      })
      if (Object.keys(errors).length) fieldErrors({ ...errors })

      const service = await servicesApi.get(input.service_id).catch(() => null)
      if (!service) fieldErrors({ service_id: 'Ce soin n’existe plus. Choisissez-en un autre.' })
      const staff = resolveStaff(input.staff_id)

      return toResult(addDemoReservation({
        ...staff,
        service_id: service.id,
        service_name: service.name,
        duration_minutes: service.duration_minutes,
        total_price: service.price,
        date: input.date,
        time: input.time,
        nom: input.nom,
        tel: input.tel,
        note: input.note,
        status: input.status ?? 'confirmed'
      }))
    },

    async update(id, patch) {
      await pause()
      const items = read()
      const index = findIndex(items, id)
      const current = items[index] as DemoReservation
      assertVisible(current)
      const errors: Record<string, string | undefined> = {}

      if (patch.status !== undefined && !isKnownStatus(patch.status)) errors.status = 'Ce statut n’existe pas.'

      const parts = splitScheduledAt(current.scheduled_at)
      const date = patch.date ?? parts?.date ?? ''
      const time = patch.time ?? parts?.time ?? ''

      if (patch.date !== undefined || patch.time !== undefined) {
        const check = validateReservationForm({ service_id: current.service_id, date, time, nom: current.nom, tel: current.tel, note: '' }, { requireIdentity: false })
        errors.date = check.date
        errors.time = check.time
      }
      if (patch.note !== undefined) {
        errors.note = validateReservationForm({ service_id: current.service_id, date, time, nom: current.nom, tel: current.tel, note: patch.note }, { requireIdentity: false }).note
      }
      if (Object.values(errors).some(Boolean)) fieldErrors(errors)
      const staff = patch.staff_id !== undefined ? resolveStaff(patch.staff_id) : null

      const updated: DemoReservation = {
        ...current,
        ...(staff ?? {}),
        status: patch.status ?? current.status,
        scheduled_at: patch.date !== undefined || patch.time !== undefined ? joinScheduledAt(date, time) : current.scheduled_at,
        note: patch.note !== undefined ? (patch.note.trim() || null) : current.note
      }

      items[index] = updated
      write(items)
      return toResult(updated)
    },

    async notify(id) {
      await pause()
      const items = read()
      const found = items[findIndex(items, id)] as DemoReservation
      assertVisible(found)
      // Démonstration : aucun SMS n'est réellement envoyé (c'est le serveur qui le fera, avec un fournisseur de SMS).
      return toResult(found)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Infos du site : version réelle (GET / PUT /admin/site du contrat)           */
/* -------------------------------------------------------------------------- */

function createRealClientBadgesApi(): AdminClientBadgesApi {
  const call = createCaller()

  return {
    async get() {
      const settings = normalizeBadgeSettings(await call<unknown>('/admin/client-badges', { method: 'GET' }))
      if (!settings) throw new AdminApiError('Les réglages reçus du serveur sont illisibles. Réessayez dans un instant.', 502)
      return settings
    },

    async save(settings) {
      const body = { loyal_min_visits: Number(settings.loyal_min_visits), vip_min_visits: Number(settings.vip_min_visits) }
      const response = await call<unknown>('/admin/client-badges', { method: 'PUT', body })
      return normalizeBadgeSettings(response) ?? body
    }
  }
}

function createMockClientBadgesApi(): AdminClientBadgesApi {
  const { user: me } = useAuth()

  function read(): ClientBadgeSettings {
    if (!import.meta.client) return { ...DEFAULT_BADGE_SETTINGS }

    try {
      const raw = window.localStorage.getItem(MOCK_BADGES_KEY)
      return (raw ? normalizeBadgeSettings(JSON.parse(raw)) : null) ?? { ...DEFAULT_BADGE_SETTINGS }
    } catch {
      return { ...DEFAULT_BADGE_SETTINGS }
    }
  }

  return {
    async get() {
      await pause()
      return read()
    },

    async save(settings) {
      await pause()
      if (me.value?.role !== 'admin') throw new AdminApiError('Seul le gérant peut régler les badges.', 403)

      const errors = validateBadgeSettings(settings)
      if (Object.values(errors).some(Boolean)) toFieldErrors(errors)

      const saved = { loyal_min_visits: Number(settings.loyal_min_visits), vip_min_visits: Number(settings.vip_min_visits) }
      try {
        window.localStorage.setItem(MOCK_BADGES_KEY, JSON.stringify(saved))
      } catch {
        throw new AdminApiError('Le navigateur n’a plus de place pour enregistrer vos modifications.', 507)
      }

      return saved
    }
  }
}

function createRealSiteApi(): AdminSiteApi {
  const call = createCaller()

  return {
    async get() {
      // Une réponse illisible ne doit jamais devenir un formulaire vide : le gérant pourrait l'enregistrer par-dessus ses vraies infos.
      const settings = normalizeSiteSettings(await call<unknown>('/admin/site', { method: 'GET' }))
      if (!settings) throw new AdminApiError('Les informations reçues du serveur sont illisibles. Réessayez dans un instant.', 502)
      return settings
    },

    async save(settings) {
      const body = prepareSiteSettings(settings)
      const response = await call<unknown>('/admin/site', { method: 'PUT', body })
      // Si la réponse ne renvoie pas le bloc, on garde ce qui vient d'être accepté.
      return normalizeSiteSettings(response) ?? body
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Infos du site : version démonstration (navigateur, aucune API)              */
/* -------------------------------------------------------------------------- */

const MOCK_SITE_KEY = 'masc-admin-mock-site'

function createMockSiteApi(defaults: SiteSettings): AdminSiteApi {
  function read(): SiteSettings {
    if (!import.meta.client) return defaults

    try {
      const raw = window.localStorage.getItem(MOCK_SITE_KEY)
      return (raw ? normalizeSiteSettings(JSON.parse(raw)) : null) ?? defaults
    } catch {
      return defaults
    }
  }

  return {
    async get() {
      await pause()
      return read()
    },

    async save(settings) {
      await pause()

      const errors = validateSiteSettings(settings)
      if (Object.keys(errors).length > 0) {
        throw new AdminApiError('Vérifiez les champs signalés.', 422, Object.fromEntries(Object.entries(errors).map(([key, message]) => [key, [message]])))
      }

      const saved = prepareSiteSettings(settings)
      try {
        window.localStorage.setItem(MOCK_SITE_KEY, JSON.stringify(saved))
      } catch {
        throw new AdminApiError('Le navigateur n’a plus de place pour enregistrer vos modifications.', 507)
      }

      return saved
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Galerie : version réelle (/admin/media et /admin/gallery du contrat)        */
/* -------------------------------------------------------------------------- */

function createRealGalleryApi(): AdminGalleryApi {
  const call = createCaller()

  function unreadableList(): never {
    throw new AdminApiError('La galerie reçue du serveur est illisible. Réessayez dans un instant.', 502)
  }

  // Photo déjà envoyée à la bibliothèque mais pas encore ajoutée à la galerie (l'ajout a échoué) :
  // un nouvel essai avec le même fichier la réutilise au lieu de l'envoyer deux fois.
  let uploadedMedia: { file: File; media: Record<string, unknown> } | null = null

  return {
    async list() {
      return normalizeGalleryList(await call<unknown>('/admin/gallery', { method: 'GET' })) ?? unreadableList()
    },

    async create(input) {
      let media: Record<string, unknown>

      if (uploadedMedia && uploadedMedia.file === input.file) {
        media = uploadedMedia.media
      } else {
        // 1. La photo est envoyée à la bibliothèque (le serveur prépare les tailles web).
        uploadedMedia = null
        const form = new FormData()
        form.append('image', input.file)

        const uploaded = await call<unknown>('/admin/media', { method: 'POST', body: form })
        media = (uploaded && typeof uploaded === 'object' ? ((uploaded as Record<string, unknown>).data ?? uploaded) : {}) as Record<string, unknown>

        if (!Number.isInteger(Number(media.id)) || Number(media.id) <= 0) {
          throw new AdminApiError('Le serveur a reçu la photo mais sa réponse est illisible. Vérifiez la galerie avant de réessayer.', 502)
        }

        uploadedMedia = { file: input.file, media }
      }

      const mediaId = Number(media.id)

      // 2. Elle est ajoutée à la galerie avec sa description, ses styles et sa visibilité.
      let created: unknown
      try {
        created = await call<unknown>('/admin/gallery', {
          method: 'POST',
          body: { media_id: mediaId, alt: input.alt.trim(), styles: input.styles, is_visible: input.is_visible }
        })
      } catch (error) {
        if (error instanceof AdminApiError) {
          throw new AdminApiError(`La photo est envoyée mais n’a pas pu être ajoutée à la galerie. ${error.message}`, error.status, error.fieldErrors)
        }
        throw error
      }

      uploadedMedia = null

      return normalizeGalleryPhoto(created)
        ?? normalizeGalleryPhoto({
          id: (created && typeof created === 'object' ? ((created as Record<string, unknown>).data as Record<string, unknown> | undefined)?.id ?? (created as Record<string, unknown>).id : undefined),
          src: media.url,
          srcset: srcsetFromVariants(media.variants),
          width: media.width,
          height: media.height,
          alt: input.alt,
          styles: input.styles,
          is_visible: input.is_visible
        })
    },

    async update(id, patch) {
      return normalizeGalleryPhoto(await call<unknown>(`/admin/gallery/${id}`, { method: 'PATCH', body: patch }))
    },

    async reorder(next, previous) {
      // Une photo à la fois : le serveur décale les autres si besoin, et on s'arrête à la première erreur.
      for (const [index, id] of next.entries()) {
        if (previous[index] === id) continue
        await call<unknown>(`/admin/gallery/${id}`, { method: 'PATCH', body: { position: index + 1 } })
      }
    },

    async remove(id) {
      await call<unknown>(`/admin/gallery/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Galerie : version démonstration (navigateur, aucune API)                    */
/* -------------------------------------------------------------------------- */

const MOCK_GALLERY_KEY = 'masc-admin-mock-gallery'

/** Réduit la photo choisie (1000 px maximum) et donne ses dimensions, pour la garder dans le navigateur en mode simulé. */
async function fileToScaledImage(file: File, maxSide = 1000): Promise<{ url: string; width: number; height: number }> {
  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    throw new AdminApiError('Cette image ne peut pas être lue.', 422, { image: ['Image illisible.'] })
  }

  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new AdminApiError('Cette image ne peut pas être lue.', 422, { image: ['Image illisible.'] })

  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  return { url: canvas.toDataURL('image/webp', 0.8), width, height }
}

function createMockGalleryApi(): AdminGalleryApi {
  const read = () => readMock<AdminGalleryPhoto>(MOCK_GALLERY_KEY, seedGalleryPhotos())
    .slice()
    .sort((a, b) => a.position - b.position)

  /** Remet les places à 1, 2, 3… dans l'ordre de la liste, puis enregistre. */
  function save(items: AdminGalleryPhoto[]) {
    writeMock(MOCK_GALLERY_KEY, items.map((item, index) => ({ ...item, position: index + 1 })))
  }

  function fail(errors: Record<string, string>): never {
    throw new AdminApiError('Vérifiez les champs signalés.', 422, Object.fromEntries(Object.entries(errors).map(([key, message]) => [key, [message]])))
  }

  return {
    async list() {
      await pause()
      return read()
    },

    async create(input) {
      await pause()

      const errors = validateGalleryForm(input, { requireFile: true, hasFile: Boolean(input.file) })
      if (Object.keys(errors).length > 0) fail(errors)

      const image = await fileToScaledImage(input.file)
      const items = read()
      const created: AdminGalleryPhoto = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        src: image.url,
        srcset: '',
        width: image.width,
        height: image.height,
        alt: input.alt.trim(),
        styles: [...input.styles],
        position: items.length + 1,
        is_visible: input.is_visible
      }

      save([...items, created])
      return created
    },

    async update(id, patch) {
      await pause()

      const items = read()
      const index = items.findIndex(item => item.id === id)
      if (index === -1) throw new AdminApiError('Cette photo n’existe pas ou a été retirée.', 404)

      const current = items[index] as AdminGalleryPhoto
      const next: AdminGalleryPhoto = { ...current, ...patch, styles: patch.styles ? [...patch.styles] : current.styles }
      if (patch.alt !== undefined) next.alt = patch.alt.trim()

      if (patch.alt !== undefined || patch.styles !== undefined) {
        const errors = validateGalleryForm(next, { requireFile: false, hasFile: true })
        if (Object.keys(errors).length > 0) fail(errors)
      }

      items[index] = next
      save(items)
      return read().find(item => item.id === id) ?? next
    },

    async reorder(next) {
      await pause()

      const items = read()
      const byId = new Map(items.map(item => [item.id, item]))
      const ordered = next.map(id => byId.get(id)).filter((item): item is AdminGalleryPhoto => Boolean(item))
      // Les photos absentes de la liste gardent leur place à la suite.
      const rest = items.filter(item => !next.includes(item.id))
      save([...ordered, ...rest])
    },

    async remove(id) {
      await pause()

      const items = read()
      if (!items.some(item => item.id === id)) throw new AdminApiError('Cette photo n’existe pas ou a été retirée.', 404)
      save(items.filter(item => item.id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Articles : version réelle (/admin/articles du contrat)                      */
/* -------------------------------------------------------------------------- */

function createRealArticlesApi(): AdminArticlesApi {
  const call = createCaller()

  function toBody(input: Partial<AdminArticleInput>): FormData | Record<string, unknown> {
    const fields: Record<string, unknown> = {}
    for (const key of ['title', 'slug', 'category', 'excerpt', 'image_alt'] as const) {
      const value = input[key]
      if (value !== undefined) fields[key] = value.trim()
    }
    if (input.body !== undefined) fields.body = input.body.trim()
    if (input.status !== undefined) fields.status = input.status
    if (input.published_at !== undefined) fields.published_at = input.published_at || null
    if (input.remove_image) fields.remove_image = true

    if (!input.image) return fields

    // Avec une photo : formulaire (multipart), comme pour les soins et les produits.
    const form = new FormData()
    for (const [key, value] of Object.entries(fields)) {
      if (value === null) continue
      form.append(key, typeof value === 'boolean' ? (value ? '1' : '0') : String(value))
    }
    form.append('image', input.image)
    return form
  }

  return {
    async list() {
      const payload = await call<unknown>('/admin/articles', { method: 'GET', query: { per_page: 100 } })
      return normalizeArticleList(payload) ?? unreadable()
    },

    async create(input) {
      return normalizeArticle(await call<unknown>('/admin/articles', { method: 'POST', body: toBody(input) }))
    },

    async update(id, patch) {
      return normalizeArticle(await call<unknown>(`/admin/articles/${id}`, { method: 'PATCH', body: toBody(patch) }))
    },

    async remove(id) {
      await call<unknown>(`/admin/articles/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Articles : version démonstration (navigateur, aucune API)                   */
/* -------------------------------------------------------------------------- */

const MOCK_ARTICLES_KEY = 'masc-admin-mock-articles'

function createMockArticlesApi(): AdminArticlesApi {
  const read = () => readMock<AdminArticle>(MOCK_ARTICLES_KEY, seedArticles())
  const write = (items: AdminArticle[]) => writeMock(MOCK_ARTICLES_KEY, items)

  function fail(errors: Record<string, string>): never {
    throw new AdminApiError('Vérifiez les champs signalés.', 422, Object.fromEntries(Object.entries(errors).map(([key, message]) => [key, [message]])))
  }

  function checkSlug(items: AdminArticle[], slug: string, selfId: number) {
    if (items.some(item => item.id !== selfId && item.slug === slug)) {
      fail({ slug: 'Cette adresse est déjà utilisée par un autre article.' })
    }
  }

  return {
    async list() {
      await pause()
      return read()
    },

    async create(input) {
      await pause()

      const errors = validateArticleForm({ ...input, published_at: input.published_at ?? '' }, Boolean(input.image))
      if (Object.keys(errors).length > 0) fail(errors)

      const items = read()
      const slug = input.slug.trim()
      checkSlug(items, slug, 0)

      const created: AdminArticle = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        title: input.title.trim(),
        slug,
        category: input.category.trim(),
        excerpt: input.excerpt.trim(),
        body: input.body.trim(),
        image: input.image ? (await fileToScaledImage(input.image, 1200)).url : null,
        image_alt: input.image ? input.image_alt.trim() : '',
        status: input.status,
        published_at: input.published_at || null
      }

      write([created, ...items])
      return created
    },

    async update(id, patch) {
      await pause()

      const items = read()
      const index = items.findIndex(item => item.id === id)
      if (index === -1) throw new AdminApiError('Cet article n’existe pas ou a été supprimé.', 404)

      const current = items[index] as AdminArticle
      const next: AdminArticle = {
        ...current,
        title: patch.title?.trim() ?? current.title,
        slug: patch.slug?.trim() ?? current.slug,
        category: patch.category?.trim() ?? current.category,
        excerpt: patch.excerpt?.trim() ?? current.excerpt,
        body: patch.body?.trim() ?? current.body,
        image_alt: patch.image_alt?.trim() ?? current.image_alt,
        status: patch.status ?? current.status,
        published_at: patch.published_at !== undefined ? (patch.published_at || null) : current.published_at
      }

      if (patch.image) next.image = (await fileToScaledImage(patch.image, 1200)).url
      else if (patch.remove_image) next.image = null
      if (!next.image) next.image_alt = ''

      const errors = validateArticleForm({ ...next, published_at: next.published_at ?? '' }, Boolean(next.image))
      if (Object.keys(errors).length > 0) fail(errors)
      checkSlug(items, next.slug, id)

      items[index] = next
      write(items)
      return next
    },

    async remove(id) {
      await pause()

      const items = read()
      if (!items.some(item => item.id === id)) throw new AdminApiError('Cet article n’existe pas ou a été supprimé.', 404)
      write(items.filter(item => item.id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Avis : version réelle (API Laravel). Les avis sont écrits sur le site (POST /public/reviews) ; l'admin les lit et les supprime. */
/* -------------------------------------------------------------------------- */

function createRealReviewsApi(): AdminReviewsApi {
  const call = createCaller()

  return {
    async list() {
      const payload = await call<unknown>('/admin/reviews', { method: 'GET', query: { per_page: 100 } })
      return normalizeReviewList(payload) ?? unreadable()
    },

    async remove(id) {
      await call<unknown>(`/admin/reviews/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Avis : version démonstration (navigateur, aucune API). Départ : aucun avis, on n'en invente pas. */
/* -------------------------------------------------------------------------- */

function createMockReviewsApi(): AdminReviewsApi {
  return {
    async list() {
      await pause()
      return readDemoReviews()
    },

    async remove(id) {
      await pause()

      const items = readDemoReviews()
      if (!items.some(item => item.id === id)) throw new AdminApiError('Cet avis n’existe pas ou a été supprimé.', 404)
      writeMock(MOCK_REVIEWS_KEY, items.filter(item => item.id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Messages du site : version réelle (routes /admin/messages). Réservé au gérant (403 sinon). */
/* -------------------------------------------------------------------------- */

function createRealMessagesApi(): AdminMessagesApi {
  const call = createCaller()

  return {
    async list() {
      const payload = await call<unknown>('/admin/messages', { method: 'GET', query: { per_page: 100 } })
      return sortMessages(normalizeMessageList(payload) ?? unreadable())
    },

    async setStatus(id, status) {
      return normalizeMessage(await call<unknown>(`/admin/messages/${id}`, { method: 'PATCH', body: { status } }))
    },

    async remove(id) {
      await call<unknown>(`/admin/messages/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Messages du site : version démonstration (navigateur, aucune API). Départ : aucun message. */
/* -------------------------------------------------------------------------- */

function createMockMessagesApi(): AdminMessagesApi {
  const { user: me } = useAuth()

  // Comme le serveur : seul le gérant lit les messages des visiteurs.
  function assertAdmin() {
    if (me.value?.role !== 'admin') throw new AdminApiError('Seul le gérant peut lire les messages.', 403)
  }

  return {
    async list() {
      await pause()
      assertAdmin()
      return sortMessages(readDemoMessages())
    },

    async setStatus(id, status) {
      await pause()
      assertAdmin()

      const items = readDemoMessages()
      const current = items.find(item => item.id === id)
      if (!current) throw new AdminApiError('Ce message n’existe pas ou a été supprimé.', 404)

      const updated: AdminMessage = { ...current, status }
      writeDemoMessages(items.map(item => (item.id === id ? updated : item)))
      return updated
    },

    async remove(id) {
      await pause()
      assertAdmin()

      const items = readDemoMessages()
      if (!items.some(item => item.id === id)) throw new AdminApiError('Ce message n’existe pas ou a été supprimé.', 404)
      writeDemoMessages(items.filter(item => item.id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Utilisateurs : version réelle (routes /admin/users). Réservé au gérant (403 sinon). */
/* -------------------------------------------------------------------------- */

function createRealUsersApi(): AdminUsersApi {
  const call = createCaller()

  return {
    async list() {
      const payload = await call<unknown>('/admin/users', { method: 'GET', query: { per_page: 100 } })
      return normalizeUserList(payload) ?? unreadable()
    },

    async create(input) {
      const payload = await call<unknown>('/admin/users', {
        method: 'POST',
        body: {
          name: input.name.trim(),
          email: input.email.trim(),
          role: input.role,
          // Seul le super administrateur choisit le rôle ; sans choix, le serveur donne le rôle de départ du niveau.
          ...(input.role_id !== null && input.role_id !== undefined ? { role_id: input.role_id } : {}),
          job_title: input.job_title.trim() || null,
          service_ids: input.service_ids,
          password: input.password
        }
      })
      // Réponse vide ou inattendue : l'enregistrement a réussi, la page relit la liste.
      return normalizeUser(payload)
    },

    async update(id, patch) {
      const body: Record<string, unknown> = {}
      if (patch.name !== undefined) body.name = patch.name.trim()
      if (patch.email !== undefined) body.email = patch.email.trim()
      if (patch.role !== undefined) body.role = patch.role
      if (patch.role_id !== undefined) body.role_id = patch.role_id
      if (patch.job_title !== undefined) body.job_title = patch.job_title.trim() || null
      if (patch.service_ids !== undefined) body.service_ids = patch.service_ids
      if (patch.password) body.password = patch.password

      const payload = await call<unknown>(`/admin/users/${id}`, { method: 'PATCH', body })
      return normalizeUser(payload)
    },

    async remove(id) {
      await call<unknown>(`/admin/users/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Utilisateurs : version démonstration (navigateur, aucune API).             */
/* Aucun mot de passe n'est gardé : le navigateur ne retient que le nom, l'adresse et le rôle. */
/* -------------------------------------------------------------------------- */

/** Un membre de l'équipe en démonstration (sert à attribuer une commande ; en vrai, le serveur donne le nom). */
export function demoStaffMember(staffId: number): AdminUser | null {
  return readMockUsers().find(item => item.id === staffId) ?? null
}

const LAST_ADMIN_MESSAGE = 'Il doit rester au moins un gérant.'
const NOT_SUPER_ADMIN_MESSAGE = 'Seul le super administrateur peut choisir ou changer un rôle.'

/** Un compte avec son rôle lu à jour : niveau, nom et état du rôle (un rôle désactivé le dit). */
function withRole(account: AdminUser, roles = readMockRoles()): AdminUser {
  const role = roleOfUser(account, roles)
  return { ...account, role: role.level, role_id: role.id, role_name: role.name, role_active: role.is_active }
}

function createMockUsersApi(): AdminUsersApi {
  const { user: me } = useAuth()
  const read = () => readMockUsers()
  const write = (items: AdminUser[]) => writeMockUsers(items)

  const isMe = (account: AdminUser) => Boolean(me.value) && (account.id === me.value?.id || sameEmail(account.email, me.value?.email ?? ''))
  const meIsSuper = () => me.value?.is_super_admin === true

  function checkFields(input: Partial<AdminUserInput>, isNew: boolean, items: AdminUser[], ignoreId = 0) {
    const errors = validateUserForm(
      { name: input.name ?? 'Nom', email: input.email ?? 'a@b.co', role: input.role ?? 'employee', role_id: input.role_id ?? null, job_title: input.job_title ?? '', service_ids: input.service_ids ?? [], password: input.password ?? (isNew ? '' : 'xxxxxxxx') },
      isNew
    )

    const fieldErrors: Record<string, string[]> = {}
    for (const [key, message] of Object.entries(errors)) if (message) fieldErrors[key] = [message]

    if (input.email !== undefined && !fieldErrors.email && items.some(item => item.id !== ignoreId && sameEmail(item.email, input.email!))) {
      fieldErrors.email = ['Cette adresse e-mail est déjà utilisée.']
    }

    if (Object.keys(fieldErrors).length > 0) {
      throw new AdminApiError('Vérifiez les champs signalés.', 422, fieldErrors)
    }
  }

  /** Le rôle voulu par la requête : un rôle choisi (actif) ou, à défaut, le rôle de départ du niveau demandé. */
  function wantedRole(input: Partial<AdminUserInput>, roles: AdminRole[]): AdminRole | null {
    if (input.role_id !== undefined && input.role_id !== null) {
      const role = roles.find(item => item.id === input.role_id)
      if (!role) throw new AdminApiError('Ce rôle n’existe pas.', 422, { role_id: ['Ce rôle n’existe pas.'] })
      if (!role.is_active) throw new AdminApiError('Ce rôle est désactivé : réactivez-le avant de l’attribuer.', 422, { role_id: ['Ce rôle est désactivé.'] })
      return role
    }

    if (input.role !== undefined) return roles.find(item => item.id === (input.role === 'admin' ? ROLE_MANAGER_ID : ROLE_STAFF_ID)) ?? null
    return null
  }

  return {
    async list() {
      await pause()
      const roles = readMockRoles()
      return read().map(item => withRole(item, roles))
    },

    async create(input) {
      await pause()

      const items = read()
      checkFields(input, true, items)

      const roles = readMockRoles()
      const role = wantedRole(input, roles) ?? roles.find(item => item.id === ROLE_STAFF_ID)!

      // Un gérant ordinaire crée des comptes d'équipe (rôle « Employé ») ; tout autre rôle est réservé au super administrateur.
      if (role.id !== ROLE_STAFF_ID && !meIsSuper()) throw new AdminApiError(NOT_SUPER_ADMIN_MESSAGE, 403, { role_id: [NOT_SUPER_ADMIN_MESSAGE] })

      const created: AdminUser = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        name: input.name.trim(),
        email: input.email.trim(),
        role: role.level,
        role_id: role.id,
        job_title: input.job_title.trim(),
        service_ids: [...new Set(input.service_ids)]
      }

      write([...items, created])
      return withRole(created, roles)
    },

    async update(id, patch) {
      await pause()

      const items = read()
      const stored = items.find(item => item.id === id)
      if (!stored) throw new AdminApiError('Ce compte n’existe pas ou a été supprimé.', 404)

      checkFields(patch, false, items, id)

      const roles = readMockRoles()
      const current = withRole(stored, roles)
      const next = wantedRole(patch, roles)

      if (next && next.id !== current.role_id) {
        if (!meIsSuper()) throw new AdminApiError(NOT_SUPER_ADMIN_MESSAGE, 403, { role_id: [NOT_SUPER_ADMIN_MESSAGE] })
        if (isMe(current)) throw new AdminApiError('Vous ne pouvez pas changer votre propre rôle.', 422, { role_id: ['Vous ne pouvez pas changer votre propre rôle.'] })
        if (current.is_super_admin) throw new AdminApiError('Le rôle du super administrateur ne change pas.', 422, { role_id: ['Le rôle du super administrateur ne change pas.'] })
        if (current.role === 'admin' && next.level === 'employee' && items.map(item => withRole(item, roles)).filter(item => item.role === 'admin').length <= 1) {
          throw new AdminApiError(LAST_ADMIN_MESSAGE, 422, { role_id: [LAST_ADMIN_MESSAGE] })
        }
      }

      const updated: AdminUser = {
        ...stored,
        name: patch.name !== undefined ? patch.name.trim() : stored.name,
        email: patch.email !== undefined ? patch.email.trim() : stored.email,
        role: next?.level ?? stored.role,
        role_id: next?.id ?? stored.role_id,
        job_title: patch.job_title !== undefined ? patch.job_title.trim() : stored.job_title,
        service_ids: patch.service_ids !== undefined ? [...new Set(patch.service_ids)] : stored.service_ids
      }

      write(items.map(item => (item.id === id ? updated : item)))
      return withRole(updated, roles)
    },

    async remove(id) {
      await pause()

      const items = read()
      const roles = readMockRoles()
      const stored = items.find(item => item.id === id)
      if (!stored) throw new AdminApiError('Ce compte n’existe pas ou a été supprimé.', 404)

      const current = withRole(stored, roles)
      if (current.is_super_admin) throw new AdminApiError('Le super administrateur ne peut pas être supprimé.', 422)
      if (isMe(current)) throw new AdminApiError('Vous ne pouvez pas supprimer votre propre compte.', 422)
      if (current.role === 'admin' && items.map(item => withRole(item, roles)).filter(item => item.role === 'admin').length <= 1) {
        throw new AdminApiError(LAST_ADMIN_MESSAGE, 422)
      }

      write(items.filter(item => item.id !== id))
      // Les tâches de cette personne n'ont plus de responsable : en démonstration, elles disparaissent avec le compte.
      writeMockTasks(readMockTasks().filter(task => task.assignee_id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Rôles : version réelle (routes /admin/roles, PROPOSITION à valider avec le back). Super administrateur seulement (403 sinon). */
/* -------------------------------------------------------------------------- */

function createRealRolesApi(): AdminRolesApi {
  const call = createCaller()

  return {
    async list() {
      const payload = await call<unknown>('/admin/roles', { method: 'GET' })
      return normalizeRoleList(payload) ?? unreadable()
    },

    async create(input) {
      const payload = await call<unknown>('/admin/roles', { method: 'POST', body: roleForApi(input) })
      return normalizeRole(payload)
    },

    async update(id, patch) {
      const body: Record<string, unknown> = {}
      if (patch.name !== undefined) body.name = patch.name.trim()
      if (patch.description !== undefined) body.description = patch.description.trim()
      if (patch.permissions !== undefined) body.permissions = patch.permissions
      if (patch.is_active !== undefined) body.is_active = patch.is_active

      const payload = await call<unknown>(`/admin/roles/${id}`, { method: 'PATCH', body })
      return normalizeRole(payload)
    },

    async remove(id) {
      await call<unknown>(`/admin/roles/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Rôles : version démonstration (navigateur, aucune API).                    */
/* -------------------------------------------------------------------------- */

function createMockRolesApi(): AdminRolesApi {
  const { user: me } = useAuth()
  const meIsSuper = () => me.value?.is_super_admin === true

  function requireSuper() {
    if (!meIsSuper()) throw new AdminApiError('Seul le super administrateur gère les rôles.', 403)
  }

  /** Les rôles avec le nombre de comptes qui les ont (calculé comme le ferait le serveur). */
  function readAll(): AdminRole[] {
    const roles = readMockRoles()
    const users = readMockUsers()
    return roles.map(role => ({ ...role, users_count: users.filter(account => roleOfUser(account, roles).id === role.id).length }))
  }

  function check(values: AdminRoleInput, roles: AdminRole[], ignoreId = 0) {
    const errors = validateRoleForm(values, roles.filter(role => role.id !== ignoreId).map(role => role.name))
    const fieldErrors: Record<string, string[]> = {}
    for (const [key, message] of Object.entries(errors)) if (message) fieldErrors[key] = [message]
    if (Object.keys(fieldErrors).length > 0) throw new AdminApiError('Vérifiez les champs signalés.', 422, fieldErrors)
  }

  return {
    async list() {
      await pause()
      requireSuper()
      return readAll()
    },

    async create(input) {
      await pause()
      requireSuper()

      const roles = readAll()
      check(input, roles)

      const created: AdminRole = {
        id: roles.reduce((max, item) => Math.max(max, item.id), ROLE_STAFF_ID) + 1,
        name: input.name.trim(),
        description: input.description.trim(),
        level: input.level,
        permissions: cleanPermissions(input.permissions, input.level),
        is_active: input.is_active,
        is_system: false,
        users_count: 0
      }

      writeMockRoles([...roles, created])
      return created
    },

    async update(id, patch) {
      await pause()
      requireSuper()

      const roles = readAll()
      const current = roles.find(role => role.id === id)
      if (!current) throw new AdminApiError('Ce rôle n’existe pas ou a été supprimé.', 404)
      if (current.is_system) throw new AdminApiError('Les rôles de départ (Gérant, Employé) ne se modifient pas.', 422)

      const merged: AdminRoleInput = {
        name: patch.name ?? current.name,
        description: patch.description ?? current.description,
        level: current.level,
        permissions: patch.permissions ?? current.permissions,
        is_active: patch.is_active ?? current.is_active
      }
      check(merged, roles, id)

      const updated: AdminRole = { ...current, ...merged, name: merged.name.trim(), description: merged.description.trim(), permissions: cleanPermissions(merged.permissions, current.level) }
      writeMockRoles(roles.map(role => (role.id === id ? updated : role)))
      return updated
    },

    async remove(id) {
      await pause()
      requireSuper()

      const roles = readAll()
      const current = roles.find(role => role.id === id)
      if (!current) throw new AdminApiError('Ce rôle n’existe pas ou a été supprimé.', 404)
      if (current.is_system) throw new AdminApiError('Les rôles de départ (Gérant, Employé) ne se suppriment pas.', 422)
      if (current.users_count > 0) {
        const count = current.users_count
        throw new AdminApiError(`Ce rôle est attribué à ${count} compte${count > 1 ? 's' : ''}. Changez leur rôle avant de le supprimer.`, 422)
      }

      writeMockRoles(roles.filter(role => role.id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Tâches : version réelle (routes /admin/tasks, PROPOSITION à valider avec le back). */
/* -------------------------------------------------------------------------- */

function createRealTasksApi(): AdminTasksApi {
  const call = createCaller()

  return {
    async list(query = {}) {
      const payload = await call<unknown>('/admin/tasks', { method: 'GET', query: { ...(query.scope ? { scope: query.scope } : {}), per_page: 100 } })
      return normalizeTaskList(payload) ?? unreadable()
    },

    async create(input) {
      const payload = await call<unknown>('/admin/tasks', {
        method: 'POST',
        body: { title: input.title.trim(), description: input.description.trim() || null, assignee_id: input.assignee_id, due_date: input.due_date || null }
      })
      return normalizeTask(payload)
    },

    async update(id, patch) {
      const body: Record<string, unknown> = {}
      if (patch.title !== undefined) body.title = patch.title.trim()
      if (patch.description !== undefined) body.description = patch.description.trim() || null
      if (patch.assignee_id !== undefined) body.assignee_id = patch.assignee_id
      if (patch.due_date !== undefined) body.due_date = patch.due_date || null
      if (patch.status !== undefined) body.status = patch.status

      const payload = await call<unknown>(`/admin/tasks/${id}`, { method: 'PATCH', body })
      return normalizeTask(payload)
    },

    async remove(id) {
      await call<unknown>(`/admin/tasks/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Tâches : version démonstration (navigateur, aucune API).                   */
/* -------------------------------------------------------------------------- */

function createMockTasksApi(): AdminTasksApi {
  const { user: me, can } = useAuth()

  function requireManage() {
    if (!can('tasks')) throw new AdminApiError('Vous n’avez pas la permission de gérer les tâches.', 403)
  }

  function assignee(id: number | undefined): AdminUser {
    const account = readMockUsers().find(item => item.id === id)
    if (!account) throw new AdminApiError('Cette personne n’existe pas.', 422, { assignee_id: ['Cette personne n’existe pas.'] })
    return account
  }

  function check(input: { title: string; description: string; assignee_id: number | null; due_date: string }) {
    const errors = validateTaskForm(input)
    const fieldErrors: Record<string, string[]> = {}
    for (const [key, message] of Object.entries(errors)) if (message) fieldErrors[key] = [message]
    if (Object.keys(fieldErrors).length > 0) throw new AdminApiError('Vérifiez les champs signalés.', 422, fieldErrors)
  }

  return {
    async list(query = {}) {
      await pause()

      const scope = query.scope ?? (can('tasks') ? 'all' : 'mine')
      if (scope === 'all') requireManage()

      const all = readMockTasks()
      return scope === 'mine' ? all.filter(task => task.assignee_id === me.value?.id) : all
    },

    async create(input) {
      await pause()
      requireManage()
      check(input)

      const person = assignee(input.assignee_id)
      const items = readMockTasks()
      const created: AdminTask = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        title: input.title.trim(),
        description: input.description.trim(),
        assignee_id: person.id,
        assignee_name: person.name,
        due_date: input.due_date,
        status: 'todo',
        created_by_name: me.value?.name ?? '',
        created_at: new Date().toISOString(),
        completed_at: null
      }

      writeMockTasks([...items, created])
      return created
    },

    async update(id, patch) {
      await pause()

      const items = readMockTasks()
      const current = items.find(task => task.id === id)
      if (!current) throw new AdminApiError('Cette tâche n’existe pas ou a été supprimée.', 404)

      // Sans la permission « tasks », on ne change que l'état de SA tâche.
      const onlyStatus = Object.keys(patch).every(key => key === 'status')
      if (!can('tasks') && !(onlyStatus && current.assignee_id === me.value?.id)) {
        throw new AdminApiError('Vous n’avez pas la permission de modifier cette tâche.', 403)
      }

      const merged = {
        title: patch.title ?? current.title,
        description: patch.description ?? current.description,
        assignee_id: patch.assignee_id ?? current.assignee_id,
        due_date: patch.due_date ?? current.due_date
      }
      check(merged)

      const person = patch.assignee_id !== undefined && patch.assignee_id !== current.assignee_id ? assignee(patch.assignee_id) : null
      const status = patch.status ?? current.status
      const updated: AdminTask = {
        ...current,
        title: merged.title.trim(),
        description: merged.description.trim(),
        assignee_id: person?.id ?? current.assignee_id,
        assignee_name: person?.name ?? current.assignee_name,
        due_date: merged.due_date,
        status,
        completed_at: status === 'done' ? current.completed_at ?? new Date().toISOString() : null
      }

      writeMockTasks(items.map(task => (task.id === id ? updated : task)))
      return updated
    },

    async remove(id) {
      await pause()
      requireManage()

      const items = readMockTasks()
      if (!items.some(task => task.id === id)) throw new AdminApiError('Cette tâche n’existe pas ou a été supprimée.', 404)
      writeMockTasks(items.filter(task => task.id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Clients : version réelle (routes /admin/clients, PROPOSITION à valider avec le back) */
/* -------------------------------------------------------------------------- */

function createRealClientsApi(): AdminClientsApi {
  const call = createCaller()

  const get = async (id: number) => normalizeClient(await call<unknown>(`/admin/clients/${id}`, { method: 'GET' })) ?? unreadable()

  return {
    async list(query = {}) {
      const params: Record<string, string | number> = {}
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') params[key] = value as string | number
      }

      const payload = await call<unknown>('/admin/clients', { method: 'GET', query: params })
      return normalizeClients(payload, query.per_page) ?? unreadable()
    },

    get,

    async create(input) {
      const body: Record<string, unknown> = { name: input.name.trim(), phone: input.phone.trim() }
      if (input.note.trim()) body.note = input.note.trim()
      if (input.referrer_id) body.referrer_id = input.referrer_id
      if (input.staff_id) body.staff_id = input.staff_id

      return normalizeClient(await call<unknown>('/admin/clients', { method: 'POST', body })) ?? unreadable()
    },

    async update(id, patch) {
      const body: Record<string, unknown> = {}
      if (patch.name !== undefined) body.name = patch.name.trim()
      if (patch.phone !== undefined) body.phone = patch.phone.trim()
      // Une note vidée est envoyée vide : le serveur l'efface.
      if (patch.note !== undefined) body.note = patch.note.trim()
      // Parrain : un identifiant la change, null l'enlève, absent ne change rien.
      if (patch.referrer_id !== undefined) body.referrer_id = patch.referrer_id
      if (patch.staff_id !== undefined) body.staff_id = patch.staff_id

      const response = await call<unknown>(`/admin/clients/${id}`, { method: 'PATCH', body })
      return normalizeClient(response) ?? get(id)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Passages : version réelle (routes /admin/visits, PROPOSITION à valider avec le back) */
/* -------------------------------------------------------------------------- */

function createRealVisitsApi(): AdminVisitsApi {
  const call = createCaller()

  return {
    async list(query = {}) {
      const params: Record<string, string | number> = {}
      for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== '') params[key] = value as string | number
      }

      const payload = await call<unknown>('/admin/visits', { method: 'GET', query: params })
      return normalizeVisits(payload, query.per_page) ?? unreadable()
    },

    async create(input) {
      const body: Record<string, unknown> = {
        client_id: input.client_id,
        service_id: input.service_id,
        staff_id: input.staff_id,
        amount: cleanAmount(input.amount),
        date: input.date
      }
      if (input.reservation_id) body.reservation_id = input.reservation_id
      if (input.subscription_id) body.subscription_id = input.subscription_id
      // Réduction de parrainage : `amount` est le prix avant réduction, le serveur calcule et applique la réduction.
      if (input.referral_tier_id) body.referral_tier_id = input.referral_tier_id
      if (input.payment_method) body.payment_method = input.payment_method

      return normalizeVisit(await call<unknown>('/admin/visits', { method: 'POST', body })) ?? unreadable()
    },

    async remove(id) {
      await call<unknown>(`/admin/visits/${id}`, { method: 'DELETE' })
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Parrainage : version réelle (routes proposées, à valider avec le back)        */
/* -------------------------------------------------------------------------- */

function createRealReferralApi(): AdminReferralApi {
  const call = createCaller()

  return {
    async listTiers() {
      return normalizeTiers(await call<unknown>('/admin/referral-tiers', { method: 'GET' })) ?? unreadable()
    },

    async createTier(input) {
      return normalizeTier(await call<unknown>('/admin/referral-tiers', { method: 'POST', body: { ...input } })) ?? unreadable()
    },

    async updateTier(id, input) {
      return normalizeTier(await call<unknown>(`/admin/referral-tiers/${id}`, { method: 'PUT', body: { ...input } })) ?? unreadable()
    },

    async removeTier(id) {
      await call<unknown>(`/admin/referral-tiers/${id}`, { method: 'DELETE' })
    },

    async forClient(clientId) {
      return normalizeReferral(await call<unknown>(`/admin/clients/${clientId}/referral`, { method: 'GET' })) ?? unreadable()
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Rapports : version réelle (route GET /admin/reports, PROPOSITION à valider avec le back) */
/* -------------------------------------------------------------------------- */

function createRealReportsApi(): AdminReportsApi {
  const call = createCaller()

  return {
    async get(query) {
      const payload = await call<unknown>('/admin/reports', { method: 'GET', query: { from: query.from, to: query.to } })
      return normalizeReport(payload, query) ?? unreadable()
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Forfaits et abonnements : version réelle (routes proposées, à valider avec le back) */
/* -------------------------------------------------------------------------- */

function cleanParams(query: object): Record<string, string | number> {
  const params: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') params[key] = value as string | number
  }
  return params
}

function createRealPackagesApi(): AdminPackagesApi {
  const call = createCaller()
  const get = async (id: number) => normalizePackage(await call<unknown>(`/admin/packages/${id}`, { method: 'GET' })) ?? unreadable()

  function toBody(input: Partial<AdminPackageInput>): Record<string, unknown> {
    const body: Record<string, unknown> = {}
    if (input.name !== undefined) body.name = input.name.trim()
    if (input.description !== undefined) body.description = input.description.trim()
    if (input.service_ids !== undefined) body.service_ids = input.service_ids
    if (input.sessions !== undefined) body.sessions = input.sessions
    if (input.validity_days !== undefined) body.validity_days = input.validity_days
    // Prix vide = « à indiquer à la vente » : null, jamais 0.
    if (input.price !== undefined) body.price = cleanAmount(input.price) || null
    if (input.is_active !== undefined) body.is_active = input.is_active
    if (input.show_on_site !== undefined) body.show_on_site = input.show_on_site
    return body
  }

  return {
    async list(query = {}) {
      const payload = await call<unknown>('/admin/packages', { method: 'GET', query: cleanParams(query) })
      return normalizePackages(payload, query.per_page) ?? unreadable()
    },

    get,

    async create(input) {
      return normalizePackage(await call<unknown>('/admin/packages', { method: 'POST', body: toBody(input) }))
    },

    async update(id, patch) {
      const response = await call<unknown>(`/admin/packages/${id}`, { method: 'PATCH', body: toBody(patch) })
      // Réponse vide ou illisible : on relit plutôt que d'afficher une valeur périmée.
      return normalizePackage(response) ?? get(id)
    }
  }
}

function createRealSubscriptionsApi(): AdminSubscriptionsApi {
  const call = createCaller()
  const get = async (id: number) => normalizeSubscription(await call<unknown>(`/admin/subscriptions/${id}`, { method: 'GET' })) ?? unreadable()

  return {
    async list(query = {}) {
      const payload = await call<unknown>('/admin/subscriptions', { method: 'GET', query: cleanParams(query) })
      return normalizeSubscriptions(payload, query.per_page) ?? unreadable()
    },

    get,

    async create(input) {
      const body: Record<string, unknown> = {
        client_id: input.client_id,
        package_id: input.package_id,
        starts_on: input.starts_on,
        amount: cleanAmount(input.amount)
      }
      if (input.note?.trim()) body.note = input.note.trim()

      return normalizeSubscription(await call<unknown>('/admin/subscriptions', { method: 'POST', body }))
    },

    async update(id, patch) {
      const response = await call<unknown>(`/admin/subscriptions/${id}`, { method: 'PATCH', body: { note: patch.note.trim() } })
      return normalizeSubscription(response) ?? get(id)
    },

    async cancel(id) {
      const response = await call<unknown>(`/admin/subscriptions/${id}/cancel`, { method: 'POST' })
      return normalizeSubscription(response) ?? get(id)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Clients et passages : version démonstration (navigateur, aucune API).      */
/* Départ vide : on n'invente ni client, ni montant. Les chiffres d'un client se calculent à partir de ses passages. */
/* -------------------------------------------------------------------------- */

const MOCK_PACKAGES_KEY = 'masc-admin-mock-packages'

function toFieldErrors(errors: Record<string, string | undefined>, message = 'Vérifiez les champs signalés.'): never {
  const mapped: Record<string, string[]> = {}
  for (const [key, value] of Object.entries(errors)) if (value) mapped[key] = [value]
  throw new AdminApiError(message, 422, mapped)
}

function paginate<T>(items: T[], page = 1, perPage = 10): { data: T[]; meta: Paginated<T>['meta'] } {
  const size = Math.max(1, perPage)
  const total = items.length
  const lastPage = Math.max(1, Math.ceil(total / size))
  const current = Math.min(Math.max(1, page), lastPage)

  return {
    data: items.slice((current - 1) * size, current * size),
    meta: { current_page: current, last_page: lastPage, per_page: size, total }
  }
}

function createMockClientsApi(): AdminClientsApi {
  const { user: me } = useAuth()
  const read = () => readMock<MockClient>(MOCK_CLIENTS_KEY, [])
  const write = (items: MockClient[]) => writeMock(MOCK_CLIENTS_KEY, items)
  const readVisits = () => readMock<AdminVisit>(MOCK_VISITS_KEY, [])
  const isAdmin = () => me.value?.role === 'admin'

  /** Nom du coiffeur référent (null si aucune ou si son compte n'existe plus). */
  function staffName(staffId: number | null | undefined): string | null {
    if (!staffId) return null
    return readMockUsers().find(item => item.id === staffId)?.name ?? null
  }

  function checkStaff(staffId: number) {
    if (!staffName(staffId)) toFieldErrors({ staff_id: 'Ce coiffeur n’existe plus. Choisissez-en un autre.' })
  }

  function withStats(client: MockClient, visits: AdminVisit[]): AdminClient {
    const own = visits.filter(visit => visit.client_id === client.id)
    return {
      id: client.id,
      name: client.name,
      phone: client.phone,
      note: client.note,
      created_at: client.created_at,
      staff_id: staffName(client.staff_id) ? client.staff_id ?? null : null,
      staff_name: staffName(client.staff_id),
      visits_count: own.length,
      // Compte employé : le serveur ne donne pas les montants passés.
      total_spent: isAdmin() ? String(sumAmounts(own.map(visit => visit.amount))) : null,
      last_visit_on: own.reduce<string | null>((latest, visit) => (latest === null || visit.visited_on > latest ? visit.visited_on : latest), null)
    }
  }

  function check(values: { name: string; phone: string; note: string }, items: MockClient[], ignoreId = 0) {
    const errors: Record<string, string | undefined> = { ...validateClientForm(values) }

    if (!errors.phone) {
      const twin = items.find(item => item.id !== ignoreId && samePhone(item.phone, values.phone))
      if (twin) errors.phone = `Une fiche existe déjà avec ce numéro : ${twin.name}.`
    }

    if (Object.values(errors).some(Boolean)) toFieldErrors(errors)
  }

  /** Le parrain doit exister, ne pas être le client lui-même, ni quelqu'un qu'il a lui-même parrainé (pas de boucle). */
  function checkReferrer(referrerId: number, items: MockClient[], selfId: number) {
    const referrer = items.find(item => item.id === referrerId)
    if (!referrer) toFieldErrors({ referrer_id: 'Ce client n’existe plus. Choisissez-en un autre.' })
    if (referrerId === selfId) toFieldErrors({ referrer_id: 'Un client ne peut pas se parrainer lui-même.' })

    let cursor: MockClient | undefined = referrer
    for (let step = 0; cursor?.referrer_id && step < 50; step += 1) {
      if (cursor.referrer_id === selfId) toFieldErrors({ referrer_id: `${referrer.name} a lui-même été parrainé par ce client.` })
      cursor = items.find(item => item.id === cursor?.referrer_id)
    }
  }

  return {
    async list(query = {}) {
      await pause()

      const visits = readVisits()
      const search = (query.search ?? '').trim().toLowerCase()
      const searchDigits = search.replace(/\D/g, '')

      let rows = read().map(client => withStats(client, visits))
      if (search) {
        rows = rows.filter(row => row.name.toLowerCase().includes(search) || (searchDigits.length >= 3 && phoneKey(row.phone).includes(searchDigits)))
      }
      if (query.visits_min !== undefined) rows = rows.filter(row => row.visits_count >= (query.visits_min as number))
      if (query.visits_max !== undefined) rows = rows.filter(row => row.visits_count <= (query.visits_max as number))
      if (query.staff_id !== undefined) rows = rows.filter(row => row.staff_id === query.staff_id)

      // Seul le gérant peut classer par passages ou montants.
      const sort = isAdmin() ? (query.sort ?? 'name') : 'name'
      const byName = (a: AdminClient, b: AdminClient) => a.name.localeCompare(b.name, 'fr')
      rows.sort((a, b) => {
        if (sort === 'visits') return b.visits_count - a.visits_count || byName(a, b)
        if (sort === 'spent') return Number(b.total_spent ?? 0) - Number(a.total_spent ?? 0) || byName(a, b)
        if (sort === 'recent') return (b.last_visit_on ?? '').localeCompare(a.last_visit_on ?? '') || byName(a, b)
        return byName(a, b)
      })

      return paginate(rows, query.page, query.per_page)
    },

    async get(id) {
      await pause()
      const client = read().find(item => item.id === id)
      if (!client) throw new AdminApiError('Ce client n’existe pas ou a été supprimée.', 404)
      return withStats(client, readVisits())
    },

    async create(input) {
      await pause()

      const items = read()
      check(input, items)

      const id = items.reduce((max, item) => Math.max(max, item.id), 0) + 1
      if (input.referrer_id) checkReferrer(input.referrer_id, items, id)
      if (input.staff_id) checkStaff(input.staff_id)

      const created: MockClient = {
        id,
        name: input.name.trim(),
        phone: input.phone.trim(),
        note: input.note.trim() || null,
        created_at: new Date().toISOString(),
        referrer_id: input.referrer_id || null,
        staff_id: input.staff_id || null
      }

      write([...items, created])
      return withStats(created, readVisits())
    },

    async update(id, patch) {
      await pause()

      const items = read()
      const current = items.find(item => item.id === id)
      if (!current) throw new AdminApiError('Ce client n’existe pas ou a été supprimée.', 404)

      const next = {
        name: patch.name ?? current.name,
        phone: patch.phone ?? current.phone,
        note: patch.note ?? current.note ?? ''
      }
      check(next, items, id)

      // Parrain : seul le gérant peut la changer une fois que le client est déjà venu.
      let referrerId = current.referrer_id ?? null
      if (patch.referrer_id !== undefined && patch.referrer_id !== referrerId) {
        if (!isAdmin() && readVisits().some(visit => visit.client_id === id)) {
          throw new AdminApiError('Seul le gérant peut changer le parrain d’un client déjà venu.', 403)
        }
        if (patch.referrer_id !== null) checkReferrer(patch.referrer_id, items, id)
        referrerId = patch.referrer_id
      }

      // Coiffeur référent : seul le gérant la change.
      let staffId = current.staff_id ?? null
      if (patch.staff_id !== undefined && patch.staff_id !== staffId) {
        if (!isAdmin()) throw new AdminApiError('Seul le gérant peut changer le coiffeur référent.', 403)
        if (patch.staff_id !== null) checkStaff(patch.staff_id)
        staffId = patch.staff_id
      }

      const updated: MockClient = { ...current, name: next.name.trim(), phone: next.phone.trim(), note: next.note.trim() || null, referrer_id: referrerId, staff_id: staffId }

      write(items.map(item => (item.id === id ? updated : item)))

      // Le nom et le numéro affichés dans les passages suivent la fiche.
      const visits = readVisits()
      if (visits.some(visit => visit.client_id === id)) {
        writeMock(MOCK_VISITS_KEY, visits.map(visit => (visit.client_id === id ? { ...visit, client_name: updated.name, client_phone: updated.phone } : visit)))
      }

      return withStats(updated, readVisits())
    }
  }
}

function createMockVisitsApi(): AdminVisitsApi {
  const { user: me } = useAuth()
  const servicesApi = createMockServicesApi()
  const read = () => readMock<AdminVisit>(MOCK_VISITS_KEY, [])
  const write = (items: AdminVisit[]) => writeMock(MOCK_VISITS_KEY, items)
  const isAdmin = () => me.value?.role === 'admin'

  return {
    async list(query = {}) {
      await pause()

      // Compte employé : seulement le jour en cours (la vraie protection est côté serveur).
      const today = todayIso()
      const from = isAdmin() ? query.from : today
      const to = isAdmin() ? query.to : today

      let rows = read()
      if (from) rows = rows.filter(row => row.visited_on >= from)
      if (to) rows = rows.filter(row => row.visited_on <= to)
      if (query.client_id) rows = rows.filter(row => row.client_id === query.client_id)
      if (query.staff_id !== undefined) rows = rows.filter(row => row.staff_id === query.staff_id)
      if (query.service_id) rows = rows.filter(row => row.service_id === query.service_id)
      if (query.reservation_id) rows = rows.filter(row => row.reservation_id === query.reservation_id)
      if (query.subscription_id) rows = rows.filter(row => row.subscription_id === query.subscription_id)

      const direction = query.order === 'asc' ? 1 : -1
      rows = [...rows].sort((a, b) => direction * (a.visited_on.localeCompare(b.visited_on) || a.id - b.id))

      const page = paginate(rows, query.page, query.per_page)
      return { data: page.data, meta: { ...page.meta, total_amount: String(sumAmounts(rows.map(row => row.amount))) } }
    },

    async create(input) {
      await pause()

      const today = todayIso()
      const errors: Record<string, string | undefined> = {
        ...validateVisitForm(
          { mode: 'existing', client_id: input.client_id, name: '', phone: '', service_id: input.service_id, staff_id: input.staff_id, amount: input.amount, date: input.date },
          today
        )
      }
      delete errors.client
      if (!isAdmin() && input.date !== today) errors.date = 'Vous ne pouvez enregistrer que les passages d’aujourd’hui.'
      if (Object.values(errors).some(Boolean)) toFieldErrors(errors)

      const client = readMock<MockClient>(MOCK_CLIENTS_KEY, []).find(item => item.id === input.client_id)
      if (!client) toFieldErrors({ client_id: 'Ce client n’existe plus.' })

      const service = await servicesApi.get(input.service_id).catch(() => null)
      if (!service) toFieldErrors({ service_id: 'Ce soin n’existe plus. Choisissez-en un autre.' })

      // Séance d'un abonnement : le client doit être la bonne, l'abonnement valable ce jour-là, le soin couvert, une séance disponible.
      let subscription: StoredSubscription | null = null
      if (input.subscription_id) {
        subscription = readMock<StoredSubscription>(MOCK_SUBSCRIPTIONS_KEY, []).find(item => item.id === input.subscription_id) ?? null
        if (!subscription || subscription.client_id !== client.id) toFieldErrors({ subscription_id: 'Cet abonnement n’existe pas pour ce client.' })
        if (subscription.cancelled_on) toFieldErrors({ subscription_id: 'Cet abonnement est annulé.' })
        if (input.date < subscription.starts_on || input.date > subscription.ends_on) {
          toFieldErrors({ subscription_id: 'Cet abonnement n’est pas valable à la date du passage.' })
        }
        if (!subscription.services.some(item => item.id === service.id)) toFieldErrors({ subscription_id: 'Ce soin n’est pas couvert par cet abonnement.' })

        const usedOn = subscriptionUsage(subscription.id, read())
        if (!usedOn.includes(input.date) && usedOn.length >= subscription.sessions_total) {
          toFieldErrors({ subscription_id: 'Toutes les séances de cet abonnement sont utilisées.' })
        }
      }

      // L’employé enregistre toujours à son propre nom ; le gérant choisit parmi l'équipe.
      let staffName = me.value?.name?.trim() || 'Équipe'
      let staffId: number | null = me.value?.id ?? 0
      if (isAdmin() && input.staff_id !== me.value?.id) {
        const member = readMockUsers().find(item => item.id === input.staff_id)
        if (!member) toFieldErrors({ staff_id: 'Ce employé n’existe plus.' })
        staffName = member.name
        staffId = member.id
      }

      const items = read()

      // Réduction de parrainage : un client qui y a droit (palier atteint, pas encore utilisé), pour un passage payé.
      const price = Number(cleanAmount(input.amount)) || 0
      let discount = 0
      let tierId: number | null = null
      if (input.referral_tier_id) {
        if (subscription) toFieldErrors({ referral_tier_id: 'La réduction de parrainage ne se cumule pas avec une séance d’abonnement.' })

        const tiers = readMock<AdminReferralTier>(MOCK_REFERRAL_KEY, [])
        const tier = tiers.find(item => item.id === input.referral_tier_id)
        if (!tier) toFieldErrors({ referral_tier_id: 'Ce palier n’existe plus.' })

        const counted = mockReferees(client.id, readMock<MockClient>(MOCK_CLIENTS_KEY, []), items).filter(referee => referee.visits_count > 0).length
        const reward = buildRewards(tiers, counted, mockUsedTiers(client.id, items)).find(item => item.tier_id === tier.id)
        if (!reward || reward.status === 'locked') toFieldErrors({ referral_tier_id: 'Ce client n’a pas encore droit à cette réduction.' })
        if (reward.status === 'used') toFieldErrors({ referral_tier_id: 'Cette réduction a déjà été utilisée.' })
        if (price <= 0) toFieldErrors({ amount: 'Indiquez le prix du soin pour appliquer la réduction.' })

        discount = computeDiscount(price, tier)
        tierId = tier.id
      }

      const created: AdminVisit = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        client_id: client.id,
        client_name: client.name,
        client_phone: client.phone,
        service_id: service.id,
        service_name: service.name,
        staff_id: staffId,
        staff_name: staffName,
        // Une séance d'abonnement est déjà payée : le passage vaut 0. Avec une réduction, le montant enregistré est le net payé.
        amount: subscription ? '0' : tierId ? String(price - discount) : cleanAmount(input.amount),
        visited_on: input.date,
        reservation_id: input.reservation_id ?? null,
        subscription_id: subscription ? subscription.id : null,
        discount_amount: tierId ? String(discount) : null,
        referral_tier_id: tierId,
        payment_method: subscription ? null : input.payment_method ?? null,
        created_at: new Date().toISOString()
      }

      write([...items, created])
      return created
    },

    async remove(id) {
      await pause()

      if (!isAdmin()) throw new AdminApiError('Seul le gérant peut supprimer un passage.', 403)

      const items = read()
      if (!items.some(item => item.id === id)) throw new AdminApiError('Ce passage n’existe pas ou a été supprimé.', 404)
      write(items.filter(item => item.id !== id))
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Parrainage : version démonstration. Départ vide : aucun palier, rien n'est inventé. */
/* -------------------------------------------------------------------------- */

function createMockReferralApi(): AdminReferralApi {
  const { user: me } = useAuth()
  const read = () => sortTiers(readMock<AdminReferralTier>(MOCK_REFERRAL_KEY, []))
  const write = (items: AdminReferralTier[]) => writeMock(MOCK_REFERRAL_KEY, items)

  function assertAdmin() {
    if (me.value?.role !== 'admin') throw new AdminApiError('Seul le gérant peut régler le parrainage.', 403)
  }

  function check(input: AdminReferralTierInput, ignoreId = 0) {
    const errors = validateTierForm({ referrals_required: String(input.referrals_required), kind: input.kind, value: String(input.value) }, read(), ignoreId)
    if (Object.values(errors).some(Boolean)) toFieldErrors(errors)
  }

  return {
    async listTiers() {
      await pause()
      return read()
    },

    async createTier(input) {
      await pause()
      assertAdmin()
      check(input)

      const items = read()
      const created: AdminReferralTier = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        referrals_required: input.referrals_required,
        kind: input.kind,
        value: input.value,
        created_at: new Date().toISOString()
      }

      write([...items, created])
      return created
    },

    async updateTier(id, input) {
      await pause()
      assertAdmin()

      const items = read()
      const current = items.find(item => item.id === id)
      if (!current) throw new AdminApiError('Ce palier n’existe pas ou a été supprimé.', 404)
      check(input, id)

      const updated: AdminReferralTier = { ...current, referrals_required: input.referrals_required, kind: input.kind, value: input.value }
      write(items.map(item => (item.id === id ? updated : item)))
      return updated
    },

    async removeTier(id) {
      await pause()
      assertAdmin()

      const items = read()
      if (!items.some(item => item.id === id)) throw new AdminApiError('Ce palier n’existe pas ou a été supprimé.', 404)
      write(items.filter(item => item.id !== id))
    },

    async forClient(clientId) {
      await pause()

      const clients = readMock<MockClient>(MOCK_CLIENTS_KEY, [])
      const client = clients.find(item => item.id === clientId)
      if (!client) throw new AdminApiError('Ce client n’existe pas ou a été supprimée.', 404)

      const visits = readMock<AdminVisit>(MOCK_VISITS_KEY, [])
      const referees = mockReferees(clientId, clients, visits)
      const counted = referees.filter(referee => referee.visits_count > 0).length
      const referrer = client.referrer_id ? clients.find(item => item.id === client.referrer_id) : undefined

      return {
        referrer: referrer ? { id: referrer.id, name: referrer.name } : null,
        referees,
        counted,
        rewards: buildRewards(read(), counted, mockUsedTiers(clientId, visits)),
        can_change_referrer: me.value?.role === 'admin' || !visits.some(visit => visit.client_id === clientId)
      }
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Forfaits et abonnements : version démonstration. Départ vide : aucun forfait, aucun prix inventé. */
/* -------------------------------------------------------------------------- */

function createMockPackagesApi(): AdminPackagesApi {
  const { user: me } = useAuth()
  const servicesApi = createMockServicesApi()
  const read = () => readMock<AdminPackage>(MOCK_PACKAGES_KEY, [])
  const write = (items: AdminPackage[]) => writeMock(MOCK_PACKAGES_KEY, items)

  function assertAdmin() {
    if (me.value?.role !== 'admin') throw new AdminApiError('Seul le gérant peut gérer les forfaits.', 403)
  }

  async function resolveServices(ids: number[]): Promise<PackageService[]> {
    const catalogue = (await servicesApi.list({ per_page: 100 })).data
    const found: PackageService[] = []

    for (const id of ids) {
      const service = catalogue.find(item => item.id === id)
      if (!service) toFieldErrors({ service_ids: 'Un des soins choisis n’existe plus.' })
      found.push({ id: service.id, name: service.name })
    }

    return found
  }

  /** Un forfait ne peut être affiché sur le site que s'il est en vente (pas de limite de nombre). */
  function checkSite(showOnSite: boolean, isActive: boolean) {
    if (!showOnSite) return

    if (!isActive) toFieldErrors({ show_on_site: 'Un forfait retiré de la vente ne peut pas être affiché sur le site.' })
  }

  function check(values: { name: string; description: string; service_ids: number[]; sessions: number; validity_days: number; price: string }, items: AdminPackage[], ignoreId = 0) {
    const errors: Record<string, string | undefined> = {
      ...validatePackageForm({
        name: values.name,
        description: values.description,
        service_ids: values.service_ids,
        sessions: String(values.sessions),
        validity_days: String(values.validity_days),
        price: values.price
      })
    }

    if (!errors.name && items.some(item => item.id !== ignoreId && item.name.trim().toLowerCase() === values.name.trim().toLowerCase())) {
      errors.name = 'Un forfait porte déjà ce nom.'
    }

    if (Object.values(errors).some(Boolean)) toFieldErrors(errors)
  }

  return {
    async list(query = {}) {
      await pause()
      assertAdmin()

      const search = (query.search ?? '').trim().toLowerCase()
      let items = read()
      if (search) items = items.filter(item => item.name.toLowerCase().includes(search))
      if (query.availability === 'visible') items = items.filter(item => item.is_active)
      if (query.availability === 'hidden') items = items.filter(item => !item.is_active)
      items = [...items].sort((a, b) => a.name.localeCompare(b.name, 'fr'))

      return paginate(items, query.page, query.per_page)
    },

    async get(id) {
      await pause()
      assertAdmin()
      const found = read().find(item => item.id === id)
      if (!found) throw new AdminApiError('Ce forfait n’existe pas ou a été supprimé.', 404)
      return found
    },

    async create(input) {
      await pause()
      assertAdmin()

      const items = read()
      check(input, items)
      checkSite(input.show_on_site, input.is_active)
      const services = await resolveServices(input.service_ids)

      const created: AdminPackage = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        name: input.name.trim(),
        description: input.description.trim(),
        services,
        sessions: input.sessions,
        validity_days: input.validity_days,
        price: cleanAmount(input.price) || null,
        is_active: input.is_active,
        show_on_site: input.is_active && input.show_on_site,
        created_at: new Date().toISOString()
      }

      write([...items, created])
      return created
    },

    async update(id, patch) {
      await pause()
      assertAdmin()

      const items = read()
      const index = items.findIndex(item => item.id === id)
      const current = items[index]
      if (!current) throw new AdminApiError('Ce forfait n’existe pas ou a été supprimé.', 404)

      const merged = {
        name: patch.name ?? current.name,
        description: patch.description ?? current.description,
        service_ids: patch.service_ids ?? current.services.map(service => service.id),
        sessions: patch.sessions ?? current.sessions,
        validity_days: patch.validity_days ?? current.validity_days,
        price: patch.price ?? current.price ?? ''
      }
      check(merged, items, id)

      const isActive = patch.is_active ?? current.is_active
      // Retirer un forfait de la vente le retire aussi du site ; l'afficher demande qu'il soit en vente et qu'il reste de la place.
      const showOnSite = isActive && (patch.show_on_site ?? current.show_on_site)
      if (showOnSite && !current.show_on_site) checkSite(true, isActive)

      const updated: AdminPackage = {
        ...current,
        name: merged.name.trim(),
        description: merged.description.trim(),
        services: patch.service_ids ? await resolveServices(patch.service_ids) : current.services,
        sessions: merged.sessions,
        validity_days: merged.validity_days,
        price: cleanAmount(merged.price) || null,
        is_active: isActive,
        show_on_site: showOnSite
      }

      items[index] = updated
      write(items)
      return updated
    }
  }
}

/** Rapports de démonstration : calculés d'après les passages et les abonnements gardés dans le navigateur. */
function createMockReportsApi(): AdminReportsApi {
  const { user: me } = useAuth()

  return {
    async get(query) {
      await pause()

      if (me.value?.role !== 'admin') throw new AdminApiError('Les rapports sont réservés au gérant.', 403)
      if (!isValidRange(query.from, query.to)) toFieldErrors({ from: 'Les dates ne sont pas valides.' })

      const visits = readMock<AdminVisit>(MOCK_VISITS_KEY, [])
      const sales = readMock<StoredSubscription>(MOCK_SUBSCRIPTIONS_KEY, [])
      // Commandes de la boutique (payées en ligne) : le vrai serveur les compte lui-même.
      const orders = readMock<PaidOrder>(DEMO_ORDERS_KEY, [])
      return buildReport(query, visits, sales, orders)
    }
  }
}

function createMockSubscriptionsApi(): AdminSubscriptionsApi {
  const { user: me } = useAuth()
  const isAdmin = () => me.value?.role === 'admin'
  const read = () => readMock<StoredSubscription>(MOCK_SUBSCRIPTIONS_KEY, [])
  const write = (items: StoredSubscription[]) => writeMock(MOCK_SUBSCRIPTIONS_KEY, items)
  const readVisits = () => readMock<AdminVisit>(MOCK_VISITS_KEY, [])

  function assertAdmin() {
    if (!isAdmin()) throw new AdminApiError('Seul le gérant peut gérer les abonnements.', 403)
  }

  /** Ce que voit l'appelant : séances utilisées d'après les passages ; l’employé n'a ni montant ni historique des jours passés. */
  function view(stored: StoredSubscription, visits: AdminVisit[]): AdminSubscription {
    const usedOn = subscriptionUsage(stored.id, visits)
    const today = todayIso()

    return {
      ...stored,
      amount: isAdmin() ? stored.amount : null,
      sessions_used: usedOn.length,
      used_on: isAdmin() ? usedOn : usedOn.filter(day => day === today)
    }
  }

  function find(id: number): StoredSubscription {
    const found = read().find(item => item.id === id)
    if (!found) throw new AdminApiError('Cet abonnement n’existe pas ou a été supprimé.', 404)
    return found
  }

  return {
    async list(query = {}) {
      await pause()

      // Employé : seulement les abonnements en cours d'un client (pour utiliser une séance), jamais la liste complète.
      if (!isAdmin() && !query.client_id) throw new AdminApiError('Seul le gérant peut voir la liste des abonnements.', 403)

      const today = todayIso()
      const visits = readVisits()
      const search = (query.search ?? '').trim().toLowerCase()
      const searchDigits = search.replace(/\D/g, '')

      let rows = read().map(item => view(item, visits))
      if (!isAdmin()) rows = rows.filter(row => subscriptionState(row, today) === 'active')
      if (query.client_id) rows = rows.filter(row => row.client_id === query.client_id)
      if (query.status === 'active') rows = rows.filter(row => subscriptionState(row, today) === 'active')
      if (query.status === 'ended') rows = rows.filter(row => subscriptionState(row, today) !== 'active')
      if (query.sold_from) rows = rows.filter(row => row.sold_on >= (query.sold_from as string))
      if (query.sold_to) rows = rows.filter(row => row.sold_on <= (query.sold_to as string))
      if (search) {
        rows = rows.filter(row =>
          row.client_name.toLowerCase().includes(search)
          || row.package_name.toLowerCase().includes(search)
          || (searchDigits.length >= 3 && row.client_phone.replace(/\D/g, '').includes(searchDigits))
        )
      }

      rows = [...rows].sort((a, b) => b.sold_on.localeCompare(a.sold_on) || b.id - a.id)

      const page = paginate(rows, query.page, query.per_page)
      return { data: page.data, meta: { ...page.meta, total_amount: isAdmin() ? String(sumAmounts(rows.map(row => row.amount))) : null } }
    },

    async get(id) {
      await pause()
      assertAdmin()
      return view(find(id), readVisits())
    },

    async create(input) {
      await pause()
      assertAdmin()

      const today = todayIso()
      const checked = validateSubscriptionForm(
        { client_id: input.client_id, package_id: input.package_id, starts_on: input.starts_on, amount: input.amount },
        today
      )
      const errors: Record<string, string | undefined> = {
        client_id: checked.client,
        package_id: checked.package_id,
        starts_on: checked.starts_on,
        amount: checked.amount
      }
      if ((input.note ?? '').length > PACKAGE_LIMITS.note) errors.note = `La note est trop longue (${PACKAGE_LIMITS.note} caractères au maximum).`
      if (Object.values(errors).some(Boolean)) toFieldErrors(errors)

      const client = readMock<MockClient>(MOCK_CLIENTS_KEY, []).find(item => item.id === input.client_id)
      if (!client) toFieldErrors({ client_id: 'Ce client n’existe plus.' })

      const pack = readMock<AdminPackage>(MOCK_PACKAGES_KEY, []).find(item => item.id === input.package_id)
      if (!pack) toFieldErrors({ package_id: 'Ce forfait n’existe plus. Choisissez-en un autre.' })
      if (!pack.is_active) toFieldErrors({ package_id: 'Ce forfait n’est plus proposé à la vente.' })

      const items = read()
      const created: StoredSubscription = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        client_id: client.id,
        client_name: client.name,
        client_phone: client.phone,
        package_id: pack.id,
        package_name: pack.name,
        // Le forfait est recopié : le modifier plus tard ne change pas cet abonnement.
        services: pack.services.map(service => ({ ...service })),
        sessions_total: pack.sessions,
        sold_on: today,
        starts_on: input.starts_on,
        ends_on: lastValidDay(input.starts_on, pack.validity_days),
        amount: cleanAmount(input.amount),
        cancelled_on: null,
        note: (input.note ?? '').trim() || null,
        created_at: new Date().toISOString()
      }

      write([...items, created])
      return view(created, readVisits())
    },

    async update(id, patch) {
      await pause()
      assertAdmin()

      const note = patch.note.trim()
      if (note.length > PACKAGE_LIMITS.note) toFieldErrors({ note: `La note est trop longue (${PACKAGE_LIMITS.note} caractères au maximum).` })

      const items = read()
      const index = items.findIndex(item => item.id === id)
      const current = items[index]
      if (!current) throw new AdminApiError('Cet abonnement n’existe pas ou a été supprimé.', 404)

      const updated = { ...current, note: note || null }
      items[index] = updated
      write(items)
      return view(updated, readVisits())
    },

    async cancel(id) {
      await pause()
      assertAdmin()

      const items = read()
      const index = items.findIndex(item => item.id === id)
      const current = items[index]
      if (!current) throw new AdminApiError('Cet abonnement n’existe pas ou a été supprimé.', 404)
      if (current.cancelled_on) throw new AdminApiError('Cet abonnement est déjà annulé.', 409)

      const updated = { ...current, cancelled_on: todayIso() }
      items[index] = updated
      write(items)
      return view(updated, readVisits())
    }
  }
}

/* ---------- Facturation ---------- */

function invoiceFromResponse(response: unknown): AdminInvoice {
  const body = response as { data?: unknown } | null
  const invoice = normalizeInvoice(body && typeof body === 'object' && 'data' in body ? body.data : response)
  if (!invoice) throw new AdminApiError('La réponse du serveur est illisible. Réessayez dans un instant.', 502)
  return invoice
}

function createRealInvoicesApi(): AdminInvoicesApi {
  const call = createCaller()

  async function post(path: string, body: Record<string, unknown>) {
    return invoiceFromResponse(await call<unknown>(path, { method: 'POST', body }))
  }

  return {
    async list(query = {}) {
      const params: Record<string, string | number> = {}
      if (query.status) params.status = query.status
      if (query.search?.trim()) params.search = query.search.trim()
      if (query.page) params.page = query.page
      if (query.per_page) params.per_page = query.per_page

      const response = await call<{ data?: unknown[]; meta?: Paginated<AdminInvoice>['meta'] } | unknown[]>('/admin/invoices', { method: 'GET', query: params })
      const rows = Array.isArray(response) ? response : (response.data ?? [])
      const data = rows.map(normalizeInvoice).filter((item): item is AdminInvoice => item !== null)
      const meta = !Array.isArray(response) && response.meta ? response.meta : { current_page: 1, last_page: 1, per_page: data.length || 1, total: data.length }
      return { data, meta }
    },
    async get(id) {
      return invoiceFromResponse(await call<unknown>(`/admin/invoices/${id}`, { method: 'GET' }))
    },
    create(input) {
      return post('/admin/invoices', {
        client_id: input.client_id,
        client_name: input.client_name.trim(),
        client_phone: input.client_phone.trim(),
        issued_on: input.issued_on,
        lines: input.lines.map(invoiceLineForApi),
        discount: input.discount,
        note: input.note.trim() || null,
        delivery: input.delivery ? { address: input.delivery.address.trim(), phone: input.delivery.phone.trim() } : null,
        visit_id: input.visit_id,
        order_id: input.order_id ?? null
      })
    },
    pay(id, payment) {
      return post(`/admin/invoices/${id}/payment`, { method: payment.method, reference: payment.reference.trim() || null, paid_on: payment.paid_on })
    },
    cancel(id) {
      return post(`/admin/invoices/${id}/cancel`, {})
    }
  }
}

function createMockInvoicesApi(): AdminInvoicesApi {
  const { user: me } = useAuth()
  const read = () => readMock<AdminInvoice>(MOCK_INVOICES_KEY, [])
  const write = (items: AdminInvoice[]) => writeMock(MOCK_INVOICES_KEY, items)

  function requireAdmin() {
    if (me.value?.role !== 'admin') throw new AdminApiError('La facturation est réservée au gérant.', 403)
  }

  function find(items: AdminInvoice[], id: number) {
    const index = items.findIndex(item => item.id === id)
    if (index === -1) throw new AdminApiError('Cette facture n’existe pas ou a été supprimée.', 404)
    return index
  }

  return {
    async list(query = {}) {
      await pause()
      requireAdmin()

      const search = (query.search ?? '').trim().toLowerCase()
      const digits = search.replace(/\D/g, '')
      let rows = read()
      if (query.status) rows = rows.filter(row => row.status === query.status)
      if (search) {
        rows = rows.filter(row => row.number.toLowerCase().includes(search) || row.client_name.toLowerCase().includes(search) || (digits.length >= 3 && row.client_phone.replace(/\D/g, '').includes(digits)))
      }
      rows = [...rows].sort((a, b) => b.issued_on.localeCompare(a.issued_on) || b.id - a.id)
      return paginate(rows, query.page, query.per_page)
    },

    async get(id) {
      await pause()
      requireAdmin()
      const items = read()
      return items[find(items, id)]!
    },

    async create(input) {
      await pause()
      requireAdmin()

      const lines = input.lines.filter(line => line.label.trim() || line.unit_price > 0)
      const checked = { ...input, lines }
      const errors = validateInvoiceForm(checked)
      if (Object.values(errors).some(Boolean)) toFieldErrors(errors)

      const items = read()
      const year = input.issued_on.slice(0, 4)
      const used = items.filter(item => item.number.startsWith(`FA-${year}-`)).map(item => Number(item.number.split('-')[2]) || 0)
      const next = (used.length ? Math.max(...used) : 0) + 1

      const created: AdminInvoice = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        number: `FA-${year}-${String(next).padStart(4, '0')}`,
        issued_on: input.issued_on,
        client_id: input.client_id,
        client_name: input.client_name.trim(),
        client_phone: input.client_phone.trim(),
        lines: lines.map(invoiceLineForApi),
        discount: input.discount,
        total: invoiceTotal(lines, input.discount),
        status: 'unpaid',
        payment_method: null,
        payment_reference: null,
        paid_on: null,
        delivery: input.delivery ? { address: input.delivery.address.trim(), phone: input.delivery.phone.trim() } : null,
        note: input.note.trim() || null,
        visit_id: input.visit_id,
        order_id: input.order_id ?? null,
        created_at: new Date().toISOString()
      }

      write([created, ...items])
      return created
    },

    async pay(id, payment) {
      await pause()
      requireAdmin()
      const items = read()
      const index = find(items, id)
      const current = items[index]!
      if (current.status !== 'unpaid') throw new AdminApiError(current.status === 'paid' ? 'Cette facture est déjà payée.' : 'Une facture annulée ne peut pas être payée.', 409)
      if (!isValidIsoDate(payment.paid_on)) toFieldErrors({ paid_on: 'Choisissez la date du paiement.' })

      const updated: AdminInvoice = { ...current, status: 'paid', payment_method: payment.method, payment_reference: payment.reference.trim() || null, paid_on: payment.paid_on }
      items[index] = updated
      write(items)
      return updated
    },

    async cancel(id) {
      await pause()
      requireAdmin()
      const items = read()
      const index = find(items, id)
      const current = items[index]!
      if (current.status !== 'unpaid') throw new AdminApiError(current.status === 'paid' ? 'Une facture payée ne peut pas être annulée ici.' : 'Cette facture est déjà annulée.', 409)

      const updated: AdminInvoice = { ...current, status: 'cancelled' }
      items[index] = updated
      write(items)
      return updated
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Services connectés : version réelle (routes /admin/integrations, PROPOSITION à valider avec le back). */
/* -------------------------------------------------------------------------- */

function createRealIntegrationsApi(): AdminIntegrationsApi {
  const call = createCaller()

  return {
    async list() {
      const payload = await call<unknown>('/admin/integrations', { method: 'GET' })
      return normalizeIntegrationList(payload) ?? unreadable()
    },

    async create(input) {
      const payload = await call<unknown>('/admin/integrations', { method: 'POST', body: integrationForApi(input) })
      return normalizeIntegration(payload)
    },

    async update(id, patch) {
      const body: Record<string, unknown> = {}
      if (patch.name !== undefined) body.name = patch.name.trim()
      if (patch.description !== undefined) body.description = patch.description.trim() || null
      if (patch.environment !== undefined) body.environment = patch.environment
      if (patch.is_active !== undefined) body.is_active = patch.is_active
      if (patch.notes !== undefined) body.notes = patch.notes.trim() || null
      if (patch.settings !== undefined) body.settings = patch.settings
      // Un secret vide n'est jamais envoyé : le serveur garde celui qu'il a.
      if (patch.secrets !== undefined && Object.keys(patch.secrets).length > 0) body.secrets = patch.secrets

      const payload = await call<unknown>(`/admin/integrations/${id}`, { method: 'PATCH', body })
      return normalizeIntegration(payload)
    },

    async remove(id) {
      await call<unknown>(`/admin/integrations/${id}`, { method: 'DELETE' })
    },

    async test(input) {
      const payload = await call<unknown>('/admin/integrations/test', { method: 'POST', body: input })
      return normalizeTestResult(payload)
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Services connectés : version démonstration (navigateur, aucune API).       */
/* Aucune clé n'est gardée : seulement « •••• » et les 4 derniers caractères. */
/* -------------------------------------------------------------------------- */

function createMockIntegrationsApi(): AdminIntegrationsApi {
  const { user: me } = useAuth()

  function requireSuper() {
    if (me.value?.is_super_admin !== true) throw new AdminApiError('Seul le super administrateur gère les services connectés.', 403)
  }

  function check(values: IntegrationFormValues, hints: Record<string, string | null>) {
    const errors = validateIntegrationForm(values, hints)
    const fieldErrors: Record<string, string[]> = {}
    for (const [key, message] of Object.entries(errors)) if (message) fieldErrors[key] = [message]
    if (Object.keys(fieldErrors).length > 0) throw new AdminApiError('Vérifiez les champs signalés.', 422, fieldErrors)
  }

  /** Un seul service actif par catégorie : le serveur ne doit pas deviner lequel utiliser. */
  function ensureSingleActive(items: AdminIntegration[], category: AdminIntegration['category'], id: number) {
    const other = items.find(item => item.category === category && item.is_active && item.id !== id)
    if (!other) return

    const label = integrationCategory(category)?.label ?? category
    throw new AdminApiError('Vérifiez les champs signalés.', 422, {
      is_active: [`Un autre service est déjà actif dans la catégorie « ${label} » (« ${other.name} »). Désactivez-le d’abord.`]
    })
  }

  function hintsAfter(current: Record<string, string | null>, values: IntegrationFormValues): Record<string, string | null> {
    const typed = typedSecrets(values)
    const hints: Record<string, string | null> = {}

    for (const spec of integrationFields(values.category)) {
      if (!spec.secret) continue
      hints[spec.key] = typed[spec.key] ? maskSecret(typed[spec.key]!) : (current[spec.key] ?? null)
    }

    return hints
  }

  return {
    async list() {
      await pause()
      requireSuper()
      return sortIntegrations(readMockIntegrations())
    },

    async create(input) {
      await pause()
      requireSuper()

      const items = readMockIntegrations()
      check(input, {})
      if (input.is_active) ensureSingleActive(items, input.category, 0)

      const created: AdminIntegration = {
        id: items.reduce((max, item) => Math.max(max, item.id), 0) + 1,
        category: input.category,
        provider: input.provider,
        name: input.name.trim(),
        description: input.description.trim(),
        environment: input.environment,
        is_active: input.is_active,
        notes: input.notes.trim(),
        settings: cleanSettings(input),
        secret_hints: hintsAfter({}, input),
        last_check_at: null,
        last_check_status: 'untested',
        last_check_message: ''
      }

      writeMockIntegrations([...items, created])
      return created
    },

    async update(id, patch) {
      await pause()
      requireSuper()

      const items = readMockIntegrations()
      const current = items.find(item => item.id === id)
      if (!current) throw new AdminApiError('Ce service n’existe pas ou a été supprimé.', 404)

      const values: IntegrationFormValues = {
        ...integrationToForm(current),
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.description !== undefined ? { description: patch.description } : {}),
        ...(patch.environment !== undefined ? { environment: patch.environment } : {}),
        ...(patch.is_active !== undefined ? { is_active: patch.is_active } : {}),
        ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
        settings: { ...current.settings, ...(patch.settings ?? {}) },
        secrets: patch.secrets ?? {}
      }

      check(values, current.secret_hints)
      if (values.is_active && !current.is_active) ensureSingleActive(items, current.category, id)

      const changedAccess = patch.environment !== undefined || patch.settings !== undefined || Object.keys(typedSecrets(values)).length > 0
      const updated: AdminIntegration = {
        ...current,
        name: values.name.trim(),
        description: values.description.trim(),
        environment: values.environment,
        is_active: values.is_active,
        notes: values.notes.trim(),
        settings: cleanSettings(values),
        secret_hints: hintsAfter(current.secret_hints, values),
        // Une clé, un réglage ou un environnement modifié rend l'ancien test caduc.
        ...(changedAccess ? { last_check_at: null, last_check_status: 'untested' as const, last_check_message: '' } : {})
      }

      writeMockIntegrations(items.map(item => (item.id === id ? updated : item)))
      return updated
    },

    async remove(id) {
      await pause()
      requireSuper()

      const items = readMockIntegrations()
      if (!items.some(item => item.id === id)) throw new AdminApiError('Ce service n’existe pas ou a été supprimé.', 404)
      writeMockIntegrations(items.filter(item => item.id !== id))
    },

    async test(input) {
      await pause(300)
      requireSuper()

      const stored = input.id ? readMockIntegrations().find(item => item.id === input.id) : undefined
      if (input.id && !stored) throw new AdminApiError('Ce service n’existe pas ou a été supprimé.', 404)

      // Les champs doivent être complets (comme le ferait le serveur avant d'appeler le fournisseur).
      check(
        {
          category: input.category,
          provider: input.provider,
          name: stored?.name ?? 'Service',
          description: '',
          environment: input.environment,
          is_active: true,
          notes: '',
          settings: input.settings,
          secrets: input.secrets
        },
        stored?.secret_hints ?? {}
      )

      // Rien n'est envoyé au fournisseur : ce n'est ni un succès ni un échec, et l'état du service ne change pas.
      return {
        ok: false,
        demo: true,
        checked_at: null,
        message: 'Démonstration : aucune connexion réelle n’a été testée.'
      }
    }
  }
}

export function useAdminApi() {
  const config = useRuntimeConfig()

  return {
    isMock: Boolean(config.public.adminMock),
    products: config.public.adminMock ? createMockProductsApi() : createRealProductsApi(),
    services: config.public.adminMock ? createMockServicesApi() : createRealServicesApi(),
    availability: config.public.adminMock ? createMockAvailabilityApi() : createRealAvailabilityApi(),
    reservations: config.public.adminMock ? createMockReservationsApi() : createRealReservationsApi(),
    site: config.public.adminMock ? createMockSiteApi(defaultSiteSettings(config.public)) : createRealSiteApi(),
    gallery: config.public.adminMock ? createMockGalleryApi() : createRealGalleryApi(),
    articles: config.public.adminMock ? createMockArticlesApi() : createRealArticlesApi(),
    reviews: config.public.adminMock ? createMockReviewsApi() : createRealReviewsApi(),
    messages: config.public.adminMock ? createMockMessagesApi() : createRealMessagesApi(),
    users: config.public.adminMock ? createMockUsersApi() : createRealUsersApi(),
    roles: config.public.adminMock ? createMockRolesApi() : createRealRolesApi(),
    tasks: config.public.adminMock ? createMockTasksApi() : createRealTasksApi(),
    integrations: config.public.adminMock ? createMockIntegrationsApi() : createRealIntegrationsApi(),
    clients: config.public.adminMock ? createMockClientsApi() : createRealClientsApi(),
    visits: config.public.adminMock ? createMockVisitsApi() : createRealVisitsApi(),
    packages: config.public.adminMock ? createMockPackagesApi() : createRealPackagesApi(),
    subscriptions: config.public.adminMock ? createMockSubscriptionsApi() : createRealSubscriptionsApi(),
    reports: config.public.adminMock ? createMockReportsApi() : createRealReportsApi(),
    clientBadges: config.public.adminMock ? createMockClientBadgesApi() : createRealClientBadgesApi(),
    referral: config.public.adminMock ? createMockReferralApi() : createRealReferralApi(),
    invoices: config.public.adminMock ? createMockInvoicesApi() : createRealInvoicesApi()
  }
}
