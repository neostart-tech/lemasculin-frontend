<script setup lang="ts">
import { INTEGRATION_CATEGORIES, integrationCategory } from '~/data/integrations'
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminIntegration, IntegrationCategory } from '~/types/admin'
import {
  categoryLabel,
  checkLabel,
  environmentLabel,
  formatCheckDate,
  integrationToForm,
  integrationTestBody,
  matchesIntegration,
  providerLabel,
  sortIntegrations
} from '~/utils/integrations'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Services connectés' })

const { can } = useAuth()
const { integrations } = useAdminApi()

// Super administrateur seulement. La vraie protection reste côté API (403).
const allowed = computed(() => can('integrations'))

// Message laissé par une autre page (par exemple « Service enregistré »), affiché une seule fois.
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const items = ref<AdminIntegration[]>([])
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)
const search = ref('')
const category = ref<IntegrationCategory | ''>('')

const sorted = computed(() => sortIntegrations(items.value))
const shown = computed(() => sorted.value.filter(item => (!category.value || item.category === category.value) && matchesIntegration(item, search.value)))
const activeCount = computed(() => items.value.filter(item => item.is_active).length)

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    items.value = await integrations.list()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les services connectés ne peuvent pas être chargés.'
  } finally {
    loading.value = false
  }
}

function stopsOf(item: AdminIntegration): string {
  return integrationCategory(item.category)?.stops ?? ''
}

/* ---------- Activer / désactiver ---------- */

const deactivating = ref<AdminIntegration | null>(null)
const keepActiveButton = ref<HTMLButtonElement | null>(null)
let deactivateTrigger: HTMLElement | null = null

async function setActive(item: AdminIntegration, active: boolean) {
  if (busyId.value !== null) return

  busyId.value = item.id
  actionError.value = ''
  notice.value = ''

  try {
    await integrations.update(item.id, { is_active: active })
    items.value = await integrations.list()
    notice.value = active ? `Le service « ${item.name} » est activé.` : `Le service « ${item.name} » est désactivé.`
  } catch (error) {
    items.value = await integrations.list().catch(() => items.value)
    const detail = error instanceof AdminApiError ? (error.fieldErrors.is_active?.[0] ?? error.message) : ''
    actionError.value = `Le service « ${item.name} » n’a pas pu être ${active ? 'activé' : 'désactivé'}. ${detail}`.trim()
  } finally {
    busyId.value = null
  }
}

function askToggle(item: AdminIntegration, event: Event) {
  // Désactiver coupe une fonction du site : on demande confirmation. Activer est immédiat.
  if (item.is_active) {
    deactivateTrigger = event.currentTarget as HTMLElement
    deactivating.value = item
    nextTick(() => keepActiveButton.value?.focus())
    return
  }

  void setActive(item, true)
}

function closeDeactivate() {
  deactivating.value = null
  nextTick(() => deactivateTrigger?.focus())
}

async function confirmDeactivate() {
  const item = deactivating.value
  if (!item) return
  deactivating.value = null
  await setActive(item, false)
}

/* ---------- Tester ---------- */

async function runTest(item: AdminIntegration) {
  if (busyId.value !== null) return

  busyId.value = item.id
  actionError.value = ''
  notice.value = ''

  try {
    const result = await integrations.test(integrationTestBody(integrationToForm(item), item.id))

    if (result.demo) notice.value = result.message
    else if (result.ok) notice.value = `Connexion réussie pour « ${item.name} ». ${result.message}`
    else actionError.value = `La connexion de « ${item.name} » a échoué. ${result.message}`

    if (!result.demo) items.value = await integrations.list().catch(() => items.value)
  } catch (error) {
    actionError.value = `Le test de « ${item.name} » n’a pas pu être fait. ${error instanceof Error ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }
}

/* ---------- Supprimer ---------- */

const removing = ref<AdminIntegration | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(item: AdminIntegration, event: Event) {
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = item
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  removing.value = null
  nextTick(() => removeTrigger?.focus())
}

async function doRemove() {
  const item = removing.value
  if (!item || busyId.value !== null) return

  busyId.value = item.id
  actionError.value = ''
  notice.value = ''
  removing.value = null

  try {
    await integrations.remove(item.id)
    items.value = await integrations.list()
    notice.value = `Le service « ${item.name} » est supprimé.`
  } catch (error) {
    actionError.value = `Le service « ${item.name} » n’a pas pu être supprimé. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.getElementById('int-title')?.focus()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (removing.value) closeRemove()
  else if (deactivating.value) closeDeactivate()
}

onMounted(() => {
  window.addEventListener('keydown', closeOnEscape)
  if (allowed.value) void load()
  else loading.value = false
})
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Équipe</p>
        <h1 id="int-title" class="ad-title" tabindex="-1">Services <em>connectés.</em></h1>
        <p class="ad-lead">Les services extérieurs utilisés par le site.</p>
      </div>
      <NuxtLink v-if="allowed" :to="adminPath('/integrations/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Ajouter un service
      </NuxtLink>
    </header>

    <div v-if="!allowed" class="ad-card ad-empty">
      <h2>Réservé au super administrateur</h2>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement des services…</p>

    <div v-else-if="errorMessage" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>
      <div>
        <button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button>
      </div>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="actionError" class="ad-alert ad-alert-error" role="alert">{{ actionError }}</p>

      <div v-if="items.length === 0" class="ad-card ad-empty" data-testid="int-empty">
        <h2>Aucun service connecté</h2>
        <NuxtLink :to="adminPath('/integrations/nouveau')" class="ad-btn ad-btn-primary">Ajouter un service</NuxtLink>
      </div>

      <section v-else class="ad-card ad-users" aria-label="Liste des services connectés">
        <div class="ad-toolbar">
          <label class="ad-search">
            <span class="ad-sr-label">Rechercher un service</span>
            <AdminIcon name="search" :size="18" />
            <input v-model="search" type="search" class="ad-input" placeholder="Rechercher un service" autocomplete="off">
          </label>

          <label>
            <span class="ad-sr-label">Filtrer par catégorie</span>
            <select v-model="category" class="ad-select">
              <option value="">Toutes les catégories</option>
              <option v-for="option in INTEGRATION_CATEGORIES" :key="option.id" :value="option.id">{{ option.label }}</option>
            </select>
          </label>
        </div>

        <p class="ad-hint ad-count" role="status">
          {{ shown.length }} service{{ shown.length > 1 ? 's' : '' }} affiché{{ shown.length > 1 ? 's' : '' }} sur {{ items.length }} · {{ activeCount }} actif{{ activeCount > 1 ? 's' : '' }}
        </p>

        <p v-if="shown.length === 0" class="ad-hint ad-msgs-none">Aucun service ne correspond.</p>

        <div v-else class="ad-table-wrap">
          <table class="ad-table ad-int-table">
            <thead>
              <tr>
                <th scope="col">Service</th>
                <th scope="col">Catégorie</th>
                <th scope="col">État</th>
                <th scope="col">Dernière vérification</th>
                <th scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="item in shown" :key="item.id" :class="{ 'is-off': !item.is_active }" :data-testid="`int-row-${item.id}`">
                <td class="ad-cell-full">
                  <div class="ad-user-cell">
                    <strong>{{ item.name }}</strong>
                    <small v-if="providerLabel(item.provider).toLowerCase() !== item.name.toLowerCase() || item.description">
                      <template v-if="providerLabel(item.provider).toLowerCase() !== item.name.toLowerCase()">{{ providerLabel(item.provider) }}</template>
                      <template v-if="providerLabel(item.provider).toLowerCase() !== item.name.toLowerCase() && item.description"> · </template>
                      <template v-if="item.description">{{ item.description }}</template>
                    </small>
                  </div>
                </td>

                <td data-label="Catégorie">
                  <div class="ad-int-tags">
                    <span class="ad-tag">{{ categoryLabel(item.category) }}</span>
                    <span class="ad-tag" :class="{ 'ad-tag-role': item.environment === 'production' }">{{ environmentLabel(item.environment) }}</span>
                  </div>
                </td>

                <td data-label="État">
                  <span class="ad-badge" :class="item.is_active ? 'ad-badge-ok' : 'ad-badge-off'">{{ item.is_active ? 'Actif' : 'Inactif' }}</span>
                </td>

                <td data-label="Dernière vérification">
                  <div class="ad-int-check">
                    <small v-if="item.last_check_at" class="ad-hint">{{ formatCheckDate(item.last_check_at) }}</small>
                    <span
                      class="ad-int-status"
                      :class="{ 'is-ok': item.last_check_status === 'ok', 'is-failed': item.last_check_status === 'failed' }"
                      :title="item.last_check_message || undefined"
                    >
                      <AdminIcon v-if="item.last_check_status === 'ok'" name="check" :size="14" />
                      {{ checkLabel(item.last_check_status) }}
                    </span>
                  </div>
                </td>

                <td class="ad-cell-full ad-right">
                  <div class="ad-actions ad-int-actions">
                    <NuxtLink
                      :to="adminPath(`/integrations/${item.id}`)"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :aria-label="`Modifier le service ${item.name}`"
                    >
                      <AdminIcon name="edit" :size="16" />
                      Modifier
                    </NuxtLink>
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId !== null"
                      :aria-label="`Tester la connexion de ${item.name}`"
                      @click="runTest(item)"
                    >
                      <AdminIcon name="plug" :size="16" />
                      {{ busyId === item.id ? 'Test…' : 'Tester' }}
                    </button>
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId !== null"
                      :aria-label="`${item.is_active ? 'Désactiver' : 'Activer'} le service ${item.name}`"
                      @click="askToggle(item, $event)"
                    >
                      {{ item.is_active ? 'Désactiver' : 'Activer' }}
                    </button>
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId !== null"
                      :aria-label="`Supprimer le service ${item.name}`"
                      @click="askRemove(item, $event)"
                    >
                      <AdminIcon name="trash" :size="16" />
                      Supprimer
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <div v-if="deactivating" class="ad-modal-back" @click.self="closeDeactivate">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-off-title">
        <h2 id="ad-off-title">Désactiver ce service ?</h2>
        <p>
          « {{ deactivating.name }} » sera désactivé. {{ stopsOf(deactivating) }}
        </p>
        <div class="ad-modal-actions">
          <button ref="keepActiveButton" type="button" class="ad-btn ad-btn-secondary" @click="closeDeactivate">Garder actif</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="confirmDeactivate">Désactiver</button>
        </div>
      </div>
    </div>

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer ce service ?</h2>
        <p>
          « {{ removing.name }} » sera supprimé définitivement, clés comprises. <template v-if="removing.is_active">{{ stopsOf(removing) }}</template>
        </p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder le service</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>
