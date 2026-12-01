import type {
  AdminArticle,
  ArticleFormErrors,
  ArticleFormValues,
  ArticleStatus,
  PublicArticle
} from '~/types/admin'

/** Catégories proposées (celles du salon). Une catégorie reçue du serveur et absente d'ici est conservée telle quelle. */
export const ARTICLE_CATEGORIES = ['Coiffure', 'Barbe', 'Soins du visage', 'Style', 'Boutique']

export const ARTICLE_LIMITS = { title: 120, slug: 80, excerpt: 220, body: 20000, alt: 160, category: 40 } as const

/** Photo montrée quand un article n'a pas la sienne. */
export const DEFAULT_ARTICLE_IMAGE = '/images/masculin/salon-cuir-1320.webp'

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** « Préparer sa peau » devient « preparer-sa-peau » (adresse de la page de l’article). */
export function slugifyTitle(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, ARTICLE_LIMITS.slug)
    .replace(/-+$/g, '')
}

export function articleStatusLabel(status: ArticleStatus): string {
  return status === 'published' ? 'Affiché' : 'Masqué'
}

function isRealDate(value: string): boolean {
  if (!DATE_PATTERN.test(value)) return false
  const [year, month, day] = value.split('-').map(Number) as [number, number, number]
  const date = new Date(year, month - 1, day)
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
}

/** « 2026-11-13 » devient « 13 novembre 2026 » (sans décalage d'heure). Vide si la date est inconnue. */
export function formatArticleDate(value: string | null | undefined): string {
  const iso = typeof value === 'string' ? value.slice(0, 10) : ''
  if (!isRealDate(iso)) return ''

  const [year, month, day] = iso.split('-').map(Number) as [number, number, number]
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(year, month - 1, day))
}

/* -------------------------------------------------------------------------- */
/* Lecture tolérante                                                          */
/* -------------------------------------------------------------------------- */

function unwrap(payload: unknown): unknown {
  if (isRecord(payload)) {
    for (const key of ['data', 'article']) {
      if (key in payload) return payload[key]
    }
  }
  return payload
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function readDate(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const iso = value.trim().slice(0, 10)
  return isRealDate(iso) ? iso : null
}

/**
 * Lit un article reçu du serveur. Renvoie null s'il est inutilisable (pas d'identifiant ou pas de titre).
 * `missingStatus` : état supposé quand le serveur n'en donne pas. Dans l'admin, « brouillon » (on ne publie jamais par erreur) ;
 * pour le site public, « publié » (la route ne renvoie que les articles publiés).
 */
export function normalizeArticle(payload: unknown, missingStatus: ArticleStatus = 'draft'): AdminArticle | null {
  const record = unwrap(payload)
  if (!isRecord(record)) return null

  const id = Number(record.id)
  const title = text(record.title).trim()
  if (!Number.isInteger(id) || id <= 0 || !title) return null

  const image = record.image === null || record.image === undefined || record.image === '' ? '' : safeImageSource(record.image)
  const status: ArticleStatus = record.status === 'published' ? 'published' : record.status === 'draft' ? 'draft' : missingStatus

  return {
    id,
    title,
    slug: text(record.slug).trim() || slugifyTitle(title),
    category: text(record.category).trim(),
    excerpt: text(record.excerpt).trim(),
    body: text(record.body),
    image: image || null,
    image_alt: text(record.image_alt).trim(),
    status,
    published_at: readDate(record.published_at)
  }
}

/** Liste d’articles (admin), dans l'ordre du serveur. Null si la réponse n'est pas une liste ou si aucun article n'est lisible. */
export function normalizeArticleList(payload: unknown, missingStatus: ArticleStatus = 'draft'): AdminArticle[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  const articles = list
    .map(entry => normalizeArticle(entry, missingStatus))
    .filter((article): article is AdminArticle => article !== null)

  // Une liste non vide dont rien n'est lisible est une réponse illisible, pas une liste vide.
  if (list.length > 0 && articles.length === 0) return null
  return articles
}

/** Du article de l'admin au article affiché sur le site : photo par défaut si besoin. */
export function toPublicArticle(article: AdminArticle): PublicArticle {
  return {
    id: article.id,
    title: article.title,
    slug: article.slug,
    category: article.category,
    excerpt: article.excerpt,
    body: article.body,
    image: article.image || DEFAULT_ARTICLE_IMAGE,
    image_alt: article.image ? article.image_alt : '',
    published_at: article.published_at
  }
}

/** Les plus récents d'abord ; ceux sans date viennent après, dans l'ordre reçu (le tri de JavaScript est stable). */
function byNewest(a: PublicArticle, b: PublicArticle): number {
  if (a.published_at && b.published_at) return b.published_at.localeCompare(a.published_at) || b.id - a.id
  if (a.published_at) return -1
  if (b.published_at) return 1
  return 0
}

/** Lecture pour le site public : seuls les articles publiés, les plus récents d'abord. Null = réponse illisible. */
export function normalizePublicArticles(payload: unknown): PublicArticle[] | null {
  const articles = normalizeArticleList(payload, 'published')
  if (!articles) return null

  return articles
    .filter(article => article.status === 'published')
    .map(toPublicArticle)
    .sort(byNewest)
}

export function normalizePublicArticle(payload: unknown): PublicArticle | null {
  const article = normalizeArticle(payload, 'published')
  return article && article.status === 'published' ? toPublicArticle(article) : null
}

/** Un article sans texte n'a pas de page de lecture : sa carte n'a pas de lien. */
export function isReadable(article: Pick<PublicArticle, 'body' | 'slug'>): boolean {
  return Boolean(article.slug) && article.body.trim().length > 0
}

/** Aucun article d'exemple : le site actuel du Masculin n'en a pas, rien n'est inventé. Le gérant écrit le premier depuis l'admin. */
export function seedArticles(): AdminArticle[] {
  return []
}

/* -------------------------------------------------------------------------- */
/* Formulaire                                                                 */
/* -------------------------------------------------------------------------- */

export const MIN_PUBLISHED_BODY = 30

/**
 * Contrôle le formulaire d'un article.
 * `hasImage` : une photo est choisie ou déjà enregistrée (et non retirée). Sa description est alors obligatoire.
 */
export function validateArticleForm(values: Omit<ArticleFormValues, 'image_file' | 'remove_image'>, hasImage: boolean): ArticleFormErrors {
  const errors: ArticleFormErrors = {}

  const title = values.title.trim()
  if (!title) errors.title = 'Donnez un titre à cet article.'
  else if (title.length < 3) errors.title = 'Ce titre est trop court.'
  else if (title.length > ARTICLE_LIMITS.title) errors.title = `Ce titre est trop long (${ARTICLE_LIMITS.title} caractères au maximum).`

  const slug = values.slug.trim()
  if (!slug) errors.slug = 'L’adresse de la page est obligatoire.'
  else if (!SLUG_PATTERN.test(slug)) errors.slug = 'Utilisez seulement des lettres minuscules sans accent, des chiffres et des tirets.'
  else if (slug.length > ARTICLE_LIMITS.slug) errors.slug = `Cette adresse est trop longue (${ARTICLE_LIMITS.slug} caractères au maximum).`

  const category = values.category.trim()
  if (!category) errors.category = 'Choisissez une catégorie.'
  else if (category.length > ARTICLE_LIMITS.category) errors.category = 'Cette catégorie est trop longue.'

  const excerpt = values.excerpt.trim()
  if (!excerpt) errors.excerpt = 'Écrivez un court résumé, il s’affiche sur la carte de l’article.'
  else if (excerpt.length < 10) errors.excerpt = 'Ce résumé est trop court.'
  else if (excerpt.length > ARTICLE_LIMITS.excerpt) errors.excerpt = `Ce résumé est trop long (${ARTICLE_LIMITS.excerpt} caractères au maximum).`

  const body = values.body.trim()
  if (body.length > ARTICLE_LIMITS.body) errors.body = `Ce texte est trop long (${ARTICLE_LIMITS.body} caractères au maximum).`
  else if (values.status === 'published' && !body) errors.body = 'Écrivez le texte de l’article avant de l’afficher sur le site.'
  else if (values.status === 'published' && body.length < MIN_PUBLISHED_BODY) errors.body = 'Ce texte est trop court pour être affiché.'

  const alt = values.image_alt.trim()
  if (hasImage && !alt) errors.image_alt = 'Décrivez la photo en quelques mots. Cette description sert aux personnes qui ne voient pas l’image.'
  else if (hasImage && alt.length < 3) errors.image_alt = 'Cette description est trop courte.'
  else if (alt.length > ARTICLE_LIMITS.alt) errors.image_alt = `Cette description est trop longue (${ARTICLE_LIMITS.alt} caractères au maximum).`

  const date = values.published_at.trim()
  if (values.status === 'published' && !date) errors.published_at = 'Choisissez la date de publication.'
  else if (date && !isRealDate(date)) errors.published_at = 'Cette date n’est pas valide.'

  return errors
}

/** Range les erreurs 422 de l'API sous le bon champ du formulaire. */
export function mapArticleApiErrors(fieldErrors: Record<string, string[]>): ArticleFormErrors {
  const errors: ArticleFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'title' || key === 'slug' || key === 'category' || key === 'excerpt' || key === 'body' || key === 'image_alt' || key === 'published_at') {
      errors[key] ??= message
    } else if (key === 'image' || key === 'file' || key === 'media') {
      errors.image ??= message
    } else if (key === 'status') {
      errors.body ??= message
    }
  }

  return errors
}

/* -------------------------------------------------------------------------- */
/* Texte de l’article : titres, listes, gras                                    */
/* -------------------------------------------------------------------------- */

export type ArticleInline = { text: string; bold: boolean }

export type ArticleBlock =
  | { type: 'h2' | 'h3' | 'p'; inlines: ArticleInline[] }
  | { type: 'ul' | 'ol'; items: ArticleInline[][] }

function parseInline(source: string): ArticleInline[] {
  const parts: ArticleInline[] = []
  const pattern = /\*\*(.+?)\*\*/g
  let last = 0

  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > last) parts.push({ text: source.slice(last, index), bold: false })
    parts.push({ text: match[1] ?? '', bold: true })
    last = index + match[0].length
  }

  if (last < source.length) parts.push({ text: source.slice(last), bold: false })
  return parts.length > 0 ? parts : [{ text: source, bold: false }]
}

/**
 * Lit le texte d'un article. Format simple :
 * `## Titre`, `### Sous-titre`, `- point de liste`, `1. point numéroté`, `**gras**`, paragraphes séparés par une ligne vide.
 * Rien n'est interprété comme du HTML : tout ce qui est écrit s'affiche tel quel.
 */
export function parseArticleBody(body: string): ArticleBlock[] {
  const blocks: ArticleBlock[] = []
  let paragraph: string[] = []
  let list: { type: 'ul' | 'ol'; items: ArticleInline[][] } | null = null

  function flushParagraph() {
    if (paragraph.length > 0) {
      blocks.push({ type: 'p', inlines: parseInline(paragraph.join(' ')) })
      paragraph = []
    }
  }

  function flushList() {
    if (list) {
      blocks.push(list)
      list = null
    }
  }

  function addListItem(type: 'ul' | 'ol', item: ArticleInline[]) {
    if (list && list.type !== type) flushList()
    if (!list) list = { type, items: [] }
    list.items.push(item)
  }

  for (const rawLine of body.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim()

    if (!line) {
      flushParagraph()
      flushList()
      continue
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(line)
    if (heading) {
      flushParagraph()
      flushList()
      blocks.push({ type: (heading[1] ?? '').length >= 3 ? 'h3' : 'h2', inlines: parseInline((heading[2] ?? '').trim()) })
      continue
    }

    const bullet = /^[-*•]\s+(.+)$/.exec(line)
    const numbered = /^\d{1,2}[.)]\s+(.+)$/.exec(line)
    const item = bullet ?? numbered
    if (item) {
      flushParagraph()
      addListItem(bullet ? 'ul' : 'ol', parseInline((item[1] ?? '').trim()))
      continue
    }

    flushList()
    paragraph.push(line)
  }

  flushParagraph()
  flushList()
  return blocks
}
