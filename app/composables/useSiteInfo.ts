import type { SiteSettings } from '~/types/siteSettings'
import { normalizePhoneHref, normalizeWhatsAppUrl } from '~/utils/safeContactUrl'
import { normalizeSocialUrl } from '~/utils/safeSocialUrl'
import { defaultSiteSettings, mergePublicSiteSettings } from '~/utils/siteSettings'

const MOCK_SITE_KEY = 'masc-admin-mock-site'

/**
 * Infos pratiques du site public (adresse, téléphone, WhatsApp, réseaux).
 * Trois sources, par ordre de priorité :
 *  1. mode démonstration de l'admin : les infos réglées dans l'admin (gardées dans ce navigateur) ;
 *  2. NUXT_PUBLIC_SITE_FROM_API=true : GET /public/site (champ par champ : si l'API ne donne pas un champ, on garde celui d'origine) ;
 *  3. sinon, les valeurs d'origine du site (code et configuration), comme avant.
 * Les liens (téléphone, WhatsApp, réseaux) passent toujours par les contrôles d'adresse sûre : une valeur douteuse n'affiche aucun lien.
 */
export function useSiteInfo() {
  const config = useRuntimeConfig()
  const { request } = useApi()

  const defaults = defaultSiteSettings(config.public)

  // null = pas de source distante : on utilise les valeurs d'origine.
  const remote = useState<SiteSettings | null>('site-info-remote', () => null)

  if (config.public.adminMock) {
    onMounted(() => {
      try {
        const raw = window.localStorage.getItem(MOCK_SITE_KEY)
        remote.value = raw ? mergePublicSiteSettings(JSON.parse(raw), defaults) : null
      } catch {
        remote.value = null
      }
    })
  } else if (config.public.siteFromApi) {
    useAsyncData('site-info', async () => {
      try {
        remote.value = mergePublicSiteSettings(await request<unknown>('/public/site', { method: 'GET' }), defaults)
      } catch {
        remote.value = null
      }

      return true
    })
  }

  const settings = computed<SiteSettings>(() => remote.value ?? defaults)

  return {
    address: computed(() => settings.value.address),
    shortAddress: computed(() => settings.value.short_address),
    phone: computed(() => settings.value.phone),
    phoneHref: computed(() => normalizePhoneHref(settings.value.phone)),
    whatsappUrl: computed(() => normalizeWhatsAppUrl(settings.value.whatsapp_phone)),
    instagramUrl: computed(() => normalizeSocialUrl(settings.value.social.instagram, 'instagram')),
    facebookUrl: computed(() => normalizeSocialUrl(settings.value.social.facebook, 'facebook')),
    tiktokUrl: computed(() => normalizeSocialUrl(settings.value.social.tiktok, 'tiktok'))
  }
}
