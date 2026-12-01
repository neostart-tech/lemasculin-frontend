<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminService, AdminUser, ClosedDay, OpeningDay, ReservationStatus } from '~/types/admin'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Ajouter un rendez-vous' })

const { user } = useAuth()
const { reservations, services, availability, users } = useAdminApi()
const route = useRoute()

// L'équipe peut ajouter un rendez-vous pour un autre jour, mais ne voit ensuite que ceux d'aujourd'hui.
const isAdmin = computed(() => user.value?.role === 'admin')

// Message affiché sur la fiche du rendez-vous créé.
const flash = useState<string>('ad-flash', () => '')

// Le planning envoie ici la date, l'heure (et la colonne du coiffeur) de la case sur laquelle on a cliqué.
function queryText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}
const fromDate = queryText(route.query.date)
const fromTime = queryText(route.query.heure)

const form = reactive({
  service_id: '',
  date: isValidIsoDate(fromDate) ? fromDate : todayIso(),
  time: /^\d{2}:\d{2}$/.test(fromTime) ? fromTime : '',
  nom: '',
  tel: '',
  note: '',
  staff_id: /^\d+$/.test(queryText(route.query.staff)) ? queryText(route.query.staff) : '',
  status: 'confirmed' as ReservationStatus
})

// La liste de l'équipe est réservée au gérant : c'est elle qui affecte un rendez-vous à un coiffeur.
const staffList = ref<AdminUser[]>([])

const errors = reactive<Record<string, string[]>>({})
const formError = ref('')
const saving = ref(false)

const serviceList = ref<AdminService[]>([])
const loadingServices = ref(true)
const servicesError = ref('')
const week = ref<OpeningDay[]>([])
const closedDays = ref<ClosedDay[]>([])

function firstError(field: string): string {
  return errors[field]?.[0] ?? ''
}

// Dès qu'on corrige un champ, son message d'erreur disparaît.
for (const field of ['service_id', 'date', 'time', 'nom', 'tel', 'note'] as const) {
  watch(() => form[field], () => {
    delete errors[field]
    if (Object.keys(errors).length === 0) formError.value = ''
  })
}

onMounted(async () => {
  if (isAdmin.value) {
    try { staffList.value = sortUsers(await users.list()) } catch { staffList.value = [] }
  }

  try {
    serviceList.value = (await services.list({ per_page: 100 })).data.filter(service => service.is_active)
  } catch (error) {
    servicesError.value = errorText(error, 'La liste des soins ne peut pas être chargée pour le moment.')
  } finally {
    loadingServices.value = false
  }

  try {
    const [hours, closed] = await Promise.all([availability.getOpeningHours(), availability.listClosedDays()])
    week.value = hours
    closedDays.value = closed
  } catch {
    // Les avertissements d'horaires sont un confort : sans eux, le formulaire reste complet.
  }
})

const selectedService = computed(() => serviceList.value.find(service => String(service.id) === form.service_id) ?? null)

const durationHint = computed(() => {
  const service = selectedService.value
  if (!service) return ''
  const base = `Durée du soin : ${formatDuration(service.duration_minutes)}`
  return /^\d{2}:\d{2}$/.test(form.time) ? `${base}, fin prévue à ${addMinutes(form.time, service.duration_minutes)}.` : `${base}.`
})

const hint = computed(() => scheduleWarning(form.date, form.time, week.value, closedDays.value))
const hiddenForStaff = computed(() => !isAdmin.value && /^\d{4}-\d{2}-\d{2}$/.test(form.date) && form.date !== todayIso())

const API_FIELDS: Record<string, string> = { scheduled_at: 'date', name: 'nom', phone: 'tel' }

async function focusFirstInvalid() {
  await nextTick()
  document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
}

async function submit() {
  for (const key of Object.keys(errors)) delete errors[key]
  formError.value = ''

  const check = validateReservationForm({
    service_id: form.service_id ? Number(form.service_id) : null,
    date: form.date,
    time: form.time,
    nom: form.nom,
    tel: form.tel,
    note: form.note
  })

  if (Object.keys(check).length) {
    for (const [field, message] of Object.entries(check)) {
      if (message) errors[field] = [message]
    }
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstInvalid()
    return
  }

  saving.value = true

  try {
    const created = await reservations.create({
      service_id: Number(form.service_id),
      date: form.date,
      time: form.time,
      nom: form.nom,
      tel: form.tel,
      note: form.note,
      status: form.status,
      ...(form.staff_id ? { staff_id: Number(form.staff_id) } : {})
    })

    const added = `Rendez-vous ajouté pour ${form.nom.trim()}, le ${formatLongDate(form.date)} à ${form.time}.`

    if (hiddenForStaff.value) {
      // Équipe : un autre jour n'est pas visible pour elle, on revient à la liste du jour.
      flash.value = `${added} Vous ne le verrez pas dans votre liste : les autres jours sont réservés au gérant.`
      await navigateTo(adminPath('/rendez-vous'))
      return
    }

    flash.value = added
    await navigateTo(created ? adminPath(`/rendez-vous/${created.id}`) : adminPath('/rendez-vous'))
  } catch (error) {
    if (error instanceof AdminApiError && Object.keys(error.fieldErrors).length) {
      for (const [field, messages] of Object.entries(error.fieldErrors)) {
        errors[API_FIELDS[field] ?? field] = messages
      }
      formError.value = error.message
      await focusFirstInvalid()
    } else {
      formError.value = errorText(error)
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/rendez-vous/planning')" class="ad-back">
      <AdminIcon name="back" :size="16" />
      Retour au planning
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title">Ajouter un <em>rendez-vous.</em></h1>
        <p class="ad-lead">Pour un client qui appelle, écrit sur WhatsApp ou passe au salon. Les demandes faites sur le site arrivent seules.</p>
      </div>
    </header>

    <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>
    <p v-if="servicesError" class="ad-alert ad-alert-error" role="alert">{{ servicesError }}</p>

    <form class="ad-card ad-card-pad ad-new" novalidate @submit.prevent="submit">
      <div class="ad-field" :class="{ 'has-error': firstError('service_id') }">
        <label class="ad-label" for="n-service">Soin</label>
        <select
          id="n-service"
          v-model="form.service_id"
          class="ad-select ad-select-full"
          :disabled="loadingServices"
          :aria-invalid="Boolean(firstError('service_id'))"
          :aria-describedby="firstError('service_id') ? 'n-service-error' : 'n-service-hint'"
        >
          <option value="" disabled>{{ loadingServices ? 'Chargement des soins…' : 'Choisir un soin' }}</option>
          <option v-for="service in serviceList" :key="service.id" :value="String(service.id)">{{ service.name }}</option>
        </select>
        <p v-if="firstError('service_id')" id="n-service-error" class="ad-error">{{ firstError('service_id') }}</p>
        <p v-else id="n-service-hint" class="ad-hint">{{ durationHint || 'Seuls les soins affichés sur le site sont proposés.' }}</p>
      </div>

      <div class="ad-when-fields">
        <div class="ad-field" :class="{ 'has-error': firstError('date') }">
          <label class="ad-label" for="n-date">Date</label>
          <input
            id="n-date"
            v-model="form.date"
            class="ad-input"
            type="date"
            :aria-invalid="Boolean(firstError('date'))"
            :aria-describedby="firstError('date') ? 'n-date-error' : undefined"
          >
          <p v-if="firstError('date')" id="n-date-error" class="ad-error">{{ firstError('date') }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': firstError('time') }">
          <label class="ad-label" for="n-time">Heure</label>
          <input
            id="n-time"
            v-model="form.time"
            class="ad-input"
            type="time"
            step="300"
            :aria-invalid="Boolean(firstError('time'))"
            :aria-describedby="firstError('time') ? 'n-time-error' : undefined"
          >
          <p v-if="firstError('time')" id="n-time-error" class="ad-error">{{ firstError('time') }}</p>
        </div>
      </div>

      <p v-if="hint" class="ad-hint ad-hint-warn" role="status">{{ hint }}</p>
      <p v-if="hiddenForStaff" class="ad-hint" role="status">Vous ne verrez pas ce rendez-vous dans votre liste : les autres jours sont réservés au gérant.</p>

      <div class="ad-when-fields">
        <div class="ad-field" :class="{ 'has-error': firstError('nom') }">
          <label class="ad-label" for="n-nom">Nom du client</label>
          <input
            id="n-nom"
            v-model="form.nom"
            class="ad-input"
            type="text"
            autocomplete="off"
            :aria-invalid="Boolean(firstError('nom'))"
            :aria-describedby="firstError('nom') ? 'n-nom-error' : undefined"
          >
          <p v-if="firstError('nom')" id="n-nom-error" class="ad-error">{{ firstError('nom') }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': firstError('tel') }">
          <label class="ad-label" for="n-tel">Téléphone</label>
          <input
            id="n-tel"
            v-model="form.tel"
            class="ad-input"
            type="tel"
            inputmode="tel"
            autocomplete="off"
            :aria-invalid="Boolean(firstError('tel'))"
            :aria-describedby="firstError('tel') ? 'n-tel-error' : 'n-tel-hint'"
          >
          <p v-if="firstError('tel')" id="n-tel-error" class="ad-error">{{ firstError('tel') }}</p>
          <p v-else id="n-tel-hint" class="ad-hint">Avec l’indicatif de préférence : +228 90 00 00 00.</p>
        </div>
      </div>

      <div v-if="isAdmin && staffList.length" class="ad-field">
        <label class="ad-label" for="n-staff">Coiffeur <small>(facultatif)</small></label>
        <select id="n-staff" v-model="form.staff_id" class="ad-select ad-select-full">
          <option value="">Pas encore affecté</option>
          <option v-for="member in staffList" :key="member.id" :value="String(member.id)">{{ member.name }}</option>
        </select>
        <p class="ad-hint">Elle verra le rendez-vous dans son planning. Vous pourrez changer plus tard.</p>
      </div>

      <div class="ad-field">
        <label class="ad-label" for="n-status">Statut au départ</label>
        <select id="n-status" v-model="form.status" class="ad-select ad-select-full">
          <option value="confirmed">Confirmé</option>
          <option value="pending">En attente</option>
        </select>
      </div>

      <div class="ad-field" :class="{ 'has-error': firstError('note') }">
        <label class="ad-label" for="n-note">Note interne <small>(facultatif, réservée à l’équipe)</small></label>
        <textarea
          id="n-note"
          v-model="form.note"
          class="ad-textarea"
          :maxlength="MAX_NOTE_LENGTH"
          :aria-invalid="Boolean(firstError('note'))"
          :aria-describedby="firstError('note') ? 'n-note-error' : undefined"
        />
        <p v-if="firstError('note')" id="n-note-error" class="ad-error">{{ firstError('note') }}</p>
      </div>

      <div class="ad-form-actions ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Enregistrement…' : 'Ajouter le rendez-vous' }}
        </button>
        <NuxtLink :to="adminPath('/rendez-vous/planning')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>
  </div>
</template>
