<script setup lang="ts">
import { PAYMENT_METHODS } from '~/data/paymentMethods'
import { useAccountApi } from '~/services/account-api'
import { OrderApiError, useDeliveryZones, useOrderApi } from '~/services/order-api'
import type { DeliveryAddress } from '~/types/account'
import type { DeliveryZone, OnlinePaymentMethod } from '~/types/order'
import { addressLine, addressTitle } from '~/utils/account'
import { paymentTarget, zoneLabel } from '~/utils/orders'
import { productImageUrl } from '~/utils/safeImageUrl'

type StockProduct = {
  id: number
  name: string
  category: string | null
  brand: string | null
  description: string | null
  sku: string
  current_stock: number
  unit_price: string
  is_active: boolean
  status: string
  image: string | null
}

const config = useRuntimeConfig()



const { whatsappUrl, phone, phoneHref } = useSiteInfo()

const {
  items,
  cartTotal,
  increment,
  decrement,
  removeFromCart,
  reconcileWithStock,
  clearCart
} = useCart()

const {
  isAuthenticated,
  isStaff,
  user,
  authHeaders,
  initialize
} = useAuth()

const { addresses: loadAddresses } = useAccountApi()
const { list: loadZoneList } = useDeliveryZones()
const { create: createOrder } = useOrderApi()

const checkoutOpen = ref(false)
const cartReady = ref(false)
const cartVerified = ref(false)
const verificationFailed = ref(false)
const verifying = ref(false)

const checkoutLabel = computed(() => {
  if (!isAuthenticated.value) {
    return 'Finaliser la commande'
  }

  if (!cartVerified.value) {
    return verifying.value
      ? 'Vérification en cours...'
      : 'Vérifier ma sélection'
  }

  return 'Finaliser la commande'
})

async function verifyCart() {
  if (!isAuthenticated.value) {
    cartVerified.value = false
    return false
  }

  verifying.value = true
  verificationFailed.value = false

  try {
    const products = await $fetch<StockProduct[]>(
      `${config.public.apiBaseUrl}/stock`,
      { headers: authHeaders() }
    )

    reconcileWithStock(
      products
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
          image: productImageUrl(
            product.image,
            product.name,
            product.category
          )
        }))
    )

    cartVerified.value = true
    return true
  } catch {
    cartVerified.value = false
    verificationFailed.value = true
    return false
  } finally {
    verifying.value = false
  }
}

async function prepareCart() {
  cartReady.value = false
  cartVerified.value = false
  verificationFailed.value = false

  try {
    await initialize()
  } catch {
    // Le panier local reste consultable.
  }

  if (isAuthenticated.value) {
    await verifyCart()
  }

  cartReady.value = true
}

/* Réception de la commande : retrait au salon ou livraison à l'une des adresses du carnet. */
type Reception = 'retrait' | 'livraison'

const reception = ref<Reception>('retrait')
const addresses = ref<DeliveryAddress[]>([])
const addressesState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const addressId = ref<number | null>(null)

const selectedAddress = computed(() => addresses.value.find(item => item.id === addressId.value) ?? null)

/* Zones de livraison réglées par le gérant : le client choisit la sienne, les frais s'ajoutent au total. */
const zones = ref<DeliveryZone[]>([])
const zonesState = ref<'idle' | 'loading' | 'ready' | 'error'>('idle')
const zoneId = ref<number | null>(null)
const selectedZone = computed(() => zones.value.find(item => item.id === zoneId.value) ?? null)

const deliveryFee = computed(() => (reception.value === 'livraison' ? selectedZone.value?.fee ?? 0 : 0))
const grandTotal = computed(() => cartTotal.value + deliveryFee.value)

/** Paiement en ligne : toujours possible au retrait ; en livraison, seulement si le salon a réglé ses zones (sinon les frais sont inconnus). */
const onlineAvailable = computed(() => !isStaff.value && (reception.value === 'retrait' || (zonesState.value === 'ready' && zones.value.length > 0)))
const canSend = computed(() => reception.value === 'retrait' || (selectedAddress.value !== null && (!zones.value.length || selectedZone.value !== null)))

const ONLINE_METHODS = PAYMENT_METHODS.filter(method => method.id !== 'cash')
const payMethod = ref<OnlinePaymentMethod | null>(null)
const paying = ref(false)
const payError = ref('')

async function loadAddressChoices() {
  if (isStaff.value) return
  addressesState.value = 'loading'
  try {
    addresses.value = await loadAddresses()
    addressId.value = (addresses.value.find(item => item.is_default) ?? addresses.value[0])?.id ?? null
    addressesState.value = 'ready'
  } catch {
    addressesState.value = 'error'
  }
}

async function loadZones() {
  if (isStaff.value) return
  zonesState.value = 'loading'
  try {
    zones.value = await loadZoneList()
    if (!zones.value.some(item => item.id === zoneId.value)) zoneId.value = null
    zonesState.value = 'ready'
  } catch {
    zonesState.value = 'error'
  }
}

/** Message prêt à envoyer au salon : la sélection, le total et la façon de recevoir la commande. */
const orderLink = computed(() => {
  if (!whatsappUrl.value) return ''

  const address = selectedAddress.value
  const lines = [
    'Bonjour Le Masculin, je souhaite commander :',
    ...items.value.map(item => `- ${item.quantity} × ${item.name} (${formatPrice(item.price * item.quantity)})`),
    reception.value === 'livraison' && selectedZone.value
      ? `Livraison (${selectedZone.value.name}) : ${selectedZone.value.fee > 0 ? formatPrice(selectedZone.value.fee) : 'offerte'}`
      : '',
    `Total : ${formatPrice(grandTotal.value)}`,
    reception.value === 'livraison' && address
      ? `Livraison : ${addressLine(address)}. Contact : ${address.recipient}, ${address.phone}.`
      : 'Retrait au salon.',
    user.value?.name ? `Mon nom : ${user.value.name}` : ''
  ].filter(Boolean)

  const separator = whatsappUrl.value.includes('?') ? '&' : '?'
  return `${whatsappUrl.value}${separator}text=${encodeURIComponent(lines.join('\n'))}`
})

async function handleCheckout() {
  if (!isAuthenticated.value) {
    checkoutOpen.value = true
    return
  }

  if (
    !cartVerified.value &&
    !(await verifyCart())
  ) {
    return
  }

  reception.value = 'retrait'
  payError.value = ''
  checkoutOpen.value = true
  void loadAddressChoices()
  void loadZones()
}

async function goToPayment(url: string | null, orderId: number) {
  const target = paymentTarget(url, orderId)
  if (target.external) {
    window.location.assign(target.url)
    return
  }
  await navigateTo(target.url)
}

/** « Payer » : le serveur crée la commande (prix, frais et stock recalculés de son côté), puis on envoie le client à la page de paiement. */
async function payOrder() {
  if (paying.value || !items.value.length) return
  payError.value = ''

  if (reception.value === 'livraison') {
    if (!selectedAddress.value) { payError.value = 'Choisissez une adresse de livraison.'; return }
    if (!selectedZone.value) { payError.value = 'Choisissez votre zone de livraison.'; return }
  }
  if (!payMethod.value) { payError.value = 'Choisissez un moyen de paiement.'; return }

  paying.value = true
  try {
    const order = await createOrder({
      lines: items.value.flatMap(item => (item.backendId ? [{ product_id: item.backendId, quantity: item.quantity, name: item.name, unit_price: item.price }] : [])),
      reception: reception.value === 'livraison' ? 'delivery' : 'pickup',
      zone_id: reception.value === 'livraison' ? selectedZone.value?.id ?? null : null,
      address_id: reception.value === 'livraison' ? selectedAddress.value?.id ?? null : null,
      payment_method: payMethod.value
    })
    clearCart()
    checkoutOpen.value = false
    await goToPayment(order.payment_url, order.id)
  } catch (error) {
    payError.value = error instanceof OrderApiError ? (Object.values(error.fieldErrors)[0]?.[0] ?? error.message) : 'La commande n’a pas pu être créée. Réessayez dans un instant.'
  } finally {
    paying.value = false
  }
}

onMounted(prepareCart)

useSeoMeta({
  title: 'Panier',
  description: 'Votre panier Le Masculin.'
})
</script>

<template>
  <div>
    <section class="page-hero page-hero-compact sx-cart-hero">
      <div class="container sx-cart-hero-grid">
        <div class="sx-cart-hero-copy">
          <p class="eyebrow">Panier</p>
          <h1>Votre sélection <em>boutique.</em></h1>
          <p class="sx-cart-lead">
            Retrouvez ici les produits choisis, ajustez les quantités,
            puis confirmez votre commande avec le salon.
          </p>
        </div>
      </div>
    </section>

    <section class="section section-after-compact">
      <div class="container cart-layout">
        <div
          v-if="!cartReady"
          class="empty-cart"
          role="status"
        >
          <h2>Préparation de votre sélection...</h2>
        </div>

        <div
          v-else-if="items.length"
          class="cart-items"
        >
          <article
            v-for="item in items"
            :key="item.id"
            class="cart-item"
          >
            <img :src="item.image" :alt="item.name">

            <div>
              <h2>{{ item.name }}</h2>
              <p>{{ formatPrice(item.price) }} l’unité</p>
              <strong>
                {{ formatPrice(item.price * item.quantity) }}
              </strong>
            </div>

            <div class="cart-quantity-actions">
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
            </div>

            <button
              type="button"
              class="text-link-button"
              @click="removeFromCart(item.id)"
            >
              Retirer l’article
            </button>
          </article>
        </div>

        <div v-else class="empty-cart">
          <h2>Votre panier est vide.</h2>

          <NuxtLink
            to="/boutique"
            class="button button-primary"
          >
            Découvrir la boutique
          </NuxtLink>
        </div>

        <aside
          v-if="cartReady && items.length"
          class="cart-summary"
        >
          <p class="eyebrow">Récapitulatif</p>
          <h2>{{ formatPrice(cartTotal) }}</h2>

          <p v-if="!isAuthenticated">
            Connectez-vous pour confirmer la disponibilité
            de vos articles et poursuivre votre commande.
          </p>

          <p v-else-if="cartVerified">
            Votre sélection est à jour et prête à être
            confirmée avec le salon.
          </p>

          <p
            v-else-if="verificationFailed"
            class="cart-verification-message"
            role="status"
          >
            La disponibilité de votre sélection ne peut pas
            être confirmée pour le moment. Réessayez dans
            quelques instants.
          </p>

          <p v-else>
            Vérifiez la disponibilité de votre sélection
            avant de poursuivre.
          </p>

          <button
            type="button"
            class="button button-primary"
            :disabled="verifying"
            @click="handleCheckout"
          >
            {{ checkoutLabel }}
          </button>
        </aside>
      </div>
    </section>

    <div
      v-if="checkoutOpen"
      class="modal-backdrop"
      @click.self="checkoutOpen = false"
    >
      <section
        class="checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
      >
        <button
          type="button"
          class="modal-close"
          aria-label="Fermer"
          @click="checkoutOpen = false"
        >
          ×
        </button>

        <p class="eyebrow">Votre sélection</p>

        <template v-if="!isAuthenticated">
          <h2 id="checkout-title">Connexion requise</h2>

          <p>
            Votre panier sera conservé pendant la connexion.
            Vous pourrez ensuite confirmer la disponibilité
            de vos articles.
          </p>

          <div class="modal-actions">
            <button
              type="button"
              class="button button-secondary"
              @click="checkoutOpen = false"
            >
              Continuer mes achats
            </button>

            <NuxtLink
              :to="{
                path: '/connexion',
                query: { redirect: '/panier' }
              }"
              class="button button-primary"
            >
              Se connecter
            </NuxtLink>
          </div>

          <p class="login-links">
            <span>Pas encore de compte ?</span>
            <NuxtLink :to="{ path: '/inscription', query: { redirect: '/panier' } }" class="login-link">Créer un compte</NuxtLink>
          </p>
        </template>

        <template v-else>
          <h2 id="checkout-title">
            Finaliser votre sélection
          </h2>

          <p v-if="isStaff">
            Choisissez comment recevoir votre commande,
            puis envoyez-la au salon pour la confirmer.
          </p>
          <p v-else>
            Choisissez comment recevoir votre commande,
            puis payez-la en ligne pour la confirmer.
          </p>

          <fieldset v-if="!isStaff" class="co-fieldset">
            <legend>Réception</legend>

            <label class="co-option">
              <input v-model="reception" type="radio" name="reception" value="retrait">
              <span><strong>Retrait au salon</strong></span>
            </label>

            <label class="co-option">
              <input v-model="reception" type="radio" name="reception" value="livraison">
              <span>
                <strong>Livraison</strong>
                <small>{{ zonesState === 'ready' && zones.length ? 'Les frais dépendent de votre zone.' : 'Les frais et les délais sont confirmés par le salon.' }}</small>
              </span>
            </label>
          </fieldset>

          <template v-if="reception === 'livraison' && !isStaff">
            <p v-if="addressesState === 'loading'" class="co-note" role="status">Chargement de vos adresses…</p>

            <p v-else-if="addressesState === 'error'" class="co-note" role="alert">
              Vos adresses ne peuvent pas être chargées pour le moment.
              <button type="button" class="text-link-button" @click="loadAddressChoices">Réessayer</button>
            </p>

            <div v-else-if="!addresses.length" class="co-empty">
              <p>Vous n’avez pas encore d’adresse de livraison.</p>
              <NuxtLink :to="{ path: '/mon-espace/adresses', query: { retour: 'panier' } }" class="button button-secondary">
                Ajouter une adresse
              </NuxtLink>
            </div>

            <fieldset v-else class="co-fieldset">
              <legend>Adresse de livraison</legend>

              <label v-for="address in addresses" :key="address.id" class="co-option">
                <input v-model="addressId" type="radio" name="adresse" :value="address.id">
                <span>
                  <strong>{{ addressTitle(address) }}</strong>
                  <small>{{ addressLine(address) }}</small>
                  <small>{{ address.recipient }} · {{ address.phone }}</small>
                </span>
              </label>

              <p class="co-manage">
                <NuxtLink :to="{ path: '/mon-espace/adresses', query: { retour: 'panier' } }" class="acc-action">Gérer mes adresses</NuxtLink>
              </p>
            </fieldset>
          </template>

          <div v-if="reception === 'livraison' && !isStaff && addresses.length" class="co-field">
            <p v-if="zonesState === 'loading'" class="co-note" role="status">Chargement des zones de livraison…</p>

            <p v-else-if="zonesState === 'error'" class="co-note" role="alert">
              Les zones de livraison ne peuvent pas être chargées pour le moment.
              <button type="button" class="text-link-button" @click="loadZones">Réessayer</button>
            </p>

            <p v-else-if="!zones.length" class="co-note">
              Le salon vous indique les frais et le délai de livraison. Envoyez votre commande sur WhatsApp pour les connaître.
            </p>

            <template v-else>
              <label for="co-zone">Votre zone de livraison</label>
              <select id="co-zone" v-model="zoneId" class="co-select" @change="payError = ''">
                <option :value="null" disabled>Choisissez votre zone</option>
                <option v-for="zone in zones" :key="zone.id" :value="zone.id">{{ zoneLabel(zone, formatPrice) }}</option>
              </select>
            </template>
          </div>

          <fieldset v-if="onlineAvailable" class="co-fieldset">
            <legend>Moyen de paiement</legend>

            <label v-for="method in ONLINE_METHODS" :key="method.id" class="co-option">
              <input v-model="payMethod" type="radio" name="paiement" :value="method.id" @change="payError = ''">
              <span><strong>{{ method.label }}</strong></span>
            </label>
          </fieldset>

          <dl v-if="!isStaff" class="co-sum">
            <div>
              <dt>Sous-total</dt>
              <dd>{{ formatPrice(cartTotal) }}</dd>
            </div>
            <div v-if="reception === 'livraison' && selectedZone">
              <dt>Livraison · {{ selectedZone.name }}</dt>
              <dd>{{ selectedZone.fee > 0 ? formatPrice(selectedZone.fee) : 'Offerte' }}</dd>
            </div>
            <div class="is-total">
              <dt>Total</dt>
              <dd>{{ formatPrice(grandTotal) }}</dd>
            </div>
          </dl>

          <p v-if="selectedZone?.delay && reception === 'livraison' && !isStaff" class="co-note">Délai annoncé : {{ selectedZone.delay }}.</p>

          <p v-if="payError" class="co-error" role="alert">{{ payError }}</p>

          <div class="modal-actions">
            <button
              type="button"
              class="button button-secondary"
              @click="checkoutOpen = false"
            >
              Continuer mes achats
            </button>

            <button
              v-if="onlineAvailable"
              type="button"
              class="button button-primary"
              :disabled="paying"
              @click="payOrder"
            >
              {{ paying ? 'Création de la commande…' : `Payer ${formatPrice(grandTotal)}` }}
            </button>

            <a
              v-else-if="whatsappUrl"
              :href="canSend ? orderLink : undefined"
              :aria-disabled="!canSend"
              target="_blank"
              rel="noopener noreferrer"
              class="button button-primary"
            >
              Envoyer ma commande sur WhatsApp
            </a>
          </div>

          <p v-if="onlineAvailable && whatsappUrl" class="co-alt">
            <a
              :href="canSend ? orderLink : undefined"
              :aria-disabled="!canSend"
              target="_blank"
              rel="noopener noreferrer"
              class="acc-action"
            >
              Ou envoyer ma commande sur WhatsApp
            </a>
          </p>

          <p v-if="!whatsappUrl && phoneHref" class="co-note">
            Appelez le salon au <a class="acc-action" :href="phoneHref">{{ phone }}</a> pour confirmer votre commande.
          </p>
        </template>
      </section>
    </div>
  </div>
</template>
