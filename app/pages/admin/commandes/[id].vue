<script setup lang="ts">
import { paymentLabel } from '~/data/paymentMethods'
import { useAdminApi } from '~/services/admin-api'
import { OrderApiError, useAdminOrdersApi } from '~/services/order-api'
import type { AdminUser } from '~/types/admin'
import type { Order, OrderStatus } from '~/types/order'
import { adminActions, canAssign, deliverySlotLabel, orderDay, orderStatusInfo } from '~/utils/orders'
import { sortUsers } from '~/utils/users'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Commande' })

const route = useRoute()
const { user } = useAuth()
const { get, setStatus, assign } = useAdminOrdersApi()
const { users } = useAdminApi()

// Le gérant voit tout. L'employé voit seulement les commandes qui lui sont attribuées, sans aucun montant. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')
const isStaff = computed(() => user.value?.role === 'admin' || user.value?.role === 'employee')
const restricted = ref(false)

const orderId = Number(String(route.params.id))
const invalidId = !Number.isInteger(orderId) || orderId < 1

const item = ref<Order | null>(null)
const loading = ref(!invalidId)
const loadError = ref(invalidId ? 'Cette commande n’existe pas.' : '')
const errorMessage = ref('')
const notice = ref('')
const saving = ref(false)
const confirmCancel = ref(false)
const keepButton = ref<HTMLButtonElement | null>(null)

const staffList = ref<AdminUser[]>([])

onMounted(async () => {
  if (invalidId || !isStaff.value) {
    loading.value = false
    return
  }
  try {
    item.value = await get(orderId)
  } catch (error) {
    if (error instanceof OrderApiError && error.status === 403 && !isAdmin.value) restricted.value = true
    else loadError.value = error instanceof OrderApiError ? error.message : 'Cette commande ne peut pas être chargée pour le moment.'
  } finally {
    loading.value = false
  }

  // Le gérant choisit la personne qui prépare la commande dans la liste de l'équipe (liste réservée au gérant).
  if (isAdmin.value && item.value) {
    try { staffList.value = sortUsers(await users.list()) } catch { staffList.value = [] }
  }
})

const status = computed(() => orderStatusInfo(item.value?.status ?? '', item.value?.reception))
const actions = computed(() => (item.value ? adminActions(item.value, isAdmin.value ? 'admin' : 'employee') : []))
// Une facture se fait à partir d'une commande payée (ou déjà remise), une seule fois.
const canInvoice = computed(() => Boolean(isAdmin.value && item.value && !item.value.invoice_id && ['paid', 'ready', 'completed'].includes(item.value.status)))

/* ---------- Qui prépare la commande ---------- */

const assigning = ref(false)
const staffChoice = computed(() => (item.value?.staff_id ? String(item.value.staff_id) : ''))
const assignable = computed(() => Boolean(isAdmin.value && item.value && canAssign(item.value) && staffList.value.length))

async function onStaffChange(event: Event) {
  if (!item.value || assigning.value) return
  const value = (event.target as HTMLSelectElement).value
  const member = staffList.value.find(entry => String(entry.id) === value)
  assigning.value = true
  errorMessage.value = ''
  notice.value = ''
  try {
    item.value = await assign(item.value.id, member ? member.id : null)
    notice.value = member ? `Commande attribuée à ${member.name}.` : 'La commande n’est plus attribuée à personne.'
  } catch (error) {
    errorMessage.value = error instanceof OrderApiError ? error.message : 'L’attribution n’a pas pu être enregistrée. Réessayez dans un instant.'
  } finally {
    assigning.value = false
  }
}

async function apply(to: OrderStatus) {
  if (!item.value || saving.value) return
  saving.value = true
  errorMessage.value = ''
  notice.value = ''
  try {
    item.value = await setStatus(item.value.id, to)
    confirmCancel.value = false
    notice.value = `La commande est maintenant « ${orderStatusInfo(item.value.status, item.value.reception).label} ».`
  } catch (error) {
    errorMessage.value = error instanceof OrderApiError ? error.message : 'Le changement n’a pas pu être enregistré. Réessayez dans un instant.'
  } finally {
    saving.value = false
  }
}

async function onAction(to: OrderStatus) {
  if (to === 'cancelled') {
    confirmCancel.value = true
    await nextTick()
    keepButton.value?.focus()
    return
  }
  await apply(to)
}

function onKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && confirmCancel.value) confirmCancel.value = false
}

onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/commandes')" class="ad-back">
      <AdminIcon name="back" :size="16" />
      Toutes les commandes
    </NuxtLink>

    <div v-if="!isStaff" class="ad-card ad-empty">
      <h2>Réservé à l’équipe</h2>
      <p>Seule l’équipe suit les commandes de la boutique.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <div v-else-if="restricted" class="ad-card ad-empty">
      <h2>Cette commande ne vous est pas attribuée</h2>
      <p>Vous ne voyez que les commandes que le gérant vous a confiées.</p>
      <NuxtLink :to="adminPath('/commandes')" class="ad-btn ad-btn-secondary">Voir mes commandes</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement de la commande…</p>

    <div v-else-if="loadError || !item" class="ad-empty">
      <h2>Commande introuvable.</h2>
      <p>{{ loadError || 'Cette commande n’existe pas.' }}</p>
      <NuxtLink :to="adminPath('/commandes')" class="ad-btn ad-btn-primary">Retour aux commandes</NuxtLink>
    </div>

    <template v-else>
      <header class="ad-head">
        <div>
          <p class="ad-eyebrow">Commande</p>
          <h1 class="ad-title" tabindex="-1">{{ item.number }}</h1>
          <p class="ad-lead ad-status-line">
            <span class="ad-badge" :class="`ad-badge-${status.badge}`">{{ status.label }}</span>
            <span>{{ item.client_name }}<template v-if="isAdmin"> · {{ formatFcfa(item.total) }}</template></span>
          </p>
        </div>

        <NuxtLink v-if="canInvoice" :to="{ path: adminPath('/factures/nouvelle'), query: { commande: String(item.id) } }" class="ad-btn ad-btn-primary">
          Faire la facture
        </NuxtLink>
        <NuxtLink v-else-if="item.invoice_id" :to="adminPath(`/factures/${item.invoice_id}`)" class="ad-btn ad-btn-secondary">Voir la facture</NuxtLink>
      </header>

      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

      <div class="ad-detail">
        <div class="ad-detail-main">
          <section class="ad-card ad-card-pad" aria-labelledby="co-lines">
            <h2 id="co-lines" class="ad-card-title">Articles commandés</h2>

            <ul class="ad-ord-lines">
              <li v-for="(line, index) in item.lines" :key="`${line.product_id}-${index}`">
                <span v-if="isAdmin"><strong>{{ line.name }}</strong> · {{ line.quantity }} × {{ formatFcfa(line.unit_price) }}</span>
                <span v-else><strong>{{ line.name }}</strong> · quantité : {{ line.quantity }}</span>
                <span v-if="isAdmin">{{ formatFcfa(line.unit_price * line.quantity) }}</span>
              </li>
            </ul>

            <dl v-if="isAdmin" class="ad-ord-totals">
              <div>
                <dt>Sous-total</dt>
                <dd>{{ formatFcfa(item.subtotal) }}</dd>
              </div>
              <div v-if="item.reception === 'delivery'">
                <dt>Livraison<template v-if="item.zone_name"> · {{ item.zone_name }}</template></dt>
                <dd>{{ item.delivery_fee > 0 ? formatFcfa(item.delivery_fee) : 'Offerte' }}</dd>
              </div>
              <div class="ad-ord-total">
                <dt>Total</dt>
                <dd>{{ formatFcfa(item.total) }}</dd>
              </div>
            </dl>
          </section>
        </div>

        <div class="ad-detail-side">
          <section v-if="actions.length" class="ad-card ad-card-pad" aria-labelledby="co-next">
            <h2 id="co-next" class="ad-card-title">Prochaine étape</h2>
            <p v-if="!isAdmin" class="ad-hint">Faites avancer la commande à mesure que vous la préparez, puis que vous la remettez.</p>
            <p v-else-if="item.status === 'pending_payment'" class="ad-hint">Le client n’a pas encore payé. Vous pouvez annuler s’il a renoncé.</p>
            <p v-else-if="item.status === 'payment_failed'" class="ad-hint">Le paiement n’a pas abouti. Le client peut réessayer depuis son espace.</p>
            <div class="ad-ord-actions">
              <button
                v-for="action in actions"
                :key="action.to"
                type="button"
                class="ad-btn"
                :class="action.primary ? 'ad-btn-primary' : 'ad-btn-danger'"
                :disabled="saving"
                @click="onAction(action.to)"
              >
                {{ saving ? 'Enregistrement…' : action.label }}
              </button>
            </div>
          </section>

          <section class="ad-card ad-card-pad" aria-labelledby="co-staff">
            <h2 id="co-staff" class="ad-card-title">Préparée par</h2>

            <template v-if="assignable">
              <label class="ad-label" for="co-staff-select">Qui prépare cette commande ?</label>
              <select
                id="co-staff-select"
                class="ad-select ad-select-full"
                :value="staffChoice"
                :disabled="assigning || saving"
                @change="onStaffChange"
              >
                <option value="">Pas encore attribuée</option>
                <option v-for="member in staffList" :key="member.id" :value="String(member.id)">{{ member.name }}</option>
              </select>
              <p class="ad-hint">La commande apparaît dans la liste de cette personne, qui peut la faire avancer. Elle ne voit aucun montant.</p>
            </template>

            <template v-else>
              <p class="ad-staff-now">{{ item.staff_name || (isAdmin ? 'Pas encore attribuée' : 'Vous') }}</p>
              <p v-if="isAdmin && item.status !== 'paid' && item.status !== 'ready'" class="ad-hint">On attribue une commande une fois payée, tant qu’elle n’est pas remise.</p>
            </template>
          </section>

          <section class="ad-card ad-card-pad" aria-labelledby="co-client">
            <h2 id="co-client" class="ad-card-title">Le client</h2>
            <dl class="ad-facts">
              <div>
                <dt>Nom</dt>
                <dd>{{ item.client_name }}</dd>
              </div>
              <div>
                <dt>Téléphone</dt>
                <dd><a v-if="item.client_phone" :href="`tel:${item.client_phone.replace(/[^\d+]/g, '')}`" class="ad-inline-link">{{ item.client_phone }}</a><template v-else>—</template></dd>
              </div>
              <div>
                <dt>Commande du</dt>
                <dd>{{ formatShortDate(orderDay(item)) }}</dd>
              </div>
              <div v-if="isAdmin">
                <dt>Paiement</dt>
                <dd>{{ paymentLabel(item.payment_method) }}</dd>
              </div>
              <div v-if="isAdmin && item.paid_on">
                <dt>Payée le</dt>
                <dd>{{ formatShortDate(item.paid_on) }}</dd>
              </div>
            </dl>
          </section>

          <section class="ad-card ad-card-pad" aria-labelledby="co-recv">
            <h2 id="co-recv" class="ad-card-title">Réception</h2>
            <template v-if="item.reception === 'delivery' && item.delivery">
              <dl class="ad-facts">
                <div class="ad-wide">
                  <dt>Adresse</dt>
                  <dd>{{ item.delivery.address }}</dd>
                </div>
                <div>
                  <dt>Destinataire</dt>
                  <dd>{{ item.delivery.recipient }}</dd>
                </div>
                <div>
                  <dt>Téléphone</dt>
                  <dd>{{ item.delivery.phone }}</dd>
                </div>
                <div v-if="item.delivery.date" class="ad-wide">
                  <dt>Jour et heure souhaités</dt>
                  <dd>{{ deliverySlotLabel(item.delivery) }}</dd>
                </div>
                <div v-if="item.zone_name">
                  <dt>Zone</dt>
                  <dd>{{ item.zone_name }}</dd>
                </div>
                <div v-if="item.delivery_delay">
                  <dt>Délai annoncé</dt>
                  <dd>{{ item.delivery_delay }}</dd>
                </div>
              </dl>
            </template>
            <p v-else class="ad-staff-now">Retrait au salon</p>
          </section>
        </div>
      </div>
    </template>

    <div v-if="confirmCancel && item" class="ad-modal-back" @click.self="confirmCancel = false">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="co-cancel-title">
        <h2 id="co-cancel-title">Annuler cette commande ?</h2>
        <p>La commande {{ item.number }} sera marquée « Annulée » et le client ne pourra plus la payer.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="confirmCancel = false">La garder</button>
          <button type="button" class="ad-btn ad-btn-danger" :disabled="saving" @click="apply('cancelled')">Oui, l’annuler</button>
        </div>
      </div>
    </div>
  </div>
</template>
