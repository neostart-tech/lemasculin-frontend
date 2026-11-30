<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { ClosedDay, OpeningDay, TimeRange } from '~/types/admin'
import type { ClosedDayErrors } from '~/utils/openingHours'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Disponibilités' })

type Message = { kind: 'ok' | 'error'; text: string }

const { user } = useAuth()
const { availability } = useAdminApi()

// Gérant : tout. Équipe : lecture seule (voir le contrat d'API, tableau des rôles).
const canEdit = computed(() => user.value?.role === 'admin')

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

const today = ref(todayIso())
const loading = ref(true)
const loadError = ref('')

/* ---------- Horaires de la semaine ---------- */

const savedWeek = ref<OpeningDay[]>([])
const hours = ref<OpeningDay[]>([])
const hoursErrors = ref<Record<number, string>>({})
const hoursMessage = ref<Message | null>(null)
const savingHours = ref(false)

// On compare sous la forme envoyée : un jour fermé puis rouvert à l'identique n'est pas une modification.
const dirty = computed(() => JSON.stringify(prepareOpeningHours(hours.value)) !== JSON.stringify(prepareOpeningHours(savedWeek.value)))

function suggestedRanges(): TimeRange[] {
  const model = hours.value.find(day => day.is_open && day.ranges.length > 0)
  return model ? clone(model.ranges) : [{ start: '09:00', end: '19:00' }]
}

function setOpen(day: OpeningDay, open: boolean) {
  day.is_open = open

  if (open && day.ranges.length === 0) {
    day.ranges = suggestedRanges()
  }
}

async function addRange(day: OpeningDay) {
  if (day.ranges.length >= MAX_RANGES_PER_DAY) return

  // Plage vide : une heure préremplie pourrait être enregistrée sans que le gérant l'ait choisie.
  day.ranges.push({ start: '', end: '' })

  await nextTick()
  document.querySelector<HTMLInputElement>(`[data-range="${day.day_of_week}-${day.ranges.length - 1}-start"]`)?.focus()
}

async function removeRange(day: OpeningDay, index: number) {
  day.ranges.splice(index, 1)

  await nextTick()
  document.querySelector<HTMLButtonElement>(`[data-add="${day.day_of_week}"]`)?.focus()
}

// Après une première erreur, les messages suivent la saisie et disparaissent quand tout est corrigé.
watch(hours, () => {
  if (!Object.keys(hoursErrors.value).length) return

  hoursErrors.value = validateOpeningHours(hours.value)

  if (!Object.keys(hoursErrors.value).length) {
    hoursMessage.value = null
  }
}, { deep: true })

async function saveHours() {
  hoursMessage.value = null
  hoursErrors.value = validateOpeningHours(hours.value)

  if (Object.keys(hoursErrors.value).length) {
    hoursMessage.value = { kind: 'error', text: 'Corrigez les jours signalés en rouge avant d’enregistrer.' }
    await nextTick()
    document.querySelector<HTMLElement>('.ad-hours-row.has-error input[type=time], .ad-hours-row.has-error [data-add]')?.focus()
    return
  }

  savingHours.value = true

  try {
    const saved = await availability.saveOpeningHours(hours.value)
    savedWeek.value = clone(saved)
    hours.value = clone(saved)
    hoursMessage.value = { kind: 'ok', text: 'Horaires enregistrés.' }
  } catch (error) {
    hoursMessage.value = { kind: 'error', text: errorText(error) }
  } finally {
    savingHours.value = false
  }
}

function cancelChanges() {
  hours.value = clone(savedWeek.value)
  hoursErrors.value = {}
  hoursMessage.value = null
}

/* ---------- Jours fermés ---------- */

const closedDays = ref<ClosedDay[]>([])
const closedMessage = ref<Message | null>(null)
const closeForm = reactive({ date: '', until: '', reason: '' })
const closeErrors = ref<ClosedDayErrors>({})
const closing = ref(false)
const busyId = ref<number | null>(null)
const showPast = ref(false)

const upcoming = computed(() => closedDays.value.filter(day => day.date >= today.value))
const past = computed(() => closedDays.value.filter(day => day.date < today.value).reverse())

const todayStatus = computed(() => dayStatus(today.value, savedWeek.value, closedDays.value))

async function reloadClosedDays() {
  try {
    closedDays.value = await availability.listClosedDays()
  } catch (error) {
    closedMessage.value = { kind: 'error', text: errorText(error) }
  }
}

// Après une première erreur, le formulaire se re-contrôle à chaque frappe.
watch(closeForm, () => {
  if (!Object.keys(closeErrors.value).length) return
  closeErrors.value = validateClosedDayForm(closeForm, today.value)
})

async function submitClose() {
  closedMessage.value = null
  closeErrors.value = validateClosedDayForm(closeForm, today.value)

  if (Object.keys(closeErrors.value).length) {
    await nextTick()
    document.querySelector<HTMLInputElement>('.ad-closed-form .has-error input')?.focus()
    return
  }

  const reason = closeForm.reason.trim()
  const dates = expandPeriod(closeForm.date, closeForm.until || closeForm.date)
  const alreadyClosed = new Set(closedDays.value.map(day => day.date))
  const toClose = dates.filter(date => !alreadyClosed.has(date))

  if (!toClose.length) {
    closeErrors.value = { date: dates.length > 1 ? 'Ces jours sont déjà fermés.' : 'Ce jour est déjà fermé.' }
    return
  }

  closing.value = true
  let done = 0

  try {
    for (const date of toClose) {
      await availability.closeDay({ date, reason })
      done += 1
    }

    const skipped = dates.length - toClose.length
    const first = toClose[0] as string
    const last = toClose[toClose.length - 1] as string

    closedMessage.value = {
      kind: 'ok',
      text: (toClose.length === 1
        ? `Fermé : ${formatLongDate(first)}.`
        : `Fermés : du ${formatLongDate(first)} au ${formatLongDate(last)} (${toClose.length} jours).`)
        + (skipped ? ` ${skipped} jour${skipped > 1 ? 's' : ''} déjà fermé${skipped > 1 ? 's' : ''} ${skipped > 1 ? 'ont été ignorés' : 'a été ignoré'}.` : '')
    }

    closeForm.date = ''
    closeForm.until = ''
    closeForm.reason = ''
    closeErrors.value = {}
  } catch (error) {
    if (error instanceof AdminApiError) {
      const next: ClosedDayErrors = {}
      if (error.fieldErrors.date?.[0]) next.date = error.fieldErrors.date[0]
      if (error.fieldErrors.reason?.[0]) next.reason = error.fieldErrors.reason[0]
      closeErrors.value = next
    }

    closedMessage.value = {
      kind: 'error',
      text: done > 0
        ? `${done} jour${done > 1 ? 's' : ''} fermé${done > 1 ? 's' : ''} sur ${toClose.length}, puis une erreur : ${errorText(error)}`
        : errorText(error)
    }
  } finally {
    await reloadClosedDays()
    closing.value = false
  }
}

async function reopen(day: ClosedDay) {
  busyId.value = day.id
  closedMessage.value = null

  try {
    await availability.reopenDay(day.id)
    await reloadClosedDays()
    closedMessage.value = { kind: 'ok', text: `${formatLongDate(day.date)} n’est plus fermé : il suit de nouveau les horaires de la semaine.` }

    // Le bouton cliqué disparaît : le clavier reprend au titre de la section.
    await nextTick()
    document.getElementById('ad-closed-title')?.focus()
  } catch (error) {
    closedMessage.value = { kind: 'error', text: errorText(error) }
  } finally {
    busyId.value = null
  }
}

/* ---------- Chargement ---------- */

async function loadAll() {
  loading.value = true
  loadError.value = ''
  today.value = todayIso()

  try {
    const [week, closed] = await Promise.all([availability.getOpeningHours(), availability.listClosedDays()])
    savedWeek.value = clone(week)
    hours.value = clone(week)
    closedDays.value = closed
  } catch (error) {
    loadError.value = errorText(error)
  } finally {
    loading.value = false
  }
}

// Page laissée ouverte pendant la nuit : « aujourd'hui » se remet à jour au retour sur l'onglet.
function refreshToday() {
  if (document.visibilityState === 'visible') today.value = todayIso()
}

onMounted(() => document.addEventListener('visibilitychange', refreshToday))
onBeforeUnmount(() => document.removeEventListener('visibilitychange', refreshToday))

loadAll()
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title">Vos <em>disponibilités.</em></h1>
        <p v-if="canEdit" class="ad-lead">Réglez les horaires et fermez les jours de congé.</p>
        <p v-else class="ad-lead">Les horaires et les jours fermés. Seul le gérant peut les modifier.</p>
      </div>
    </header>

    <p v-if="loading" class="ad-loading">Chargement des disponibilités…</p>

    <div v-else-if="loadError" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ loadError }}</p>
      <div>
        <button type="button" class="ad-btn ad-btn-secondary" @click="loadAll">Réessayer</button>
      </div>
    </div>

    <template v-else>
      <p class="ad-today" :class="`is-${todayStatus.state}`" role="status">
        Aujourd’hui, {{ formatLongDate(today) }} : {{ todayStatus.text }}.
      </p>

      <div class="ad-avail">
        <!-- Horaires de la semaine -->
        <section class="ad-card ad-card-pad" aria-labelledby="ad-hours-title">
          <div>
            <h2 id="ad-hours-title" class="ad-card-title">Horaires de la semaine</h2>
            <p v-if="canEdit" class="ad-hint">
              Pour une pause, ajoutez une deuxième plage.
            </p>
          </div>

          <ul class="ad-hours">
            <li
              v-for="day in hours"
              :key="day.day_of_week"
              class="ad-hours-row"
              :class="{ 'is-closed': !day.is_open, 'has-error': hoursErrors[day.day_of_week] }"
            >
              <div class="ad-hours-day">
                <strong>{{ weekDayLabel(day.day_of_week) }}</strong>

                <label v-if="canEdit" class="ad-switch ad-switch-bare">
                  <input
                    type="checkbox"
                    :checked="day.is_open"
                    :aria-label="`Ouvert le ${weekDayLabel(day.day_of_week).toLowerCase()}`"
                    @change="setOpen(day, ($event.target as HTMLInputElement).checked)"
                  >
                  <span class="ad-switch-track" aria-hidden="true" />
                  <span class="ad-switch-text">Ouvert</span>
                </label>
              </div>

              <div class="ad-hours-ranges">
                <template v-if="day.is_open">
                  <template v-if="canEdit">
                    <div v-for="(range, index) in day.ranges" :key="index" class="ad-range-row">
                      <input
                        v-model="range.start"
                        type="time"
                        class="ad-input ad-time"
                        :data-range="`${day.day_of_week}-${index}-start`"
                        :aria-label="`${weekDayLabel(day.day_of_week)}, plage ${index + 1} : ouverture`"
                      >
                      <span aria-hidden="true">à</span>
                      <input
                        v-model="range.end"
                        type="time"
                        class="ad-input ad-time"
                        :aria-label="`${weekDayLabel(day.day_of_week)}, plage ${index + 1} : fermeture`"
                      >
                      <button
                        v-if="day.ranges.length > 1"
                        type="button"
                        class="ad-btn ad-btn-secondary ad-btn-sm ad-btn-icon"
                        :aria-label="`Supprimer la plage ${index + 1} du ${weekDayLabel(day.day_of_week).toLowerCase()}`"
                        :title="`Supprimer la plage ${index + 1}`"
                        @click="removeRange(day, index)"
                      >
                        <AdminIcon name="close" :size="16" />
                      </button>
                    </div>

                    <button
                      v-if="day.ranges.length < MAX_RANGES_PER_DAY"
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm ad-add-range"
                      :data-add="day.day_of_week"
                      :aria-label="`Ajouter une plage le ${weekDayLabel(day.day_of_week).toLowerCase()}`"
                      title="Ajouter une plage"
                      @click="addRange(day)"
                    >
                      <AdminIcon name="plus" :size="16" />
                      <span class="ad-add-label">Ajouter une plage</span>
                    </button>
                  </template>

                  <p v-else class="ad-hours-text">{{ formatRanges(day.ranges) }}</p>
                </template>

                <p v-else class="ad-hours-closed">Fermé</p>

                <p v-if="hoursErrors[day.day_of_week]" class="ad-error" role="alert">{{ hoursErrors[day.day_of_week] }}</p>
              </div>
            </li>
          </ul>

          <template v-if="canEdit">
            <p
              v-if="hoursMessage"
              class="ad-alert"
              :class="hoursMessage.kind === 'ok' ? 'ad-alert-ok' : 'ad-alert-error'"
              :role="hoursMessage.kind === 'ok' ? 'status' : 'alert'"
            >
              {{ hoursMessage.text }}
            </p>

            <div class="ad-hours-actions">
              <button type="button" class="ad-btn ad-btn-primary" :disabled="savingHours || !dirty" @click="saveHours">
                {{ savingHours ? 'Enregistrement…' : 'Enregistrer les horaires' }}
              </button>
              <button type="button" class="ad-btn ad-btn-secondary" :disabled="savingHours || !dirty" @click="cancelChanges">
                Annuler les changements
              </button>
              <span v-if="dirty && !savingHours" class="ad-hint">Modifications non enregistrées.</span>
            </div>
          </template>
        </section>

        <!-- Jours fermés -->
        <section class="ad-card ad-card-pad" aria-labelledby="ad-closed-title">
          <div>
            <h2 id="ad-closed-title" class="ad-card-title" tabindex="-1">Jours fermés</h2>
            <p class="ad-hint">
              Ces jours-là, aucun créneau n’est proposé.
            </p>
          </div>

          <form v-if="canEdit" class="ad-closed-form" novalidate @submit.prevent="submitClose">
            <div class="ad-grid-2 ad-closed-dates">
              <div class="ad-field" :class="{ 'has-error': closeErrors.date }">
                <label class="ad-label" for="closed-date">Premier jour</label>
                <input
                  id="closed-date"
                  v-model="closeForm.date"
                  type="date"
                  class="ad-input"
                  :min="today"
                  :aria-invalid="Boolean(closeErrors.date)"
                  :aria-describedby="closeErrors.date ? 'closed-date-error' : undefined"
                >
                <p v-if="closeErrors.date" id="closed-date-error" class="ad-error" role="alert">{{ closeErrors.date }}</p>
              </div>

              <div class="ad-field" :class="{ 'has-error': closeErrors.until }">
                <label class="ad-label" for="closed-until">Dernier jour <small>(facultatif)</small></label>
                <input
                  id="closed-until"
                  v-model="closeForm.until"
                  type="date"
                  class="ad-input"
                  :min="closeForm.date || today"
                  :aria-invalid="Boolean(closeErrors.until)"
                  :aria-describedby="closeErrors.until ? 'closed-until-error' : undefined"
                >
                <p v-if="closeErrors.until" id="closed-until-error" class="ad-error" role="alert">{{ closeErrors.until }}</p>
              </div>
            </div>

            <div class="ad-field" :class="{ 'has-error': closeErrors.reason }">
              <label class="ad-label" for="closed-reason">Motif</label>
              <input
                id="closed-reason"
                v-model="closeForm.reason"
                type="text"
                class="ad-input"
                list="closed-reasons"
                :maxlength="MAX_REASON_LENGTH"
                autocomplete="off"
                placeholder="Jour férié, congés…"
                :aria-invalid="Boolean(closeErrors.reason)"
                :aria-describedby="closeErrors.reason ? 'closed-reason-error' : undefined"
              >
              <datalist id="closed-reasons">
                <option value="Jour férié" />
                <option value="Congés" />
                <option value="Fermeture exceptionnelle" />
              </datalist>
              <p v-if="closeErrors.reason" id="closed-reason-error" class="ad-error" role="alert">{{ closeErrors.reason }}</p>
            </div>

            <p class="ad-hint">Plusieurs jours de suite : indiquez aussi le dernier jour.</p>

            <button type="submit" class="ad-btn ad-btn-primary" :disabled="closing">
              {{ closing ? 'Fermeture…' : closeForm.until ? 'Fermer cette période' : 'Fermer ce jour' }}
            </button>
          </form>

          <p
            v-if="closedMessage"
            class="ad-alert"
            :class="closedMessage.kind === 'ok' ? 'ad-alert-ok' : 'ad-alert-error'"
            :role="closedMessage.kind === 'ok' ? 'status' : 'alert'"
          >
            {{ closedMessage.text }}
          </p>

          <div>
            <h3 class="ad-subtitle">À venir ({{ upcoming.length }})</h3>
            <p v-if="!upcoming.length" class="ad-hint">Aucun jour fermé à venir.</p>

            <ul v-else class="ad-closed-list">
              <li v-for="item in upcoming" :key="item.id" class="ad-closed-item">
                <div>
                  <strong>{{ formatLongDate(item.date) }}</strong>
                  <small>{{ item.reason || 'Sans motif' }}</small>
                </div>
                <button
                  v-if="canEdit"
                  type="button"
                  class="ad-btn ad-btn-secondary ad-btn-sm"
                  :disabled="busyId !== null"
                  :aria-label="`Rouvrir le ${formatLongDate(item.date)}`"
                  @click="reopen(item)"
                >
                  Rouvrir
                </button>
              </li>
            </ul>
          </div>

          <div v-if="past.length">
            <button
              type="button"
              class="ad-btn ad-btn-secondary ad-btn-sm"
              :aria-expanded="showPast"
              aria-controls="ad-closed-past"
              @click="showPast = !showPast"
            >
              {{ showPast ? 'Ne plus voir les jours passés' : `Voir les jours passés (${past.length})` }}
            </button>

            <ul v-if="showPast" id="ad-closed-past" class="ad-closed-list ad-closed-past">
              <li v-for="item in past" :key="item.id" class="ad-closed-item">
                <div>
                  <strong>{{ formatLongDate(item.date) }}</strong>
                  <small>{{ item.reason || 'Sans motif' }}</small>
                </div>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </template>
  </div>
</template>
