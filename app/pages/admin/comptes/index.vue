<script setup lang="ts">
import { AccountApiError, useAdminAccountsApi } from '~/services/account-api'
import type { AdminAccountRow } from '~/types/account'
import { formatReviewDate } from '~/utils/reviews'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Comptes en ligne' })

/**
 * Comptes créés par les clients sur le site (gérant seulement).
 * On ne montre que ce qui sert à les reconnaître : nom, e-mail, numéro, date d'inscription, fiche client reliée, accès actif ou non.
 * Jamais de mot de passe, d'adresse de livraison ni de commandes ici : ces informations restent sur la fiche du client.
 */
const { user } = useAuth()
const accounts = useAdminAccountsApi()

const isAdmin = computed(() => user.value?.role === 'admin')

type Filter = 'all' | 'unlinked' | 'inactive'
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'unlinked', label: 'Fiche à relier' },
  { id: 'inactive', label: 'Désactivés' }
]

const items = ref<AdminAccountRow[]>([])
const loading = ref(true)
const errorMessage = ref('')
const notice = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)
const filter = ref<Filter>('all')
const search = ref('')

const needle = computed(() => search.value.trim().toLocaleLowerCase('fr-FR'))
const shown = computed(() => items.value.filter((item) => {
  if (filter.value === 'unlinked' && item.client_id !== null) return false
  if (filter.value === 'inactive' && item.active) return false
  if (!needle.value) return true
  return [item.name, item.email, item.phone, item.client_name].some(value => value.toLocaleLowerCase('fr-FR').includes(needle.value))
}))

function countFor(id: Filter): number {
  if (id === 'unlinked') return items.value.filter(item => item.client_id === null).length
  if (id === 'inactive') return items.value.filter(item => !item.active).length
  return items.value.length
}

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    items.value = await accounts.list()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les comptes en ligne ne peuvent pas être chargés.'
  } finally {
    loading.value = false
  }
}

async function toggleActive(item: AdminAccountRow) {
  if (busyId.value !== null) return

  busyId.value = item.id
  actionError.value = ''
  notice.value = ''

  try {
    await accounts.setActive(item.id, !item.active)
    items.value = await accounts.list()
    notice.value = item.active ? `L’accès de ${item.name} est désactivé.` : `L’accès de ${item.name} est réactivé.`
  } catch (error) {
    actionError.value = `L’accès n’a pas pu être modifié. ${error instanceof AccountApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }
}

onMounted(() => {
  if (isAdmin.value) void load()
  else loading.value = false
})
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Clients</p>
        <h1 class="ad-title">Comptes <em>en ligne.</em></h1>
        <p class="ad-lead">Les clients qui ont créé un compte sur le site, et la fiche client à laquelle chacun est relié.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut voir les comptes créés sur le site.</p>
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
        <h2>Aucun compte pour l’instant</h2>
        <p>Les clients qui créent un compte sur le site apparaîtront ici.</p>
      </div>

      <section v-else class="ad-card ad-accounts" aria-label="Liste des comptes en ligne">
        <div class="ad-msgs-top">
          <label class="ad-accounts-search">
            <span class="ad-sr-label">Rechercher un compte</span>
            <input v-model="search" type="search" class="ad-input" placeholder="Rechercher un nom, une adresse e-mail ou un numéro" autocomplete="off">
          </label>

          <div class="ad-chips" role="group" aria-label="Filtrer les comptes">
            <button
              v-for="option in FILTERS"
              :key="option.id"
              type="button"
              class="ad-chip"
              :class="{ 'is-active': filter === option.id }"
              :aria-pressed="filter === option.id"
              @click="filter = option.id"
            >
              {{ option.label }} <span class="ad-msgs-n">{{ countFor(option.id) }}</span>
            </button>
          </div>

          <p class="ad-hint ad-count" role="status">
            {{ shown.length }} compte{{ shown.length > 1 ? 's' : '' }} affiché{{ shown.length > 1 ? 's' : '' }} sur {{ items.length }}
          </p>
        </div>

        <p v-if="shown.length === 0" class="ad-hint ad-msgs-none">Aucun compte ne correspond.</p>

        <div v-else class="ad-table-wrap">
          <table class="ad-table">
            <thead>
              <tr>
                <th scope="col">Compte</th>
                <th scope="col">Inscrit le</th>
                <th scope="col">Fiche client</th>
                <th scope="col" class="ad-right">Accès</th>
              </tr>
            </thead>

            <tbody>
              <tr v-for="item in shown" :key="item.id">
                <td class="ad-cell-full">
                  <div class="ad-review-cell">
                    <strong>
                      {{ item.name }}
                      <span v-if="!item.active" class="ad-tag">Désactivé</span>
                    </strong>
                    <small>{{ item.email }}<template v-if="item.phone"> · {{ item.phone }}</template></small>
                  </div>
                </td>

                <td data-label="Inscrit le">
                  <span class="ad-hint">{{ formatReviewDate(item.created_at) || '—' }}</span>
                </td>

                <td data-label="Fiche client">
                  <NuxtLink v-if="item.client_id !== null" :to="adminPath(`/clients/${item.client_id}`)" :aria-label="`Ouvrir la fiche client de ${item.client_name || item.name}`">
                    {{ item.client_name || 'Ouvrir la fiche' }}
                  </NuxtLink>
                  <span v-else class="ad-hint">Pas encore reliée</span>
                </td>

                <td class="ad-cell-full ad-right">
                  <div class="ad-actions">
                    <button
                      type="button"
                      class="ad-btn ad-btn-secondary ad-btn-sm"
                      :disabled="busyId !== null"
                      :aria-label="`${item.active ? 'Désactiver' : 'Réactiver'} l’accès de ${item.name}`"
                      @click="toggleActive(item)"
                    >
                      {{ item.active ? 'Désactiver' : 'Réactiver' }}
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p class="ad-hint ad-accounts-note">
          Une fiche se relie depuis la page du client (bloc « Compte en ligne »), après avoir vérifié qui s’est inscrit.
        </p>
      </section>
    </template>
  </div>
</template>
