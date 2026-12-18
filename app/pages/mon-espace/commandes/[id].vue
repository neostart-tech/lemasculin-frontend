<script setup lang="ts">
import { PAYMENT_METHODS, paymentLabel } from '~/data/paymentMethods'
import { OrderApiError, useOrderApi } from '~/services/order-api'
import type { OnlinePaymentMethod, Order } from '~/types/order'
import { canCancel, canPay, deliverySlotLabel, orderDay, orderStatusInfo, paymentTarget } from '~/utils/orders'
import { takePaymentToken } from '~/utils/paymentToken'

definePageMeta({ middleware: 'client-area' })
useSeoMeta({ title: 'Ma commande', robots: 'noindex' })

const route = useRoute()
const router = useRouter()
const { isStaff } = useAuth()
const { get, pay, cancel, verifyPayment } = useOrderApi()

const orderId = Number(String(route.params.id))
const invalidId = !Number.isInteger(orderId) || orderId < 1

const order = ref<Order | null>(null)
const loading = ref(!invalidId)
const loadError = ref(invalidId ? 'Cette commande n’existe pas.' : '')
const actionError = ref('')
const busy = ref(false)
const confirmingCancel = ref(false)
const method = ref<OnlinePaymentMethod | null>(null)

/** Retour de la page de paiement : la confirmation vient du serveur (agrégateur), parfois quelques secondes après. */
const returning = route.query.paiement === 'retour'
const POLL_EVERY_MS = 3000
const POLL_MAX = 20
const polls = ref(0)
const waiting = computed(() => returning && order.value?.status === 'pending_payment' && polls.value < POLL_MAX)
const waitedTooLong = computed(() => returning && order.value?.status === 'pending_payment' && polls.value >= POLL_MAX)
let timer: ReturnType<typeof setTimeout> | null = null

function stopPolling() {
  if (timer) clearTimeout(timer)
  timer = null
}

async function refresh() {
  try {
    order.value = await get(orderId)
  } catch {
    // On garde la dernière version affichée : un échec ponctuel ne doit pas vider la page.
  }
}

function schedulePoll() {
  stopPolling()
  if (!waiting.value) return
  timer = setTimeout(async () => {
    polls.value += 1
    await refresh()
    schedulePoll()
  }, POLL_EVERY_MS)
}

async function load() {
  if (invalidId || isStaff.value) {
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    order.value = await get(orderId)
    method.value = (['mixx', 'moov', 'xpress', 'card'] as const).find(id => id === order.value?.payment_method) ?? null
    schedulePoll()
  } catch (error) {
    loadError.value = error instanceof OrderApiError && error.status === 404
      ? 'Cette commande n’existe pas ou n’est pas la vôtre.'
      : error instanceof OrderApiError ? error.message : 'Cette commande ne peut pas être chargée pour le moment.'
  } finally {
    loading.value = false
  }
}

/* ---------- Jeton de paiement (adresse de retour de l'agrégateur) ---------- */

const verifying = ref(false)
const verifyError = ref('')

const VERIFY_HELP = 'Ne payez pas une seconde fois : la confirmation arrive en général sous quelques minutes. Si votre compte a été débité, contactez le salon avec le numéro de la commande.'

/** Le serveur vérifie le jeton auprès de l'agrégateur ; la page n'affiche « payé » que si le serveur le dit. */
async function verifyReturn(token: string) {
  verifying.value = true
  verifyError.value = ''

  try {
    order.value = await verifyPayment({ token, order_id: orderId })
    polls.value = 0
    schedulePoll()
  } catch (error) {
    verifyError.value = error instanceof OrderApiError && (error.status === 422 || error.status === 404)
      ? `Ce lien de paiement n’est pas valide ou a déjà servi. ${VERIFY_HELP}`
      : `Nous n’avons pas pu vérifier votre paiement pour le moment. ${VERIFY_HELP}`
  } finally {
    verifying.value = false
  }
}

async function start() {
  // Le jeton quitte l'adresse tout de suite (remplacement : il ne reste pas dans l'historique du navigateur).
  const { token, present, rest } = takePaymentToken(route.query)
  if (present) await router.replace({ path: route.path, query: rest, hash: route.hash })

  await load()
  if (isStaff.value || !order.value) return

  if (token) await verifyReturn(token)
  else if (present) verifyError.value = `Le lien de retour du paiement est incomplet. ${VERIFY_HELP}`
}

onMounted(start)
onBeforeUnmount(stopPolling)

const status = computed(() => orderStatusInfo(order.value?.status ?? '', order.value?.reception))
const ONLINE_METHODS = PAYMENT_METHODS.filter(item => item.id !== 'cash')

async function payNow() {
  if (!order.value || busy.value) return
  if (!method.value) {
    actionError.value = 'Choisissez un moyen de paiement.'
    return
  }
  busy.value = true
  actionError.value = ''
  try {
    const updated = await pay(order.value.id, method.value)
    const target = paymentTarget(updated.payment_url, updated.id)
    if (target.external) window.location.assign(target.url)
    else await navigateTo(target.url)
  } catch (error) {
    actionError.value = error instanceof OrderApiError ? error.message : 'Le paiement n’a pas pu être lancé. Réessayez dans un instant.'
  } finally {
    busy.value = false
  }
}

async function cancelNow() {
  if (!order.value || busy.value) return
  busy.value = true
  actionError.value = ''
  try {
    order.value = await cancel(order.value.id)
    confirmingCancel.value = false
  } catch (error) {
    actionError.value = error instanceof OrderApiError ? error.message : 'La commande n’a pas pu être annulée. Réessayez dans un instant.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="acc-page">
    <div class="container">
      <div v-if="isStaff" class="acc-card">
        <p class="eyebrow">Ma commande</p>
        <h1>Compte de l’équipe</h1>
        <p>Les commandes de la boutique sont suivies dans l’administration.</p>
        <div class="login-actions">
          <NuxtLink :to="adminPath('/commandes')" class="button button-primary login-primary-action">Ouvrir les commandes</NuxtLink>
        </div>
      </div>

      <template v-else>
        <header class="acc-head">
          <div class="acc-head-main">
            <p class="eyebrow">Mes commandes</p>
            <h1>{{ order ? order.number : 'Ma commande' }}</h1>
            <p v-if="order" class="acc-muted">
              Passée le {{ formatLongDate(orderDay(order)) }}
              <span class="acc-pill" :class="`is-${status.badge}`">{{ status.label }}</span>
            </p>
          </div>

          <div class="acc-head-actions">
            <NuxtLink to="/mon-espace/commandes" class="button button-ghost">Toutes mes commandes</NuxtLink>
          </div>
        </header>

        <p v-if="loading" class="acc-loading" role="status">Chargement de votre commande…</p>

        <div v-else-if="loadError || !order" class="acc-error-card" role="alert">
          <p>{{ loadError || 'Cette commande ne peut pas être chargée pour le moment.' }}</p>
          <NuxtLink to="/mon-espace/commandes" class="button button-primary">Retour à mes commandes</NuxtLink>
        </div>

        <template v-else>
          <div aria-live="polite">
            <p v-if="verifying" class="acc-notice" role="status" data-testid="pay-verifying">
              <strong>Vérification de votre paiement…</strong>
            </p>
            <p v-else-if="verifyError" class="acc-notice" role="alert" data-testid="pay-verify-error">
              <strong>Paiement non confirmé pour le moment.</strong>
              {{ verifyError }}
            </p>
            <p v-else-if="waiting" class="acc-notice" role="status">
              <strong>Nous attendons la confirmation de votre paiement…</strong>
              Cela peut prendre quelques instants. Vous pouvez rester sur cette page.
            </p>
            <p v-else-if="waitedTooLong" class="acc-notice" role="status">
              <strong>La confirmation tarde.</strong>
              Votre paiement n’est pas encore confirmé. Revenez dans quelques minutes ; si votre compte a été débité, contactez le salon avec le numéro {{ order.number }}.
              <button type="button" class="acc-action" @click="refresh">Actualiser</button>
            </p>
            <p v-else-if="returning && order.status === 'paid'" class="login-ok" role="status">Paiement reçu, merci ! Le salon prépare votre commande.</p>
            <p v-else-if="returning && order.status === 'payment_failed'" class="acc-notice" role="alert">
              <strong>Le paiement n’a pas abouti.</strong>
              Vous pouvez réessayer ci-dessous. Si votre compte a été débité, contactez le salon avec le numéro {{ order.number }}.
            </p>
          </div>

          <div class="acc-layout">
            <div class="acc-stack">
              <section class="acc-card" aria-labelledby="ord-lines-title">
                <h2 id="ord-lines-title">Vos articles</h2>

                <ul class="acc-list">
                  <li v-for="(line, index) in order.lines" :key="`${line.product_id}-${index}`" class="acc-item">
                    <div>
                      <strong>{{ line.name }}</strong>
                      <span>{{ line.quantity }} × {{ formatFcfa(line.unit_price) }}</span>
                    </div>
                    <span>{{ formatFcfa(line.unit_price * line.quantity) }}</span>
                  </li>
                </ul>

                <dl class="co-sum">
                  <div>
                    <dt>Sous-total</dt>
                    <dd>{{ formatFcfa(order.subtotal) }}</dd>
                  </div>
                  <div v-if="order.reception === 'delivery'">
                    <dt>Livraison<template v-if="order.zone_name"> · {{ order.zone_name }}</template></dt>
                    <dd>{{ order.delivery_fee > 0 ? formatFcfa(order.delivery_fee) : 'Offerte' }}</dd>
                  </div>
                  <div class="is-total">
                    <dt>Total</dt>
                    <dd>{{ formatFcfa(order.total) }}</dd>
                  </div>
                </dl>
              </section>

              <section v-if="canPay(order)" class="acc-card" aria-labelledby="ord-pay-title">
                <h2 id="ord-pay-title">{{ order.status === 'payment_failed' ? 'Payer à nouveau' : 'Finaliser le paiement' }}</h2>

                <fieldset class="co-fieldset">
                  <legend>Moyen de paiement</legend>
                  <label v-for="item in ONLINE_METHODS" :key="item.id" class="co-option">
                    <input v-model="method" type="radio" name="paiement" :value="item.id" @change="actionError = ''">
                    <span><strong>{{ item.label }}</strong></span>
                  </label>
                </fieldset>

                <p v-if="actionError" class="co-error" role="alert">{{ actionError }}</p>

                <div class="acc-form-actions">
                  <button type="button" class="button button-primary" :disabled="busy" @click="payNow">
                    {{ busy ? 'Un instant…' : `Payer ${formatFcfa(order.total)}` }}
                  </button>
                </div>

                <div v-if="canCancel(order)">
                  <div v-if="confirmingCancel" class="acc-address-confirm" role="group" aria-label="Annuler la commande">
                    <span>Annuler cette commande ?</span>
                    <button type="button" class="acc-action" :disabled="busy" @click="cancelNow">Oui, annuler</button>
                    <button type="button" class="acc-action" :disabled="busy" @click="confirmingCancel = false">Non, la garder</button>
                  </div>
                  <button v-else type="button" class="acc-action" @click="confirmingCancel = true">Annuler la commande</button>
                </div>
              </section>

              <p v-else-if="actionError" class="co-error" role="alert">{{ actionError }}</p>
            </div>

            <div class="acc-stack is-side">
              <section v-if="order.paid_on || order.payment_method || order.invoice_id" class="acc-card" aria-labelledby="ord-state-title">
                <h2 id="ord-state-title">Paiement</h2>
                <p v-if="order.paid_on" class="acc-muted">Payée le {{ formatLongDate(order.paid_on) }} · {{ paymentLabel(order.payment_method) }}</p>
                <p v-else-if="order.payment_method" class="acc-muted">Paiement choisi : {{ paymentLabel(order.payment_method) }}</p>
                <NuxtLink v-if="order.invoice_id" :to="`/mon-espace/factures/${order.invoice_id}`" class="acc-action">Voir ma facture</NuxtLink>
              </section>

              <section class="acc-card" aria-labelledby="ord-recv-title">
                <h2 id="ord-recv-title">Réception</h2>
                <template v-if="order.reception === 'delivery' && order.delivery">
                  <p class="ord-delivery">
                    <strong>Livraison</strong>
                    <span>{{ order.delivery.address }}</span>
                    <span>{{ order.delivery.recipient }} · {{ order.delivery.phone }}</span>
                    <span v-if="order.delivery.date">Souhaité : {{ deliverySlotLabel(order.delivery) }}</span>
                    <span v-if="order.delivery_delay">Délai annoncé : {{ order.delivery_delay }}</span>
                  </p>
                </template>
                <p v-else><strong>Retrait au salon</strong></p>
              </section>
            </div>
          </div>
        </template>
      </template>
    </div>
  </section>
</template>
