import type { AdminPackage, PublicPackage } from '~/types/admin'
import { normalizePackage, normalizePublicPackages, toPublicPackages } from '~/utils/subscriptions'

const MOCK_PACKAGES_KEY = 'masc-admin-mock-packages'

/**
 * Forfaits (abonnements) affichés sur le site public : ceux que le gérant choisit dans l'admin (aucune limite de nombre).
 * Trois sources, par ordre de priorité :
 *  1. mode démonstration de l'admin : les forfaits réglés dans l'admin (gardés dans ce navigateur) ;
 *  2. NUXT_PUBLIC_PACKAGES_FROM_API=true : GET /public/packages (route proposée au back) ;
 *  3. sinon, aucun : le site n'invente ni forfait ni prix, la section n'apparaît pas.
 * Si la lecture échoue, la section disparaît plutôt que d'afficher une valeur périmée.
 */
export function usePublicPackages() {
  const config = useRuntimeConfig()
  const { request } = useApi()

  const items = useState<PublicPackage[]>('public-packages', () => [])

  if (config.public.adminMock) {
    onMounted(() => {
      try {
        const raw = window.localStorage.getItem(MOCK_PACKAGES_KEY)
        const parsed: unknown = raw ? JSON.parse(raw) : []
        const stored = (Array.isArray(parsed) ? parsed : [])
          .map(row => normalizePackage(row))
          .filter((row): row is AdminPackage => row !== null)
        items.value = toPublicPackages(stored)
      } catch {
        items.value = []
      }
    })
  } else if (config.public.packagesFromApi) {
    useAsyncData('public-packages', async () => {
      try {
        items.value = normalizePublicPackages(await request<unknown>('/public/packages', { method: 'GET' })) ?? []
      } catch {
        items.value = []
      }

      return true
    })
  }

  return { packages: computed(() => items.value) }
}
