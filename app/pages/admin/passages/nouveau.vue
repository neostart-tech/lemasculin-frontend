<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminClient, AdminReservation, AdminService, AdminSubscription, AdminUser, ClientReferrer, ClientReward, PaymentMethodId, VisitFormErrors } from '~/types/admin'
import { PAYMENT_METHODS } from '~/data/paymentMethods'
import { mapClientApiErrors, phoneKey, samePhone } from '~/utils/clients'
import { cleanAmount, mapVisitApiErrors, validateVisitForm } from '~/utils/visits'
import type { VisitFormValues } from '~/utils/visits'
import { sameEmail, sortUsers } from '~/utils/users'
import { coversService, servicesLabel, sessionsLeft, sessionsLeftLabel, usableOn } from '~/utils/subscriptions'
import { computeDiscount, discountLabel, tierThreshold } from '~/utils/referral'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Enregistrer un passage' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { clients, visits, services, users, reservations, subscriptions, referral } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

// Le gérant choisit l’employé et la date ; un employé enregistre à son nom, pour aujourd'hui.
const isAdmin = computed(() => user.value?.role === 'admin')
const today = todayIso()

function positive(value: unknown): number {
  const number = Number(typeof value === 'string' ? value : '')
  return Number.isInteger(number) && number > 0 ? number : 0
}

/* ---------- Champs ---------- */

const mode = ref<'existing' | 'new'>('existing')
const selectedClient = ref<AdminClient | null>(null)
const clientSearch = ref('')
const matches = ref<AdminClient[]>([])
const searching = ref(false)
const newClient = reactive({ name: '', phone: '' })
const newReferrer = ref<ClientReferrer | null>(null)

const serviceId = ref('')
const staffId = ref('')
const amount = ref('')
const paymentMethodId = ref<PaymentMethodId | ''>('')
const amountTouched = ref(false)
const date = ref(today)

const serviceList = ref<AdminService[]>([])
const staffList = ref<AdminUser[]>([])
const loadingLists = ref(true)
const listsError = ref('')

const reservation = ref<AdminReservation | null>(null)
const reservationNotice = ref('')
const alreadyRecorded = ref(false)

const errors = ref<VisitFormErrors>({})
const formError = ref('')
const saving = ref(false)
const done = ref(false)

const reservationId = positive(route.query.rendez_vous)

/* ---------- Abonnement du client (séance déjà payée) ---------- */

const clientSubs = ref<AdminSubscription[]>([])
const subscriptionId = ref<number | null>(null)
const subError = ref('')
const subNotice = ref('')
let wantedSubscription = positive(route.query.abonnement)

/** Les services ont un prix décimal (« 15000.00 ») ; le montant d'un passage est un nombre entier. */
function priceToAmount(price: string | null | undefined): string {
  const number = Number(price)
  return price !== null && price !== undefined && String(price).trim() !== '' && Number.isFinite(number) && number > 0 ? String(Math.round(number)) : ''
}

/* ---------- Chargement ---------- */

onMounted(async () => {
  try {
    serviceList.value = (await services.list({ per_page: 100 })).data.filter(service => service.is_active)

    if (isAdmin.value) {
      staffList.value = sortUsers(await users.list())
      const me = user.value
      const mine = staffList.value.find(member => (me && me.id > 0 && member.id === me.id) || (me && sameEmail(member.email, me.email)))
      if (mine) staffId.value = String(mine.id)
    } else if (user.value) {
      staffId.value = String(user.value.id)
    }
  } catch (error) {
    listsError.value = errorText(error, 'Les listes ne peuvent pas être chargées pour le moment.')
  } finally {
    loadingLists.value = false
  }

  const clientParam = positive(route.query.client)
  if (clientParam) {
    try {
      selectedClient.value = await clients.get(clientParam)
    } catch {
      // Fiche introuvable : on laisse choisir un client.
    }
  }

  if (reservationId) await prefillFromReservation()
})

async function prefillFromReservation() {
  try {
    const found = await reservations.get(reservationId)
    reservation.value = found

    const parts = splitScheduledAt(found.scheduled_at)
    if (isAdmin.value && parts && parts.date <= today) date.value = parts.date

    const service = serviceList.value.find(entry => entry.id === found.service_id)
    if (service) serviceId.value = String(service.id)

    // Le prix du rendez-vous, sinon celui du soin ; sinon on laisse le champ vide (aucun montant inventé).
    const wanted = priceToAmount(found.total_price) || priceToAmount(service?.price)
    if (wanted) amount.value = wanted

    reservationNotice.value = `Passage lié au rendez-vous de ${found.nom}${parts ? ` du ${formatShortDate(parts.date)} à ${formatClock(parts.time)}` : ''}.`

    if (!selectedClient.value) {
      const candidates = (await clients.list({ search: phoneKey(found.tel), per_page: 5 })).data
      const twin = candidates.find(candidate => samePhone(candidate.phone, found.tel))

      if (twin) {
        selectedClient.value = twin
      } else {
        mode.value = 'new'
        newClient.name = found.nom
        newClient.phone = found.tel
      }
    }

    alreadyRecorded.value = (await visits.list({ reservation_id: reservationId, per_page: 1 })).meta.total > 0
  } catch (error) {
    reservationNotice.value = error instanceof AdminApiError && error.status === 403
      ? 'Ce rendez-vous n’est pas d’aujourd’hui : l’équipe ne peut enregistrer que les passages d’aujourd’hui.'
      : 'Le rendez-vous n’a pas pu être chargé. Vous pouvez quand même remplir le passage.'
  }
}

/* ---------- Chercher un client ---------- */

let searchTimer: ReturnType<typeof setTimeout> | undefined
let searchRun = 0

watch(clientSearch, (value) => {
  clearTimeout(searchTimer)
  const text = value.trim()

  if (text.length < 2) {
    matches.value = []
    searching.value = false
    return
  }

  searching.value = true
  searchTimer = setTimeout(async () => {
    const run = ++searchRun
    try {
      const page = await clients.list({ search: text, per_page: 6 })
      if (run === searchRun) matches.value = page.data
    } catch {
      if (run === searchRun) matches.value = []
    } finally {
      if (run === searchRun) searching.value = false
    }
  }, 250)
})

onBeforeUnmount(() => clearTimeout(searchTimer))

function chooseClient(client: AdminClient) {
  selectedClient.value = client
  clientSearch.value = ''
  matches.value = []
  errors.value = { ...errors.value, client: undefined }
}

async function changeClient() {
  selectedClient.value = null
  await nextTick()
  document.getElementById('v-client-search')?.focus()
}

async function switchMode(next: 'existing' | 'new') {
  mode.value = next
  if (next === 'new') chooseSub(null)
  errors.value = { ...errors.value, client: undefined, name: undefined, phone: undefined }
  await nextTick()
  document.getElementById(next === 'new' ? 'v-name' : 'v-client-search')?.focus()
}

/* ---------- Soin et montant ---------- */

const selectedService = computed(() => serviceList.value.find(service => String(service.id) === serviceId.value) ?? null)

// Le montant se remplit avec le prix du soin, tant qu'il n'a pas été modifié à la main.
watch(serviceId, () => {
  if (subscriptionId.value || amountTouched.value) return
  amount.value = priceToAmount(selectedService.value?.price)
})

function onAmountInput() {
  amountTouched.value = true
}

const priceHint = computed(() => {
  const service = selectedService.value
  if (!service) return 'Le montant réellement payé par le client, en F CFA.'
  return hasPrice(service.price)
    ? `Prix du soin : ${formatServicePrice(service.price)}. Changez le montant si le client a payé autre chose.`
    : 'Ce soin n’a pas de tarif fixe : indiquez le montant payé.'
})

const staffName = computed(() => user.value?.name?.trim() || 'Vous')

/* ---------- Choix de l'abonnement ---------- */

const visitDate = computed(() => (isAdmin.value ? date.value : today))
const chosenSub = computed(() => clientSubs.value.find(item => item.id === subscriptionId.value) ?? null)

/** Pourquoi cet abonnement ne peut pas servir pour ce passage (vide = il peut servir). */
function subProblem(item: AdminSubscription): string {
  if (!usableOn(item, visitDate.value)) {
    if (visitDate.value < item.starts_on) return 'Pas encore valable à cette date.'
    if (visitDate.value > item.ends_on) return 'Plus valable à cette date.'
    return 'Plus de séance disponible.'
  }
  if (selectedService.value && !coversService(item, selectedService.value.id)) return 'Ne couvre pas ce soin.'
  return ''
}

function chooseSub(id: number | null) {
  subscriptionId.value = id
  subNotice.value = ''
  errors.value = { ...errors.value, subscription_id: undefined }

  if (id) {
    // Séance déjà payée : le passage vaut 0, et la réduction de parrainage ne s'ajoute pas.
    chooseReward(null)
    amount.value = '0'
  } else if (!amountTouched.value || amount.value === '0') {
    amountTouched.value = false
    amount.value = priceToAmount(selectedService.value?.price)
  }
}

// Si le soin ou la date change et que l'abonnement choisi ne convient plus, on le décoche et on le dit.
watch([serviceId, visitDate], () => {
  const current = chosenSub.value
  if (current && subProblem(current)) {
    chooseSub(null)
    subNotice.value = 'L’abonnement ne convient pas à ce soin ou à cette date : il a été décoché. Le passage est payé normalement.'
  }
})

let subRun = 0

watch(
  () => selectedClient.value?.id ?? 0,
  async (id) => {
    const run = ++subRun
    clientSubs.value = []
    subscriptionId.value = null
    subError.value = ''
    subNotice.value = ''
    if (!id) return

    try {
      const page = await subscriptions.list({ client_id: id, status: 'active', per_page: 20 })
      if (run !== subRun) return
      clientSubs.value = page.data

      // Arrivée depuis la fiche d'un abonnement : on le coche (une seule fois).
      const wanted = wantedSubscription
      wantedSubscription = 0
      const found = wanted ? clientSubs.value.find(item => item.id === wanted) : null
      if (found && !subProblem(found)) chooseSub(found.id)
    } catch {
      if (run === subRun) subError.value = 'Les abonnements de ce client n’ont pas pu être chargés. S’il en a un, rechargez la page avant d’enregistrer.'
    }
  }
)

/* ---------- Réduction de parrainage ---------- */

const rewards = ref<ClientReward[]>([])
const rewardId = ref<number | null>(null)
const rewardError = ref('')

const availableRewards = computed(() => rewards.value.filter(reward => reward.status === 'available'))
const chosenReward = computed(() => availableRewards.value.find(reward => reward.tier_id === rewardId.value) ?? null)

/** Le prix tapé, en nombre (0 si ce n'est pas un nombre entier). */
const priceNumber = computed(() => Number(cleanAmount(amount.value)) || 0)
const discountNow = computed(() => (chosenReward.value ? computeDiscount(priceNumber.value, chosenReward.value) : 0))
const netNow = computed(() => priceNumber.value - discountNow.value)

function chooseReward(id: number | null) {
  rewardId.value = id
  rewardError.value = ''
  errors.value = { ...errors.value, referral_tier_id: undefined }
}

let rewardRun = 0

watch(
  () => selectedClient.value?.id ?? 0,
  async (id) => {
    const run = ++rewardRun
    rewards.value = []
    rewardId.value = null
    rewardError.value = ''
    if (!id) return

    try {
      const info = await referral.forClient(id)
      if (run === rewardRun) rewards.value = info.rewards
    } catch {
      // Sans cette information, le passage s'enregistre normalement (sans réduction).
      if (run === rewardRun) rewardError.value = 'Les réductions de parrainage de ce client n’ont pas pu être chargées. Si elle y a droit, rechargez la page avant d’enregistrer.'
    }
  }
)

/* ---------- Erreurs ---------- */

watch(() => [newClient.name, newClient.phone], () => {
  errors.value = { ...errors.value, name: undefined, phone: undefined }
})
watch(serviceId, () => { errors.value = { ...errors.value, service_id: undefined } })
watch(staffId, () => { errors.value = { ...errors.value, staff_id: undefined } })
watch(amount, () => { errors.value = { ...errors.value, amount: undefined } })
watch(date, () => { errors.value = { ...errors.value, date: undefined } })

const FOCUS_ORDER: { key: keyof VisitFormErrors; id: string }[] = [
  { key: 'client', id: 'v-client-search' },
  { key: 'name', id: 'v-name' },
  { key: 'phone', id: 'v-phone' },
  { key: 'service_id', id: 'v-service' },
  { key: 'subscription_id', id: 'v-sub-none' },
  { key: 'referral_tier_id', id: 'v-reward-none' },
  { key: 'staff_id', id: 'v-staff' },
  { key: 'amount', id: 'v-amount' },
  { key: 'date', id: 'v-date' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

const dirty = computed(() => !done.value && Boolean(
  serviceId.value
  || subscriptionId.value
  || rewardId.value
  || amount.value.trim()
  || (mode.value === 'new' && (newClient.name.trim() || newClient.phone.trim() || newReferrer.value))
))
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

/* ---------- Enregistrer ---------- */

async function submit() {
  if (saving.value) return
  formError.value = ''

  const values: VisitFormValues = {
    mode: mode.value,
    client_id: selectedClient.value?.id ?? null,
    name: newClient.name,
    phone: newClient.phone,
    service_id: Number(serviceId.value) || null,
    staff_id: staffId.value === '' ? null : Number(staffId.value),
    amount: subscriptionId.value ? '0' : amount.value,
    date: isAdmin.value ? date.value : today
  }

  errors.value = validateVisitForm(values, today)

  // Un abonnement qui ne convient plus (soin ou date changés, séances épuisées) est refusé avant l'envoi.
  if (chosenSub.value && subProblem(chosenSub.value)) errors.value = { ...errors.value, subscription_id: subProblem(chosenSub.value) }
  if (chosenReward.value && !errors.value.amount && priceNumber.value <= 0) errors.value = { ...errors.value, amount: 'Indiquez le prix du soin pour appliquer la réduction.' }
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  saving.value = true
  try {
    // 1. Nouveau client : on crée sa fiche d'abord. Si la suite échoue, elle reste choisie (pas de doublon au nouvel essai).
    if (mode.value === 'new') {
      try {
        selectedClient.value = await clients.create({ name: newClient.name, phone: newClient.phone, note: '', referrer_id: newReferrer.value?.id ?? null })
        mode.value = 'existing'
      } catch (error) {
        if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
          const mapped = mapClientApiErrors(error.fieldErrors)
          errors.value = { name: mapped.name, phone: mapped.phone }
          formError.value = error.message || 'Vérifiez les champs signalés.'
          await focusFirstError()
          return
        }
        throw error
      }
    }

    const client = selectedClient.value as AdminClient

    // 2. Le passage.
    await visits.create({
      client_id: client.id,
      service_id: values.service_id as number,
      staff_id: values.staff_id as number,
      amount: cleanAmount(values.amount),
      date: values.date,
      reservation_id: reservation.value ? reservation.value.id : null,
      subscription_id: subscriptionId.value,
      referral_tier_id: chosenReward.value ? chosenReward.value.tier_id : null,
      payment_method: !subscriptionId.value && paymentMethodId.value ? paymentMethodId.value : null
    })

    // 3. Le rendez-vous lié passe à « Terminé » ; si cela échoue, le passage reste enregistré.
    let message = `Passage enregistré pour ${client.name}.`
    if (chosenReward.value) message += ` Réduction de parrainage : −${formatFcfa(discountNow.value)}. À encaisser : ${formatFcfa(netNow.value)}.`
    const usedSub = chosenSub.value
    if (usedSub) {
      // Plusieurs soins le même jour = une seule séance : si ce jour est déjà compté, il ne reste pas une séance de moins.
      const left = usedSub.used_on.includes(values.date) ? sessionsLeft(usedSub) : sessionsLeft(usedSub) - 1
      message += ` Séance d’abonnement utilisée : ${sessionsLeftLabel(left).toLowerCase()}.`
    }
    if (reservation.value && ACTIVE_STATUSES.includes(reservation.value.status)) {
      try {
        await reservations.update(reservation.value.id, { status: 'completed' })
      } catch {
        message += ' Le rendez-vous n’a pas pu être marqué « Terminé » : faites-le depuis sa fiche.'
      }
    }

    done.value = true
    flash.value = message
    allowLeave()
    await router.push(adminPath('/passages'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapVisitApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = errorText(error, 'Le passage n’a pas pu être enregistré.')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/passages')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les passages
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title">Enregistrer un <em>passage.</em></h1>
        <p class="ad-lead">Un client est venu : notez le soin, l’employé et le montant payé.</p>
      </div>
    </header>

    <p v-if="reservationNotice" class="ad-alert ad-alert-ok" role="status">{{ reservationNotice }}</p>
    <p v-if="alreadyRecorded" class="ad-alert ad-alert-error" role="alert">
      Un passage est déjà enregistré pour ce rendez-vous. Vérifiez avant d’en ajouter un deuxième.
    </p>
    <p v-if="listsError" class="ad-alert ad-alert-error" role="alert">{{ listsError }}</p>

    <form class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <div class="ad-user-fields">
        <!-- Le client -->
        <fieldset class="ad-fieldset ad-pick">
          <legend class="ad-label">Client</legend>

          <template v-if="mode === 'existing'">
            <div v-if="selectedClient" class="ad-chosen">
              <div>
                <strong>
                  {{ selectedClient.name }}
                  <AdminClientBadge :visits="selectedClient.visits_count" />
                </strong>
                <small>{{ selectedClient.phone || '—' }}</small>
              </div>
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="changeClient">Changer</button>
            </div>

            <div v-else class="ad-field" :class="{ 'has-error': errors.client }">
              <div class="ad-search">
                <AdminIcon name="search" :size="18" />
                <input
                  id="v-client-search"
                  v-model="clientSearch"
                  type="search"
                  class="ad-input"
                  placeholder="Nom ou téléphone"
                  autocomplete="off"
                  aria-label="Chercher un client par nom ou téléphone"
                  :aria-invalid="Boolean(errors.client)"
                  :aria-describedby="errors.client ? 'v-client-error' : 'v-client-hint'"
                >
              </div>

              <p v-if="errors.client" id="v-client-error" class="ad-error" role="alert">{{ errors.client }}</p>
              <p v-else id="v-client-hint" class="ad-hint" role="status">
                <template v-if="searching">Recherche…</template>
                <template v-else-if="clientSearch.trim().length >= 2 && matches.length === 0">Aucun client trouvé. Créez sa fiche ci-dessous.</template>
                <template v-else>Tapez au moins 2 lettres de son nom, ou des chiffres de son numéro.</template>
              </p>

              <ul v-if="matches.length > 0" class="ad-pick-list" aria-label="Clients trouvées">
                <li v-for="client in matches" :key="client.id">
                  <button type="button" class="ad-pick-item" @click="chooseClient(client)">
                    <strong>{{ client.name }}</strong>
                    <small>{{ client.phone || '—' }}</small>
                  </button>
                </li>
              </ul>
            </div>

            <div v-if="!selectedClient">
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="switchMode('new')">
                <AdminIcon name="plus" :size="16" />
                Nouveau client
              </button>
            </div>
          </template>

          <template v-else>
            <div class="ad-field" :class="{ 'has-error': errors.name }">
              <label class="ad-label" for="v-name">Nom du client</label>
              <input
                id="v-name"
                v-model="newClient.name"
                class="ad-input"
                type="text"
                autocomplete="off"
                :aria-invalid="Boolean(errors.name)"
                :aria-describedby="errors.name ? 'v-name-error' : undefined"
              >
              <p v-if="errors.name" id="v-name-error" class="ad-error" role="alert">{{ errors.name }}</p>
            </div>

            <div class="ad-field" :class="{ 'has-error': errors.phone }">
              <label class="ad-label" for="v-phone">Téléphone</label>
              <input
                id="v-phone"
                v-model="newClient.phone"
                class="ad-input"
                type="tel"
                inputmode="tel"
                autocomplete="off"
                :aria-invalid="Boolean(errors.phone)"
                :aria-describedby="errors.phone ? 'v-phone-error' : 'v-phone-hint'"
              >
              <p v-if="errors.phone" id="v-phone-error" class="ad-error" role="alert">{{ errors.phone }}</p>
              <p v-else id="v-phone-hint" class="ad-hint">Exemple : +228 90 00 00 00. Sa fiche sera créée avec ce passage.</p>
            </div>

            <AdminReferrerPicker v-model="newReferrer" input-id="v-referrer" />

            <div>
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="switchMode('existing')">
                Choisir un client déjà enregistrée
              </button>
            </div>
          </template>
        </fieldset>

        <!-- Le soin -->
        <div class="ad-field" :class="{ 'has-error': errors.service_id }">
          <label class="ad-label" for="v-service">Soin</label>
          <select
            id="v-service"
            v-model="serviceId"
            class="ad-select ad-select-full"
            :disabled="loadingLists"
            :aria-invalid="Boolean(errors.service_id)"
            :aria-describedby="errors.service_id ? 'v-service-error' : undefined"
          >
            <option value="">{{ loadingLists ? 'Chargement…' : 'Choisir un soin' }}</option>
            <option v-for="service in serviceList" :key="service.id" :value="String(service.id)">{{ service.name }}</option>
          </select>
          <p v-if="errors.service_id" id="v-service-error" class="ad-error" role="alert">{{ errors.service_id }}</p>
        </div>

        <!-- L'abonnement du client -->
        <fieldset v-if="clientSubs.length > 0 || subError" class="ad-fieldset ad-sub-pick" :class="{ 'has-error': errors.subscription_id }">
          <legend class="ad-label">Abonnement</legend>

          <p v-if="subError" class="ad-hint ad-hint-warn" role="alert">{{ subError }}</p>

          <template v-if="clientSubs.length > 0">
            <p class="ad-hint" role="status">Ce client a un abonnement en cours. Utiliser une de ses séances ?</p>

            <label class="ad-sub-option">
              <input id="v-sub-none" type="radio" name="v-sub" :checked="subscriptionId === null" @change="chooseSub(null)">
              <span>
                <strong>Non, paiement normal</strong>
                <small>Le client paie ce passage.</small>
              </span>
            </label>

            <label
              v-for="item in clientSubs"
              :key="item.id"
              class="ad-sub-option"
              :class="{ 'is-disabled': Boolean(subProblem(item)) }"
            >
              <input
                type="radio"
                name="v-sub"
                :checked="subscriptionId === item.id"
                :disabled="Boolean(subProblem(item))"
                @change="chooseSub(item.id)"
              >
              <span>
                <strong>Oui : {{ item.package_name }}</strong>
                <small>
                  {{ sessionsLeftLabel(sessionsLeft(item)) }} · valable jusqu’au {{ formatShortDate(item.ends_on) }}
                  <template v-if="item.services.length > 0"> · {{ servicesLabel(item.services) }}</template>
                </small>
                <small v-if="subProblem(item)" class="ad-hint-warn">{{ subProblem(item) }}</small>
              </span>
            </label>
          </template>

          <p v-if="subNotice" class="ad-hint ad-hint-warn" role="status">{{ subNotice }}</p>
          <p v-if="errors.subscription_id" class="ad-error" role="alert">{{ errors.subscription_id }}</p>
        </fieldset>

        <!-- La réduction de parrainage -->
        <fieldset v-if="!subscriptionId && (availableRewards.length > 0 || rewardError)" class="ad-fieldset ad-sub-pick" :class="{ 'has-error': errors.referral_tier_id }">
          <legend class="ad-label">Réduction de parrainage</legend>

          <p v-if="rewardError" class="ad-hint ad-hint-warn" role="alert">{{ rewardError }}</p>

          <template v-if="availableRewards.length > 0">
            <p class="ad-hint" role="status">Ce client a droit à une réduction de parrainage. L’utiliser pour ce passage ?</p>

            <label class="ad-sub-option">
              <input id="v-reward-none" type="radio" name="v-reward" :checked="rewardId === null" @change="chooseReward(null)">
              <span>
                <strong>Non, pas cette fois</strong>
                <small>La réduction reste disponible pour un prochain passage.</small>
              </span>
            </label>

            <label v-for="reward in availableRewards" :key="reward.tier_id" class="ad-sub-option">
              <input type="radio" name="v-reward" :checked="rewardId === reward.tier_id" @change="chooseReward(reward.tier_id)">
              <span>
                <strong>Oui : {{ discountLabel(reward) }} de réduction</strong>
                <small>{{ tierThreshold(reward) }}. Utilisable une seule fois.</small>
              </span>
            </label>
          </template>

          <p v-if="errors.referral_tier_id" class="ad-error" role="alert">{{ errors.referral_tier_id }}</p>
        </fieldset>

        <!-- L’employé -->
        <div class="ad-field" :class="{ 'has-error': errors.staff_id }">
          <label class="ad-label" :for="isAdmin ? 'v-staff' : undefined">Employé</label>
          <select
            v-if="isAdmin"
            id="v-staff"
            v-model="staffId"
            class="ad-select ad-select-full"
            :disabled="loadingLists"
            :aria-invalid="Boolean(errors.staff_id)"
            :aria-describedby="errors.staff_id ? 'v-staff-error' : undefined"
          >
            <option value="">{{ loadingLists ? 'Chargement…' : 'Choisir l’employé' }}</option>
            <option v-for="member in staffList" :key="member.id" :value="String(member.id)">{{ member.name }}</option>
          </select>
          <p v-else class="ad-fixed">{{ staffName }}</p>
          <p v-if="errors.staff_id" id="v-staff-error" class="ad-error" role="alert">{{ errors.staff_id }}</p>
        </div>

        <!-- Le montant -->
        <div class="ad-field" :class="{ 'has-error': errors.amount }">
          <label class="ad-label" for="v-amount">{{ chosenReward ? 'Prix du soin avant réduction' : 'Montant payé' }} <small>(en F CFA)</small></label>
          <input
            id="v-amount"
            v-model="amount"
            class="ad-input"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            placeholder="Exemple : 15000"
            :disabled="Boolean(subscriptionId)"
            :aria-invalid="Boolean(errors.amount)"
            :aria-describedby="errors.amount ? 'v-amount-error' : 'v-amount-hint'"
            @input="onAmountInput"
          >
          <p v-if="errors.amount" id="v-amount-error" class="ad-error" role="alert">{{ errors.amount }}</p>
          <p v-else-if="subscriptionId" id="v-amount-hint" class="ad-hint">Séance d’abonnement : déjà payée, le montant du passage est 0.</p>
          <p v-else-if="chosenReward" id="v-amount-hint" class="ad-hint ad-discount-line" aria-live="polite">
            <template v-if="priceNumber > 0">
              Réduction de parrainage : −{{ formatFcfa(discountNow) }}.
              <strong>À encaisser : {{ formatFcfa(netNow) }}.</strong>
            </template>
            <template v-else>Indiquez le prix du soin : la réduction se calcule toute seule.</template>
          </p>
          <p v-else id="v-amount-hint" class="ad-hint">{{ priceHint }}</p>
        </div>

        <!-- Comment elle a payé (inutile pour une séance d'abonnement : déjà payée) -->
        <div v-if="!subscriptionId" class="ad-field">
          <label class="ad-label" for="v-pay">Moyen de paiement <small>(facultatif)</small></label>
          <select id="v-pay" v-model="paymentMethodId" class="ad-select ad-select-full">
            <option value="">Non précisé</option>
            <option v-for="method in PAYMENT_METHODS" :key="method.id" :value="method.id">{{ method.label }}</option>
          </select>
        </div>

        <!-- La date -->
        <div v-if="isAdmin" class="ad-field" :class="{ 'has-error': errors.date }">
          <label class="ad-label" for="v-date">Date du passage</label>
          <input
            id="v-date"
            v-model="date"
            class="ad-input"
            type="date"
            :max="today"
            :aria-invalid="Boolean(errors.date)"
            :aria-describedby="errors.date ? 'v-date-error' : 'v-date-hint'"
          >
          <p v-if="errors.date" id="v-date-error" class="ad-error" role="alert">{{ errors.date }}</p>
          <p v-else id="v-date-hint" class="ad-hint">Aujourd’hui par défaut. Changez-la pour noter un passage oublié.</p>
        </div>
        <div v-else class="ad-field">
          <span class="ad-label">Date du passage</span>
          <p class="ad-fixed">Aujourd’hui</p>
        </div>
      </div>

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || loadingLists">
          {{ saving ? 'Enregistrement…' : 'Enregistrer le passage' }}
        </button>
        <NuxtLink :to="adminPath('/passages')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Ce passage n’est pas encore enregistré. Si vous quittez, ce que vous avez écrit sera perdu.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>
