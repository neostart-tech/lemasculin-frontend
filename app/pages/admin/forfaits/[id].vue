<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminPackageInput, AdminService, PackageFormErrors } from '~/types/admin'
import { mapPackageApiErrors, PACKAGE_LIMITS, validatePackageForm } from '~/utils/subscriptions'

definePageMeta({ layout: 'admin' })

const route = useRoute()
const router = useRouter()
const { user } = useAuth()
const { packages, services } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

const rawId = String(route.params.id)
const isNew = rawId === 'nouveau'
const packageId = isNew ? null : Number(rawId)
const invalidId = !isNew && (!Number.isInteger(packageId) || (packageId ?? 0) < 1)

useSeoMeta({ title: isNew ? 'Nouveau forfait' : 'Modifier un forfait' })

const isAdmin = computed(() => user.value?.role === 'admin')

const form = reactive({
  name: '',
  description: '',
  service_ids: [] as number[],
  sessions: '',
  validity_days: '',
  price: '',
  is_active: true,
  show_on_site: false
})

// Pas de limite de nombre : seul un forfait « En vente » peut être affiché sur le site.
const siteLocked = computed(() => !form.is_active)
const siteHint = computed(() => {
  if (!form.is_active) return 'Un forfait retiré de la vente n’est pas affiché sur le site.'
  return form.show_on_site
    ? 'Les visiteuses voient le nom, la description, les soins, le nombre de séances, la durée et le prix.'
    : 'Les visiteuses ne voient pas ce forfait sur le site.'
})

watch(() => form.is_active, (active) => {
  if (!active) form.show_on_site = false
})

const serviceList = ref<AdminService[]>([])
const errors = ref<PackageFormErrors>({})
const formError = ref('')
const loading = ref(isAdmin.value && !invalidId)
const loadFailed = ref(invalidId)
const saving = ref(false)
const packageName = ref('')
const initial = ref('')

const snapshot = () => JSON.stringify([form.name.trim(), form.description.trim(), [...form.service_ids].sort(), form.sessions.trim(), form.validity_days.trim(), form.price.trim(), form.is_active, form.show_on_site])
const dirty = computed(() => !loading.value && initial.value !== '' && snapshot() !== initial.value)
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

onMounted(async () => {
  if (!isAdmin.value || invalidId) return

  try {
    serviceList.value = (await services.list({ per_page: 100 })).data

    if (!isNew && packageId !== null) {
      const found = await packages.get(packageId)
      packageName.value = found.name
      form.name = found.name
      form.description = found.description
      form.service_ids = found.services.map(service => service.id)
      form.sessions = String(found.sessions)
      form.validity_days = String(found.validity_days)
      form.price = found.price === null ? '' : String(Number(found.price))
      form.is_active = found.is_active
      form.show_on_site = found.show_on_site

      // Un soin du forfait qui n'est plus dans la liste des soins reste affiché (et décochable).
      for (const service of found.services) {
        if (!serviceList.value.some(entry => entry.id === service.id)) {
          serviceList.value.push({ id: service.id, name: service.name, is_active: false } as AdminService)
        }
      }
    }
  } catch (error) {
    loadFailed.value = true
    formError.value = errorText(error, 'Ce forfait est introuvable.')
  } finally {
    loading.value = false
    initial.value = snapshot()
  }
})

// Une erreur disparaît dès que le champ est modifié.
for (const key of ['name', 'description', 'sessions', 'validity_days', 'price'] as const) {
  watch(() => form[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}

function isChosen(id: number) {
  return form.service_ids.includes(id)
}

function toggleService(id: number) {
  form.service_ids = isChosen(id) ? form.service_ids.filter(value => value !== id) : [...form.service_ids, id]
  if (errors.value.service_ids) errors.value = { ...errors.value, service_ids: undefined }
}

const FOCUS_ORDER: { key: keyof PackageFormErrors; id: string }[] = [
  { key: 'name', id: 'p-name' },
  { key: 'description', id: 'p-description' },
  { key: 'service_ids', id: 'p-services' },
  { key: 'sessions', id: 'p-sessions' },
  { key: 'validity_days', id: 'p-validity' },
  { key: 'price', id: 'p-price' },
  { key: 'show_on_site', id: 'p-site' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

function toInt(value: string): number {
  return Number(String(value).replace(/[\s  ]/g, ''))
}

async function submit() {
  if (saving.value) return
  formError.value = ''

  errors.value = validatePackageForm({
    name: form.name,
    description: form.description,
    service_ids: form.service_ids,
    sessions: form.sessions,
    validity_days: form.validity_days,
    price: form.price
  })

  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  const input: AdminPackageInput = {
    name: form.name.trim(),
    description: form.description.trim(),
    service_ids: form.service_ids,
    sessions: toInt(form.sessions),
    validity_days: toInt(form.validity_days),
    price: form.price.trim(),
    is_active: form.is_active,
    show_on_site: form.is_active && form.show_on_site
  }

  saving.value = true
  try {
    const saved = isNew || packageId === null ? await packages.create(input) : await packages.update(packageId, input)
    const label = saved?.name ?? input.name

    flash.value = isNew ? `Le forfait « ${label} » est créé.` : `Le forfait « ${label} » est enregistré.`
    allowLeave()
    await router.push(adminPath('/forfaits'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapPackageApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = errorText(error, 'Le forfait n’a pas pu être enregistré.')
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/forfaits')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les forfaits
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Catalogue</p>
        <h1 class="ad-title">
          <template v-if="isNew">Nouveau <em>forfait.</em></template>
          <template v-else>Modifier <em>le forfait.</em></template>
        </h1>
        <p v-if="!isNew && packageName" class="ad-lead">{{ packageName }}</p>
        <p v-else-if="isNew" class="ad-lead">Choisissez les soins, le nombre de séances et la durée de validité.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut créer et modifier les forfaits.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement du forfait…</p>

    <div v-else-if="loadFailed" class="ad-card ad-empty">
      <h2>Forfait introuvable.</h2>
      <p>{{ formError || 'Ce forfait n’existe pas ou a été supprimé.' }}</p>
      <NuxtLink :to="adminPath('/forfaits')" class="ad-btn ad-btn-secondary">Retour à la liste</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>
      <p v-if="!isNew" class="ad-alert ad-alert-ok" role="status">
        Si vous modifiez ce forfait, les abonnements déjà vendus ne changent pas.
      </p>

      <div class="ad-user-fields">
        <div class="ad-field" :class="{ 'has-error': errors.name }">
          <label class="ad-label" for="p-name">Nom du forfait</label>
          <input
            id="p-name"
            v-model="form.name"
            class="ad-input"
            type="text"
            autocomplete="off"
            :maxlength="PACKAGE_LIMITS.name + 20"
            :aria-invalid="Boolean(errors.name)"
            :aria-describedby="errors.name ? 'p-name-error' : undefined"
          >
          <p v-if="errors.name" id="p-name-error" class="ad-error" role="alert">{{ errors.name }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.description }">
          <label class="ad-label" for="p-description">Description <small>(facultatif ; affichée sur le site si le forfait y est affiché)</small></label>
          <textarea
            id="p-description"
            v-model="form.description"
            class="ad-textarea ad-textarea-short"
            :maxlength="PACKAGE_LIMITS.description + 20"
            :aria-invalid="Boolean(errors.description)"
            :aria-describedby="errors.description ? 'p-description-error' : undefined"
          />
          <p v-if="errors.description" id="p-description-error" class="ad-error" role="alert">{{ errors.description }}</p>
        </div>

        <fieldset class="ad-fieldset" :class="{ 'has-error': errors.service_ids }">
          <legend class="ad-label">Soins compris</legend>

          <p v-if="serviceList.length === 0" class="ad-hint">
            Aucun soin n’existe encore.
            <NuxtLink :to="adminPath('/soins/nouveau')">Créez d’abord un soin</NuxtLink>
            pour pouvoir l’ajouter à un forfait.
          </p>

          <div v-else id="p-services" class="ad-chips" role="group" aria-label="Soins compris dans le forfait" tabindex="-1">
            <button
              v-for="service in serviceList"
              :key="service.id"
              type="button"
              class="ad-chip"
              :class="{ 'is-active': isChosen(service.id) }"
              :aria-pressed="isChosen(service.id)"
              @click="toggleService(service.id)"
            >
              {{ service.name }}{{ service.is_active ? '' : ' (masqué)' }}
            </button>
          </div>

          <p v-if="errors.service_ids" class="ad-error" role="alert">{{ errors.service_ids }}</p>
          <p v-else class="ad-hint">
            Touchez les soins à inclure. Plusieurs soins peuvent être faits dans la même séance
            (par exemple coupe + barbe).
          </p>
        </fieldset>

        <div class="ad-grid-2">
          <div class="ad-field" :class="{ 'has-error': errors.sessions }">
            <label class="ad-label" for="p-sessions">Nombre de séances</label>
            <div class="ad-input-wrap">
              <input
                id="p-sessions"
                v-model="form.sessions"
                class="ad-input"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                :aria-invalid="Boolean(errors.sessions)"
                :aria-describedby="errors.sessions ? 'p-sessions-error' : 'p-sessions-hint'"
              >
              <span class="ad-suffix" aria-hidden="true">séances</span>
            </div>
            <p v-if="errors.sessions" id="p-sessions-error" class="ad-error" role="alert">{{ errors.sessions }}</p>
            <p v-else id="p-sessions-hint" class="ad-hint">Une séance = une venue du client, même avec plusieurs soins le même jour.</p>
          </div>

          <div class="ad-field" :class="{ 'has-error': errors.validity_days }">
            <label class="ad-label" for="p-validity">Valable pendant</label>
            <div class="ad-input-wrap">
              <input
                id="p-validity"
                v-model="form.validity_days"
                class="ad-input"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                :aria-invalid="Boolean(errors.validity_days)"
                :aria-describedby="errors.validity_days ? 'p-validity-error' : 'p-validity-hint'"
              >
              <span class="ad-suffix" aria-hidden="true">jours</span>
            </div>
            <p v-if="errors.validity_days" id="p-validity-error" class="ad-error" role="alert">{{ errors.validity_days }}</p>
            <p v-else id="p-validity-hint" class="ad-hint">Passé ce délai, les séances restantes ne sont plus utilisables.</p>
          </div>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.price }">
          <label class="ad-label" for="p-price">Prix <small>(facultatif)</small></label>
          <div class="ad-input-wrap">
            <input
              id="p-price"
              v-model="form.price"
              class="ad-input"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              :aria-invalid="Boolean(errors.price)"
              :aria-describedby="errors.price ? 'p-price-error' : 'p-price-hint'"
            >
            <span class="ad-suffix" aria-hidden="true">F CFA</span>
          </div>
          <p v-if="errors.price" id="p-price-error" class="ad-error" role="alert">{{ errors.price }}</p>
          <p v-else id="p-price-hint" class="ad-hint">Vide : vous indiquerez le prix à chaque vente.</p>
        </div>

        <label class="ad-switch">
          <span class="ad-switch-text">
            <strong>En vente</strong>
            <small>{{ form.is_active ? 'Vous pouvez vendre ce forfait à un client.' : 'Retiré de la vente : on ne peut plus le vendre. Les abonnements déjà vendus continuent.' }}</small>
          </span>
          <input v-model="form.is_active" type="checkbox">
          <span class="ad-switch-track" aria-hidden="true" />
        </label>

        <div class="ad-field" :class="{ 'has-error': errors.show_on_site }">
          <label class="ad-switch" :class="{ 'is-disabled': siteLocked }">
            <span class="ad-switch-text">
              <strong>Afficher sur le site</strong>
              <small id="p-site-hint">{{ siteHint }}</small>
            </span>
            <input id="p-site" v-model="form.show_on_site" type="checkbox" :disabled="siteLocked" aria-describedby="p-site-hint">
            <span class="ad-switch-track" aria-hidden="true" />
          </label>
          <p v-if="errors.show_on_site" class="ad-error" role="alert">{{ errors.show_on_site }}</p>
        </div>
      </div>

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Enregistrement…' : isNew ? 'Créer le forfait' : 'Enregistrer' }}
        </button>
        <NuxtLink :to="adminPath('/forfaits')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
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
