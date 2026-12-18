<script setup lang="ts">
import { permissionLabel } from '~/data/permissions'
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminRole } from '~/types/admin'
import { roleLevelLabel, sortRoles } from '~/utils/roles'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Rôles' })

const { can } = useAuth()
const { roles } = useAdminApi()

// Super administrateur seulement. La vraie protection reste côté API (403).
const allowed = computed(() => can('roles'))

// Message laissé par une autre page (par exemple « Rôle créé »), affiché une seule fois.
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const items = ref<AdminRole[]>([])
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)

const sorted = computed(() => sortRoles(items.value))
const activeCount = computed(() => items.value.filter(role => role.is_active).length)

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    items.value = await roles.list()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les rôles ne peuvent pas être chargés.'
  } finally {
    loading.value = false
  }
}

/** « Rendez-vous, Clients +3 » : les premières permissions, pour une ligne de liste. */
function accessSummary(role: AdminRole, max = 3): string {
  if (role.is_system && role.level === 'admin') return 'Toute la gestion, sauf les rôles'
  const labels = role.permissions.map(permissionLabel)
  const more = labels.length - max
  return `${labels.slice(0, max).join(', ')}${more > 0 ? ` +${more}` : ''}`
}

/* ---------- Activer / désactiver ---------- */

const deactivating = ref<AdminRole | null>(null)
const keepActiveButton = ref<HTMLButtonElement | null>(null)
let deactivateTrigger: HTMLElement | null = null

async function setActive(role: AdminRole, active: boolean) {
  if (busyId.value !== null) return

  busyId.value = role.id
  actionError.value = ''
  notice.value = ''

  try {
    await roles.update(role.id, { is_active: active })
    items.value = await roles.list()
    notice.value = active ? `Le rôle « ${role.name} » est activé.` : `Le rôle « ${role.name} » est désactivé.`
  } catch (error) {
    // La liste est relue : l'interrupteur revient à l'état réel.
    items.value = await roles.list().catch(() => items.value)
    actionError.value = `Le rôle « ${role.name} » n’a pas pu être ${active ? 'activé' : 'désactivé'}. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }
}

function onToggle(role: AdminRole, event: Event) {
  const input = event.target as HTMLInputElement
  const wanted = input.checked

  // Désactiver coupe l'accès de personnes : on demande confirmation s'il y en a. Réactiver est immédiat.
  if (!wanted && role.users_count > 0) {
    input.checked = true
    deactivateTrigger = input
    deactivating.value = role
    nextTick(() => keepActiveButton.value?.focus())
    return
  }

  void setActive(role, wanted)
}

function closeDeactivate() {
  deactivating.value = null
  nextTick(() => deactivateTrigger?.focus())
}

async function confirmDeactivate() {
  const role = deactivating.value
  if (!role) return
  deactivating.value = null
  await setActive(role, false)
}

/* ---------- Supprimer ---------- */

const removing = ref<AdminRole | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(role: AdminRole, event: Event) {
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = role
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  removing.value = null
  nextTick(() => removeTrigger?.focus())
}

async function doRemove() {
  const role = removing.value
  if (!role || busyId.value !== null) return

  busyId.value = role.id
  actionError.value = ''
  notice.value = ''
  removing.value = null

  try {
    await roles.remove(role.id)
    items.value = await roles.list()
    notice.value = `Le rôle « ${role.name} » est supprimé.`
  } catch (error) {
    actionError.value = `Le rôle « ${role.name} » n’a pas pu être supprimé. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.getElementById('rol-title')?.focus()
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
        <h1 id="rol-title" class="ad-title" tabindex="-1">Vos <em>rôles.</em></h1>
        <p class="ad-lead">Ce que chaque rôle peut ouvrir dans l’administration. Attribuez-les depuis la page des comptes.</p>
      </div>
      <NuxtLink v-if="allowed" :to="adminPath('/roles/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Nouveau rôle
      </NuxtLink>
    </header>

    <div v-if="!allowed" class="ad-card ad-empty">
      <h2>Réservé au super administrateur</h2>
      <p>Seul le super administrateur peut créer, activer ou désactiver les rôles.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement des rôles…</p>

    <div v-else-if="errorMessage" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>
      <div>
        <button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button>
      </div>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="actionError" class="ad-alert ad-alert-error" role="alert">{{ actionError }}</p>

      <section class="ad-card ad-users" aria-label="Liste des rôles">
        <p class="ad-hint ad-count" role="status">
          {{ items.length }} rôle{{ items.length > 1 ? 's' : '' }} · {{ activeCount }} actif{{ activeCount > 1 ? 's' : '' }}
        </p>

        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Rôle</th>
                <th scope="col">Peut ouvrir</th>
                <th scope="col">Comptes</th>
                <th scope="col">État</th>
                <th scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="role in sorted" :key="role.id" :class="{ 'is-off': !role.is_active }">
                <td class="ad-cell-full">
                  <div class="ad-user-cell">
                    <strong>
                      {{ role.name }}
                      <span class="ad-tag" :class="{ 'ad-tag-role': role.level === 'admin' }">{{ roleLevelLabel(role.level) }}</span>
                      <span v-if="role.is_system" class="ad-tag">De départ</span>
                    </strong>
                    <small v-if="role.description">{{ role.description }}</small>
                  </div>
                </td>

                <td data-label="Peut ouvrir">
                  <small class="ad-role-access">{{ accessSummary(role) }}</small>
                </td>

                <td data-label="Comptes">{{ role.users_count }}</td>

                <td data-label="État">
                  <label class="ad-switch ad-switch-bare" :class="{ 'is-disabled': role.is_system || busyId !== null }">
                    <input
                      type="checkbox"
                      role="switch"
                      :checked="role.is_active"
                      :disabled="role.is_system || busyId !== null"
                      :aria-label="`${role.is_active ? 'Désactiver' : 'Activer'} le rôle ${role.name}`"
                      @change="onToggle(role, $event)"
                    >
                    <span class="ad-switch-track" aria-hidden="true" />
                    <span class="ad-switch-text">{{ role.is_active ? 'Actif' : 'Désactivé' }}</span>
                  </label>
                </td>

                <td class="ad-cell-full ad-right">
                  <div class="ad-actions">
                    <NuxtLink
                      :to="adminPath(`/roles/${role.id}`)"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :aria-label="`${role.is_system ? 'Voir' : 'Modifier'} le rôle ${role.name}`"
                    >
                      <AdminIcon :name="role.is_system ? 'eye' : 'edit'" :size="16" />
                      {{ role.is_system ? 'Voir' : 'Modifier' }}
                    </NuxtLink>
                    <button
                      v-if="!role.is_system"
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId !== null"
                      :aria-label="`Supprimer le rôle ${role.name}`"
                      @click="askRemove(role, $event)"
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
        <h2 id="ad-off-title">Désactiver ce rôle ?</h2>
        <p>
          {{ deactivating.users_count }} compte{{ deactivating.users_count > 1 ? 's' : '' }} ayant le rôle « {{ deactivating.name }} »
          n’accéder{{ deactivating.users_count > 1 ? 'ont' : 'a' }} plus à l’administration jusqu’à sa réactivation. Les comptes et les données restent.
        </p>
        <div class="ad-modal-actions">
          <button ref="keepActiveButton" type="button" class="ad-btn ad-btn-secondary" @click="closeDeactivate">Garder actif</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="confirmDeactivate">Désactiver</button>
        </div>
      </div>
    </div>

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer ce rôle ?</h2>
        <p>Le rôle « {{ removing.name }} » sera supprimé. Cette action est définitive.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder le rôle</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>
