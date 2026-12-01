import { galleryPhotos } from '~/data/gallery'
import type { GalleryPhoto } from '~/data/gallery'
import { normalizePublicGallery } from '~/utils/gallery'

const MOCK_GALLERY_KEY = 'masc-admin-mock-gallery'

/**
 * Photos de la galerie du site public. Trois sources, par ordre de priorité :
 *  1. mode démonstration de l'admin : la galerie réglée dans l'admin (gardée dans ce navigateur) ;
 *  2. NUXT_PUBLIC_GALLERY_FROM_API=true : GET /public/gallery (si l'API ne répond pas ou renvoie un format illisible, on garde les photos d'origine) ;
 *  3. sinon, les photos d'origine du site (`app/data/gallery.ts`), comme avant.
 * Une galerie lue avec succès mais vide est une vraie galerie vide : la section disparaît de l'accueil.
 */
export function useGallery() {
  const config = useRuntimeConfig()
  const { request } = useApi()

  // null = pas de source distante : on utilise les photos d'origine.
  const remote = useState<GalleryPhoto[] | null>('gallery-remote', () => null)

  if (config.public.adminMock) {
    onMounted(() => {
      try {
        const raw = window.localStorage.getItem(MOCK_GALLERY_KEY)
        remote.value = raw ? normalizePublicGallery(JSON.parse(raw)) : null
      } catch {
        remote.value = null
      }
    })
  } else if (config.public.galleryFromApi) {
    useAsyncData('gallery', async () => {
      try {
        remote.value = normalizePublicGallery(await request<unknown>('/public/gallery', { method: 'GET' }))
      } catch {
        remote.value = null
      }

      return true
    })
  }

  const photos = computed<GalleryPhoto[]>(() => remote.value ?? galleryPhotos)

  return { photos }
}
