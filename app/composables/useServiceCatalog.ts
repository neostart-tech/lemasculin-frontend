import { services as codeCatalog } from '~/data/services'
import type { Service } from '~/types/service'

// Identifiants des six soins écrits dans le code (proposition à valider avec le back ; utilisés tant que le site ne lit pas l'API).
const backendIdsByName: Record<string, number> = {
  'Coupe Signature': 1,
  'Taille de Barbe': 2,
  'Rasage Classique': 3,
  'Soin du Visage': 4,
  'L’Expérience Royale': 5,
  'Coloration Barbe': 6
}

const MOCK_SERVICES_KEY = 'masc-admin-mock-services'

/** Mode démonstration : les soins tels que modifiés dans l'admin (gardés dans ce navigateur). */
function readMockServices(): Service[] | null {
  try {
    const raw = window.localStorage.getItem(MOCK_SERVICES_KEY)
    return raw ? parsePublicServices(JSON.parse(raw), { allowDataImages: true }) : null
  } catch {
    return null
  }
}

/**
 * Catalogue des soins du site public. Trois sources, par ordre de priorité :
 *  1. mode démonstration de l'admin : les soins modifiés dans l'admin (pour voir l'effet sur le site) ;
 *  2. NUXT_PUBLIC_SERVICES_FROM_API=true : GET /public/services (si l'API ne répond pas, on garde les soins du code) ;
 *  3. sinon, les cinq soins écrits dans le code.
 */
export function useServiceCatalog() {
  const config = useRuntimeConfig()
  const { request } = useApi()

  // null = pas de source distante : on utilise les soins du code.
  const remote = useState<Service[] | null>('service-catalog-remote', () => null)

  if (config.public.adminMock) {
    onMounted(() => {
      remote.value = readMockServices()
    })
  } else if (config.public.servicesFromApi) {
    useAsyncData('service-catalog', async () => {
      try {
        remote.value = parsePublicServices(await request<unknown>('/public/services', { method: 'GET' }))
      } catch {
        remote.value = null
      }

      return true
    })
  }

  const services = computed<Service[]>(() => {
    const source = remote.value
      ?? codeCatalog.map((service: Service) => ({ ...service, id: backendIdsByName[service.name] ?? service.id }))

    return source.filter((service: Service) => service.isActive)
  })

  const featuredServices = computed<Service[]>(() =>
    services.value.filter((service: Service) => service.featured)
  )

  function findBySlug(slug: string): Service | undefined {
    return services.value.find(
      (service: Service) => service.slug === slug
    )
  }

  return {
    services,
    featuredServices,
    findBySlug
  }
}
