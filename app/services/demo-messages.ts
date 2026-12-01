import type { AdminMessage, MessageInput } from '~/types/admin'

/**
 * Messages du mode démonstration (NUXT_PUBLIC_ADMIN_MOCK=true), gardés dans le navigateur.
 * Partagés entre le formulaire du site et la page Messages de l'admin : un message écrit sur le site apparaît dans l'admin.
 * Départ vide : on n'invente aucun message. 200 messages au plus (les plus anciens partent).
 */
export const MOCK_MESSAGES_KEY = 'masc-admin-mock-messages'
const KEEP = 200

export function readDemoMessages(): AdminMessage[] {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(MOCK_MESSAGES_KEY) || '[]') as unknown
    return Array.isArray(parsed) ? (parsed as AdminMessage[]) : []
  } catch {
    return []
  }
}

export function writeDemoMessages(items: AdminMessage[]): void {
  window.localStorage.setItem(MOCK_MESSAGES_KEY, JSON.stringify(items.slice(0, KEEP)))
}

/** Ajoute un message reçu du site. `accountId` = compte en ligne de la personne si elle était connectée. */
export function addDemoMessage(input: MessageInput, accountId: number | null): AdminMessage {
  const items = readDemoMessages()
  const created: AdminMessage = {
    id: items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1,
    kind: input.kind,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    subject: input.subject.trim(),
    message: input.message.trim(),
    status: 'new',
    account_id: accountId,
    created_at: new Date().toISOString()
  }

  writeDemoMessages([created, ...items])
  return created
}
