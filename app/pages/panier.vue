<script setup lang="ts">
import { PAYMENT_METHODS } from '~/data/paymentMethods'
import { useAccountApi } from '~/services/account-api'
import { OrderApiError, useDeliveryZones, useOrderApi } from '~/services/order-api'
import type { DeliveryAddress } from '~/types/account'
import type { DeliveryZone, OnlinePaymentMethod } from '~/types/order'
import { addressLine, addressTitle } from '~/utils/account'
import { DELIVERY_HOURS, deliveryDayBounds, deliverySlotLabel, paymentTarget, validateDeliverySlot, zoneLabel, type DeliverySlotErrors } from '~/utils/orders'
import { productImageUrl } from '~/utils/safeImageUrl'
import type { StockProduct } from '~/composables/useShopStock'

const { load: loadShopStock } = useShopStock()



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
  // Le site public ne connaît que les comptes de clients : une session d'équipe y est ignorée (voir useAuth).
  isClient: isAuthenticated,
  user,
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
    const products = await loadShopStock()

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
const onlineAvailable = computed(() => (reception.value === 'retrait' || (zonesState.value === 'ready' && zones.value.length > 0)))
const canSend = computed(() => reception.value === 'retrait' || (selectedAddress.value !== null && (!zones.value.length || selectedZone.value !== null)))

const ONLINE_METHODS = PAYMENT_METHODS.filter(method => method.id !== 'cash')
const payMethod = ref<OnlinePaymentMethod | null>(null)
const paying = ref(false)
const payError = ref('')

/* Fenêtre « Finaliser votre sélection » en trois étapes : 1 récapitulatif, 2 réception (et livraison : adresse, jour, heure), 3 paiement. */
const STEPS = ['Récapitulatif', 'Réception', 'Paiement'] as const
const step = ref(1)
const dialog = ref<HTMLElement | null>(null)
const deliveryDate = ref('')
const deliveryTime = ref('')
const slotErrors = ref<DeliverySlotErrors>({})
const dayBounds = ref(deliveryDayBounds())
const addingAddress = ref(false)

const slotText = computed(() => deliverySlotLabel({ date: deliveryDate.value || null, time: deliveryTime.value || null }))
const itemCount = computed(() => items.value.reduce((sum, item) => sum + item.quantity, 0))

async function goTo(next: number) {
  payError.value = ''
  step.value = next
  await nextTick()
  dialog.value?.scrollTo({ top: 0 })
  dialog.value?.querySelector<HTMLElement>('#checkout-title')?.focus()
}

/** Les adresses du carnet : celle qui porte le nom d'un quartier réglé par le salon propose sa zone toute seule. */
function suggestZone() {
  const district = selectedAddress.value?.district.trim().toLowerCase()
  if (!district || selectedZone.value) return
  const match = zones.value.find(zone => zone.name.trim().toLowerCase() === district)
  if (match) zoneId.value = match.id
}

watch([selectedAddress, zones], suggestZone)

function onAddressSaved(list: DeliveryAddress[]) {
  const known = new Set(addresses.value.map(item => item.id))
  addresses.value = list
  addressId.value = (list.find(item => !known.has(item.id)) ?? list.find(item => item.is_default) ?? list[0])?.id ?? null
  addressesState.value = 'ready'
  addingAddress.value = false
  payError.value = ''
}

/** Étape 2 : tout ce qu'il faut pour recevoir la commande. Renvoie faux (avec un message) s'il manque quelque chose. */
function validateReception(): boolean {
  slotErrors.value = {}
  if (reception.value !== 'livraison') return true

  if (addingAddress.value) { payError.value = 'Enregistrez d’abord cette adresse, ou annulez.'; return false }
  if (!selectedAddress.value) { payError.value = addresses.value.length ? 'Choisissez une adresse de livraison.' : 'Ajoutez l’adresse de livraison.'; return false }
  if (zonesState.value === 'ready' && zones.value.length && !selectedZone.value) { payError.value = 'Choisissez votre zone de livraison.'; return false }

  slotErrors.value = validateDeliverySlot(deliveryDate.value, deliveryTime.value)
  if (Object.keys(slotErrors.value).length) { payError.value = 'Choisissez le jour et l’heure de livraison.'; return false }
  return true
}

function continueFromRecap() {
  if (items.value.length) void goTo(2)
}

function continueFromReception() {
  payError.value = ''
  if (validateReception()) void goTo(3)
}

// Si le panier se vide dans la fenêtre (dernier article retiré), on revient au panier vide.
watch(() => items.value.length, (count) => {
  if (!count) checkoutOpen.value = false
})

/** Un code par tentative : le même tant que la commande envoyée est identique (double clic, réponse perdue), un autre dès qu'elle change. */
const attempt = { signature: '', key: '' }

function attemptKey(signature: string): string {
  if (attempt.signature !== signature) {
    attempt.signature = signature
    attempt.key = globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  }
  return attempt.key
}

async function loadAddressChoices() {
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
    reception.value === 'livraison' && slotText.value ? `Jour et heure souhaités : ${slotText.value}.` : '',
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
  step.value = 1
  deliveryDate.value = ''
  deliveryTime.value = ''
  slotErrors.value = {}
  dayBounds.value = deliveryDayBounds()
  addingAddress.value = false
  payMethod.value = null
  checkoutOpen.value = true
  void loadAddressChoices()
  void loadZones()
  void nextTick(() => dialog.value?.focus())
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

  if (!validateReception()) { step.value = 2; return }
  if (!payMethod.value) { payError.value = 'Choisissez un moyen de paiement.'; return }

  const delivering = reception.value === 'livraison'
  const payload = {
    lines: items.value.flatMap(item => (item.backendId ? [{ product_id: item.backendId, quantity: item.quantity, name: item.name, unit_price: item.price }] : [])),
    reception: delivering ? 'delivery' as const : 'pickup' as const,
    zone_id: delivering ? selectedZone.value?.id ?? null : null,
    address_id: delivering ? selectedAddress.value?.id ?? null : null,
    delivery_date: delivering ? deliveryDate.value : null,
    delivery_time: delivering ? deliveryTime.value : null,
    payment_method: payMethod.value
  }

  paying.value = true
  try {
    const order = await createOrder({ ...payload, idempotency_key: attemptKey(JSON.stringify(payload)) })
    attempt.signature = ''
    clearCart()
    checkoutOpen.value = false
    await goToPayment(order.payment_url, order.id)
  } catch (error) {
    if (error instanceof OrderApiError) {
      // Une erreur sur le jour ou l'heure se corrige à l'étape 2.
      slotErrors.value = { date: error.fieldErrors.delivery_date?.[0], time: error.fieldErrors.delivery_time?.[0] }
      if (slotErrors.value.date || slotErrors.value.time) step.value = 2
      payError.value = Object.values(error.fieldErrors)[0]?.[0] ?? error.message
    } else {
      payError.value = 'La commande n’a pas pu être créée. Réessayez dans un instant.'
    }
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
      @keydown.esc="checkoutOpen = false"
    >
      <section
        ref="dialog"
        class="checkout-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        tabindex="-1"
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
          <ol class="co-steps" aria-label="Étapes de la commande">
            <li
              v-for="(label, index) in STEPS"
              :key="label"
              :class="{ 'is-current': step === index + 1, 'is-done': step > index + 1 }"
              :aria-current="step === index + 1 ? 'step' : undefined"
            >
              <span class="co-step-num" aria-hidden="true">{{ index + 1 }}</span>
              <span class="co-step-label">{{ label }}</span>
            </li>
          </ol>

          <!-- Étape 1 : récapitulatif (on peut encore modifier) -->
          <template v-if="step === 1">
            <h2 id="checkout-title" tabindex="-1">Votre récapitulatif</h2>
            <p>Vérifiez vos produits. Vous pouvez encore changer une quantité ou retirer un article.</p>

            <ul class="co-lines">
              <li v-for="item in items" :key="item.id" class="co-line">
                <img :src="item.image" alt="" width="56" height="56">

                <div class="co-line-main">
                  <strong>{{ item.name }}</strong>
                  <small>{{ formatPrice(item.price) }} l’unité</small>

                  <div class="co-qty">
                    <button type="button" :aria-label="`Retirer une unité de ${item.name}`" @click="decrement(item.id)">−</button>
                    <span aria-live="polite">{{ item.quantity }}</span>
                    <button
                      type="button"
                      :aria-label="`Ajouter une unité de ${item.name}`"
                      :disabled="typeof item.stock === 'number' && item.quantity >= item.stock"
                      @click="increment(item.id)"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div class="co-line-side">
                  <strong>{{ formatPrice(item.price * item.quantity) }}</strong>
                  <button type="button" class="text-link-button" :aria-label="`Retirer ${item.name} du panier`" @click="removeFromCart(item.id)">Retirer</button>
                </div>
              </li>
            </ul>

            <dl class="co-sum">
              <div class="is-total">
                <dt>Sous-total ({{ itemCount }} article{{ itemCount > 1 ? 's' : '' }})</dt>
                <dd>{{ formatPrice(cartTotal) }}</dd>
              </div>
            </dl>

            <div class="modal-actions">
              <button type="button" class="button button-secondary" @click="checkoutOpen = false">Retour au panier</button>
              <button type="button" class="button button-primary" :disabled="!items.length" @click="continueFromRecap">Continuer</button>
            </div>
          </template>

          <!-- Étape 2 : retrait ou livraison (adresse, jour, heure) -->
          <template v-else-if="step === 2">
            <h2 id="checkout-title" tabindex="-1">Comment recevoir votre commande ?</h2>

            <fieldset class="co-fieldset">
              <legend class="sr-only">Réception</legend>

              <label class="co-option">
                <input v-model="reception" type="radio" name="reception" value="retrait" @change="payError = ''">
                <span><strong>Retrait au salon</strong><small>Vous venez chercher votre commande.</small></span>
              </label>

              <label class="co-option">
                <input v-model="reception" type="radio" name="reception" value="livraison" @change="payError = ''">
                <span>
                  <strong>Livraison</strong>
                  <small>{{ zonesState === 'ready' && zones.length ? 'Les frais dépendent de votre zone.' : 'Les frais et les délais sont confirmés par le salon.' }}</small>
                </span>
              </label>
            </fieldset>

            <template v-if="reception === 'livraison'">
              <p v-if="addressesState === 'loading'" class="co-note" role="status">Chargement de vos adresses…</p>

              <p v-else-if="addressesState === 'error'" class="co-note" role="alert">
                Vos adresses ne peuvent pas être chargées pour le moment.
                <button type="button" class="text-link-button" @click="loadAddressChoices">Réessayer</button>
              </p>

              <!-- Pas encore d'adresse, ou « Ajouter une autre adresse » : on la saisit ici, sans quitter la commande. -->
              <div v-else-if="addingAddress || !addresses.length" class="co-addr-form">
                <AccountAddressForm
                  :address="null"
                  :default-name="user?.name ?? ''"
                  :default-phone="user?.phone ?? ''"
                  :first="!addresses.length"
                  @saved="onAddressSaved"
                />
                <p v-if="addresses.length" class="co-manage">
                  <button type="button" class="text-link-button" @click="addingAddress = false">Annuler</button>
                </p>
              </div>

              <fieldset v-else class="co-fieldset">
                <legend>Où livrer ? Votre quartier</legend>

                <label v-for="address in addresses" :key="address.id" class="co-option">
                  <input v-model="addressId" type="radio" name="adresse" :value="address.id" @change="payError = ''">
                  <span>
                    <strong>{{ addressTitle(address) }}</strong>
                    <small>{{ addressLine(address) }}</small>
                    <small>{{ address.recipient }} · {{ address.phone }}</small>
                  </span>
                </label>

                <p class="co-manage">
                  <button type="button" class="text-link-button" @click="addingAddress = true">Ajouter une autre adresse</button>
                </p>
              </fieldset>

              <template v-if="selectedAddress && !addingAddress">
                <div class="co-field">
                  <p v-if="zonesState === 'loading'" class="co-note" role="status">Chargement des zones de livraison…</p>

                  <p v-else-if="zonesState === 'error'" class="co-note" role="alert">
                    Les zones de livraison ne peuvent pas être chargées pour le moment.
                    <button type="button" class="text-link-button" @click="loadZones">Réessayer</button>
                  </p>

                  <p v-else-if="!zones.length" class="co-note">
                    Le salon vous indique les frais et le délai de livraison. Vous pourrez envoyer votre commande sur WhatsApp pour les connaître.
                  </p>

                  <template v-else>
                    <label for="co-zone">Votre zone de livraison</label>
                    <select id="co-zone" v-model="zoneId" class="co-select" @change="payError = ''">
                      <option :value="null" disabled>Choisissez votre zone</option>
                      <option v-for="zone in zones" :key="zone.id" :value="zone.id">{{ zoneLabel(zone, formatPrice) }}</option>
                    </select>
                  </template>
                </div>

                <div class="co-slot">
                  <div class="co-field">
                    <label for="co-date">Jour de livraison</label>
                    <input
                      id="co-date"
                      v-model="deliveryDate"
                      type="date"
                      class="co-select"
                      :min="dayBounds.min"
                      :max="dayBounds.max"
                      :aria-invalid="Boolean(slotErrors.date)"
                      :aria-describedby="slotErrors.date ? 'co-date-error' : undefined"
                      @change="slotErrors = { ...slotErrors, date: undefined }; payError = ''"
                    >
                    <p v-if="slotErrors.date" id="co-date-error" class="co-error" role="alert">{{ slotErrors.date }}</p>
                  </div>

                  <div class="co-field">
                    <label for="co-time">Heure souhaitée</label>
                    <select
                      id="co-time"
                      v-model="deliveryTime"
                      class="co-select"
                      :aria-invalid="Boolean(slotErrors.time)"
                      :aria-describedby="slotErrors.time ? 'co-time-error' : undefined"
                      @change="slotErrors = { ...slotErrors, time: undefined }; payError = ''"
                    >
                      <option value="" disabled>Choisissez l’heure</option>
                      <option v-for="hour in DELIVERY_HOURS" :key="hour" :value="hour">{{ hour.replace(':', ' h ') }}</option>
                    </select>
                    <p v-if="slotErrors.time" id="co-time-error" class="co-error" role="alert">{{ slotErrors.time }}</p>
                  </div>
                </div>

                <p v-if="selectedZone?.delay" class="co-note">Délai annoncé : {{ selectedZone.delay }}.</p>
                <p class="co-note">Le jour et l’heure sont ceux que vous souhaitez : le salon vous confirme si besoin.</p>
              </template>
            </template>

            <p v-if="payError" class="co-error" role="alert">{{ payError }}</p>

            <div class="modal-actions">
              <button type="button" class="button button-secondary" @click="goTo(1)">Retour</button>
              <button type="button" class="button button-primary" @click="continueFromReception">Continuer</button>
            </div>
          </template>

          <!-- Étape 3 : paiement -->
          <template v-else>
            <h2 id="checkout-title" tabindex="-1">Paiement</h2>

            <ul class="co-recap">
              <li>
                <span class="co-recap-label">Produits</span>
                <span>{{ itemCount }} article{{ itemCount > 1 ? 's' : '' }}</span>
                <button type="button" class="text-link-button" @click="goTo(1)">Modifier</button>
              </li>
              <li>
                <span class="co-recap-label">Réception</span>
                <span v-if="reception === 'livraison' && selectedAddress">
                  Livraison · {{ addressLine(selectedAddress) }}<template v-if="slotText"><br>{{ slotText }}</template>
                </span>
                <span v-else>Retrait au salon</span>
                <button type="button" class="text-link-button" @click="goTo(2)">Modifier</button>
              </li>
            </ul>

            <dl class="co-sum">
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

            <template v-if="onlineAvailable">
              <fieldset class="co-fieldset">
                <legend>Comment comptez-vous payer ?</legend>

                <label v-for="method in ONLINE_METHODS" :key="method.id" class="co-option">
                  <input v-model="payMethod" type="radio" name="paiement" :value="method.id" @change="payError = ''">
                  <span><strong>{{ method.label }}</strong></span>
                </label>
              </fieldset>

              <p class="co-note">
                En cliquant sur « Payer », vous arrivez sur la page de paiement sécurisée de notre prestataire : vous y écrivez votre numéro,
                puis le code reçu par SMS. Votre commande est confirmée une fois le paiement réussi.
              </p>
            </template>

            <p v-else class="co-note">
              Le salon vous indique les frais et le délai de livraison : envoyez votre commande sur WhatsApp pour les connaître et la confirmer.
            </p>

            <p v-if="payError" class="co-error" role="alert">{{ payError }}</p>

            <div class="modal-actions">
              <button type="button" class="button button-secondary" @click="goTo(2)">Retour</button>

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
        </template>
      </section>
    </div>
  </div>
</template>
