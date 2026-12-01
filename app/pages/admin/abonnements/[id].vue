<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminSubscription } from '~/types/admin'
import {
  daysUntil,
  EXPIRES_SOON_DAYS,
  PACKAGE_LIMITS,
  servicesLabel,
  sessionsLeft,
  sessionsLeftLabel,
  subscriptionState,
  SUBSCRIPTION_STATES,
  validityLabel
} from '~/utils/subscriptions'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const { user } = useAuth()
const { subscriptions } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')
const today = todayIso()

const subscriptionId = Number(route.params.id)
const invalidId = !Number.isInteger(subscriptionId) || subscriptionId < 1

useSeoMeta({ title: 'Abonnement' })

const isAdmin = computed(() => user.value?.role === 'admin')

const item = ref<AdminSubscription | null>(null)
const loading = ref(isAdmin.value && !invalidId)
const loadFailed = ref(invalidId)
const loadMessage = ref('')

const notice = ref(flash.value)
flash.value = ''
const actionError = ref('')

const note = ref('')
const noteError = ref('')
const savingNote = ref(false)

function show(next: AdminSubscription) {
  item.value = next
  note.value = next.note ?? ''
}

onMounted(async () => {
  if (!isAdmin.value || invalidId) return

  try {
    show(await subscriptions.get(subscriptionId))
  } catch (error) {
    loadFailed.value = true
    loadMessage.value = errorText(error, 'Cet abonnement est introuvable.')
  } finally {
    loading.value = false
  }
})

const state = computed(() => (item.value ? subscriptionState(item.value, today) : 'active'))
const stateInfo = computed(() => SUBSCRIPTION_STATES[state.value])
const left = computed(() => (item.value ? sessionsLeft(item.value) : 0))

const expiresSoon = computed(() => Boolean(item.value) && state.value === 'active' && daysUntil((item.value as AdminSubscription).ends_on, today) <= EXPIRES_SOON_DAYS)
const notStarted = computed(() => Boolean(item.value) && state.value === 'active' && (item.value as AdminSubscription).starts_on > today)

const amountText = computed(() => {
  const value = item.value?.amount
  if (value === null || value === undefined) return '—'
  return Number(value) === 0 ? 'Offert' : formatFcfa(value)
})

const dirtyNote = computed(() => item.value !== null && note.value.trim() !== (item.value.note ?? ''))
const { leaveOpen, stayButton, stay, leaveAnyway } = useLeaveGuard(dirtyNote)

async function saveNote() {
  if (!item.value || savingNote.value) return
  noteError.value = ''
  actionError.value = ''

  if (note.value.trim().length > PACKAGE_LIMITS.note) {
    noteError.value = `La note est trop longue (${PACKAGE_LIMITS.note} caractères au maximum).`
    return
  }

  savingNote.value = true
  try {
    show(await subscriptions.update(item.value.id, { note: note.value }))
    notice.value = 'La note est enregistrée.'
  } catch (error) {
    if (error instanceof AdminApiError && error.fieldErrors.note?.[0]) noteError.value = error.fieldErrors.note[0]
    else actionError.value = errorText(error, 'La note n’a pas pu être enregistrée.')
  } finally {
    savingNote.value = false
  }
}

/* ---------- Annuler l'abonnement ---------- */

const confirmCancel = ref(false)
const cancelling = ref(false)
const keepButton = ref<HTMLButtonElement | null>(null)

async function askCancel() {
  confirmCancel.value = true
  await nextTick()
  keepButton.value?.focus()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape') confirmCancel.value = false
}

onMounted(() => window.addEventListener('keydown', closeOnEscape))
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))

async function cancelSubscription() {
  if (!item.value || cancelling.value) return
  cancelling.value = true
  actionError.value = ''
  notice.value = ''

  try {
    show(await subscriptions.cancel(item.value.id))
    notice.value = 'L’abonnement est annulé. Il reste dans l’historique.'
  } catch (error) {
    actionError.value = errorText(error, 'L’abonnement n’a pas pu être annulé.')
  } finally {
    confirmCancel.value = false
    cancelling.value = false
  }
}

</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/abonnements')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les abonnements
    </NuxtLink>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut consulter et gérer les abonnements.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement de l’abonnement…</p>

    <div v-else-if="loadFailed || !item" class="ad-card ad-empty">
      <h2>Abonnement introuvable.</h2>
      <p>{{ loadMessage || 'Cet abonnement n’existe pas ou a été supprimé.' }}</p>
      <NuxtLink :to="adminPath('/abonnements')" class="ad-btn ad-btn-secondary">Retour à la liste</NuxtLink>
    </div>

    <template v-else>
      <header class="ad-head">
        <div>
          <p class="ad-eyebrow">Abonnement</p>
          <h1 class="ad-title">{{ item.client_name }}<em>.</em></h1>
          <p class="ad-lead">
            {{ item.package_name }}
            <span class="ad-badge" :class="`ad-badge-${stateInfo.badge}`">{{ stateInfo.label }}</span>
          </p>
        </div>

        <NuxtLink
          v-if="state === 'active' && !notStarted"
          :to="adminPath(`/passages/nouveau?client=${item.client_id}&abonnement=${item.id}`)"
          class="ad-btn ad-btn-primary"
        >
          <AdminIcon name="plus" :size="18" />
          Enregistrer une séance
        </NuxtLink>
      </header>

      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="actionError" class="ad-alert ad-alert-error" role="alert">{{ actionError }}</p>
      <p v-if="expiresSoon" class="ad-alert ad-alert-error" role="status">
        Cet abonnement se termine le {{ formatLongDate(item.ends_on) }}. Il reste {{ sessionsLeftLabel(left).toLowerCase() }}.
      </p>
      <p v-if="notStarted" class="ad-alert ad-alert-ok" role="status">
        Cet abonnement commence le {{ formatLongDate(item.starts_on) }}.
      </p>

      <div class="ad-detail">
        <div class="ad-detail-main">
          <section class="ad-card ad-card-pad" aria-labelledby="ad-sub-facts">
            <h2 id="ad-sub-facts" class="ad-card-title">Le forfait</h2>

            <dl class="ad-facts">
              <div>
                <dt>Client</dt>
                <dd><NuxtLink :to="adminPath(`/clients/${item.client_id}`)">{{ item.client_name }}</NuxtLink></dd>
              </div>
              <div>
                <dt>Téléphone</dt>
                <dd>
                  <a v-if="callLink(item.client_phone)" :href="callLink(item.client_phone)">{{ item.client_phone }}</a>
                  <template v-else>{{ item.client_phone || '—' }}</template>
                </dd>
              </div>
              <div class="ad-wide">
                <dt>Soins compris</dt>
                <dd>{{ servicesLabel(item.services) || '—' }}</dd>
              </div>
              <div>
                <dt>Séances</dt>
                <dd>{{ item.sessions_used }} utilisée{{ item.sessions_used > 1 ? 's' : '' }} sur {{ item.sessions_total }}</dd>
              </div>
              <div>
                <dt>Il reste</dt>
                <dd>{{ sessionsLeftLabel(left) }}</dd>
              </div>
              <div>
                <dt>Valable du</dt>
                <dd>{{ formatShortDate(item.starts_on) }}</dd>
              </div>
              <div>
                <dt>Jusqu’au</dt>
                <dd>{{ formatShortDate(item.ends_on) }} <small>({{ validityLabel(daysUntil(item.ends_on, item.starts_on) + 1) }})</small></dd>
              </div>
              <div>
                <dt>Vendu le</dt>
                <dd>{{ formatShortDate(item.sold_on) }}</dd>
              </div>
              <div>
                <dt>Montant payé</dt>
                <dd>{{ amountText }}</dd>
              </div>
              <div v-if="item.cancelled_on" class="ad-wide">
                <dt>Annulé le</dt>
                <dd>{{ formatShortDate(item.cancelled_on) }}</dd>
              </div>
            </dl>
          </section>

          <section class="ad-card ad-card-pad" aria-labelledby="ad-sub-used">
            <h2 id="ad-sub-used" class="ad-card-title">Séances utilisées</h2>

            <p v-if="item.used_on.length === 0" class="ad-hint">Aucune séance utilisée pour le moment.</p>

            <ol v-else class="ad-sessions">
              <li v-for="(day, index) in item.used_on" :key="day">
                <strong>Séance {{ index + 1 }}</strong>
                <span>{{ formatLongDate(day) }}</span>
              </li>
            </ol>

            <p class="ad-hint">
              Une séance = une venue. Plusieurs soins le même jour comptent pour une seule séance.
              <NuxtLink :to="adminPath(`/passages?client=${item.client_id}&periode=all`)">Voir tous les passages de ce client</NuxtLink>.
            </p>
          </section>
        </div>

        <div class="ad-detail-side">
          <section class="ad-card ad-card-pad" aria-labelledby="ad-sub-note">
            <h2 id="ad-sub-note" class="ad-card-title">Note</h2>

            <div class="ad-field" :class="{ 'has-error': noteError }">
              <label class="ad-label" for="s-note">Note réservée à l’équipe</label>
              <textarea
                id="s-note"
                v-model="note"
                class="ad-textarea ad-textarea-short"
                :maxlength="PACKAGE_LIMITS.note + 20"
                :aria-invalid="Boolean(noteError)"
                :aria-describedby="noteError ? 's-note-error' : undefined"
              />
              <p v-if="noteError" id="s-note-error" class="ad-error" role="alert">{{ noteError }}</p>
            </div>

            <button type="button" class="ad-btn ad-btn-secondary" :disabled="savingNote || !dirtyNote" @click="saveNote">
              {{ savingNote ? 'Enregistrement…' : 'Enregistrer la note' }}
            </button>
          </section>

          <section v-if="state !== 'cancelled'" class="ad-card ad-card-pad" aria-labelledby="ad-sub-cancel">
            <h2 id="ad-sub-cancel" class="ad-card-title">Annuler</h2>
            <p class="ad-hint">
              Si le client arrête son abonnement ou si la vente est une erreur. Les séances déjà utilisées restent dans l’historique.
            </p>
            <button type="button" class="ad-btn ad-btn-danger" @click="askCancel">Annuler l’abonnement</button>
          </section>
        </div>
      </div>
    </template>

    <div v-if="confirmCancel && item" class="ad-modal-back" @click.self="confirmCancel = false">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-cancel-title">
        <h2 id="ad-cancel-title">Annuler cet abonnement ?</h2>
        <p>
          L’abonnement de {{ item.client_name }} ne pourra plus être utilisé, et il reste dans l’historique.
          Le montant noté ({{ amountText }}) n’est pas modifié : un remboursement éventuel se règle à part.
        </p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="confirmCancel = false">Garder l’abonnement</button>
          <button type="button" class="ad-btn ad-btn-danger" :disabled="cancelling" @click="cancelSubscription">
            {{ cancelling ? 'Annulation…' : 'Annuler l’abonnement' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>La note n’est pas enregistrée. Si vous quittez, elle sera perdue.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>
