import type { PublicArticle } from '~/types/admin'
import { isReadable, normalizePublicArticle, normalizePublicArticles, seedArticles, toPublicArticle } from '~/utils/articles'

const MOCK_ARTICLES_KEY = 'masc-admin-mock-articles'

/** Les trois cartes d'origine du site (sans texte, donc sans page de lecture). */
function originalArticles(): PublicArticle[] {
  return seedArticles().map(toPublicArticle)
}

function readDemoArticles(): PublicArticle[] | null {
  try {
    const raw = window.localStorage.getItem(MOCK_ARTICLES_KEY)
    return raw ? normalizePublicArticles(JSON.parse(raw)) : null
  } catch {
    return null
  }
}

/**
 * Liste des articles du site public. Trois sources, par ordre de priorité :
 *  1. mode démonstration de l'admin : les articles réglés dans l'admin (gardés dans ce navigateur) ;
 *  2. NUXT_PUBLIC_ARTICLES_FROM_API=true : GET /public/articles (si l'API ne répond pas ou renvoie un format illisible, on garde les cartes d'origine) ;
 *  3. sinon, les trois cartes d'origine du site, comme avant.
 * Une liste lue avec succès mais vide est une vraie liste vide : la page l'annonce.
 */
export function useArticles() {
  const config = useRuntimeConfig()
  const { request } = useApi()

  // null = pas de source distante : on utilise les cartes d'origine.
  const remote = useState<PublicArticle[] | null>('articles-remote', () => null)

  if (config.public.adminMock) {
    onMounted(() => {
      remote.value = readDemoArticles()
    })
  } else if (config.public.articlesFromApi) {
    useAsyncData('articles', async () => {
      try {
        remote.value = normalizePublicArticles(await request<unknown>('/public/articles', { method: 'GET' }))
      } catch {
        remote.value = null
      }

      return true
    })
  }

  const articles = computed<PublicArticle[]>(() => remote.value ?? originalArticles())

  return { articles }
}

export type ArticleState = 'loading' | 'ready' | 'missing' | 'error'

/** Un article publié, lu par son adresse (page /conseils/{slug}). Même ordre de sources que la liste. */
export function useArticle(slug: string) {
  const config = useRuntimeConfig()
  const { request } = useApi()

  // useState : ce qui est lu côté serveur arrive tel quel dans le navigateur (pas de décalage à l'affichage).
  const article = useState<PublicArticle | null>(`article-${slug}`, () => null)
  const state = useState<ArticleState>(`article-state-${slug}`, () => (config.public.adminMock || config.public.articlesFromApi ? 'loading' : 'ready'))

  function settle(found: PublicArticle | null) {
    article.value = found && isReadable(found) ? found : null
    state.value = article.value ? 'ready' : 'missing'
  }

  // `done` : la lecture côté serveur, à attendre pour connaître le résultat avant d'envoyer la page.
  let done: PromiseLike<unknown> | undefined

  if (config.public.adminMock) {
    onMounted(() => {
      settle((readDemoArticles() ?? originalArticles()).find(item => item.slug === slug) ?? null)
    })
  } else if (config.public.articlesFromApi) {
    done = useAsyncData(`article-${slug}`, async () => {
      try {
        settle(normalizePublicArticle(await request<unknown>(`/public/articles/${encodeURIComponent(slug)}`, { method: 'GET' })))
      } catch (error) {
        const status = (error as { statusCode?: number; status?: number }).statusCode ?? (error as { status?: number }).status
        if (status === 404) settle(null)
        else state.value = 'error'
      }

      return true
    })
  } else {
    settle(originalArticles().find(item => item.slug === slug) ?? null)
  }

  return { article, state, done }
}
