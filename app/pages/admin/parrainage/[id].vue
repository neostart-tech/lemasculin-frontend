<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminReferralTier, ReferralDiscountKind, ReferralTierErrors } from '~/types/admin'
import { DISCOUNT_KINDS, mapTierApiErrors, TIER_LIMITS, tierThreshold, validateTierForm } from '~/utils/referral'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { referral } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

const rawId = String(route.params.id)
const isNew = rawId === 'nouveau'
const tierId = isNew ? null : Number(rawId)
const invalidId = !isNew && (!Number.isInteger(tierId) || (tierId ?? 0) < 1)

useSeoMeta({ title: isNew ? 'Nouveau palier' : 'Modifier un palier' })

const isAdmin = computed(() => user.value?.role === 'admin')

const form = reactive({ referrals_required: '', kind: 'percent' as ReferralDiscountKind, value: '' })
const tiers = ref<AdminReferralTier[]>([])
const errors = ref<ReferralTierErrors>({})
const formError = ref('')
const loading = ref(isAdmin.value && !invalidId)
const loadFailed = ref(invalidId)
const saving = ref(false)
const initial = ref('')

const snapshot = () => JSON.stringify([form.referrals_required.trim(), form.kind, form.value.trim()])
const dirty = computed(() => !loading.value && initial.value !== '' && snapshot() !== initial.value)
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

onMounted(async () => {
  if (!isAdmin.value || invalidId) return

  try {
    tiers.value = await referral.listTiers()

    if (!isNew) {
      const found = tiers.value.find(tier => tier.id === tierId)
      if (!found) {
        loadFailed.value = true
        formError.value = 'Ce palier n’existe pas ou a été supprimé.'
      } else {
        form.referrals_required = String(found.referrals_required)
        form.kind = found.kind
        form.value = String(found.value)
      }
    }
  } catch (error) {
    loadFailed.value = true
    formError.value = errorText(error, 'Ce palier ne peut pas être chargé pour le moment.')
  } finally {
    loading.value = false
    initial.value = snapshot()
  }
})

for (const key of ['referrals_required', 'value'] as const) {
  watch(() => form[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}

watch(() => form.kind, () => {
  errors.value = { ...errors.value, kind: undefined, value: undefined }
})

const valueSuffix = computed(() => (form.kind === 'percent' ? '%' : 'F CFA'))
const valueHint = computed(() => (form.kind === 'percent'
  ? `Entre 1 et ${TIER_LIMITS.percent_max}. Calculé sur le prix du soin.`
  : 'Somme retirée du prix du soin (jamais plus que le prix du soin).'))

const FOCUS_ORDER: { key: keyof ReferralTierErrors; id: string }[] = [
  { key: 'referrals_required', id: 't-required' },
  { key: 'kind', id: 't-kind-percent' },
  { key: 'value', id: 't-value' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

async function submit() {
  if (saving.value) return
  formError.value = ''

  errors.value = validateTierForm({ referrals_required: form.referrals_required, kind: form.kind, value: form.value }, tiers.value, tierId ?? 0)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  const input = {
    referrals_required: Number(form.referrals_required.replace(/[\s  ]/g, '')),
    kind: form.kind,
    value: Number(form.value.replace(/[\s  ]/g, ''))
  }

  saving.value = true
  try {
    const saved = isNew || tierId === null ? await referral.createTier(input) : await referral.updateTier(tierId, input)
    flash.value = isNew ? `Le palier « ${tierThreshold(saved)} » est créé.` : `Le palier « ${tierThreshold(saved)} » est enregistré.`
    allowLeave()
    await router.push(adminPath('/parrainage'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapTierApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = errorText(error, 'Le palier n’a pas pu être enregistré.')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/parrainage')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les paliers
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title">
          <template v-if="isNew">Nouveau <em>palier.</em></template>
          <template v-else>Modifier <em>le palier.</em></template>
        </h1>
        <p class="ad-lead">Combien de clients parrainés donnent droit à quelle réduction.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut créer et modifier les paliers.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement du palier…</p>

    <div v-else-if="loadFailed" class="ad-card ad-empty">
      <h2>Palier introuvable.</h2>
      <p>{{ formError || 'Ce palier n’existe pas ou a été supprimé.' }}</p>
      <NuxtLink :to="adminPath('/parrainage')" class="ad-btn ad-btn-secondary">Retour à la liste</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>
      <p v-if="!isNew" class="ad-alert ad-alert-ok" role="status">
        Si vous modifiez ce palier, les réductions déjà utilisées ne changent pas. Celles qui n’ont pas encore servi prennent la nouvelle valeur.
      </p>

      <div class="ad-user-fields">
        <div class="ad-field" :class="{ 'has-error': errors.referrals_required }">
          <label class="ad-label" for="t-required">Nombre de clients parrainés</label>
          <div class="ad-input-wrap">
            <input
              id="t-required"
              v-model="form.referrals_required"
              class="ad-input"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              :aria-invalid="Boolean(errors.referrals_required)"
              :aria-describedby="errors.referrals_required ? 't-required-error' : 't-required-hint'"
            >
            <span class="ad-suffix" aria-hidden="true">clients</span>
          </div>
          <p v-if="errors.referrals_required" id="t-required-error" class="ad-error" role="alert">{{ errors.referrals_required }}</p>
          <p v-else id="t-required-hint" class="ad-hint">Un client parrainé compte dès son premier passage.</p>
        </div>

        <fieldset class="ad-fieldset ad-sub-pick" :class="{ 'has-error': errors.kind }">
          <legend class="ad-label">Type de réduction</legend>

          <label v-for="kind in DISCOUNT_KINDS" :key="kind.id" class="ad-sub-option">
            <input :id="`t-kind-${kind.id}`" v-model="form.kind" type="radio" name="t-kind" :value="kind.id">
            <span>
              <strong>{{ kind.label }}</strong>
              <small>{{ kind.id === 'percent' ? 'Une part du prix du soin (par exemple la moitié).' : 'Une somme fixe retirée du prix du soin.' }}</small>
            </span>
          </label>

          <p v-if="errors.kind" class="ad-error" role="alert">{{ errors.kind }}</p>
        </fieldset>

        <div class="ad-field" :class="{ 'has-error': errors.value }">
          <label class="ad-label" for="t-value">Réduction</label>
          <div class="ad-input-wrap">
            <input
              id="t-value"
              v-model="form.value"
              class="ad-input"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              :aria-invalid="Boolean(errors.value)"
              :aria-describedby="errors.value ? 't-value-error' : 't-value-hint'"
            >
            <span class="ad-suffix" aria-hidden="true">{{ valueSuffix }}</span>
          </div>
          <p v-if="errors.value" id="t-value-error" class="ad-error" role="alert">{{ errors.value }}</p>
          <p v-else id="t-value-hint" class="ad-hint">{{ valueHint }}</p>
        </div>
      </div>

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Enregistrement…' : isNew ? 'Créer le palier' : 'Enregistrer' }}
        </button>
        <NuxtLink :to="adminPath('/parrainage')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Vos changements ne sont pas enregistrés. Si vous quittez, ils seront perdus.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>
