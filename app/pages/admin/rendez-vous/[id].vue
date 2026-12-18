<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminReservation, AdminUser, ClosedDay, OpeningDay, ReservationStatus } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Rendez-vous' })

const route = useRoute()
const { user } = useAuth()
const { reservations, availability, users, isMock } = useAdminApi()

// L'équipe ne voit que les rendez-vous d'aujourd'hui. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

// Message laissé par la page « Nouveau rendez-vous », affiché une seule fois.
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const reservationId = Number(String(route.params.id))
const invalidId = !Number.isInteger(reservationId) || reservationId < 1

const item = ref<AdminReservation | null>(null)
const loading = ref(!invalidId)
const loadError = ref(invalidId ? 'Ce rendez-vous n’existe pas ou a été supprimé.' : '')
const restricted = ref(false)
const errorMessage = ref('')
const saving = ref<'status' | 'schedule' | 'note' | 'staff' | 'sms' | null>(null)

const form = reactive({ date: '', time: '', note: '' })
const errors = reactive<Record<string, string[]>>({})

function firstError(field: string): string {
  return errors[field]?.[0] ?? ''
}

function clearErrors() {
  for (const key of Object.keys(errors)) delete errors[key]
  errorMessage.value = ''
}

for (const field of ['date', 'time', 'note'] as const) {
  watch(() => form[field], () => {
    delete errors[field]
  })
}

function fillForm(value: AdminReservation) {
  const parts = splitScheduledAt(value.scheduled_at)
  form.date = parts?.date ?? ''
  form.time = parts?.time ?? ''
  form.note = value.note ?? ''
}

// Horaires et jours fermés, pour prévenir quand on déplace un rendez-vous hors des heures d'ouverture.
const week = ref<OpeningDay[]>([])
const closedDays = ref<ClosedDay[]>([])

onMounted(async () => {
  if (invalidId) return

  try {
    item.value = await reservations.get(reservationId)
    fillForm(item.value)
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 403 && !isAdmin.value) restricted.value = true
    else loadError.value = errorText(error, 'Ce rendez-vous ne peut pas être chargé pour le moment.')
  } finally {
    loading.value = false
  }

  if (restricted.value || loadError.value) return

  // Le gérant choisit le coiffeur dans la liste de l'équipe (liste réservée au gérant).
  if (isAdmin.value) {
    try { staffList.value = sortUsers(await users.list()) } catch { staffList.value = [] }
  }

  try {
    const [hours, closed] = await Promise.all([availability.getOpeningHours(), availability.listClosedDays()])
    week.value = hours
    closedDays.value = closed
  } catch {
    // Les avertissements d'horaires sont un confort : sans eux, la fiche reste complète.
  }
})

const parts = computed(() => (item.value ? splitScheduledAt(item.value.scheduled_at) : null))
const statusInfo = computed(() => reservationStatusInfo(item.value?.status ?? ''))
const statusHint = computed(() => RESERVATION_STATUSES.find(entry => entry.id === item.value?.status)?.hint ?? '')
const isActive = computed(() => ACTIVE_STATUSES.includes(item.value?.status ?? ''))
// Le client est venu : on peut noter le passage (soin, employé, montant) depuis le rendez-vous.
const canRecordVisit = computed(() => isActive.value || item.value?.status === 'completed')
const scheduleChanged = computed(() => form.date !== (parts.value?.date ?? '') || form.time !== (parts.value?.time ?? ''))
const noteChanged = computed(() => form.note.trim() !== (item.value?.note ?? ''))
const hint = computed(() => scheduleWarning(form.date, form.time, week.value, closedDays.value))
// Équipe : avant de déplacer vers un autre jour, on prévient que le rendez-vous quittera sa liste.
const leavesToday = computed(() => !isAdmin.value && scheduleChanged.value && /^\d{4}-\d{2}-\d{2}$/.test(form.date) && form.date !== todayIso())

function applyApiErrors(error: unknown) {
  if (error instanceof AdminApiError && Object.keys(error.fieldErrors).length) {
    Object.assign(errors, error.fieldErrors)
    errorMessage.value = error.message
  } else {
    errorMessage.value = errorText(error)
  }
}

async function save(kind: 'status' | 'schedule' | 'note' | 'staff', patch: Parameters<typeof reservations.update>[1], message: string) {
  saving.value = kind
  clearErrors()
  notice.value = ''

  try {
    item.value = await reservations.update(reservationId, patch)

    // Équipe : un rendez-vous déplacé vers un autre jour sort de sa liste, on la ramène à la liste du jour.
    if (!isAdmin.value && kind === 'schedule' && (splitScheduledAt(item.value.scheduled_at)?.date ?? '') !== todayIso()) {
      flash.value = `${message} Vous ne le verrez plus : les autres jours sont réservés au gérant.`
      await navigateTo(adminPath('/rendez-vous'))
      return
    }

    fillForm(item.value)
    notice.value = message
  } catch (error) {
    applyApiErrors(error)
    await nextTick()
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
  } finally {
    saving.value = null
  }
}

/* ---------- SMS de confirmation ---------- */

const SMS_LABELS: Record<string, string> = {
  sent: 'Envoyé',
  queued: 'En cours d’envoi',
  failed: 'Échec de l’envoi',
  skipped: 'Non envoyé'
}

const smsLabel = computed(() => {
  if (isMock) return 'Aucun SMS envoyé (démonstration)'
  const status = item.value?.sms_status
  return status ? SMS_LABELS[status] ?? status : 'Pas encore envoyé'
})

async function resendSms() {
  if (!item.value || saving.value) return

  saving.value = 'sms'
  clearErrors()
  notice.value = ''

  try {
    const updated = await reservations.notify(reservationId)
    item.value = updated

    if (isMock) notice.value = 'Démonstration : aucun SMS n’est réellement envoyé. Avec le serveur, le SMS partira au numéro du client.'
    else if (updated.sms_status === 'failed') errorMessage.value = 'Le SMS n’a pas pu être envoyé. Vérifiez le numéro, ou prévenez le client par téléphone ou WhatsApp.'
    else notice.value = 'Le SMS de confirmation est renvoyé au client.'
  } catch (error) {
    errorMessage.value = errorText(error, 'Le SMS n’a pas pu être renvoyé pour le moment.')
  } finally {
    saving.value = null
  }
}

/* ---------- Coiffeur ---------- */

const staffList = ref<AdminUser[]>([])
const myId = computed(() => (user.value && user.value.id > 0 ? user.value.id : null))
const assignedToMe = computed(() => myId.value !== null && item.value?.staff_id === myId.value)
const staffChoice = computed(() => (item.value?.staff_id ? String(item.value.staff_id) : ''))

async function assignStaff(staffId: number | null, name: string) {
  const message = staffId === null
    ? 'Le rendez-vous n’est plus affecté à personne.'
    : `Rendez-vous affecté à ${name}.`
  await save('staff', { staff_id: staffId }, message)
}

function onStaffChange(event: Event) {
  const value = (event.target as HTMLSelectElement).value
  const member = staffList.value.find(entry => String(entry.id) === value)
  void assignStaff(member ? member.id : null, member?.name ?? '')
}

/* ---------- Statut ---------- */

const confirmCancel = ref(false)
const keepButton = ref<HTMLButtonElement | null>(null)
let lastTrigger: HTMLElement | null = null

async function chooseStatus(next: ReservationStatus, event: Event) {
  if (!item.value || item.value.status === next || saving.value) return

  if (next === 'cancelled') {
    lastTrigger = event.currentTarget as HTMLElement
    confirmCancel.value = true
    await nextTick()
    keepButton.value?.focus()
    return
  }

  const label = reservationStatusInfo(next).label.toLowerCase()
  await save('status', { status: next }, `Le rendez-vous est maintenant « ${label} ».`)
}

function closeCancel() {
  confirmCancel.value = false
  lastTrigger?.focus()
}

async function doCancel() {
  confirmCancel.value = false
  await save('status', { status: 'cancelled' }, 'Le rendez-vous est annulé. Pensez à prévenir le client par téléphone ou WhatsApp.')
  lastTrigger?.focus()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && confirmCancel.value) closeCancel()
}

onMounted(() => window.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))

/* ---------- Date et heure, note ---------- */

async function reschedule() {
  const check = validateReservationForm({ service_id: item.value?.service_id ?? null, nom: '', tel: '', note: '', date: form.date, time: form.time }, { requireIdentity: false })
  clearErrors()

  if (check.date || check.time) {
    if (check.date) errors.date = [check.date]
    if (check.time) errors.time = [check.time]
    await nextTick()
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }

  await save('schedule', { date: form.date, time: form.time }, `Rendez-vous déplacé au ${formatLongDate(form.date)} à ${form.time}. Pensez à prévenir le client.`)
}

async function saveNote() {
  if (form.note.length > MAX_NOTE_LENGTH) {
    errors.note = [`La note est trop longue (${MAX_NOTE_LENGTH} caractères au maximum).`]
    return
  }

  await save('note', { note: form.note.trim() }, 'Note enregistrée.')
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/rendez-vous')" class="ad-back">
      <AdminIcon name="back" :size="16" />
      {{ isAdmin ? 'Tous les rendez-vous' : 'Les rendez-vous d’aujourd’hui' }}
    </NuxtLink>

    <p v-if="loading" class="ad-loading">Chargement du rendez-vous…</p>

    <div v-else-if="restricted" class="ad-empty">
      <h2>Ce rendez-vous n’est pas d’aujourd’hui.</h2>
      <p>{{ STAFF_TODAY_ONLY_MESSAGE }}</p>
      <NuxtLink :to="adminPath('/rendez-vous')" class="ad-btn ad-btn-primary">Voir les rendez-vous d’aujourd’hui</NuxtLink>
    </div>

    <div v-else-if="loadError || !item" class="ad-empty">
      <h2>Rendez-vous introuvable.</h2>
      <p>{{ loadError || 'Ce rendez-vous n’existe pas ou a été supprimé.' }}</p>
      <NuxtLink :to="adminPath('/rendez-vous')" class="ad-btn ad-btn-primary">Retour aux rendez-vous</NuxtLink>
    </div>

    <template v-else>
      <header class="ad-head">
        <div>
          <p class="ad-eyebrow">Rendez-vous</p>
          <h1 class="ad-title">Rendez-vous de <em>{{ item.nom }}.</em></h1>
          <p class="ad-lead ad-status-line">
            <span class="ad-badge" :class="`ad-badge-${statusInfo.badge}`">{{ statusInfo.label }}</span>
            <span>{{ parts ? formatLongDate(parts.date) : '' }} à {{ parts ? formatClock(parts.time) : '' }} · {{ item.service_name }}</span>
          </p>
        </div>

        <NuxtLink v-if="canRecordVisit" :to="adminPath(`/passages/nouveau?rendez_vous=${item.id}`)" class="ad-btn ad-btn-primary">
          <AdminIcon name="receipt" :size="18" />
          Enregistrer le passage
        </NuxtLink>
      </header>

      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

      <div class="ad-detail">
        <div class="ad-detail-main">
          <section class="ad-card ad-card-pad" aria-labelledby="ad-d-info">
            <h2 id="ad-d-info" class="ad-card-title">Le rendez-vous</h2>
            <dl class="ad-facts">
              <div>
                <dt>Soin</dt>
                <dd>{{ item.service_name }}</dd>
              </div>
              <div>
                <dt>Prix</dt>
                <dd>{{ formatReservationPrice(item.total_price) }}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{{ parts ? formatLongDate(parts.date) : '—' }}</dd>
              </div>
              <div>
                <dt>Heure</dt>
                <dd>{{ parts ? formatClock(parts.time) : '—' }}</dd>
              </div>
              <div v-if="splitScheduledAt(item.created_at ?? '')">
                <dt>Demandé le</dt>
                <dd>
                  {{ formatShortDate(splitScheduledAt(item.created_at ?? '')?.date ?? '') }}
                  à {{ splitScheduledAt(item.created_at ?? '')?.time }}
                </dd>
              </div>
              <div v-if="item.promo_code">
                <dt>Code promo</dt>
                <dd>{{ item.promo_code }}</dd>
              </div>
            </dl>
          </section>

          <form v-if="isActive" class="ad-card ad-card-pad" aria-labelledby="ad-d-when" novalidate @submit.prevent="reschedule">
            <h2 id="ad-d-when" class="ad-card-title">Déplacer le rendez-vous</h2>

            <div class="ad-when-fields">
              <div class="ad-field" :class="{ 'has-error': firstError('date') }">
                <label class="ad-label" for="d-date">Date</label>
                <input
                  id="d-date"
                  v-model="form.date"
                  class="ad-input"
                  type="date"
                  :aria-invalid="Boolean(firstError('date'))"
                  :aria-describedby="firstError('date') ? 'd-date-error' : undefined"
                >
                <p v-if="firstError('date')" id="d-date-error" class="ad-error">{{ firstError('date') }}</p>
              </div>

              <div class="ad-field" :class="{ 'has-error': firstError('time') }">
                <label class="ad-label" for="d-time">Heure</label>
                <input
                  id="d-time"
                  v-model="form.time"
                  class="ad-input"
                  type="time"
                  step="300"
                  :aria-invalid="Boolean(firstError('time'))"
                  :aria-describedby="firstError('time') ? 'd-time-error' : undefined"
                >
                <p v-if="firstError('time')" id="d-time-error" class="ad-error">{{ firstError('time') }}</p>
              </div>
            </div>

            <p v-if="hint && scheduleChanged" class="ad-hint ad-hint-warn" role="status">{{ hint }}</p>
            <p v-if="leavesToday" class="ad-hint" role="status">Après le déplacement, vous ne verrez plus ce rendez-vous : les autres jours sont réservés au gérant.</p>

            <div>
              <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving !== null || !scheduleChanged">
                {{ saving === 'schedule' ? 'Enregistrement…' : 'Déplacer le rendez-vous' }}
              </button>
            </div>
          </form>

          <form class="ad-card ad-card-pad" aria-labelledby="ad-d-note" novalidate @submit.prevent="saveNote">
            <h2 id="ad-d-note" class="ad-card-title">Note interne</h2>

            <div class="ad-field" :class="{ 'has-error': firstError('note') }">
              <label class="ad-label" for="d-note">Note <small>(réservée à l’équipe)</small></label>
              <textarea
                id="d-note"
                v-model="form.note"
                class="ad-textarea"
                :maxlength="MAX_NOTE_LENGTH"
                :aria-invalid="Boolean(firstError('note'))"
                :aria-describedby="firstError('note') ? 'd-note-error' : 'd-note-hint'"
              />
              <p v-if="firstError('note')" id="d-note-error" class="ad-error">{{ firstError('note') }}</p>
              <p v-else id="d-note-hint" class="ad-hint">Par exemple : allergie signalée, préférence, rappel à faire.</p>
            </div>

            <div>
              <button type="submit" class="ad-btn ad-btn-secondary" :disabled="saving !== null || !noteChanged">
                {{ saving === 'note' ? 'Enregistrement…' : 'Enregistrer la note' }}
              </button>
            </div>
          </form>
        </div>

        <div class="ad-detail-side">
          <section class="ad-card ad-card-pad" aria-labelledby="ad-d-status">
            <h2 id="ad-d-status" class="ad-card-title">Statut</h2>

            <div class="ad-chips ad-status-chips" role="group" aria-labelledby="ad-d-status">
              <button
                v-for="entry in RESERVATION_STATUSES"
                :key="entry.id"
                type="button"
                class="ad-chip"
                :class="{ 'is-active': item.status === entry.id }"
                :aria-pressed="item.status === entry.id"
                :disabled="saving !== null"
                @click="chooseStatus(entry.id, $event)"
              >
                {{ entry.label }}
              </button>
            </div>

            <p v-if="statusHint" class="ad-hint">{{ statusHint }}</p>
            <p v-else class="ad-hint">Statut reçu du serveur : « {{ item.status }} ».</p>
          </section>

          <section class="ad-card ad-card-pad" aria-labelledby="ad-d-staff">
            <h2 id="ad-d-staff" class="ad-card-title">Coiffeur</h2>

            <template v-if="isAdmin && staffList.length">
              <label class="ad-label" for="ad-d-staff-select">Qui s’occupe de ce rendez-vous ?</label>
              <select
                id="ad-d-staff-select"
                class="ad-select ad-select-full"
                :value="staffChoice"
                :disabled="saving !== null"
                @change="onStaffChange"
              >
                <option value="">Pas encore affecté</option>
                <option v-for="member in staffList" :key="member.id" :value="String(member.id)">{{ member.name }}</option>
              </select>
              <p class="ad-hint">Le rendez-vous apparaît dans sa colonne du planning.</p>
            </template>

            <template v-else>
              <p class="ad-staff-now">{{ item.staff_name || 'Pas encore affecté' }}</p>
              <button
                v-if="myId !== null && !assignedToMe"
                type="button"
                class="ad-btn ad-btn-secondary"
                :disabled="saving !== null"
                @click="assignStaff(myId, user?.name ?? '')"
              >
                Me l’attribuer
              </button>
              <button
                v-else-if="assignedToMe"
                type="button"
                class="ad-btn ad-btn-secondary"
                :disabled="saving !== null"
                @click="assignStaff(null, '')"
              >
                Ne plus m’en occuper
              </button>
            </template>
          </section>

          <section class="ad-card ad-card-pad" aria-labelledby="ad-d-client">
            <h2 id="ad-d-client" class="ad-card-title">Le client</h2>

            <dl class="ad-facts">
              <div class="ad-wide">
                <dt>Nom</dt>
                <dd>{{ item.nom }}</dd>
              </div>
              <div class="ad-wide">
                <dt>Téléphone</dt>
                <dd>{{ item.tel || '—' }}</dd>
              </div>
              <div class="ad-wide">
                <dt>SMS de confirmation</dt>
                <dd data-testid="sms-status">
                  {{ smsLabel }}
                  <template v-if="!isMock && item.sms_sent_at && splitScheduledAt(item.sms_sent_at)">
                    · {{ formatShortDate(splitScheduledAt(item.sms_sent_at)?.date ?? '') }} à {{ splitScheduledAt(item.sms_sent_at)?.time }}
                  </template>
                </dd>
              </div>
            </dl>
            <div v-if="item.tel && isActive">
              <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="saving !== null" @click="resendSms">
                {{ saving === 'sms' ? 'Envoi…' : 'Renvoyer le SMS' }}
              </button>
            </div>

            <div class="ad-contact">
              <a v-if="callLink(item.tel)" :href="callLink(item.tel)" class="ad-btn ad-btn-secondary ad-btn-sm">
                <AdminIcon name="phone" :size="16" />
                Appeler
              </a>
              <a
                v-if="whatsappLink(item.tel)"
                :href="whatsappLink(item.tel)"
                class="ad-btn ad-btn-secondary ad-btn-sm"
                target="_blank"
                rel="noopener noreferrer"
              >
                <AdminIcon name="chat" :size="16" />
                WhatsApp
              </a>
            </div>
          </section>
        </div>
      </div>
    </template>

    <div v-if="confirmCancel && item" class="ad-modal-back" @click.self="closeCancel">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-cancel-title">
        <h2 id="ad-cancel-title">Annuler ce rendez-vous ?</h2>
        <p>
          Le rendez-vous de {{ item.nom }} ({{ parts ? formatLongDate(parts.date) : '' }} à {{ parts ? formatClock(parts.time) : '' }})
          sera marqué « Annulé ». Pensez à prévenir le client par téléphone ou WhatsApp.
        </p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeCancel">Garder le rendez-vous</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doCancel">Annuler le rendez-vous</button>
        </div>
      </div>
    </div>
  </div>
</template>
