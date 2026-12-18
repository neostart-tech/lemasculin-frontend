<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminUser } from '~/types/admin'
import { sameEmail, sortUsers, userRoleName, userWorkSummary } from '~/utils/users'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Utilisateurs' })

const { user, can } = useAuth()
const { users, services } = useAdminApi()

// Gérance avec la permission « comptes de l'équipe ». La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin' && can('users'))

// Message laissé par une autre page (par exemple « Compte créé »), affiché une seule fois.
const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const items = ref<AdminUser[]>([])
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)

const sorted = computed(() => sortUsers(items.value))
const adminCount = computed(() => items.value.filter(account => account.role === 'admin').length)

/** C'est le compte de la personne connecté. */
function isMe(account: AdminUser): boolean {
  const me = user.value
  if (!me) return false
  return (me.id > 0 && account.id === me.id) || sameEmail(account.email, me.email)
}

// Noms des soins (pour « Coiffeur · Coupe, Barbe »). Une panne ici n'empêche pas d'afficher les comptes.
const serviceNames = ref(new Map<number, string>())

async function loadServiceNames() {
  try {
    const list = (await services.list({ per_page: 100 })).data
    serviceNames.value = new Map(list.map(service => [service.id, service.name]))
  } catch {
    serviceNames.value = new Map()
  }
}

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    const [list] = await Promise.all([users.list(), loadServiceNames()])
    items.value = list
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les comptes ne peuvent pas être chargés.'
  } finally {
    loading.value = false
  }
}

/* ---------- Supprimer ---------- */

const removing = ref<AdminUser | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(account: AdminUser, event: Event) {
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = account
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  removing.value = null
  nextTick(() => removeTrigger?.focus())
}

async function doRemove() {
  const account = removing.value
  if (!account || busyId.value !== null) return

  busyId.value = account.id
  actionError.value = ''
  notice.value = ''
  removing.value = null

  try {
    await users.remove(account.id)
    items.value = await users.list()
    notice.value = `Le compte de ${account.name} est supprimé.`
  } catch (error) {
    actionError.value = `Le compte de ${account.name} n’a pas pu être supprimé. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.getElementById('usr-title')?.focus()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && removing.value) closeRemove()
}

onMounted(() => {
  window.addEventListener('keydown', closeOnEscape)
  if (isAdmin.value) void load()
  else loading.value = false
})
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Équipe</p>
        <h1 id="usr-title" class="ad-title" tabindex="-1">Vos <em>utilisateurs.</em></h1>
        <p class="ad-lead">Les comptes qui se connectent à l’admin.</p>
      </div>
      <NuxtLink v-if="isAdmin" :to="adminPath('/utilisateurs/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Nouveau compte
      </NuxtLink>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Accès réservé</h2>
      <p>Votre rôle ne permet pas de gérer les comptes de l’équipe.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement des comptes…</p>

    <div v-else-if="errorMessage" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>
      <div>
        <button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button>
      </div>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="actionError" class="ad-alert ad-alert-error" role="alert">{{ actionError }}</p>

      <div v-if="items.length === 0" class="ad-card ad-empty">
        <h2>Aucun compte</h2>
        <p>Créez le premier compte de l’équipe.</p>
        <NuxtLink :to="adminPath('/utilisateurs/nouveau')" class="ad-btn ad-btn-primary">Nouveau compte</NuxtLink>
      </div>

      <section v-else class="ad-card ad-users" aria-label="Liste des comptes">
        <p class="ad-hint ad-count" role="status">
          {{ items.length }} compte{{ items.length > 1 ? 's' : '' }} · {{ adminCount }} gérant{{ adminCount > 1 ? 's' : '' }}
        </p>

        <div class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Compte</th>
                <th scope="col">Rôle et poste</th>
                <th scope="col" class="ad-right">Actions</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="account in sorted" :key="account.id">
                <td class="ad-cell-full">
                  <div class="ad-user-cell">
                    <strong>
                      {{ account.name }}
                      <span v-if="isMe(account)" class="ad-tag">Vous</span>
                    </strong>
                    <small>{{ account.email }}</small>
                  </div>
                </td>

                <td data-label="Rôle et poste">
                  <div class="ad-user-cell">
                    <span class="ad-tag" :class="{ 'ad-tag-role': account.role === 'admin' }">{{ userRoleName(account) }}</span>
                    <span v-if="account.role_active === false" class="ad-tag ad-tag-off">Rôle désactivé</span>
                    <strong v-if="userWorkSummary(account, serviceNames).title" class="ad-user-job">{{ userWorkSummary(account, serviceNames).title }}</strong>
                    <small v-if="userWorkSummary(account, serviceNames).services">{{ userWorkSummary(account, serviceNames).services }}</small>
                    <small v-if="!userWorkSummary(account, serviceNames).title && !userWorkSummary(account, serviceNames).services">
                      Poste non précisé —
                      <NuxtLink :to="adminPath(`/utilisateurs/${account.id}`)">préciser</NuxtLink>
                    </small>
                  </div>
                </td>

                <td class="ad-cell-full ad-right">
                  <div class="ad-actions">
                    <NuxtLink
                      :to="adminPath(`/utilisateurs/${account.id}`)"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :aria-label="`Modifier le compte de ${account.name}`"
                    >
                      <AdminIcon name="edit" :size="16" />
                      Modifier
                    </NuxtLink>
                    <button
                      v-if="!isMe(account) && !account.is_super_admin"
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId !== null"
                      :aria-label="`Supprimer le compte de ${account.name}`"
                      @click="askRemove(account, $event)"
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

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer ce compte ?</h2>
        <p>{{ removing.name }} ne pourra plus se connecter. Cette action est définitive.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder le compte</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>
