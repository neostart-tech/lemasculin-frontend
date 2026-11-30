import type { Ref } from 'vue'

/**
 * Prévient avant de quitter une page de formulaire avec des changements non enregistrés
 * (changement de page dans l'admin + fermeture de l'onglet).
 * À utiliser avec une fenêtre « Quitter sans enregistrer ? » qui s'affiche quand `leaveOpen` est vrai.
 */
export function useLeaveGuard(dirty: Ref<boolean>) {
  const leaveOpen = ref(false)
  const stayButton = ref<HTMLButtonElement | null>(null)
  let pendingPath = ''
  let leaveAllowed = false

  onBeforeRouteLeave((to) => {
    if (!dirty.value || leaveAllowed) return true

    pendingPath = to.fullPath
    leaveOpen.value = true
    nextTick(() => stayButton.value?.focus())
    return false
  })

  function stay() {
    leaveOpen.value = false
  }

  async function leaveAnyway() {
    leaveAllowed = true
    leaveOpen.value = false
    await navigateTo(pendingPath)
  }

  /** À appeler juste avant de quitter volontairement la page (après un enregistrement réussi, par exemple). */
  function allowLeave() {
    leaveAllowed = true
  }

  function warnBeforeUnload(event: BeforeUnloadEvent) {
    if (!dirty.value) return
    event.preventDefault()
  }

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === 'Escape' && leaveOpen.value) stay()
  }

  onMounted(() => {
    window.addEventListener('beforeunload', warnBeforeUnload)
    window.addEventListener('keydown', closeOnEscape)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('beforeunload', warnBeforeUnload)
    window.removeEventListener('keydown', closeOnEscape)
  })

  return { leaveOpen, stayButton, stay, leaveAnyway, allowLeave }
}
