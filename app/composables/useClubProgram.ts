import { DEFAULT_BADGE_SETTINGS, normalizeBadgeSettings } from '~/utils/clients'
import { EMPTY_CLUB_PROGRAM, normalizeClubProgram, normalizeClubTiers } from '~/utils/club'
import type { ClubProgram } from '~/utils/club'
import { MOCK_BADGES_KEY, MOCK_REFERRAL_KEY } from '~/services/demo-data'

/**
 * Les réglages du Club affichés sur le site public : seuils des badges et paliers de parrainage choisis par le gérant.
 * Trois sources, par ordre de priorité (même principe que les forfaits publics) :
 *  1. mode démonstration de l'admin : les réglages gardés dans ce navigateur (seuils de départ si le gérant n'a rien changé) ;
 *  2. NUXT_PUBLIC_CLUB_FROM_API=true : GET /public/club (route proposée au back) ;
 *  3. sinon, rien : la page décrit le principe sans aucun chiffre.
 * Si la lecture échoue, les chiffres disparaissent plutôt que d'afficher une valeur périmée.
 */
export function useClubProgram() {
  const config = useRuntimeConfig()
  const { request } = useApi()

  const program = useState<ClubProgram>('club-program', () => ({ ...EMPTY_CLUB_PROGRAM }))

  if (config.public.adminMock) {
    onMounted(() => {
      try {
        const rawBadges = window.localStorage.getItem(MOCK_BADGES_KEY)
        const rawTiers = window.localStorage.getItem(MOCK_REFERRAL_KEY)
        program.value = {
          badges: (rawBadges ? normalizeBadgeSettings(JSON.parse(rawBadges)) : null) ?? { ...DEFAULT_BADGE_SETTINGS },
          tiers: normalizeClubTiers(rawTiers ? JSON.parse(rawTiers) : [])
        }
      } catch {
        program.value = { ...EMPTY_CLUB_PROGRAM }
      }
    })
  } else if (config.public.clubFromApi) {
    useAsyncData('club-program', async () => {
      try {
        program.value = normalizeClubProgram(await request<unknown>('/public/club', { method: 'GET' })) ?? { ...EMPTY_CLUB_PROGRAM }
      } catch {
        program.value = { ...EMPTY_CLUB_PROGRAM }
      }

      return true
    })
  }

  return { program: computed(() => program.value) }
}
