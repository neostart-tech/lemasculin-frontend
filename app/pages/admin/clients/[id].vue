<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminClient, AdminClientInput, AdminReservation, AdminSubscription, AdminUser, AdminVisit, ClientFormErrors, ClientReferral, ClientReferrer } from '~/types/admin'
import { clientBadge, mapClientApiErrors, validateClientForm, visitsLabel } from '~/utils/clients'
import { reservationStatusInfo } from '~/utils/reservations'
import { discountLabel, rewardStatusText, tierThreshold } from '~/utils/referral'
import { sessionsLeft, sessionsLeftLabel, subscriptionState, SUBSCRIPTION_STATES } from '~/utils/subscriptions'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Fiche client' })

const route = useRoute()
const { user } = useAuth()
const { clients, visits, subscriptions, referral, reservations, users } = useAdminApi()
const { badges } = useClientBadges()
const today = todayIso()

// Seul le gérant voit l'historique et les montants ; l'équipe voit les passages du jour. La vraie protection reste côté API.
const isAdmin = computed(() => user.value?.role === 'admin')

const clientId = Number(String(route.params.id))
const invalidId = !Number.isInteger(clientId) || clientId < 1

const item = ref<AdminClient | null>(null)
const recent = ref<AdminVisit[]>([])
const clientSubs = ref<AdminSubscription[]>([])
const loading = ref(!invalidId)
const loadError = ref(invalidId ? 'Ce client n’existe pas ou a été supprimée.' : '')
const notice = ref('')
const formError = ref('')
const errors = ref<ClientFormErrors>({})
const saving = ref(false)

const form = ref<AdminClientInput>({ name: '', phone: '', note: '' })

function fillForm(value: AdminClient) {
  form.value = { name: value.name, phone: value.phone, note: value.note ?? '' }
}

async function loadVisits() {
  try {
    recent.value = (await visits.list({ client_id: clientId, order: 'desc', per_page: 10 })).data
  } catch {
    // L'historique est un confort : sans lui, la fiche reste utilisable.
    recent.value = []
  }
}

async function loadSubscriptions() {
  try {
    // Le gérant voit tous les abonnements du client ; l'équipe seulement ceux qui sont en cours (sans montant).
    clientSubs.value = (await subscriptions.list({ client_id: clientId, status: isAdmin.value ? undefined : 'active', per_page: 20 })).data
  } catch {
    // Les abonnements sont un confort : sans eux, la fiche reste utilisable.
    clientSubs.value = []
  }
}

/* ---------- Historique des rendez-vous (gérant) ---------- */

const bookings = ref<AdminReservation[]>([])
const bookingsLoaded = ref(false)

async function loadBookings(phone: string) {
  // Réservé au gérant : l'équipe ne voit que les rendez-vous du jour. On retrouve ceux du client par son numéro.
  const digits = phone.replace(/\D/g, '').slice(-8)
  if (!isAdmin.value || digits.length < 6) {
    bookingsLoaded.value = true
    return
  }
  try {
    bookings.value = (await reservations.list({ search: digits, order: 'desc', per_page: 50 })).data
  } catch {
    // L'historique est un confort : sans lui, la fiche reste utilisable.
    bookings.value = []
  } finally {
    bookingsLoaded.value = true
  }
}

const upcomingBookings = computed(() => bookings.value
  .filter(entry => (splitScheduledAt(entry.scheduled_at)?.date ?? '') >= today && ACTIVE_STATUSES.includes(entry.status))
  .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)))
const pastBookings = computed(() => bookings.value.filter(entry => !upcomingBookings.value.includes(entry)))

/* ---------- Coiffeur référent ---------- */

const staffList = ref<AdminUser[]>([])
const staffDraft = ref('')
const staffSaving = ref(false)
const staffError = ref('')
const staffNotice = ref('')
const staffChanged = computed(() => staffDraft.value !== (item.value?.staff_id ? String(item.value.staff_id) : ''))

async function loadStaff() {
  if (!isAdmin.value) return
  try { staffList.value = sortUsers(await users.list()) } catch { staffList.value = [] }
}

async function saveStaff() {
  if (staffSaving.value || !item.value || !staffChanged.value) return
  staffSaving.value = true
  staffError.value = ''
  staffNotice.value = ''

  try {
    item.value = await clients.update(clientId, { staff_id: staffDraft.value ? Number(staffDraft.value) : null })
    staffDraft.value = item.value.staff_id ? String(item.value.staff_id) : ''
    staffNotice.value = item.value.staff_name ? `${item.value.staff_name} suit maintenant ce client.` : 'Aucun coiffeur ne suit plus ce client.'
  } catch (error) {
    staffError.value = error instanceof AdminApiError && error.fieldErrors.staff_id?.[0]
      ? error.fieldErrors.staff_id[0]
      : errorText(error, 'Le changement n’a pas pu être enregistré.')
  } finally {
    staffSaving.value = false
  }
}

watch(staffDraft, () => {
  staffError.value = ''
  staffNotice.value = ''
})

/* ---------- Parrainage ---------- */

const info = ref<ClientReferral | null>(null)
const infoFailed = ref(false)
const refDraft = ref<ClientReferrer | null>(null)
const refSaving = ref(false)
const refError = ref('')
const refNotice = ref('')

const refChanged = computed(() => (refDraft.value?.id ?? null) !== (info.value?.referrer?.id ?? null))

async function loadReferral() {
  infoFailed.value = false
  try {
    info.value = await referral.forClient(clientId)
    refDraft.value = info.value.referrer
  } catch {
    // Le parrainage est un confort : sans lui, la fiche reste utilisable.
    infoFailed.value = true
  }
}

watch(refDraft, () => {
  refError.value = ''
  refNotice.value = ''
})

async function saveReferrer() {
  if (refSaving.value || !item.value || !refChanged.value) return
  refSaving.value = true
  refError.value = ''
  refNotice.value = ''

  try {
    await clients.update(clientId, { referrer_id: refDraft.value?.id ?? null })
    await loadReferral()
    refNotice.value = refDraft.value ? `${refDraft.value.name} est notée comme celle qui l’a parrainé.` : 'Le parrain est retirée.'
  } catch (error) {
    refError.value = error instanceof AdminApiError && error.status === 422 && error.fieldErrors.referrer_id?.[0]
      ? error.fieldErrors.referrer_id[0]
      : errorText(error, 'Le changement n’a pas pu être enregistré.')
  } finally {
    refSaving.value = false
  }
}

onMounted(async () => {
  if (invalidId) return

  try {
    item.value = await clients.get(clientId)
    fillForm(item.value)
  } catch (error) {
    loadError.value = errorText(error, 'Cette fiche ne peut pas être chargée pour le moment.')
  } finally {
    loading.value = false
  }

  if (item.value) {
    staffDraft.value = item.value.staff_id ? String(item.value.staff_id) : ''
    await Promise.all([loadVisits(), loadSubscriptions(), loadReferral(), loadBookings(item.value.phone), loadStaff()])
  }
})

const changed = computed(() => {
  if (!item.value) return false
  return form.value.name.trim() !== item.value.name || form.value.phone.trim() !== item.value.phone || form.value.note.trim() !== (item.value.note ?? '')
})
const { leaveOpen, stayButton, stay, leaveAnyway } = useLeaveGuard(changed)

for (const key of ['name', 'phone', 'note'] as const) {
  watch(() => form.value[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}

const FOCUS_ORDER: { key: keyof ClientFormErrors; id: string }[] = [
  { key: 'name', id: 'c-name' },
  { key: 'phone', id: 'c-phone' },
  { key: 'note', id: 'c-note' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

async function submit() {
  if (saving.value || !item.value) return
  formError.value = ''
  notice.value = ''

  errors.value = validateClientForm(form.value)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  saving.value = true
  try {
    item.value = await clients.update(clientId, form.value)
    fillForm(item.value)
    notice.value = 'La fiche est enregistrée.'
    await loadVisits()
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapClientApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = errorText(error, 'La fiche n’a pas pu être enregistrée.')
    }
  } finally {
    saving.value = false
  }
}

/** « Encore 2 passages pour devenir Fidèle. » Rien si le client a déjà le plus haut badge. */
const nextBadgeText = computed(() => {
  if (!item.value) return ''
  const next = [...badges.value].sort((a, b) => a.minVisits - b.minVisits).find(badge => badge.minVisits > (item.value as AdminClient).visits_count)
  if (!next) return ''

  const missing = next.minVisits - item.value.visits_count
  return `Encore ${missing} passage${missing > 1 ? 's' : ''} pour devenir ${next.label}.`
})
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/clients')" class="ad-back">
      <AdminIcon name="back" :size="16" />
      Tous les clients
    </NuxtLink>

    <p v-if="loading" class="ad-loading">Chargement de la fiche…</p>

    <div v-else-if="loadError || !item" class="ad-empty">
      <h2>Client introuvable.</h2>
      <p>{{ loadError || 'Ce client n’existe pas ou a été supprimée.' }}</p>
      <NuxtLink :to="adminPath('/clients')" class="ad-btn ad-btn-primary">Retour aux clients</NuxtLink>
    </div>

    <template v-else>
      <header class="ad-head">
        <div>
          <p class="ad-eyebrow">Fiche client</p>
          <h1 class="ad-title">{{ item.name }}</h1>
          <p class="ad-lead ad-status-line">
            <AdminClientBadge :visits="item.visits_count" />
            <span v-if="isAdmin">{{ visitsLabel(item.visits_count) }}</span>
          </p>
        </div>

        <div class="ad-head-actions">
          <NuxtLink v-if="isAdmin" :to="adminPath(`/factures/nouvelle?client=${item.id}`)" class="ad-btn ad-btn-secondary">
            Faire une facture
          </NuxtLink>
          <NuxtLink :to="adminPath(`/passages/nouveau?client=${item.id}`)" class="ad-btn ad-btn-primary">
            <AdminIcon name="plus" :size="18" />
            Enregistrer un passage
          </NuxtLink>
        </div>
      </header>

      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>

      <div class="ad-detail">
        <div class="ad-detail-main">
          <form class="ad-card ad-card-pad" aria-labelledby="ad-c-info" novalidate :aria-busy="saving" @submit.prevent="submit">
            <h2 id="ad-c-info" class="ad-card-title">Coordonnées et note</h2>

            <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

            <AdminClientForm v-model="form" :errors="errors" />

            <div>
              <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || !changed">
                {{ saving ? 'Enregistrement…' : 'Enregistrer la fiche' }}
              </button>
            </div>
          </form>

          <section class="ad-card ad-card-pad" aria-labelledby="ad-c-visits">
            <h2 id="ad-c-visits" class="ad-card-title">{{ isAdmin ? 'Derniers passages' : 'Passages d’aujourd’hui' }}</h2>

            <p v-if="recent.length === 0" class="ad-hint">
              {{ isAdmin ? 'Aucun passage enregistré pour ce client.' : 'Aucun passage aujourd’hui.' }}
            </p>

            <div v-else class="ad-table-wrap">
              <table class="ad-table">
                <thead>
                  <tr>
                    <th scope="col">Date</th>
                    <th scope="col">Soin</th>
                    <th scope="col">Employé</th>
                    <th scope="col" class="ad-money">Montant</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="visit in recent" :key="visit.id">
                    <td data-label="Date" class="ad-nowrap">{{ formatShortDate(visit.visited_on) }}</td>
                    <td data-label="Soin">
                      {{ visit.service_name }}
                      <span v-if="visit.discount_amount" class="ad-tag ad-tag-inline">Parrainage −{{ formatFcfa(visit.discount_amount) }}</span>
                    </td>
                    <td data-label="Employé">{{ visit.staff_name }}</td>
                    <td data-label="Montant" class="ad-money">{{ formatFcfa(visit.amount) }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div v-if="isAdmin && recent.length > 0">
              <NuxtLink :to="adminPath(`/passages?client=${item.id}&periode=all`)" class="ad-btn ad-btn-secondary ad-btn-sm">
                Voir tous ses passages
              </NuxtLink>
            </div>
          </section>

          <section v-if="isAdmin" class="ad-card ad-card-pad" aria-labelledby="ad-c-bookings">
            <h2 id="ad-c-bookings" class="ad-card-title">Rendez-vous</h2>

            <p v-if="!bookingsLoaded" class="ad-loading">Chargement…</p>
            <p v-else-if="bookings.length === 0" class="ad-hint">Aucun rendez-vous trouvé pour ce numéro.</p>

            <template v-else>
              <h3 v-if="upcomingBookings.length" class="ad-ref-title">À venir</h3>
              <ul v-if="upcomingBookings.length" class="ad-sessions">
                <li v-for="entry in upcomingBookings" :key="entry.id">
                  <span>
                    <NuxtLink :to="adminPath(`/rendez-vous/${entry.id}`)"><strong>{{ entry.service_name }}</strong></NuxtLink>
                    <small class="ad-block">
                      {{ formatShortDate(splitScheduledAt(entry.scheduled_at)?.date ?? '') }} à {{ splitScheduledAt(entry.scheduled_at)?.time }}<template v-if="entry.staff_name"> · {{ entry.staff_name }}</template>
                    </small>
                  </span>
                  <span class="ad-badge" :class="`ad-badge-${reservationStatusInfo(entry.status).badge}`">{{ reservationStatusInfo(entry.status).label }}</span>
                </li>
              </ul>

              <h3 v-if="pastBookings.length" class="ad-ref-title">Passés</h3>
              <ul v-if="pastBookings.length" class="ad-sessions">
                <li v-for="entry in pastBookings.slice(0, 8)" :key="entry.id">
                  <span>
                    <NuxtLink :to="adminPath(`/rendez-vous/${entry.id}`)"><strong>{{ entry.service_name }}</strong></NuxtLink>
                    <small class="ad-block">
                      {{ formatShortDate(splitScheduledAt(entry.scheduled_at)?.date ?? '') }}<template v-if="entry.staff_name"> · {{ entry.staff_name }}</template>
                    </small>
                  </span>
                  <span class="ad-badge" :class="`ad-badge-${reservationStatusInfo(entry.status).badge}`">{{ reservationStatusInfo(entry.status).label }}</span>
                </li>
              </ul>
              <p v-if="pastBookings.length > 8" class="ad-hint">Les {{ pastBookings.length - 8 }} plus anciens ne sont pas affichés ici.</p>
            </template>
          </section>
        </div>

        <div class="ad-detail-side">
          <section class="ad-card ad-card-pad" aria-labelledby="ad-c-staff">
            <h2 id="ad-c-staff" class="ad-card-title">Coiffeur référent</h2>

            <p v-if="staffNotice" class="ad-alert ad-alert-ok" role="status">{{ staffNotice }}</p>

            <form v-if="isAdmin && staffList.length" class="ad-ref-form" novalidate :aria-busy="staffSaving" @submit.prevent="saveStaff">
              <label class="ad-label" for="c-staff">Celle qui la suit d’habitude</label>
              <select id="c-staff" v-model="staffDraft" class="ad-select ad-select-full" :aria-invalid="Boolean(staffError)">
                <option value="">Personne en particulier</option>
                <option v-for="member in staffList" :key="member.id" :value="String(member.id)">{{ member.name }}</option>
              </select>
              <p v-if="staffError" class="ad-error" role="alert">{{ staffError }}</p>
              <div v-if="staffChanged">
                <button type="submit" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="staffSaving">
                  {{ staffSaving ? 'Enregistrement…' : 'Enregistrer' }}
                </button>
              </div>
            </form>

            <template v-else>
              <p class="ad-staff-now">{{ item.staff_name || 'Personne en particulier' }}</p>
              <p class="ad-hint">Seul le gérant peut changer cela.</p>
            </template>
          </section>

          <section v-if="isAdmin || clientSubs.length > 0" class="ad-card ad-card-pad" aria-labelledby="ad-c-subs">
            <h2 id="ad-c-subs" class="ad-card-title">{{ isAdmin ? 'Abonnements' : 'Abonnement en cours' }}</h2>

            <p v-if="clientSubs.length === 0" class="ad-hint">Aucun abonnement pour ce client.</p>

            <ul v-else class="ad-sessions">
              <li v-for="sub in clientSubs" :key="sub.id">
                <span>
                  <strong>{{ sub.package_name }}</strong>
                  <small class="ad-block">
                    {{ subscriptionState(sub, today) === 'active' ? `${sessionsLeftLabel(sessionsLeft(sub))} · jusqu’au ${formatShortDate(sub.ends_on)}` : SUBSCRIPTION_STATES[subscriptionState(sub, today)].label }}
                  </small>
                </span>
                <NuxtLink v-if="isAdmin" :to="adminPath(`/abonnements/${sub.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Ouvrir l’abonnement ${sub.package_name}`">
                  Ouvrir
                </NuxtLink>
              </li>
            </ul>

            <div v-if="isAdmin">
              <NuxtLink :to="adminPath(`/abonnements/nouveau?client=${item.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm">
                <AdminIcon name="plus" :size="16" />
                Vendre un abonnement
              </NuxtLink>
            </div>
          </section>

          <section class="ad-card ad-card-pad" aria-labelledby="ad-c-badge">
            <h2 id="ad-c-badge" class="ad-card-title">Badge</h2>

            <div>
              <AdminClientBadge :visits="item.visits_count" />
              <p v-if="!clientBadge(item.visits_count, badges)" class="ad-hint">Pas encore de badge.</p>
            </div>

            <template v-if="isAdmin">
              <dl class="ad-facts">
                <div>
                  <dt>Passages</dt>
                  <dd>{{ item.visits_count }}</dd>
                </div>
                <div>
                  <dt>Montant total</dt>
                  <dd>{{ item.total_spent !== null ? formatFcfa(item.total_spent) : '—' }}</dd>
                </div>
                <div class="ad-wide">
                  <dt>Dernier passage</dt>
                  <dd>{{ item.last_visit_on ? formatLongDate(item.last_visit_on) : '—' }}</dd>
                </div>
              </dl>

              <p v-if="nextBadgeText" class="ad-hint">{{ nextBadgeText }}</p>
            </template>
          </section>

          <section class="ad-card ad-card-pad ad-referral" aria-labelledby="ad-c-ref">
            <h2 id="ad-c-ref" class="ad-card-title">Parrainage</h2>

            <p v-if="infoFailed" class="ad-hint ad-hint-warn" role="alert">
              Le parrainage de ce client n’a pas pu être chargé.
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="loadReferral">Réessayer</button>
            </p>

            <template v-else-if="info">
              <p v-if="refNotice" class="ad-alert ad-alert-ok" role="status">{{ refNotice }}</p>

              <form v-if="info.can_change_referrer" class="ad-ref-form" novalidate :aria-busy="refSaving" @submit.prevent="saveReferrer">
                <AdminReferrerPicker v-model="refDraft" input-id="f-referrer" :exclude-id="item.id" :error="refError" />
                <div v-if="refChanged">
                  <button type="submit" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="refSaving">
                    {{ refSaving ? 'Enregistrement…' : 'Enregistrer' }}
                  </button>
                </div>
              </form>

              <div v-else class="ad-ref-readonly">
                <p class="ad-label">Parrainé par</p>
                <p v-if="info.referrer"><NuxtLink :to="adminPath(`/clients/${info.referrer.id}`)">{{ info.referrer.name }}</NuxtLink></p>
                <p v-else class="ad-hint">Personne.</p>
                <p class="ad-hint">Seul le gérant peut changer cela, car le client est déjà venu.</p>
              </div>

              <div class="ad-ref-block">
                <h3 class="ad-ref-title">Clients qu’elle a parrainés</h3>
                <p v-if="info.referees.length === 0" class="ad-hint">Aucune pour le moment.</p>
                <template v-else>
                  <p class="ad-hint">Comptent pour les paliers : {{ info.counted }} sur {{ info.referees.length }} (celles qui sont déjà venues).</p>
                  <ul class="ad-sessions">
                    <li v-for="referee in info.referees" :key="referee.id">
                      <span>
                        <NuxtLink :to="adminPath(`/clients/${referee.id}`)"><strong>{{ referee.name }}</strong></NuxtLink>
                        <small class="ad-block">{{ referee.visits_count > 0 ? visitsLabel(referee.visits_count) : 'Pas encore venue' }}</small>
                      </span>
                    </li>
                  </ul>
                </template>
              </div>

              <div v-if="info.rewards.length > 0" class="ad-ref-block">
                <h3 class="ad-ref-title">Réductions de parrainage</h3>
                <ul class="ad-sessions">
                  <li v-for="reward in info.rewards" :key="reward.tier_id">
                    <span>
                      <strong>{{ discountLabel(reward) }} de réduction</strong>
                      <small class="ad-block">{{ tierThreshold(reward) }}</small>
                      <small class="ad-block">{{ rewardStatusText(reward, info.counted) }}</small>
                    </span>
                    <span class="ad-badge" :class="reward.status === 'available' ? 'ad-badge-ok' : reward.status === 'used' ? 'ad-badge-off' : 'ad-badge-warn'">
                      {{ reward.status === 'available' ? 'Disponible' : reward.status === 'used' ? 'Utilisée' : 'Pas encore' }}
                    </span>
                  </li>
                </ul>
                <p v-if="info.rewards.some(reward => reward.status === 'available')" class="ad-hint">La réduction se choisit quand vous enregistrez son prochain passage.</p>
              </div>
              <p v-else-if="isAdmin" class="ad-hint">
                Aucun palier de parrainage n’est défini.
                <NuxtLink :to="adminPath('/parrainage')">Régler le parrainage</NuxtLink>
              </p>
            </template>

            <p v-else class="ad-loading">Chargement…</p>
          </section>

          <AdminClientAccount v-if="isAdmin" :client-id="item.id" />

          <section class="ad-card ad-card-pad" aria-labelledby="ad-c-contact">
            <h2 id="ad-c-contact" class="ad-card-title">Contacter</h2>

            <div class="ad-contact-line">
              <a v-if="callLink(item.phone)" :href="callLink(item.phone)" class="ad-btn ad-btn-secondary ad-btn-sm">
                <AdminIcon name="phone" :size="16" />
                Appeler
              </a>
              <a
                v-if="whatsappLink(item.phone)"
                :href="whatsappLink(item.phone)"
                class="ad-btn ad-btn-secondary ad-btn-sm"
                target="_blank"
                rel="noopener noreferrer"
              >
                <AdminIcon name="chat" :size="16" />
                WhatsApp
              </a>
              <p v-if="!callLink(item.phone)" class="ad-hint">Pas de numéro exploitable.</p>
            </div>
          </section>
        </div>
      </div>
    </template>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Les changements de cette fiche ne sont pas enregistrés. Si vous quittez, ils seront perdus.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>
