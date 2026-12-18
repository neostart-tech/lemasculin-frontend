<script setup lang="ts">
import type { Service } from '~/types/service'
import { formatDuration } from '~/utils/adminFormat'
import { formatPrice } from '~/utils/currency'
import { normalizePhoneHref } from '~/utils/safeContactUrl'

type CalendarDay = { iso: string; weekday: string; day: string; month: string; isClosed: boolean; closedReason: string | null }
type MonthWeek = { label: string; mondayIso: string }

const route = useRoute()
const { whatsappUrl, phone, phoneHref } = useSiteInfo()
const { services, findBySlug } = useServiceCatalog()
const { isClosedOn, closedReason } = useOpeningHours()
const { slotsByDate, loadingSlots, submitting, errorMessage, successMessage, smsStatus, loadWeek, submit, reset, totalDuration, totalPrice } = useBooking()

/* ---------- Étapes : prestations → date et créneau → coordonnées ---------- */

const steps = ['Prestations', 'Date et créneau', 'Coordonnées']
const stepIntro = ['Première étape', 'Deuxième étape', 'Dernière étape']
const stepTitles = ['Vos prestations', 'Date et créneau', 'Vos coordonnées']
const step = ref(0)

/* ---------- 1. Prestations : on peut en choisir plusieurs ---------- */

function slugsFromQuery(): string[] {
  const raw = route.query.service
  const text = Array.isArray(raw) ? raw[0] : raw
  return typeof text === 'string' ? text.split(',').map(item => item.trim()).filter(Boolean) : []
}

const selectedSlugs = ref<string[]>(slugsFromQuery().filter(slug => Boolean(findBySlug(slug))))
// Dans l'ordre du catalogue, pas dans l'ordre des clics : le résumé reste stable.
const selectedServices = computed<Service[]>(() => services.value.filter(service => selectedSlugs.value.includes(service.slug)))
const duration = computed(() => totalDuration(selectedServices.value))
const price = computed(() => totalPrice(selectedServices.value))
const selectionTitle = computed(() => {
  const count = selectedServices.value.length
  if (count === 0) return 'Aucune prestation choisie'
  return count === 1 ? selectedServices.value[0]!.name : `${count} prestations choisies`
})
/* ---------- 2. Date et créneau : une semaine à la fois ---------- */

function startOfWeek(value: Date) {
  const date = new Date(value)
  const day = date.getDay()
  const offset = day === 0 ? -6 : 1 - day
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + offset)
  return date
}
function toIsoDate(value: Date) { return value.toISOString().slice(0, 10) }
function monthKey(value: Date) { return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}` }

const anchorMonday = ref(startOfWeek(new Date()))
const pickerOpen = ref(false)
const selectedMonth = ref(monthKey(anchorMonday.value))
const mobileSelectedDay = ref(toIsoDate(anchorMonday.value))
const selectedDate = ref('')
const selectedTime = ref('')
const invalidSlotMessage = ref('')

const weekDays = computed<CalendarDay[]>(() => Array.from({ length: 7 }, (_, index) => {
  const date = new Date(anchorMonday.value)
  date.setDate(anchorMonday.value.getDate() + index)
  const iso = toIsoDate(date)
  return {
    iso,
    weekday: new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(date),
    day: new Intl.DateTimeFormat('fr-FR', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('fr-FR', { month: 'short' }).format(date),
    isClosed: isClosedOn(iso),
    closedReason: closedReason(iso)
  }
}))
const weekLabel = computed(() => {
  const first = weekDays.value.at(0)
  const last = weekDays.value.at(-1)
  return first && last ? `${first.day} ${first.month} - ${last.day} ${last.month} ${anchorMonday.value.getFullYear()}` : ''
})
const monthWeeks = computed<MonthWeek[]>(() => {
  const [year, month] = selectedMonth.value.split('-').map(Number)
  if (!year || !month) return []
  const firstDay = new Date(year, month - 1, 1, 12)
  const lastDay = new Date(year, month, 0, 12)
  const label = (date: Date) => new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short' }).format(date)
  const weeks: MonthWeek[] = []
  for (let monday = startOfWeek(firstDay); monday <= lastDay; monday.setDate(monday.getDate() + 7)) {
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    weeks.push({ label: `Du ${label(monday)} au ${label(sunday)}`, mondayIso: toIsoDate(monday) })
  }
  return weeks
})
const mobileDay = computed(() => weekDays.value.find(day => day.iso === mobileSelectedDay.value) || weekDays.value[0])

function changeWeek(amount: number) {
  const next = new Date(anchorMonday.value)
  next.setDate(next.getDate() + amount * 7)
  anchorMonday.value = next
  mobileSelectedDay.value = toIsoDate(next)
}
function jumpToWeek(mondayIso: string) {
  anchorMonday.value = new Date(`${mondayIso}T12:00:00`)
  mobileSelectedDay.value = mondayIso
  pickerOpen.value = false
}
function jumpToToday() {
  anchorMonday.value = startOfWeek(new Date())
  selectedMonth.value = monthKey(anchorMonday.value)
  mobileSelectedDay.value = toIsoDate(anchorMonday.value)
  pickerOpen.value = false
}

// Quand les prestations ou la semaine changent, les créneaux sont rechargés et le choix précédent est oublié.
watch(
  () => [selectedServices.value.map(service => service.slug).join('|'), weekDays.value.map(day => day.iso).join('|')] as const,
  async () => {
    selectedDate.value = ''
    selectedTime.value = ''
    invalidSlotMessage.value = ''
    if (!selectedServices.value.length) pickerOpen.value = false
    await loadWeek(selectedServices.value, weekDays.value.map(day => day.iso))
  },
  { immediate: true }
)

function chooseSlot(date: string, time: string, unavailable: boolean, isClosed = false) {
  invalidSlotMessage.value = ''
  if (isClosed) { invalidSlotMessage.value = 'Le salon est fermé ce jour.'; return }
  if (unavailable) { invalidSlotMessage.value = 'Ce créneau n’est pas disponible. Choisissez un autre horaire.'; return }
  selectedDate.value = date
  selectedTime.value = time
}

const fallbackTimes = ['09:00', '10:30', '12:00', '14:30', '16:00', '17:30']
const chosenDateLabel = computed(() => selectedDate.value
  ? new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${selectedDate.value}T12:00:00`))
  : '')

/* ---------- 3. Coordonnées ---------- */

const form = reactive({ nom: '', prenom: '', tel: '', promoCode: '' })

// Client connecté : ses coordonnées sont déjà remplies (il peut les changer). Son compte est aussi relié à la demande.
const { user, isClient, initialize } = useAuth()

function prefillFromAccount() {
  if (!isClient.value || !user.value) return
  const [first = '', ...rest] = user.value.name.trim().split(/\s+/)
  if (!form.prenom && !form.nom) Object.assign(form, { prenom: first, nom: rest.join(' ') })
  if (!form.tel && user.value.phone) form.tel = user.value.phone
}

onMounted(async () => {
  await initialize()
  prefillFromAccount()
})
const phoneError = computed(() => form.tel.trim() && !normalizePhoneHref(form.tel) ? 'Ce numéro n’est pas valide. Exemple : +228 90 00 00 00.' : '')
const canConfirm = computed(() => Boolean(
  selectedServices.value.length && selectedDate.value && selectedTime.value
  && form.nom.trim() && form.prenom.trim() && form.tel.trim() && !phoneError.value
))

/* ---------- Navigation entre les étapes ---------- */

const canLeave = computed(() => [
  selectedServices.value.length > 0,
  Boolean(selectedDate.value && selectedTime.value),
  canConfirm.value
])
function canGoTo(target: number): boolean {
  if (target <= step.value) return true
  for (let index = 0; index < target; index++) if (!canLeave.value[index]) return false
  return true
}
function goTo(target: number) { if (canGoTo(target)) step.value = target }
function next() { if (canLeave.value[step.value] && step.value < 2) step.value += 1 }
function back() { if (step.value > 0) step.value -= 1 }

// Numéro auquel le SMS part : celui saisi à l'envoi (le formulaire est vidé si la personne refait une demande).
const confirmedPhone = ref('')
const isDemo = Boolean(useRuntimeConfig().public.adminMock)

/**
 * Phrase sur le SMS de confirmation, selon ce que le serveur annonce. On ne dit « envoyé » que si le serveur l'a dit.
 * En démonstration, aucun SMS n'est envoyé : on le dit franchement.
 */
const smsNotice = computed(() => {
  const phoneText = confirmedPhone.value
  if (isDemo) return `Démonstration : aucun SMS n’est réellement envoyé. Avec le serveur, un SMS de confirmation partira au ${phoneText}.`
  if (smsStatus.value === 'sent') return `Un SMS de confirmation vient d’être envoyé au ${phoneText}.`
  if (smsStatus.value === 'failed') return `Nous n’avons pas pu vous envoyer le SMS de confirmation au ${phoneText}. Votre demande est bien enregistrée : le salon vous confirmera le créneau.`
  if (smsStatus.value === 'skipped') return 'Aucun SMS n’a été envoyé. Le salon vous confirmera le créneau.'
  return `Un SMS de confirmation vous est envoyé au ${phoneText}.`
})

async function handleSubmit() {
  if (!canConfirm.value) return
  confirmedPhone.value = form.tel.trim()
  await submit(selectedServices.value, {
    date: selectedDate.value,
    time: selectedTime.value,
    nom: `${form.prenom.trim()} ${form.nom.trim()}`.trim(),
    tel: form.tel,
    expert: 'dispo',
    ...(form.promoCode.trim() ? { promo_code: form.promoCode.trim() } : {})
  })
}

function startOver() {
  reset()
  selectedSlugs.value = []
  selectedDate.value = ''
  selectedTime.value = ''
  Object.assign(form, { nom: '', prenom: '', tel: '', promoCode: '' })
  prefillFromAccount()
  jumpToToday()
  step.value = 0
}

useSeoMeta({ title: 'Réservation', description: 'Préparez votre rendez-vous chez Le Masculin.' })
</script>

<template>
  <div>
    <section class="page-hero page-hero-compact">
      <div class="container page-hero-grid">
        <div>
          <p class="eyebrow">Réservation</p>
          <h1>Votre séance de luxe.</h1>
          <p>L’excellence commence ici. Choisissez votre prestation, votre semaine et le créneau qui vous convient.</p>
        </div>
        <img class="page-hero-photo" src="/images/masculin/accueil-1320.webp" alt="Le salon Le Masculin vu depuis l’accueil">
      </div>
    </section>

    <section class="section section-after-compact">
      <div class="container">
        <div class="rsv-shell">
          <!-- Panneau de gauche : où en est-on ? -->
          <aside class="rsv-side">
            <div>
              <p class="eyebrow">Réservation en ligne</p>
              <h2 class="rsv-title">Votre rendez-vous</h2>
              <p class="rsv-sub">Choisissez vos prestations, puis le moment qui vous convient.</p>

              <ol class="rsv-steps" aria-label="Progression">
                <li v-for="(label, index) in steps" :key="label">
                  <button
                    type="button"
                    class="rsv-step"
                    :class="{ active: step === index && !successMessage, done: step > index || Boolean(successMessage) }"
                    :aria-current="step === index && !successMessage ? 'step' : undefined"
                    :disabled="!canGoTo(index) || Boolean(successMessage)"
                    @click="goTo(index)"
                  >
                    <span class="rsv-marker" aria-hidden="true">{{ step > index || successMessage ? '✓' : String(index + 1).padStart(2, '0') }}</span>
                    <span class="rsv-step-label">{{ label }}</span>
                  </button>
                </li>
              </ol>
            </div>

            <div class="rsv-help">
              <p class="rsv-help-label">Besoin d’aide ?</p>
              <a v-if="phoneHref" class="rsv-help-phone" :href="phoneHref">{{ phone }}</a>
              <a v-if="whatsappUrl" class="rsv-help-link" :href="whatsappUrl" target="_blank" rel="noopener noreferrer">Écrivez-nous sur WhatsApp</a>
            </div>
            <span class="rsv-watermark" aria-hidden="true">M</span>
          </aside>

          <!-- Panneau de droite : l'étape en cours -->
          <div class="rsv-main">
            <!-- Demande envoyée -->
            <div v-if="successMessage" class="rsv-done" role="status" aria-live="polite">
              <span class="rsv-done-icon" aria-hidden="true">✓</span>
              <h2 class="rsv-step-title">Demande enregistrée</h2>
              <p>{{ successMessage }}</p>
              <p class="rsv-sms" data-testid="sms-notice">{{ smsNotice }}</p>
              <div class="rsv-recap">
                <p><span>Prestations</span><strong>{{ selectedServices.map(service => service.name).join(', ') }}</strong></p>
                <p><span>Date</span><strong>{{ chosenDateLabel }} à {{ selectedTime }}</strong></p>
              </div>
              <div class="rsv-actions">
                <button type="button" class="button button-secondary" @click="startOver">Nouvelle demande</button>
                <NuxtLink to="/" class="button button-primary">Retour à l’accueil</NuxtLink>
              </div>
            </div>

            <form v-else class="rsv-form" @submit.prevent="handleSubmit">
              <header class="rsv-head">
                <span class="rsv-num" aria-hidden="true">{{ String(step + 1).padStart(2, '0') }}</span>
                <div>
                  <p class="rsv-eyebrow">{{ stepIntro[step] }}</p>
                  <h2 class="rsv-step-title">{{ stepTitles[step] }}</h2>
                </div>
              </header>

              <!-- 01 · Prestations -->
              <div v-show="step === 0" class="rsv-body">
                <fieldset class="rsv-options">
                  <legend class="rsv-label">Cochez une ou plusieurs prestations</legend>
                  <label v-for="service in services" :key="service.slug" class="rsv-option" :class="{ on: selectedSlugs.includes(service.slug) }">
                    <input v-model="selectedSlugs" type="checkbox" :value="service.slug">
                    <span class="rsv-check" aria-hidden="true" />
                    <span class="rsv-option-main">
                      <small>{{ service.categoryName }}</small>
                      <strong>{{ service.name }}</strong>
                    </span>
                    <span class="rsv-option-meta">{{ formatDuration(service.durationMinutes) }}</span>
                    <span v-if="service.price > 0" class="rsv-option-price">{{ formatPrice(service.price) }}</span>
                  </label>
                </fieldset>

                <div class="rsv-summary" :class="{ empty: !selectedServices.length }" aria-live="polite">
                  <div>
                    <strong>{{ selectionTitle }}</strong>
                    <span v-if="selectedServices.length">Durée totale : {{ formatDuration(duration) }}</span>
                    <span v-else>Le total s’affichera ici.</span>
                  </div>
                  <b v-if="selectedServices.length">{{ price ? formatPrice(price) : 'Tarif sur demande' }}</b>
                </div>
              </div>

              <!-- 02 · Date et créneau -->
              <div v-show="step === 1" class="rsv-body">
                <p class="rsv-note">
                  Créneaux pour <strong>{{ selectionTitle.toLowerCase() }}</strong>, durée totale {{ formatDuration(duration) }}.
                </p>

                <div class="week-navigation">
                  <button type="button" aria-label="Semaine précédente" @click="changeWeek(-1)">←</button>
                  <button type="button" class="week-label-button" :aria-expanded="pickerOpen" @click="pickerOpen = !pickerOpen">
                    {{ weekLabel }} <span aria-hidden="true">⌄</span>
                  </button>
                  <button type="button" aria-label="Semaine suivante" @click="changeWeek(1)">→</button>
                </div>

                <div v-if="pickerOpen" class="week-picker">
                  <div class="week-picker-header">
                    <label><span>Choisir un mois</span><input v-model="selectedMonth" type="month"></label>
                    <button type="button" class="text-link-button" @click="jumpToToday">Aujourd’hui</button>
                  </div>
                  <div class="month-week-list">
                    <button v-for="week in monthWeeks" :key="week.mondayIso" type="button" @click="jumpToWeek(week.mondayIso)">{{ week.label }}</button>
                  </div>
                </div>

                <p v-if="loadingSlots" class="form-note">Chargement des disponibilités...</p>
                <div v-else class="desktop-week-calendar">
                  <div v-for="day in weekDays" :key="day.iso" class="calendar-day" :class="{ closed: day.isClosed }">
                    <div class="calendar-day-heading"><span>{{ day.weekday }}</span><strong>{{ day.day }}</strong><small>{{ day.month }}</small></div>
                    <div class="calendar-slots">
                      <p v-if="day.isClosed" class="closed-label">Fermé<small v-if="day.closedReason" class="closed-reason">{{ day.closedReason }}</small></p>
                      <template v-else-if="slotsByDate[day.iso]?.length">
                        <button
                          v-for="slot in slotsByDate[day.iso]"
                          :key="slot.time"
                          type="button"
                          class="calendar-slot"
                          :class="{ unavailable: slot.unavailable, selected: selectedDate === day.iso && selectedTime === slot.time }"
                          :aria-pressed="selectedDate === day.iso && selectedTime === slot.time"
                          :aria-disabled="slot.unavailable"
                          @click="chooseSlot(day.iso, slot.time, slot.unavailable)"
                        >{{ slot.time }}</button>
                      </template>
                      <template v-else>
                        <button v-for="time in fallbackTimes" :key="time" type="button" class="calendar-slot unavailable" @click="chooseSlot(day.iso, time, true)">{{ time }}</button>
                      </template>
                    </div>
                  </div>
                </div>

                <div class="mobile-calendar">
                  <div class="mobile-day-tabs">
                    <button v-for="day in weekDays" :key="day.iso" type="button" :class="{ active: mobileSelectedDay === day.iso }" @click="mobileSelectedDay = day.iso">
                      <span>{{ day.weekday }}</span><strong>{{ day.day }}</strong>
                    </button>
                  </div>
                  <div v-if="mobileDay" class="mobile-day-slots">
                    <p v-if="mobileDay.isClosed" class="closed-label">Le salon est fermé ce jour<template v-if="mobileDay.closedReason"> ({{ mobileDay.closedReason }})</template>.</p>
                    <template v-else-if="slotsByDate[mobileDay.iso]?.length">
                      <button
                        v-for="slot in slotsByDate[mobileDay.iso]"
                        :key="slot.time"
                        type="button"
                        class="calendar-slot"
                        :class="{ unavailable: slot.unavailable, selected: selectedDate === mobileDay.iso && selectedTime === slot.time }"
                        :aria-pressed="selectedDate === mobileDay.iso && selectedTime === slot.time"
                        :aria-disabled="slot.unavailable"
                        @click="chooseSlot(mobileDay.iso, slot.time, slot.unavailable, mobileDay.isClosed)"
                      >{{ slot.time }}</button>
                    </template>
                    <template v-else>
                      <button v-for="time in fallbackTimes" :key="time" type="button" class="calendar-slot unavailable" @click="chooseSlot(mobileDay.iso, time, true)">{{ time }}</button>
                    </template>
                  </div>
                </div>

                <p v-if="invalidSlotMessage" class="form-message error-message">{{ invalidSlotMessage }}</p>
                <p v-if="errorMessage && step === 1" class="form-message error-message">{{ errorMessage }}</p>

                <div v-if="selectedDate && selectedTime" class="rsv-summary">
                  <div>
                    <strong>{{ chosenDateLabel }}</strong>
                    <span>à {{ selectedTime }}</span>
                  </div>
                </div>
              </div>

              <!-- 03 · Coordonnées -->
              <div v-show="step === 2" class="rsv-body">
                <div class="rsv-recap">
                  <p><span>Prestations</span><strong>{{ selectedServices.map(service => service.name).join(', ') }}</strong></p>
                  <p><span>Date</span><strong>{{ chosenDateLabel }} à {{ selectedTime }}</strong></p>
                  <p><span>Durée</span><strong>{{ formatDuration(duration) }}</strong></p>
                </div>

                <div class="rsv-fields">
                  <label><span>Prénom</span><input v-model="form.prenom" type="text" autocomplete="given-name" required></label>
                  <label><span>Nom</span><input v-model="form.nom" type="text" autocomplete="family-name" required></label>
                  <label>
                    <span>Numéro de téléphone</span>
                    <input v-model="form.tel" type="tel" autocomplete="tel" inputmode="tel" placeholder="+228 90 00 00 00" required :aria-invalid="Boolean(phoneError)">
                    <small v-if="phoneError" class="rsv-error">{{ phoneError }}</small>
                    <small v-else class="rsv-hint">Un SMS de confirmation sera envoyé à ce numéro : vérifiez qu’il est correct.</small>
                  </label>
                  <label><span>Code promo ou parrainage</span><input v-model="form.promoCode" type="text" autocomplete="off"></label>
                </div>

                <p v-if="errorMessage" class="form-message error-message">{{ errorMessage }}</p>
              </div>

              <footer class="rsv-nav">
                <button v-if="step > 0" type="button" class="rsv-back" @click="back">← Retour</button>
                <span v-else />
                <button v-if="step < 2" type="button" class="button button-primary button-animated" :disabled="!canLeave[step]" @click="next">
                  <span>Continuer</span><span aria-hidden="true">→</span>
                </button>
                <button v-else type="submit" class="button button-primary button-animated" :disabled="submitting || !canConfirm">
                  <span>{{ submitting ? 'Enregistrement...' : 'Confirmer la demande' }}</span><span aria-hidden="true">→</span>
                </button>
              </footer>
            </form>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Un seul cadre posé sur la grille : panneau de gauche = 4 colonnes, panneau de droite = les 8 autres */
.rsv-shell {
  --rsv-pad: clamp(24px, 3.4vw, 44px);

  display: grid;
  min-height: 560px;
  overflow: hidden;
  grid-template-columns: calc((100% - 11 * var(--grid-gutter)) / 12 * 4 + 3 * var(--grid-gutter)) minmax(0, 1fr);
  border: 1px solid rgba(26, 18, 8, .1);
  border-radius: var(--card-radius);
  background: #fff;
  box-shadow: var(--shadow-soft);
}

/* Panneau de gauche */
.rsv-side {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 32px;
  overflow: hidden;
  background: var(--color-marble);
  padding: var(--rsv-pad);
}
.rsv-side > * { position: relative; z-index: 1; }
.rsv-side .eyebrow { margin: 0 0 14px; }
.rsv-title { margin: 0 0 12px; font-weight: 500; }
.rsv-sub { max-width: 300px; margin: 0; color: rgba(26, 18, 8, .72); font-size: .98rem; line-height: 1.6; }
.rsv-watermark {
  position: absolute;
  z-index: 0 !important;
  right: -8px;
  bottom: 168px;
  color: rgba(26, 18, 8, .05);
  font-family: var(--font-display);
  font-style: italic;
  font-size: 170px;
  line-height: 1;
  pointer-events: none;
  user-select: none;
}

.rsv-steps { display: grid; gap: 6px; margin: 30px 0 0; padding: 0; list-style: none; }
.rsv-step {
  display: flex;
  width: 100%;
  align-items: center;
  gap: 14px;
  border: 0;
  border-radius: 12px;
  background: transparent;
  padding: 8px 10px 8px 0;
  color: var(--color-graphite);
  cursor: pointer;
  font: inherit;
  text-align: left;
  opacity: .5;
  transition: opacity .25s ease;
}
.rsv-step:disabled { cursor: default; }
.rsv-step.active { opacity: 1; }
.rsv-step.done { opacity: .78; }
.rsv-step:focus-visible { outline: 3px solid var(--color-amber); outline-offset: 2px; }
.rsv-marker {
  display: grid;
  width: 34px;
  height: 34px;
  flex: 0 0 34px;
  place-items: center;
  border: 1px solid rgba(26, 18, 8, .28);
  border-radius: 50%;
  font-size: .78rem;
  font-weight: 600;
  letter-spacing: .04em;
  transition: background .25s ease, color .25s ease, border-color .25s ease;
}
.rsv-step.active .rsv-marker { border-color: var(--color-ink); background: var(--color-ink); color: #fff; }
.rsv-step.done .rsv-marker { border-color: var(--color-red); background: var(--color-red); color: #fff; }
.rsv-step-label { font-size: .86rem; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; }

.rsv-help { display: grid; gap: 4px; border-top: 1px solid rgba(26, 18, 8, .16); padding-top: 18px; }
.rsv-help-label { margin: 0; color: rgba(26, 18, 8, .6); font-size: .74rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
.rsv-help-phone { font-family: var(--font-display); font-size: 1.3rem; }
.rsv-help-link { width: fit-content; border-bottom: 1px solid currentColor; font-size: .92rem; font-weight: 600; }

/* Panneau de droite */
.rsv-main { position: relative; min-width: 0; padding: var(--rsv-pad); }
.rsv-main::before {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--color-red), transparent 70%);
  content: '';
}
.rsv-form { display: flex; min-height: 100%; flex-direction: column; gap: 28px; }
.rsv-head {
  display: flex;
  align-items: flex-end;
  gap: 18px;
  border-bottom: 1px solid rgba(26, 18, 8, .12);
  padding-bottom: 18px;
}
.rsv-num { color: rgba(140, 90, 58, .16); font-family: var(--font-display); font-size: 4rem; font-weight: 500; line-height: .9; }
.rsv-eyebrow { margin: 0 0 4px; color: var(--color-red-deep); font-size: .74rem; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; }
.rsv-step-title { margin: 0; font-weight: 500; }
.rsv-body { display: grid; flex: 1; align-content: start; gap: var(--grid-gutter); }
.rsv-label { margin: 0 0 12px; padding: 0; color: rgba(26, 18, 8, .6); font-size: .78rem; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; }
.rsv-note { margin: 0; color: rgba(26, 18, 8, .72); font-size: .95rem; line-height: 1.6; }
.rsv-note a { border-bottom: 1px solid currentColor; font-weight: 600; }

/* Liste de prestations à cocher */
.rsv-options { display: grid; gap: 10px; min-width: 0; margin: 0; border: 0; padding: 0; }
.rsv-option {
  position: relative;
  display: grid;
  align-items: center;
  gap: 14px;
  grid-template-columns: 24px minmax(0, 1fr) auto auto;
  border: 1px solid rgba(26, 18, 8, .14);
  border-radius: 16px;
  background: #fff;
  padding: 14px 18px;
  cursor: pointer;
  transition: border-color .2s ease, background .2s ease, box-shadow .2s ease;
}
.rsv-option:hover { border-color: rgba(26, 18, 8, .4); }
.rsv-option.on { border-color: var(--color-red); background: rgba(140, 90, 58, .04); box-shadow: 0 0 0 1px var(--color-red) inset; }
.rsv-option input { position: absolute; opacity: 0; pointer-events: none; }
.rsv-option:has(input:focus-visible) { outline: 3px solid var(--color-amber); outline-offset: 2px; }
.rsv-check {
  display: grid;
  width: 24px;
  height: 24px;
  place-items: center;
  border: 1.5px solid rgba(26, 18, 8, .35);
  border-radius: 7px;
  background: #fff;
  transition: background .2s ease, border-color .2s ease;
}
.rsv-option.on .rsv-check { border-color: var(--color-red); background: var(--color-red); }
.rsv-option.on .rsv-check::after { width: 6px; height: 11px; margin-top: -2px; border: solid #fff; border-width: 0 2.2px 2.2px 0; transform: rotate(45deg); content: ''; }
.rsv-option-main { display: grid; min-width: 0; gap: 2px; }
.rsv-option-main small { color: rgba(26, 18, 8, .55); font-size: .72rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
.rsv-option-main strong { font-weight: 600; line-height: 1.3; }
.rsv-option-meta { color: rgba(26, 18, 8, .65); font-size: .9rem; white-space: nowrap; }
.rsv-option-price { font-family: var(--font-display); font-size: 1.1rem; white-space: nowrap; }

/* Résumé (comme la carte de prestation choisie du Masculin) */
.rsv-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  border: 1px solid rgba(26, 18, 8, .12);
  border-radius: 16px;
  background: var(--color-ivory);
  padding: 16px 20px;
}
.rsv-summary > div { display: grid; gap: 2px; }
.rsv-summary strong { font-family: var(--font-display); font-size: 1.2rem; font-weight: 500; }
.rsv-summary span { color: rgba(26, 18, 8, .68); font-size: .9rem; }
.rsv-summary b { color: var(--color-red-deep); font-family: var(--font-display); font-size: 1.15rem; font-weight: 500; text-align: right; }
.rsv-summary.empty strong { color: rgba(26, 18, 8, .55); }

/* Récapitulatif */
.rsv-recap { display: grid; gap: 0; margin: 0; border: 1px solid rgba(26, 18, 8, .12); border-radius: 16px; background: var(--color-ivory); padding: 4px 20px; }
.rsv-recap p { display: grid; align-items: baseline; gap: 12px; grid-template-columns: 110px minmax(0, 1fr); margin: 0; padding: 12px 0; }
.rsv-recap p + p { border-top: 1px solid rgba(26, 18, 8, .1); }
.rsv-recap span { color: rgba(26, 18, 8, .6); font-size: .74rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
.rsv-recap strong { font-weight: 600; }

/* Champs : deux colonnes dans le cadre */
.rsv-fields { display: grid; gap: var(--inner-gap) var(--grid-gutter); grid-template-columns: repeat(2, minmax(0, 1fr)); }
.rsv-fields label { display: grid; align-content: start; gap: 8px; }
.rsv-fields label > span { font-size: .95rem; font-weight: 500; }
.rsv-fields input {
  width: 100%;
  min-height: 52px;
  border: 1px solid #d8ccbf;
  border-radius: 12px;
  background: var(--color-porcelain);
  padding: 0 15px;
  color: inherit;
  font: inherit;
}
.rsv-fields input:focus-visible { border-color: var(--color-red); outline: 3px solid rgba(140, 90, 58, .18); }
.rsv-fields input[aria-invalid='true'] { border-color: var(--color-red-deep); }
.rsv-error { color: var(--color-red-deep); font-size: .85rem; }
.rsv-hint { color: rgba(26, 18, 8, .66); font-size: .85rem; }

/* Bas de l'étape : retour à gauche, continuer à droite */
.rsv-nav { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-top: 1px solid rgba(26, 18, 8, .1); padding-top: 22px; }
.rsv-back { border: 0; background: transparent; cursor: pointer; font: inherit; font-weight: 600; }
.rsv-back:hover { text-decoration: underline; }

/* Demande envoyée */
.rsv-done { display: grid; align-content: center; justify-items: start; gap: 18px; min-height: 100%; }
.rsv-done-icon { display: grid; width: 64px; height: 64px; place-items: center; border-radius: 50%; background: var(--color-red); color: #fff; font-size: 1.8rem; }
.rsv-done p { max-width: 520px; margin: 0; }
.rsv-done .rsv-sms { border-left: 3px solid var(--color-red); padding-left: 12px; font-size: .95rem; }
.rsv-done .rsv-recap { width: 100%; }
.rsv-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 8px; }

/* Tablette et téléphone : le panneau de gauche passe au-dessus, les étapes en ligne */
@media (max-width: 960px) {
  .rsv-shell { grid-template-columns: minmax(0, 1fr); min-height: 0; }
  .rsv-side { gap: 20px; }
  .rsv-sub, .rsv-watermark { display: none; }
  .rsv-title { margin-bottom: 0; }
  .rsv-steps { display: flex; gap: 8px; margin-top: 18px; }
  .rsv-steps li { flex: 1 1 0; min-width: 0; }
  .rsv-step { flex-direction: column; gap: 6px; padding: 4px 0; text-align: center; }
  .rsv-step-label { font-size: .68rem; letter-spacing: .06em; }
  .rsv-help { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 14px; padding-top: 14px; }
}
@media (max-width: 640px) {
  .rsv-fields { grid-template-columns: minmax(0, 1fr); }
  .rsv-option { grid-template-columns: 24px minmax(0, 1fr) auto; padding: 12px 14px; }
  .rsv-option-price { grid-column: 2 / -1; }
  .rsv-num { font-size: 3rem; }
  .rsv-recap p { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .rsv-nav .button { flex: 1; justify-content: center; }
}
</style>
