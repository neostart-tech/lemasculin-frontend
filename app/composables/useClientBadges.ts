import { useAdminApi } from '~/services/admin-api'
import type { ClientBadgeSettings } from '~/types/admin'
import { badgesFromSettings, DEFAULT_BADGE_SETTINGS } from '~/utils/clients'

/** Une seule lecture à la fois, même si dix badges de la liste la demandent en même temps. */
let pending: Promise<void> | null = null

/**
 * Les seuils des badges des clients, réglés par le gérant.
 * Tant qu'ils ne sont pas lus (ou si la lecture échoue), on garde les seuils de départ : le badge s'affiche quand même.
 */
export function useClientBadges() {
  const settings = useState<ClientBadgeSettings>('ad-badge-settings', () => ({ ...DEFAULT_BADGE_SETTINGS }))
  const loaded = useState<boolean>('ad-badge-settings-loaded', () => false)
  const failed = useState<boolean>('ad-badge-settings-failed', () => false)
  const badges = computed(() => badgesFromSettings(settings.value))

  async function load(force = false): Promise<void> {
    if (!import.meta.client) return
    if (loaded.value && !force) return
    if (pending) return pending

    const { clientBadges } = useAdminApi()
    pending = (async () => {
      try {
        settings.value = await clientBadges.get()
        loaded.value = true
        failed.value = false
      } catch {
        failed.value = true
      } finally {
        pending = null
      }
    })()

    return pending
  }

  async function save(next: ClientBadgeSettings): Promise<ClientBadgeSettings> {
    const { clientBadges } = useAdminApi()
    const saved = await clientBadges.save(next)
    settings.value = saved
    loaded.value = true
    failed.value = false
    return saved
  }

  return { settings, badges, loaded, failed, load, save }
}
