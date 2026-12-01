import { siteContent } from '~/data/site'
import type { TimeRange } from '~/types/admin'
import type { PublicOpeningHours } from '~/utils/openingHours'

const MOCK_HOURS_KEY = 'masc-admin-mock-hours'
const MOCK_CLOSED_DAYS_KEY = 'masc-admin-mock-closed-days'

/** Mode démonstration : les horaires et jours fermés tels que réglés dans l'admin (gardés dans ce navigateur). */
function readMockHours(): PublicOpeningHours | null {
  try {
    const rawHours = window.localStorage.getItem(MOCK_HOURS_KEY)
    if (!rawHours) return null

    const week = normalizeOpeningHours(JSON.parse(rawHours))
    if (!week) return null

    const rawClosed = window.localStorage.getItem(MOCK_CLOSED_DAYS_KEY)
    const closed = normalizeClosedDays(rawClosed ? JSON.parse(rawClosed) : [])

    return { week, closed: (closed ?? []).map(day => ({ date: day.date, reason: day.reason })) }
  } catch {
    return null
  }
}

/**
 * Horaires d'ouverture du site public. Trois sources, par ordre de priorité :
 *  1. mode démonstration de l'admin : les horaires réglés dans l'admin (pour voir l'effet sur le site) ;
 *  2. NUXT_PUBLIC_OPENING_HOURS_FROM_API=true : GET /public/opening-hours (si l'API ne répond pas, on garde les horaires du code) ;
 *  3. sinon, les horaires écrits dans le code (`app/data/site.ts`) et le dimanche fermé dans le calendrier, comme avant.
 */
export function useOpeningHours() {
  const config = useRuntimeConfig()
  const { request } = useApi()

  // null = pas de source distante : on utilise les horaires du code.
  const remote = useState<PublicOpeningHours | null>('opening-hours-remote', () => null)

  if (config.public.adminMock) {
    onMounted(() => {
      remote.value = readMockHours()
    })
  } else if (config.public.openingHoursFromApi) {
    useAsyncData('opening-hours', async () => {
      try {
        remote.value = parsePublicOpeningHours(await request<unknown>('/public/opening-hours', { method: 'GET' }))
      } catch {
        remote.value = null
      }

      return true
    })
  }

  /** True quand les horaires viennent de l'admin ou de l'API (et non du code). */
  const isDynamic = computed(() => remote.value !== null)

  const groups = computed(() => (remote.value ? formatHoursGroups(remote.value.week) : null))

  /** Lignes d'horaires pour le pied de page et la page Contact. */
  const hoursLines = computed<string[]>(() =>
    groups.value ? groups.value.map(group => `${group.label} : ${group.text}`) : siteContent.openingHours
  )

  /**
   * Une seule ligne pour l'accueil, sans jamais être trompeuse :
   *  - tous les jours ouverts ont les mêmes horaires et se suivent : « Lundi - samedi : 09h00 - 19h00 » ;
   *  - sinon, un résumé des jours (« Ouvert du lundi au samedi » ou « Ouvert 5 jours sur 7 »), le détail est dans le pied de page et sur Contact.
   */
  const heroHoursLine = computed<string>(() => {
    const week = remote.value?.week
    if (!week || !groups.value) return hoursLines.value[0] ?? ''

    const openGroups = groups.value.filter(group => group.open)
    const first = openGroups[0]
    if (!first) return hoursLines.value[0] ?? ''
    if (openGroups.length === 1) return `${first.label} : ${first.text}`

    const openDays = week.filter(day => day.is_open && day.ranges.length).map(day => day.day_of_week)
    const firstDay = openDays[0] as number
    const lastDay = openDays[openDays.length - 1] as number
    const contiguous = lastDay - firstDay + 1 === openDays.length

    if (!contiguous) return `Ouvert ${openDays.length} jours sur 7`
    return `Ouvert du ${weekDayLabel(firstDay).toLowerCase()} au ${weekDayLabel(lastDay).toLowerCase()}`
  })

  /** Motif d'une fermeture exceptionnelle ce jour-là (chaîne vide si aucun motif), ou null si le jour n'est pas fermé exceptionnellement. */
  function closedReason(iso: string): string | null {
    const day = remote.value?.closed.find(item => item.date === iso)
    return day ? day.reason : null
  }

  /** Plages d'ouverture d'une date (vide = fermé). Sans source distante : 9 h – 20 h du lundi au vendredi, 9 h – 19 h le samedi, fermé le dimanche (horaires du site actuel, à confirmer). */
  function rangesOn(iso: string): TimeRange[] {
    if (!remote.value) {
      const weekday = isoWeekday(iso)
      if (weekday === 7) return []
      return [{ start: '09:00', end: weekday === 6 ? '19:00' : '20:00' }]
    }
    if (closedReason(iso) !== null) return []

    const day = remote.value.week.find(item => item.day_of_week === isoWeekday(iso))
    return day && day.is_open ? day.ranges : []
  }

  /** Le salon est fermé ce jour-là (jour de fermeture de la semaine ou fermeture exceptionnelle). */
  function isClosedOn(iso: string): boolean {
    return rangesOn(iso).length === 0
  }

  return { isDynamic, hoursLines, heroHoursLine, closedReason, rangesOn, isClosedOn }
}
