<script setup lang="ts">
import { AdminApiError } from '~/services/admin-api'
import type { ClientBadgeErrors } from '~/types/admin'
import { BADGE_LIMITS, DEFAULT_BADGE_SETTINGS, validateBadgeSettings } from '~/utils/clients'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Régler les badges' })

const { user } = useAuth()
const { settings, failed, load, save } = useClientBadges()

// Seul le gérant règle les badges. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

const loading = ref(true)
const saving = ref(false)
const loyal = ref('')
const vip = ref('')
const errors = ref<ClientBadgeErrors>({})
const formError = ref('')
const done = ref('')

function fill() {
  loyal.value = String(settings.value.loyal_min_visits)
  vip.value = String(settings.value.vip_min_visits)
}

async function start() {
  loading.value = true
  await load(true)
  if (!failed.value) fill()
  loading.value = false
}

onMounted(() => {
  if (isAdmin.value) void start()
  else loading.value = false
})

function toNumber(value: string): number | string {
  const text = value.trim()
  return /^\d+$/.test(text) ? Number(text) : text
}

/** Ce que les chiffres tapés donneraient, pour que le gérant vérifie avant d'enregistrer. */
const preview = computed(() => {
  const loyalMin = Number(loyal.value)
  const vipMin = Number(vip.value)
  if (Object.keys(validateBadgeSettings({ loyal_min_visits: toNumber(loyal.value), vip_min_visits: toNumber(vip.value) })).length > 0) return []

  const rows = [{ label: 'Pas de badge', range: loyalMin > 1 ? `de 0 à ${loyalMin - 1} passage${loyalMin - 1 > 1 ? 's' : ''}` : 'aucune' }]
  rows.push({ label: 'Fidèle', range: vipMin - loyalMin > 1 ? `de ${loyalMin} à ${vipMin - 1} passages` : `${loyalMin} passage${loyalMin > 1 ? 's' : ''}` })
  rows.push({ label: 'VIP', range: `${vipMin} passages et plus` })
  return rows
})

async function submit() {
  done.value = ''
  formError.value = ''

  const next = { loyal_min_visits: toNumber(loyal.value), vip_min_visits: toNumber(vip.value) }
  errors.value = validateBadgeSettings(next)
  if (Object.keys(errors.value).length > 0) {
    formError.value = 'Vérifiez les champs signalés.'
    await nextTick()
    document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    return
  }

  saving.value = true
  try {
    await save({ loyal_min_visits: Number(next.loyal_min_visits), vip_min_visits: Number(next.vip_min_visits) })
    fill()
    done.value = 'Les badges sont enregistrés. Les clients sont mises à jour tout de suite.'
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = {
        loyal_min_visits: error.fieldErrors.loyal_min_visits?.[0],
        vip_min_visits: error.fieldErrors.vip_min_visits?.[0]
      }
      formError.value = error.message || 'Vérifiez les champs signalés.'
    } else {
      formError.value = errorText(error, 'Les badges n’ont pas pu être enregistrés.')
    }
  } finally {
    saving.value = false
  }
}

function resetToStart() {
  loyal.value = String(DEFAULT_BADGE_SETTINGS.loyal_min_visits)
  vip.value = String(DEFAULT_BADGE_SETTINGS.vip_min_visits)
  errors.value = {}
  formError.value = ''
  done.value = ''
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/clients')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les clients
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title" tabindex="-1">Régler <em>les badges.</em></h1>
        <p class="ad-lead">Un badge s’affiche à côté du nom du client selon son nombre de passages.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut changer les badges.</p>
      <NuxtLink :to="adminPath('/clients')" class="ad-btn ad-btn-secondary">Retour aux clients</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement des badges…</p>

    <div v-else-if="failed" class="ad-card ad-empty">
      <h2>Les badges n’ont pas pu être lus.</h2>
      <p>Réessayez dans un instant. Rien n’a été changé.</p>
      <button type="button" class="ad-btn ad-btn-secondary" @click="start">Réessayer</button>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>
      <p v-if="done" class="ad-alert ad-alert-ok" role="status">{{ done }}</p>

      <div class="ad-user-fields">
        <div class="ad-field" :class="{ 'has-error': errors.loyal_min_visits }">
          <label class="ad-label" for="b-loyal">Badge « Fidèle » à partir de</label>
          <div class="ad-input-wrap">
            <input
              id="b-loyal"
              v-model="loyal"
              class="ad-input"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              :aria-invalid="Boolean(errors.loyal_min_visits)"
              :aria-describedby="errors.loyal_min_visits ? 'b-loyal-error' : 'b-loyal-hint'"
            >
            <span class="ad-suffix" aria-hidden="true">passages</span>
          </div>
          <p v-if="errors.loyal_min_visits" id="b-loyal-error" class="ad-error" role="alert">{{ errors.loyal_min_visits }}</p>
          <p v-else id="b-loyal-hint" class="ad-hint">De {{ BADGE_LIMITS.min }} à {{ BADGE_LIMITS.max }}.</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.vip_min_visits }">
          <label class="ad-label" for="b-vip">Badge « VIP » à partir de</label>
          <div class="ad-input-wrap">
            <input
              id="b-vip"
              v-model="vip"
              class="ad-input"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              :aria-invalid="Boolean(errors.vip_min_visits)"
              :aria-describedby="errors.vip_min_visits ? 'b-vip-error' : 'b-vip-hint'"
            >
            <span class="ad-suffix" aria-hidden="true">passages</span>
          </div>
          <p v-if="errors.vip_min_visits" id="b-vip-error" class="ad-error" role="alert">{{ errors.vip_min_visits }}</p>
          <p v-else id="b-vip-hint" class="ad-hint">Doit être plus grand que pour « Fidèle ».</p>
        </div>
      </div>

      <section v-if="preview.length" class="ad-card ad-card-pad ad-badge-preview" aria-labelledby="b-preview-title">
        <h2 id="b-preview-title" class="ad-card-title">Ce que ça donne</h2>
        <ul class="ad-badge-preview-list">
          <li v-for="row in preview" :key="row.label">
            <strong>{{ row.label }}</strong>
            <span>{{ row.range }}</span>
          </li>
        </ul>
      </section>

      <p class="ad-hint">Les passages supprimés ne comptent plus : un client peut perdre son badge s’il repasse sous le seuil.</p>

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">{{ saving ? 'Enregistrement…' : 'Enregistrer' }}</button>
        <button type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="resetToStart">Remettre {{ DEFAULT_BADGE_SETTINGS.loyal_min_visits }} et {{ DEFAULT_BADGE_SETTINGS.vip_min_visits }}</button>
        <NuxtLink :to="adminPath('/clients')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>
  </div>
</template>
