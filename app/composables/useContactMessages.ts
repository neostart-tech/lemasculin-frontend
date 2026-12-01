import type { MessageFormErrors, MessageInput } from '~/types/admin'
import { addDemoMessage } from '~/services/demo-messages'
import { mapMessageApiErrors, validateMessageForm } from '~/utils/messages'

export type MessageSubmitResult = {
  ok: boolean
  message: string
  errors?: MessageFormErrors
}

/**
 * Envoi d'un message depuis le site (formulaire de contact, inscription à la lettre d'information).
 * Le message arrive dans l'administration (page « Messages », tableau de bord, cloche) : plus d'ouverture de la messagerie du visiteur.
 *  1. mode démonstration (NUXT_PUBLIC_ADMIN_MOCK=true) : gardé dans ce navigateur, lu par l'admin de démonstration ;
 *  2. NUXT_PUBLIC_MESSAGES_FROM_API=true : POST /public/messages ;
 *  3. sinon, la fonction est coupée : `enabled` est faux et la page affiche « bientôt » au lieu d'un formulaire qui n'enverrait rien.
 */
export function useContactMessages() {
  const config = useRuntimeConfig()
  const { request } = useApi()
  const { user, isClient, authHeaders } = useAuth()

  const enabled = Boolean(config.public.adminMock || config.public.messagesFromApi)

  async function submit(input: MessageInput, trap = ''): Promise<MessageSubmitResult> {
    // Champ piège caché (les robots le remplissent) : on fait comme si c'était envoyé, sans rien enregistrer.
    if (trap.trim()) return { ok: true, message: 'Message envoyé.' }

    const errors = validateMessageForm(input)
    if (Object.values(errors).some(Boolean)) return { ok: false, message: 'Vérifiez les champs signalés.', errors }

    const sent = input.kind === 'newsletter'
      ? 'Merci ! Votre inscription a bien été transmise.'
      : 'Votre message a bien été transmis à l’équipe. Nous vous répondons dès que possible.'
    const failed = 'Votre message n’a pas pu être envoyé. Réessayez dans un instant.'
    const accountId = isClient.value && user.value ? user.value.id : null

    if (config.public.adminMock) {
      try {
        addDemoMessage(input, accountId)
        return { ok: true, message: sent }
      } catch {
        return { ok: false, message: failed }
      }
    }

    try {
      await request<unknown>('/public/messages', {
        method: 'POST',
        // Connecté : le jeton permet au serveur de relier le message au compte (sans lui, le message reste anonyme).
        headers: isClient.value ? authHeaders() : {},
        body: {
          kind: input.kind,
          name: input.name.trim(),
          email: input.email.trim(),
          phone: input.phone.trim() || null,
          subject: input.subject.trim() || null,
          message: input.message.trim()
        }
      })
      return { ok: true, message: sent }
    } catch (error) {
      const failure = error as { statusCode?: number; status?: number; data?: { errors?: Record<string, string[]> } } | null
      const status = failure?.statusCode ?? failure?.status

      if (status === 422 && failure?.data?.errors) {
        const fieldErrors = mapMessageApiErrors(failure.data.errors)
        if (Object.keys(fieldErrors).length > 0) return { ok: false, message: 'Vérifiez les champs signalés.', errors: fieldErrors }
      }
      if (status === 429) return { ok: false, message: 'Vous avez envoyé trop de messages. Réessayez un peu plus tard.' }

      return { ok: false, message: failed }
    }
  }

  return { enabled, submit }
}
