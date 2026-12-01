<script setup lang="ts">
import { products as localProducts } from '~/data/products'
import { productImageUrl } from '~/utils/safeImageUrl'
import type { StockProduct } from '~/composables/useShopStock'

type DisplayProduct = {
  id: string
  backendId?: number
  name: string
  category: string
  description: string
  price: number
  image: string
  stock?: number
}

const { load: loadShopStock } = useShopStock()

const {
  items,
  cartCount,
  cartTotal,
  addToCart,
  reconcileWithStock,
  increment,
  decrement,
  removeFromCart
} = useCart()

const {
  isClient,
  initialize
} = useAuth()
const config = useRuntimeConfig()

// Avec le vrai serveur, les produits et les stocks viennent de la session (GET /stock). Sans serveur (démonstration), ils viennent de
// l'admin et se voient sans connexion : sinon un visiteur ne verrait jamais les produits ajoutés dans l'admin.
const stockAvailable = computed(() => isClient.value || Boolean(config.public.adminMock))

const remoteProducts = ref<StockProduct[]>([])
const loadingProducts = ref(false)
const productError = ref('')
const feedback = ref('')
const quantities = reactive<Record<string, number>>({})

const products = computed<DisplayProduct[]>(() => {
  if (stockAvailable.value && remoteProducts.value.length) {
    return remoteProducts.value
      .filter(product => product.is_active && product.status === 'actif')
      .map(product => ({
        id: `stock-${product.id}`,
        backendId: product.id,
        name: product.name,
        category: product.category || 'Produits',
        description: product.description || '',
        price: Number(product.unit_price),
        image: productImageUrl(product.image, product.name, product.category),
        stock: Math.max(0, product.current_stock)
      }))
  }

  return localProducts.map(product => ({
    id: product.id,
    name: product.name,
    category: product.category,
    description: product.description,
    price: product.price,
    image: productImageUrl(product.image, product.name, product.category)
  }))
})

/* ---------- Recherche et catégories ---------- */

/** Sans majuscules ni accents : « Huile », « huile » et « HUILE » sont la même catégorie, « crème » se trouve en tapant « creme ». */
function plain(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

const route = useRoute()
const router = useRouter()
const search = ref(typeof route.query.q === 'string' ? route.query.q : '')
const selectedCategory = ref(typeof route.query.categorie === 'string' ? route.query.categorie : '')

const categories = computed(() => {
  const byKey = new Map<string, { key: string, label: string, count: number }>()

  for (const product of products.value) {
    const key = plain(product.category)
    if (!key) continue
    const entry = byKey.get(key)
    if (entry) entry.count += 1
    else byKey.set(key, { key, label: product.category, count: 1 })
  }

  return [...byKey.values()].sort((first, second) => first.label.localeCompare(second.label, 'fr'))
})

// Une catégorie de l'adresse qui n'existe plus (produit retiré) ne doit pas laisser la page vide.
const activeCategory = computed(() => categories.value.some(item => item.key === selectedCategory.value) ? selectedCategory.value : '')

// Tous les mots tapés doivent se trouver dans le nom, la catégorie ou la description : « huile barbe » trouve une huile pour la barbe.
const filteredProducts = computed(() => {
  const words = plain(search.value).split(/\s+/).filter(Boolean)

  return products.value.filter((product) => {
    if (activeCategory.value && plain(product.category) !== activeCategory.value) return false
    const text = plain(`${product.name} ${product.category} ${product.description}`)
    return words.every(word => text.includes(word))
  })
})

const isFiltering = computed(() => Boolean(search.value.trim() || activeCategory.value))

function resetFilters() {
  search.value = ''
  selectedCategory.value = ''
}

// L'adresse garde la recherche et la catégorie : on peut partager ou rouvrir la page filtrée.
watch([search, activeCategory], ([text, category]) => {
  router.replace({ query: { ...route.query, q: text.trim() || undefined, categorie: category || undefined } })
})

function quantityAlreadyInCart(product: DisplayProduct) {
  const item = items.value.find(candidate => {
    if (typeof product.backendId === 'number') {
      return candidate.backendId === product.backendId
    }

    return candidate.id === product.id
  })

  return item?.quantity || 0
}

function remainingStock(product: DisplayProduct) {
  if (typeof product.stock !== 'number') {
    return Number.POSITIVE_INFINITY
  }

  return Math.max(0, product.stock - quantityAlreadyInCart(product))
}

function selectedQuantity(product: DisplayProduct) {
  const remaining = remainingStock(product)

  if (remaining === 0) {
    return 0
  }

  const current = quantities[product.id] || 1
  return Math.min(current, remaining)
}

function canDecrease(product: DisplayProduct) {
  return selectedQuantity(product) > 1
}

function canIncrease(product: DisplayProduct) {
  return selectedQuantity(product) < remainingStock(product)
}

function canAdd(product: DisplayProduct) {
  return selectedQuantity(product) > 0 && remainingStock(product) > 0
}

function changeSelection(product: DisplayProduct, amount: number) {
  const remaining = remainingStock(product)

  if (remaining === 0) {
    quantities[product.id] = 0
    return
  }

  quantities[product.id] = Math.max(
    1,
    Math.min(selectedQuantity(product) + amount, remaining)
  )
}

// Le menu du haut n'est plus collant : s'il est sorti de l'écran, le sac vole vers le panier de la page.
function visibleCartTarget(): HTMLElement | null {
  for (const selector of ['[data-cart-target]', '.shop-cart-summary']) {
    const element = document.querySelector<HTMLElement>(selector)

    if (!element) {
      continue
    }

    const rect = element.getBoundingClientRect()

    if (rect.bottom > 0 && rect.top < window.innerHeight) {
      return element
    }
  }

  return null
}

function animateProductToCart(event: MouseEvent) {
  if (!import.meta.client) {
    return
  }

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  const source = event.currentTarget as HTMLElement | null
  const target = visibleCartTarget()

  if (!source || !target) {
    return
  }

  const sourceRect = source.getBoundingClientRect()
  const targetRect = target.getBoundingClientRect()
  const flyer = document.createElement('div')

  flyer.className = 'sab-cart-flyer'
  flyer.setAttribute('aria-hidden', 'true')
  const svgNamespace = 'http://www.w3.org/2000/svg'
  const icon = document.createElementNS(svgNamespace, 'svg')
  icon.setAttribute('viewBox', '0 0 64 64')
  icon.setAttribute('focusable', 'false')
  icon.setAttribute('aria-hidden', 'true')

  const bagBody = document.createElementNS(svgNamespace, 'path')
  bagBody.setAttribute('d', 'M20 14h24l-2 36H22L20 14Z')

  const bagHandle = document.createElementNS(svgNamespace, 'path')
  bagHandle.setAttribute('d', 'M25 14a7 7 0 0 1 14 0')

  icon.append(bagBody, bagHandle)
  flyer.append(icon)

  Object.assign(flyer.style, {
    position: 'fixed',
    left: `${sourceRect.left + sourceRect.width / 2}px`,
    top: `${sourceRect.top + sourceRect.height / 2}px`,
    width: '42px',
    height: '42px',
    zIndex: '9999',
    pointerEvents: 'none',
    color: '#8C5A3A',
    transform: 'translate(-50%, -50%)'
  })

  document.body.appendChild(flyer)

  const deltaX =
    targetRect.left + targetRect.width / 2 -
    (sourceRect.left + sourceRect.width / 2)
  const deltaY =
    targetRect.top + targetRect.height / 2 -
    (sourceRect.top + sourceRect.height / 2)

  const animation = flyer.animate(
    [
      {
        transform: 'translate(-50%, -50%) scale(1) rotate(0deg)',
        opacity: 1
      },
      {
        transform:
          `translate(calc(-50% + ${deltaX}px), calc(-50% + ${deltaY}px)) scale(.28) rotate(18deg)`,
        opacity: 0.15
      }
    ],
    {
      duration: 720,
      easing: 'cubic-bezier(.2, .75, .2, 1)',
      fill: 'forwards'
    }
  )

  animation.finished
    .catch(() => undefined)
    .finally(() => flyer.remove())
}

function add(product: DisplayProduct, event: MouseEvent) {
  if (!canAdd(product)) {
    return
  }

  const quantity = selectedQuantity(product)

  addToCart({
    id: product.id,
    backendId: product.backendId,
    name: product.name,
    price: product.price,
    image: product.image,
    stock: product.stock
  }, quantity)

  animateProductToCart(event)

  feedback.value =
    `${quantity} × ${product.name} ajouté${quantity > 1 ? 's' : ''} au panier.`

  quantities[product.id] = remainingStock(product) > 0 ? 1 : 0

  window.setTimeout(() => {
    feedback.value = ''
  }, 2200)
}

function addButtonLabel(product: DisplayProduct) {
  // Rien en stock : « Stock épuisé ». « Stock maximal atteint » : tout le stock est déjà dans le panier.
  if (product.stock === 0) {
    return 'Stock épuisé'
  }

  if (remainingStock(product) === 0) {
    return 'Stock maximal atteint'
  }

  return 'Ajouter au panier'
}

async function loadStock() {
  if (!stockAvailable.value) {
    remoteProducts.value = []
    return
  }

  loadingProducts.value = true
  productError.value = ''

  try {
    const loadedProducts = await loadShopStock()

    remoteProducts.value = loadedProducts

    reconcileWithStock(
      loadedProducts
        .filter(product =>
          product.is_active &&
          product.status === 'actif'
        )
        .map(product => ({
          backendId: product.id,
          name: product.name,
          price: Number(product.unit_price),
          stock: Math.max(
            0,
            Math.floor(product.current_stock)
          ),
          image: productImageUrl(product.image, product.name, product.category)
        }))
    )
  } catch (error: any) {
    productError.value =
      error?.data?.message ||
      'Le stock ne peut pas être chargé pour le moment.'
  } finally {
    loadingProducts.value = false
  }
}

onMounted(async () => {
  await initialize()
  await loadStock()
})

watch(stockAvailable, loadStock)

useSeoMeta({
  title: 'Boutique',
  description: 'La sélection de produits de soin du Masculin.'
})
</script>

<template>
  <div>
    <section class="page-hero page-hero-compact">
      <div class="container page-hero-grid">
        <div>
          <p class="eyebrow">Boutique</p>
          <h1>Nos produits.</h1>
          <p>Choisissez vos produits, puis finalisez votre commande depuis votre compte.</p>

          <div v-if="!isClient" class="page-hero-actions">
            <NuxtLink
              :to="{ path: '/connexion', query: { redirect: '/boutique' } }"
              class="button button-secondary"
            >
              Se connecter
            </NuxtLink>

            <NuxtLink
              :to="{ path: '/inscription', query: { redirect: '/boutique' } }"
              class="login-link"
            >
              Créer un compte
            </NuxtLink>
          </div>
        </div>

        <img
          class="page-hero-photo"
          src="/images/masculin/salon-cuir-1320.webp"
          alt="Fauteuils en cuir de l’espace d’accueil du Masculin"
        >
      </div>
    </section>

    <section class="section section-after-compact">
      <div class="container shop-layout">
        <div>
          <p v-if="feedback" class="shop-message">
            {{ feedback }}
          </p>

          <p v-if="loadingProducts" class="form-note">
            Chargement du stock...
          </p>

          <p v-if="productError" class="form-message error-message">
            {{ productError }}
          </p>

          <div v-if="products.length > 1" class="shop-tools">
            <label class="shop-search">
              <span class="shop-search-label">Rechercher un produit</span>
              <input
                v-model="search"
                type="search"
                placeholder="Rechercher un produit"
                autocomplete="off"
              >
            </label>

            <div
              v-if="categories.length > 1"
              class="service-filters shop-categories"
              role="group"
              aria-label="Filtrer par catégorie"
            >
              <button
                type="button"
                :class="{ active: !activeCategory }"
                :aria-pressed="!activeCategory"
                @click="selectedCategory = ''"
              >
                Tout ({{ products.length }})
              </button>

              <button
                v-for="category in categories"
                :key="category.key"
                type="button"
                :class="{ active: activeCategory === category.key }"
                :aria-pressed="activeCategory === category.key"
                @click="selectedCategory = category.key"
              >
                {{ category.label }} ({{ category.count }})
              </button>
            </div>

            <p class="shop-count" role="status" aria-live="polite">
              {{ filteredProducts.length }} produit{{ filteredProducts.length > 1 ? 's' : '' }}
              <template v-if="isFiltering">
                sur {{ products.length }} ·
                <button type="button" class="text-link-button" @click="resetFilters">Tout afficher</button>
              </template>
            </p>
          </div>

          <p v-if="isFiltering && !filteredProducts.length" class="form-note shop-empty">
            Aucun produit ne correspond à votre recherche. Essayez un autre mot ou une autre catégorie.
          </p>

          <p v-if="!loadingProducts && !productError && !products.length" class="form-note shop-empty">
            Les produits du salon arrivent bientôt.
          </p>

          <div class="product-grid">
            <article
              v-for="product in filteredProducts"
              :key="product.id"
              class="product-card"
            >
              <div class="product-card-image">
                <img :src="product.image" :alt="product.name">
              </div>

              <div class="product-card-content">
                <p class="service-category">
                  {{ product.category }}
                </p>

                <h2>{{ product.name }}</h2>
                <p>{{ product.description }}</p>

                <p
                  v-if="typeof product.stock === 'number'"
                  class="stock-indicator"
                  :class="{ 'stock-indicator--out': product.stock === 0 }"
                >
                  <template v-if="product.stock === 0">Épuisé</template>
                  <template v-else>
                    {{ remainingStock(product) }} disponible{{
                      remainingStock(product) > 1 ? 's' : ''
                    }}
                  </template>
                </p>

                <div class="quantity-price-row">
                  <div
                    class="quantity-control"
                    role="group"
                    :aria-label="`Quantité de ${product.name}`"
                  >
                    <button
                      type="button"
                      class="quantity-button quantity-minus"
                      aria-label="Diminuer la quantité"
                      :disabled="!canDecrease(product)"
                      @click="changeSelection(product, -1)"
                    >
                      <span aria-hidden="true">−</span>
                    </button>

                    <output class="quantity-value">
                      {{ selectedQuantity(product) }}
                    </output>

                    <button
                      type="button"
                      class="quantity-button quantity-plus"
                      aria-label="Augmenter la quantité"
                      :disabled="!canIncrease(product)"
                      @click="changeSelection(product, 1)"
                    >
                      <span aria-hidden="true">+</span>
                    </button>
                  </div>

                  <strong class="selected-price">
                    {{
                      formatPrice(
                        product.price * Math.max(1, selectedQuantity(product))
                      )
                    }}
                  </strong>
                </div>

                <button
                  type="button"
                  class="button button-primary product-add-button"
                  :disabled="!canAdd(product)"
                  @click="add(product, $event)"
                >
                  {{ addButtonLabel(product) }}
                </button>
              </div>
            </article>
          </div>
        </div>

        <aside class="shop-cart-summary">
          <p class="eyebrow">Votre panier</p>

          <template v-if="items.length">
            <h2>
              {{ cartCount }} article{{ cartCount > 1 ? 's' : '' }}
            </h2>

            <div class="shop-cart-items">
              <div
                v-for="item in items"
                :key="item.id"
                class="shop-cart-line"
              >
                <div>
                  <strong>{{ item.name }}</strong>
                  <span>
                    {{ formatPrice(item.price * item.quantity) }}
                  </span>
                </div>

                <div class="mini-cart-actions">
                  <button
                    type="button"
                    aria-label="Retirer une unité"
                    @click="decrement(item.id)"
                  >
                    −
                  </button>

                  <span>{{ item.quantity }}</span>

                  <button
                    type="button"
                    aria-label="Ajouter une unité"
                    :disabled="
                      typeof item.stock === 'number' &&
                      item.quantity >= item.stock
                    "
                    @click="increment(item.id)"
                  >
                    +
                  </button>

                  <button
                    type="button"
                    class="remove-line"
                    @click="removeFromCart(item.id)"
                  >
                    Retirer
                  </button>
                </div>
              </div>
            </div>

            <div class="shop-cart-total">
              <span>Total</span>
              <strong>{{ formatPrice(cartTotal) }}</strong>
            </div>
          </template>

          <div v-else class="empty-shop-cart">
            <h2>Votre panier est vide</h2>
            <p>
              Ajoutez un produit pour commencer votre sélection.
            </p>
            <strong>0 FCFA</strong>
          </div>

          <NuxtLink to="/panier" class="button button-secondary">
            Voir le panier
          </NuxtLink>
        </aside>
      </div>
    </section>
  </div>
</template>

<style scoped>
:global(.sab-cart-flyer svg) {
  width: 100%;
  height: 100%;
  overflow: visible;
  fill: currentColor;
  stroke: #1A1208;
  stroke-width: 2;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.shop-tools {
  display: grid;
  gap: var(--inner-gap);
  margin-bottom: var(--grid-gutter);
}

.shop-search { display: grid; gap: 6px; }
.shop-search-label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.shop-search input {
  width: 100%;
  min-height: 52px;
  border: 1px solid #d8ccbf;
  border-radius: 999px;
  background: #fff;
  padding: 0 22px;
  color: inherit;
  font: inherit;
}

.shop-search input:focus-visible {
  border-color: var(--color-red);
  outline: 3px solid rgba(140, 90, 58, .18);
}

body main .shop-categories { margin-bottom: 0; gap: 10px; }
.shop-count { margin: 0; color: rgba(26, 18, 8, .65); font-size: .92rem; }
.shop-empty { margin: 0 0 var(--grid-gutter); }

.product-card {
  min-width: 0;
}

.product-card-content {
  min-width: 0;
}

.quantity-price-row {
  display: grid !important;
  width: 100%;
  min-width: 0;
  align-items: stretch;
  gap: 12px;
  grid-template-columns: 1fr !important;
}

.quantity-control {
  display: grid !important;
  overflow: hidden !important;
  width: 100% !important;
  min-width: 0 !important;
  max-width: none !important;
  height: 48px;
  border: 1px solid rgba(26, 18, 8, 0.2);
  border-radius: 999px;
  background: #ffffff;
  grid-template-columns: 48px minmax(44px, 1fr) 48px !important;
}

.quantity-button {
  display: grid !important;
  position: relative;
  z-index: 2;
  width: 48px !important;
  min-width: 48px !important;
  height: 48px !important;
  visibility: visible !important;
  place-items: center;
  border: 0;
  border-radius: 0;
  background: transparent;
  padding: 0 !important;
  color: #1A1208 !important;
  cursor: pointer;
  font-family: Arial, Helvetica, sans-serif;
  font-size: 1.45rem;
  font-weight: 800;
  line-height: 1;
  opacity: 1 !important;
}

.quantity-button span {
  display: block !important;
  position: static !important;
  width: auto !important;
  height: auto !important;
  color: currentColor !important;
  line-height: 1 !important;
  opacity: 1 !important;
  transform: none !important;
}

.quantity-button:hover:not(:disabled) {
  background: #F0E8DE;
  color: #6B4226 !important;
}

.quantity-button:disabled {
  color: #aaa39d !important;
  cursor: not-allowed;
  opacity: 1 !important;
}

.quantity-value {
  display: grid;
  min-width: 0;
  place-items: center;
  color: #1A1208;
  font: inherit;
  font-weight: 900;
}

.selected-price {
  display: block;
  width: 100%;
  min-width: 0 !important;
  overflow: hidden;
  color: #1A1208;
  font-size: clamp(0.95rem, 1.3vw, 1.1rem);
  line-height: 1.25;
  text-align: right;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-add-button:disabled {
  border-color: #d3c7ba !important;
  background: #ddd8d3 !important;
  color: #746e68 !important;
  cursor: not-allowed !important;
  opacity: 1 !important;
  box-shadow: none !important;
}

@media (max-width: 680px) {
  .selected-price {
    text-align: left;
  }
}
</style>
