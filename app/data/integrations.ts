import type { IntegrationCategory, IntegrationEnvironment } from '~/types/admin'

/**
 * Les services extérieurs que le SERVEUR utilise, avec les champs que chacun demande.
 * Rien n'est inventé : seuls des fournisseurs cités par Lulu ou génériques sont proposés ; la liste se complète ici, en une ligne.
 * Les champs « secret » sont en écriture seule : le navigateur les envoie au serveur, qui les garde chiffrés et ne les renvoie jamais.
 */

export type IntegrationCategoryDef = {
  id: IntegrationCategory
  label: string
  /** Ce que fait ce service pour le site. */
  purpose: string
  /** Ce qui s'arrête si on le désactive (sert à la fenêtre de confirmation). */
  stops: string
}

export const INTEGRATION_CATEGORIES: IntegrationCategoryDef[] = [
  { id: 'sms', label: 'SMS', purpose: 'Envoie les SMS du site (confirmation de rendez-vous…).', stops: 'Les SMS (confirmation de rendez-vous…) ne partiront plus.' },
  { id: 'whatsapp', label: 'WhatsApp', purpose: 'Envoie des messages WhatsApp depuis le serveur.', stops: 'Les messages WhatsApp envoyés par le serveur ne partiront plus.' },
  { id: 'payment', label: 'Paiement', purpose: 'Encaisse les commandes en ligne (mobile money, cartes) via un agrégateur.', stops: 'Les clients ne pourront plus payer leurs commandes en ligne.' },
  { id: 'email', label: 'E-mail', purpose: 'Envoie les e-mails du site (réinitialisation de mot de passe…).', stops: 'Les e-mails du site ne partiront plus (par exemple le lien de réinitialisation du mot de passe).' }
]

export type IntegrationProviderDef = { id: string; category: IntegrationCategory; label: string }

export const INTEGRATION_PROVIDERS: IntegrationProviderDef[] = [
  { id: 'smsto', category: 'sms', label: 'sms.to' },
  { id: 'esms', category: 'sms', label: 'eSMS Africa' },
  { id: 'sms-other', category: 'sms', label: 'Autre fournisseur de SMS' },
  { id: 'waapi', category: 'whatsapp', label: 'waapi.app' },
  { id: 'whatsapp-other', category: 'whatsapp', label: 'Autre service WhatsApp' },
  { id: 'aggregator', category: 'payment', label: 'Agrégateur de paiement' },
  { id: 'payment-other', category: 'payment', label: 'Autre fournisseur de paiement' },
  { id: 'smtp', category: 'email', label: 'SMTP personnalisé' }
]

export type IntegrationFieldSpec = {
  /** Clé envoyée au serveur (unique dans la catégorie). */
  key: string
  label: string
  kind: 'text' | 'url' | 'email' | 'number' | 'select'
  /** Secret = écriture seule : jamais relu, jamais gardé dans le navigateur. */
  secret?: boolean
  required?: boolean
  hint?: string
  placeholder?: string
  maxLength?: number
  /** Nombres : bornes. */
  min?: number
  max?: number
  options?: { value: string; label: string }[]
  /** Valeur de départ d'un nouveau service. */
  defaultValue?: string
  /** Le libellé suit l'environnement : « … Production » ou « … de test ». */
  perEnvironment?: boolean
  pattern?: RegExp
  patternMessage?: string
}

/** Indicatifs : le serveur s'en sert pour compléter un numéro saisi sans indicatif. */
export const INTEGRATION_COUNTRIES = [
  { value: 'TG', label: 'Togo (+228)' },
  { value: 'BJ', label: 'Bénin (+229)' },
  { value: 'CI', label: 'Côte d’Ivoire (+225)' },
  { value: 'BF', label: 'Burkina Faso (+226)' },
  { value: 'SN', label: 'Sénégal (+221)' },
  { value: 'ML', label: 'Mali (+223)' },
  { value: 'NE', label: 'Niger (+227)' },
  { value: 'GH', label: 'Ghana (+233)' },
  { value: 'CM', label: 'Cameroun (+237)' },
  { value: 'FR', label: 'France (+33)' }
]

export const INTEGRATION_FIELDS: Record<IntegrationCategory, IntegrationFieldSpec[]> = {
  sms: [
    { key: 'api_key', label: 'Clé API', kind: 'text', secret: true, required: true, perEnvironment: true },
    {
      key: 'sender_name',
      label: 'Nom d’expéditeur',
      kind: 'text',
      required: true,
      maxLength: 11,
      placeholder: 'MONSALON',
      hint: '3 à 11 lettres ou chiffres, sans espace.',
      pattern: /^[A-Za-z0-9]{3,11}$/,
      patternMessage: 'Utilisez 3 à 11 lettres ou chiffres, sans espace ni accent.'
    },
    {
      key: 'country',
      label: 'Pays par défaut des numéros',
      kind: 'select',
      required: true,
      defaultValue: 'TG',
      options: INTEGRATION_COUNTRIES
    }
  ],
  whatsapp: [
    { key: 'instance_id', label: 'Identifiant de l’instance', kind: 'text', required: true, maxLength: 80, placeholder: 'Donné par le service WhatsApp' },
    { key: 'token', label: 'Token API', kind: 'text', secret: true, required: true },
    { key: 'api_url', label: 'Adresse de l’API (facultatif)', kind: 'url', maxLength: 200, placeholder: 'https://…' }
  ],
  payment: [
    { key: 'api_key', label: 'Clé API', kind: 'text', secret: true, required: true, perEnvironment: true },
    { key: 'secret_key', label: 'Clé secrète (facultatif)', kind: 'text', secret: true },
    {
      key: 'webhook_secret',
      label: 'Secret du webhook (facultatif)',
      kind: 'text',
      secret: true
    }
  ],
  email: [
    { key: 'smtp_host', label: 'Serveur SMTP', kind: 'text', required: true, maxLength: 120, placeholder: 'smtp.exemple.com' },
    { key: 'smtp_port', label: 'Port', kind: 'number', required: true, min: 1, max: 65535, defaultValue: '587' },
    {
      key: 'encryption',
      label: 'Chiffrement',
      kind: 'select',
      required: true,
      defaultValue: 'tls',
      options: [
        { value: 'tls', label: 'TLS (STARTTLS)' },
        { value: 'ssl', label: 'SSL' },
        { value: 'none', label: 'Aucun' }
      ]
    },
    { key: 'username', label: 'Identifiant', kind: 'text', required: true, maxLength: 120 },
    { key: 'password', label: 'Mot de passe', kind: 'text', secret: true, required: true },
    { key: 'from_address', label: 'Adresse d’envoi', kind: 'email', required: true, maxLength: 120, placeholder: 'contact@exemple.com' },
    { key: 'from_name', label: 'Nom affiché (facultatif)', kind: 'text', maxLength: 80 }
  ]
}

export const INTEGRATION_ENVIRONMENTS: { id: IntegrationEnvironment; label: string; hint: string }[] = [
  { id: 'production', label: 'Production', hint: 'Clés réelles : les envois et les paiements sont réels.' },
  { id: 'test', label: 'Test', hint: 'Clés de test du fournisseur : rien de réel n’est envoyé ni encaissé.' }
]

export function integrationCategory(id: string): IntegrationCategoryDef | undefined {
  return INTEGRATION_CATEGORIES.find(category => category.id === id)
}

export function integrationProviders(category: IntegrationCategory): IntegrationProviderDef[] {
  return INTEGRATION_PROVIDERS.filter(provider => provider.category === category)
}

export function integrationProvider(id: string): IntegrationProviderDef | undefined {
  return INTEGRATION_PROVIDERS.find(provider => provider.id === id)
}

export function integrationFields(category: IntegrationCategory): IntegrationFieldSpec[] {
  return INTEGRATION_FIELDS[category] ?? []
}

/** Libellé d'un champ pour l'environnement choisi (« Clé API Production », « Clé API de test »). */
export function fieldLabel(spec: IntegrationFieldSpec, environment: IntegrationEnvironment): string {
  if (!spec.perEnvironment) return spec.label
  return `${spec.label} ${environment === 'production' ? 'Production' : 'de test'}`
}
