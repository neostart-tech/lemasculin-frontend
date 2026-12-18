import {
  fieldLabel,
  integrationCategory,
  integrationFields,
  integrationProvider,
  integrationProviders,
  INTEGRATION_CATEGORIES
} from '~/data/integrations'
import type {
  AdminIntegration,
  AdminIntegrationPatch,
  IntegrationCategory,
  IntegrationCheckStatus,
  IntegrationEnvironment,
  IntegrationFormErrors,
  IntegrationFormValues,
  IntegrationTestInput,
  IntegrationTestResult
} from '~/types/admin'

export const INTEGRATION_LIMITS = { nameMin: 2, name: 60, description: 200, notes: 500, secretMin: 8, secretMax: 255 } as const

const CATEGORY_ORDER = INTEGRATION_CATEGORIES.map(category => category.id)

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload) && 'data' in payload) return payload.data
  return payload
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

export function isIntegrationCategory(value: unknown): value is IntegrationCategory {
  return typeof value === 'string' && CATEGORY_ORDER.includes(value as IntegrationCategory)
}

export function categoryLabel(id: IntegrationCategory): string {
  return integrationCategory(id)?.label ?? id
}

export function providerLabel(id: string): string {
  return integrationProvider(id)?.label ?? id
}

export function environmentLabel(environment: IntegrationEnvironment): string {
  return environment === 'production' ? 'Production' : 'Test'
}

/**
 * Ce qu'on affiche d'une clé enregistrée : « •••• » et ses 4 derniers caractères. Même si un serveur renvoyait par erreur la clé entière,
 * on n'en montre jamais plus que cela (et on ne la garde pas).
 */
export function maskSecret(value: string): string {
  const clean = value.trim()
  return clean.length >= 8 ? `••••${clean.slice(-4)}` : '••••'
}

/** Lit les « indices » de secrets reçus du serveur : texte masqué, ou `true` (« enregistré »), ou rien (null). */
function normalizeHints(raw: unknown, keys: string[]): Record<string, string | null> {
  const source = isRecord(raw) ? raw : {}
  const hints: Record<string, string | null> = {}

  for (const key of keys) {
    const value = source[key]
    if (typeof value === 'string' && value.trim()) hints[key] = value.trim().startsWith('••••') && value.trim().length <= 12 ? value.trim() : maskSecret(value)
    else if (value === true) hints[key] = '••••'
    else hints[key] = null
  }

  return hints
}

/** Lit un service reçu du serveur. Null s'il est inutilisable (pas d'identifiant, de nom, de catégorie…). */
export function normalizeIntegration(payload: unknown): AdminIntegration | null {
  const record = unwrap(payload)
  if (!isRecord(record)) return null

  const id = Number(record.id)
  const name = text(record.name)
  if (!Number.isInteger(id) || id <= 0 || !name || !isIntegrationCategory(record.category)) return null

  const category = record.category
  const specs = integrationFields(category)
  const rawSettings = isRecord(record.settings) ? record.settings : {}
  const settings: Record<string, string> = {}

  for (const spec of specs) {
    if (spec.secret) continue
    const value = rawSettings[spec.key]
    settings[spec.key] = typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : ''
  }

  const status = record.last_check_status
  const lastStatus: IntegrationCheckStatus = status === 'ok' || status === 'failed' ? status : 'untested'
  const provider = text(record.provider)

  return {
    id,
    category,
    provider: provider || integrationProviders(category)[0]?.id || '',
    name,
    description: text(record.description),
    environment: record.environment === 'test' ? 'test' : 'production',
    // Sans information claire, on affiche « Inactif » : on ne laisse pas croire qu'un service marche.
    is_active: record.is_active === true,
    notes: text(record.notes),
    settings,
    secret_hints: normalizeHints(record.secret_hints ?? record.secrets_set, specs.filter(spec => spec.secret).map(spec => spec.key)),
    last_check_at: typeof record.last_check_at === 'string' && record.last_check_at ? record.last_check_at : null,
    last_check_status: lastStatus,
    last_check_message: text(record.last_check_message)
  }
}

/** Liste de services. Null si ce n'est pas une liste, ou si aucun service n'est lisible. */
export function normalizeIntegrationList(payload: unknown): AdminIntegration[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  const items = list.map(normalizeIntegration).filter((item): item is AdminIntegration => item !== null)
  if (list.length > 0 && items.length === 0) return null
  return items
}

/** Résultat d'un test de connexion renvoyé par le serveur. */
export function normalizeTestResult(payload: unknown): IntegrationTestResult {
  const record = unwrap(payload)
  const source = isRecord(record) ? record : {}
  const ok = source.ok === true || source.status === 'ok' || source.success === true

  return {
    ok,
    message: text(source.message) || (ok ? 'La connexion fonctionne.' : 'La connexion a échoué.'),
    checked_at: typeof source.checked_at === 'string' && source.checked_at ? source.checked_at : null
  }
}

/** Par catégorie (SMS, WhatsApp, Paiement, E-mail), puis par nom. */
export function sortIntegrations(items: AdminIntegration[]): AdminIntegration[] {
  return [...items].sort((a, b) => {
    const byCategory = CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
    return byCategory !== 0 ? byCategory : a.name.localeCompare(b.name, 'fr')
  })
}

export function matchesIntegration(item: AdminIntegration, search: string): boolean {
  const query = search.trim().toLowerCase()
  if (!query) return true
  return [item.name, item.description, providerLabel(item.provider), categoryLabel(item.category)].some(value => value.toLowerCase().includes(query))
}

/** « 15/12/2026 à 14:30 », ou vide. */
export function formatCheckDate(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const day = new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
  const time = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(date)
  return `${day} à ${time}`
}

export function checkLabel(status: IntegrationCheckStatus): string {
  if (status === 'ok') return 'Connexion OK'
  if (status === 'failed') return 'Échec de la connexion'
  return 'Non testé'
}

/** Valeurs de départ d'un nouveau service de cette catégorie. */
export function blankIntegration(category: IntegrationCategory = 'sms'): IntegrationFormValues {
  const provider = integrationProviders(category)[0]
  const settings: Record<string, string> = {}

  for (const spec of integrationFields(category)) {
    if (!spec.secret) settings[spec.key] = spec.defaultValue ?? ''
  }

  return {
    category,
    provider: provider?.id ?? '',
    name: provider?.label ?? '',
    description: '',
    environment: 'production',
    is_active: true,
    notes: '',
    settings,
    secrets: {}
  }
}

/** Les secrets réellement saisis (sans espaces autour), les autres sont ignorés. */
export function typedSecrets(values: Pick<IntegrationFormValues, 'category' | 'secrets'>): Record<string, string> {
  const typed: Record<string, string> = {}

  for (const spec of integrationFields(values.category)) {
    if (!spec.secret) continue
    const value = (values.secrets[spec.key] ?? '').trim()
    if (value) typed[spec.key] = value
  }

  return typed
}

/** Les réglages (sans secrets), nettoyés, pour les champs de la catégorie seulement. */
export function cleanSettings(values: Pick<IntegrationFormValues, 'category' | 'settings'>): Record<string, string> {
  const settings: Record<string, string> = {}

  for (const spec of integrationFields(values.category)) {
    if (!spec.secret) settings[spec.key] = (values.settings[spec.key] ?? '').trim()
  }

  return settings
}

function isHttpsUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && Boolean(url.hostname)
  } catch {
    return false
  }
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/**
 * Contrôles du formulaire (le serveur refait les siens). `hints` = les secrets déjà enregistrés du service qu'on modifie :
 * un secret déjà enregistré n'est pas à retaper.
 */
export function validateIntegrationForm(
  values: IntegrationFormValues,
  hints: Record<string, string | null> = {}
): IntegrationFormErrors {
  const errors: IntegrationFormErrors = {}

  if (!isIntegrationCategory(values.category)) {
    errors.category = 'Choisissez une catégorie.'
    return errors
  }

  if (!integrationProviders(values.category).some(provider => provider.id === values.provider)) errors.provider = 'Choisissez un fournisseur.'

  const name = values.name.trim()
  if (!name) errors.name = 'Donnez un nom au service.'
  else if (name.length < INTEGRATION_LIMITS.nameMin) errors.name = 'Ce nom est trop court.'
  else if (name.length > INTEGRATION_LIMITS.name) errors.name = `Ce nom est trop long (${INTEGRATION_LIMITS.name} caractères au maximum).`

  if (values.description.trim().length > INTEGRATION_LIMITS.description) errors.description = `Au plus ${INTEGRATION_LIMITS.description} caractères.`
  if (values.notes.trim().length > INTEGRATION_LIMITS.notes) errors.notes = `Au plus ${INTEGRATION_LIMITS.notes} caractères.`
  if (values.environment !== 'production' && values.environment !== 'test') errors.environment = 'Choisissez Production ou Test.'

  for (const spec of integrationFields(values.category)) {
    const label = fieldLabel(spec, values.environment)

    if (spec.secret) {
      const typed = (values.secrets[spec.key] ?? '').trim()
      const saved = Boolean(hints[spec.key])

      if (typed) {
        if (/\s/.test(typed)) errors[spec.key] = 'Cette valeur ne doit pas contenir d’espace.'
        else if (typed.length < INTEGRATION_LIMITS.secretMin) errors[spec.key] = `Trop court (${INTEGRATION_LIMITS.secretMin} caractères au minimum). Vérifiez que vous avez tout copié.`
        else if (typed.length > INTEGRATION_LIMITS.secretMax) errors[spec.key] = `Trop long (${INTEGRATION_LIMITS.secretMax} caractères au maximum).`
      } else if (spec.required && !saved) {
        errors[spec.key] = `Saisissez : ${label.toLowerCase()}.`
      }
      continue
    }

    const value = (values.settings[spec.key] ?? '').trim()

    if (!value) {
      if (spec.required) errors[spec.key] = `Renseignez : ${label.toLowerCase()}.`
      continue
    }

    if (spec.maxLength && value.length > spec.maxLength) errors[spec.key] = `Au plus ${spec.maxLength} caractères.`
    else if (spec.kind === 'url' && !isHttpsUrl(value)) errors[spec.key] = 'Écrivez une adresse complète qui commence par https://.'
    else if (spec.kind === 'email' && !EMAIL.test(value)) errors[spec.key] = 'Cette adresse e-mail n’est pas valide.'
    else if (spec.kind === 'number') {
      const number = Number(value)
      if (!/^\d+$/.test(value) || number < (spec.min ?? 0) || number > (spec.max ?? Number.MAX_SAFE_INTEGER)) {
        errors[spec.key] = spec.max ? `Écrivez un nombre entier entre ${spec.min ?? 0} et ${spec.max}.` : 'Écrivez un nombre entier.'
      }
    } else if (spec.kind === 'select' && !spec.options?.some(option => option.value === value)) errors[spec.key] = 'Choisissez dans la liste.'
    else if (spec.pattern && !spec.pattern.test(value)) errors[spec.key] = spec.patternMessage ?? 'Format incorrect.'
  }

  return errors
}

/** Range les erreurs 422 du serveur (`settings.sender_name`, `secrets.api_key`, `is_active`…) sous les champs du formulaire. */
export function mapIntegrationApiErrors(fieldErrors: Record<string, string[]>, category: IntegrationCategory): IntegrationFormErrors {
  const errors: IntegrationFormErrors = {}
  const known = new Set<string>(['name', 'description', 'notes', 'provider', 'category', 'environment', 'is_active', ...integrationFields(category).map(spec => spec.key)])

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.').pop() ?? rawKey
    if (known.has(key)) errors[key] ??= message
  }

  return errors
}

/** Corps d'une création. Les secrets saisis partent une fois ; le front ne les garde pas. */
export function integrationForApi(values: IntegrationFormValues) {
  return {
    category: values.category,
    provider: values.provider,
    name: values.name.trim(),
    description: values.description.trim() || null,
    environment: values.environment,
    is_active: values.is_active,
    notes: values.notes.trim() || null,
    settings: cleanSettings(values),
    secrets: typedSecrets(values)
  }
}

/** Corps d'un test (formulaire pas encore enregistré, ou modifié sans l'être). */
export function integrationTestBody(values: IntegrationFormValues, id?: number): IntegrationTestInput {
  return {
    ...(id ? { id } : {}),
    category: values.category,
    provider: values.provider,
    environment: values.environment,
    settings: cleanSettings(values),
    secrets: typedSecrets(values)
  }
}

/** Ce qui a changé entre un service enregistré et le formulaire : seulement ces champs sont envoyés. */
export function integrationChanges(current: AdminIntegration, values: IntegrationFormValues): AdminIntegrationPatch {
  const patch: AdminIntegrationPatch = {}
  const settings = cleanSettings(values)

  if (values.name.trim() !== current.name) patch.name = values.name.trim()
  if (values.description.trim() !== current.description) patch.description = values.description.trim()
  if (values.environment !== current.environment) patch.environment = values.environment
  if (values.is_active !== current.is_active) patch.is_active = values.is_active
  if (values.notes.trim() !== current.notes) patch.notes = values.notes.trim()
  if (Object.keys(settings).some(key => settings[key] !== (current.settings[key] ?? ''))) patch.settings = settings
  if (Object.keys(typedSecrets(values)).length > 0) patch.secrets = typedSecrets(values)

  return patch
}

export function integrationToForm(item: AdminIntegration): IntegrationFormValues {
  return {
    category: item.category,
    provider: item.provider,
    name: item.name,
    description: item.description,
    environment: item.environment,
    is_active: item.is_active,
    notes: item.notes,
    settings: { ...item.settings },
    secrets: {}
  }
}

/** Toutes les valeurs du formulaire à plat, par clé de champ (sert à effacer l'erreur d'un champ dès qu'il change). */
export function integrationFlat(values: IntegrationFormValues): Record<string, string | boolean> {
  return {
    category: values.category,
    provider: values.provider,
    name: values.name,
    description: values.description,
    environment: values.environment,
    is_active: values.is_active,
    notes: values.notes,
    ...values.settings,
    ...values.secrets
  }
}

/** Ordre dans lequel on met le focus sur la première erreur, et l'élément à viser. */
export function integrationFocusTarget(errors: IntegrationFormErrors, category: IntegrationCategory): string | null {
  const order = ['category', 'provider', 'name', 'description', 'environment', ...integrationFields(category).map(spec => spec.key), 'is_active', 'notes']
  const key = order.find(candidate => errors[candidate])
  if (!key) return null

  if (key === 'description') return '#i-desc'
  if (key === 'environment') return 'input[name="i-environment"]'
  if (key === 'is_active') return '[data-testid="int-active"]'
  return `#i-${key}`
}
