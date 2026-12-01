<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminClient, AdminPackage, SubscriptionFormErrors } from '~/types/admin'
import { cleanAmount } from '~/utils/visits'
import {
  lastValidDay,
  mapSubscriptionApiErrors,
  PACKAGE_LIMITS,
  servicesLabel,
  sessionsCountLabel,
  validateSubscriptionForm,
  validityLabel
} from '~/utils/subscriptions'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Vendre un abonnement' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { clients, packages, subscriptions } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

const isAdmin = computed(() => user.value?.role === 'admin')
const today = todayIso()

/* ---------- Champs ---------- */

const selectedClient = ref<AdminClient | null>(null)
const clientSearch = ref('')
const matches = ref<AdminClient[]>([])
const searching = ref(false)

const packageList = ref<AdminPackage[]>([])
const packageId = ref('')
const startsOn = ref(today)
const amount = ref('')
const amountTouched = ref(false)
const note = ref('')

const loadingLists = ref(isAdmin.value)
const listsError = ref('')
const errors = ref<SubscriptionFormErrors>({})
const formError = ref('')
const saving = ref(false)
const done = ref(false)

const selectedPackage = computed(() => packageList.value.find(item => String(item.id) === packageId.value) ?? null)

onMounted(async () => {
  if (!isAdmin.value) return

  try {
    packageList.value = (await packages.list({ availability: 'visible', per_page: 100 })).data
  } catch (error) {
    listsError.value = errorText(error, 'Les forfaits ne peuvent pas être chargés pour le moment.')
  }

  const wanted = Number(typeof route.query.client === 'string' ? route.query.client : '')
  if (Number.isInteger(wanted) && wanted > 0) {
    try {
      selectedClient.value = await clients.get(wanted)
    } catch {
      // Fiche introuvable : on laisse choisir un client.
    }
  }

  loadingLists.value = false
})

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
  document.getElementById('a-client-search')?.focus()
}

/* ---------- Forfait, dates, montant ---------- */

function priceToAmount(price: string | null | undefined): string {
  const number = Number(price)
  return price && Number.isFinite(number) && number > 0 ? String(Math.round(number)) : ''
}

// Le montant se remplit avec le prix du forfait, tant qu'il n'a pas été modifié à la main.
watch(packageId, () => {
  errors.value = { ...errors.value, package_id: undefined }
  if (!amountTouched.value) amount.value = priceToAmount(selectedPackage.value?.price)
})

function onAmountInput() {
  amountTouched.value = true
}

watch(startsOn, () => { errors.value = { ...errors.value, starts_on: undefined } })
watch(amount, () => { errors.value = { ...errors.value, amount: undefined } })
watch(note, () => { errors.value = { ...errors.value, note: undefined } })

const amountHint = computed(() => {
  const found = selectedPackage.value
  if (!found) return 'Le montant réellement payé par le client, en F CFA.'
  return found.price
    ? `Prix du forfait : ${formatFcfa(found.price)}. Changez le montant si le client a payé autre chose.`
    : 'Ce forfait n’a pas de prix fixe : indiquez le montant payé. Mettez 0 s’il est offert.'
})

const validUntil = computed(() => {
  const found = selectedPackage.value
  return found && /^\d{4}-\d{2}-\d{2}$/.test(startsOn.value) && isValidIsoDate(startsOn.value) ? lastValidDay(startsOn.value, found.validity_days) : ''
})

/* ---------- Envoi ---------- */

const FOCUS_ORDER: { key: keyof SubscriptionFormErrors; id: string }[] = [
  { key: 'client', id: 'a-client-search' },
  { key: 'package_id', id: 'a-package' },
  { key: 'starts_on', id: 'a-start' },
  { key: 'amount', id: 'a-amount' },
  { key: 'note', id: 'a-note' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

const dirty = computed(() => !done.value && Boolean(packageId.value || amount.value.trim() || note.value.trim()))
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

async function submit() {
  if (saving.value) return
  formError.value = ''

  errors.value = validateSubscriptionForm(
    { client_id: selectedClient.value?.id ?? null, package_id: Number(packageId.value) || null, starts_on: startsOn.value, amount: amount.value },
    today
  )
  if (note.value.length > PACKAGE_LIMITS.note) errors.value = { ...errors.value, note: `La note est trop longue (${PACKAGE_LIMITS.note} caractères au maximum).` }

  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  const client = selectedClient.value as AdminClient

  saving.value = true
  try {
    const created = await subscriptions.create({
      client_id: client.id,
      package_id: Number(packageId.value),
      starts_on: startsOn.value,
      amount: cleanAmount(amount.value),
      note: note.value.trim()
    })

    done.value = true
    flash.value = `Abonnement vendu à ${client.name}.`
    allowLeave()
    await router.push(created ? adminPath(`/abonnements/${created.id}`) : adminPath('/abonnements'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapSubscriptionApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = errorText(error, 'L’abonnement n’a pas pu être enregistré.')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/abonnements')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les abonnements
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title">Vendre un <em>abonnement.</em></h1>
        <p class="ad-lead">Choisissez le client et le forfait, puis notez le montant payé.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut vendre un abonnement.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <template v-else>
      <p v-if="listsError" class="ad-alert ad-alert-error" role="alert">{{ listsError }}</p>

      <div v-if="!loadingLists && packageList.length === 0 && !listsError" class="ad-card ad-empty">
        <h2>Aucun forfait en vente.</h2>
        <p>Créez d’abord un forfait (soins, séances, durée), puis revenez ici pour le vendre à un client.</p>
        <NuxtLink :to="adminPath('/forfaits/nouveau')" class="ad-btn ad-btn-primary">
          <AdminIcon name="plus" :size="18" />
          Créer un forfait
        </NuxtLink>
      </div>

      <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
        <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

        <div class="ad-user-fields">
          <!-- Le client -->
          <fieldset class="ad-fieldset ad-pick">
            <legend class="ad-label">Client</legend>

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
                  id="a-client-search"
                  v-model="clientSearch"
                  type="search"
                  class="ad-input"
                  placeholder="Nom ou téléphone"
                  autocomplete="off"
                  aria-label="Chercher un client par nom ou téléphone"
                  :aria-invalid="Boolean(errors.client)"
                  :aria-describedby="errors.client ? 'a-client-error' : 'a-client-hint'"
                >
              </div>

              <p v-if="errors.client" id="a-client-error" class="ad-error" role="alert">{{ errors.client }}</p>
              <p v-else id="a-client-hint" class="ad-hint" role="status">
                <template v-if="searching">Recherche…</template>
                <template v-else-if="clientSearch.trim().length >= 2 && matches.length === 0">
                  Aucun client trouvé. <NuxtLink :to="adminPath('/clients/nouveau')">Créez sa fiche</NuxtLink>, puis revenez ici.
                </template>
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
          </fieldset>

          <!-- Le forfait -->
          <div class="ad-field" :class="{ 'has-error': errors.package_id }">
            <label class="ad-label" for="a-package">Forfait</label>
            <select
              id="a-package"
              v-model="packageId"
              class="ad-select ad-select-full"
              :disabled="loadingLists"
              :aria-invalid="Boolean(errors.package_id)"
              :aria-describedby="errors.package_id ? 'a-package-error' : undefined"
            >
              <option value="">{{ loadingLists ? 'Chargement…' : 'Choisir un forfait' }}</option>
              <option v-for="item in packageList" :key="item.id" :value="String(item.id)">
                {{ item.name }} · {{ sessionsCountLabel(item.sessions) }}
              </option>
            </select>
            <p v-if="errors.package_id" id="a-package-error" class="ad-error" role="alert">{{ errors.package_id }}</p>
            <p v-else-if="selectedPackage" class="ad-hint" role="status">
              {{ servicesLabel(selectedPackage.services) }} · {{ sessionsCountLabel(selectedPackage.sessions) }} sur {{ validityLabel(selectedPackage.validity_days) }}
            </p>
          </div>

          <!-- Le début -->
          <div class="ad-field" :class="{ 'has-error': errors.starts_on }">
            <label class="ad-label" for="a-start">Premier jour valable</label>
            <input
              id="a-start"
              v-model="startsOn"
              class="ad-input"
              type="date"
              :max="today"
              :aria-invalid="Boolean(errors.starts_on)"
              :aria-describedby="errors.starts_on ? 'a-start-error' : 'a-start-hint'"
            >
            <p v-if="errors.starts_on" id="a-start-error" class="ad-error" role="alert">{{ errors.starts_on }}</p>
            <p v-else id="a-start-hint" class="ad-hint" role="status">
              <template v-if="validUntil">Valable jusqu’au {{ formatLongDate(validUntil) }} (inclus).</template>
              <template v-else>Aujourd’hui par défaut. La durée dépend du forfait choisi.</template>
            </p>
          </div>

          <!-- Le montant -->
          <div class="ad-field" :class="{ 'has-error': errors.amount }">
            <label class="ad-label" for="a-amount">Montant payé <small>(en F CFA)</small></label>
            <input
              id="a-amount"
              v-model="amount"
              class="ad-input"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="Exemple : 45000"
              :aria-invalid="Boolean(errors.amount)"
              :aria-describedby="errors.amount ? 'a-amount-error' : 'a-amount-hint'"
              @input="onAmountInput"
            >
            <p v-if="errors.amount" id="a-amount-error" class="ad-error" role="alert">{{ errors.amount }}</p>
            <p v-else id="a-amount-hint" class="ad-hint">{{ amountHint }}</p>
          </div>

          <!-- La note -->
          <div class="ad-field" :class="{ 'has-error': errors.note }">
            <label class="ad-label" for="a-note">Note <small>(facultatif, réservée à l’équipe)</small></label>
            <textarea
              id="a-note"
              v-model="note"
              class="ad-textarea ad-textarea-short"
              :maxlength="PACKAGE_LIMITS.note + 20"
              :aria-invalid="Boolean(errors.note)"
              :aria-describedby="errors.note ? 'a-note-error' : undefined"
            />
            <p v-if="errors.note" id="a-note-error" class="ad-error" role="alert">{{ errors.note }}</p>
          </div>
        </div>

        <div class="ad-new-actions">
          <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || loadingLists">
            {{ saving ? 'Enregistrement…' : 'Enregistrer la vente' }}
          </button>
          <NuxtLink :to="adminPath('/abonnements')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
        </div>
      </form>
    </template>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Cette vente n’est pas encore enregistrée. Si vous quittez, ce que vous avez écrit sera perdu.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>
