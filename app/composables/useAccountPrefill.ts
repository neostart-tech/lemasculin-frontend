/**
 * Coordonnées du client connecté, pour préremplir les formulaires du site (contact, lettre d'information, avis).
 * « Si le client est connecté, on sait que c'est lui » : on ne lui redemande pas son nom ni son adresse e-mail.
 * Rien n'est inventé : un visiteur sans compte (ou une personne de l'équipe) obtient des champs vides.
 * Les champs restent modifiables : le client peut écrire avec une autre adresse, ou signer un avis autrement.
 */
export function useAccountPrefill() {
  const { user, isClient, initialize } = useAuth()

  const known = computed(() => Boolean(isClient.value && user.value))
  const name = computed(() => (known.value ? user.value?.name.trim() ?? '' : ''))
  const email = computed(() => (known.value ? user.value?.email.trim() ?? '' : ''))
  const phone = computed(() => (known.value ? user.value?.phone?.trim() ?? '' : ''))

  /** « Awa Mensah » devient « Awa » : un avis s'affiche avec le prénom seulement, jamais le nom complet. */
  const firstName = computed(() => name.value.split(/\s+/).filter(Boolean)[0] ?? '')

  /** À appeler une fois la page affichée : la session peut arriver après l'affichage (jeton relu, ou « qui suis-je ? » du serveur). */
  async function ready(): Promise<void> {
    await initialize()
  }

  return { known, name, email, phone, firstName, ready }
}
