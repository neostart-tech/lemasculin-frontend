<script setup lang="ts">
import { AccountApiError, useAdminAccountsApi } from '~/services/account-api'
import type { AdminAccount, ClientAccounts } from '~/types/account'

/**
 * « Compte en ligne » d'un client (gérant seulement) : relier un compte à la fiche après vérification,
 * envoyer un lien pour changer le mot de passe, désactiver l'accès.
 * Le lien est volontairement fait à la main : un numéro de téléphone seul ne prouve pas qui s'inscrit.
 */
const props = defineProps<{ clientId: number }>()

const accounts = useAdminAccountsApi()

const data = ref<ClientAccounts | null>(null)
const loading = ref(true)
const loadError = ref('')
const busy = ref<number | null>(null)
const confirmLink = ref<number | null>(null)
const notice = ref('')
const errorMessage = ref('')

async function load() {
  loadError.value = ''
  try {
    data.value = await accounts.forClient(props.clientId)
  } catch (error) {
    loadError.value = error instanceof AccountApiError ? error.message : 'Les comptes de ce client ne peuvent pas être chargés pour le moment.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function run(account: AdminAccount, action: () => Promise<void>, done: string) {
  if (busy.value !== null) return
  busy.value = account.id
  notice.value = ''
  errorMessage.value = ''
  try {
    await action()
    notice.value = done
    confirmLink.value = null
    await load()
  } catch (error) {
    errorMessage.value = error instanceof AccountApiError ? error.message : 'L’action n’a pas pu être faite. Réessayez dans un instant.'
  } finally {
    busy.value = null
  }
}

const link = (account: AdminAccount) => run(account, () => accounts.link(account.id, props.clientId), `Le compte de ${account.name} est relié à cette fiche.`)
const unlink = (account: AdminAccount) => run(account, () => accounts.unlink(account.id), 'Le compte n’est plus relié à cette fiche.')
const toggle = (account: AdminAccount) => run(account, () => accounts.setActive(account.id, !account.active), account.active ? 'Le compte est désactivé : le client ne peut plus se connecter.' : 'Le compte est de nouveau actif.')

async function sendReset(account: AdminAccount) {
  await run(account, async () => {
    await accounts.sendReset(account.id)
  }, `Un lien pour choisir un nouveau mot de passe est envoyé à ${account.email}.`)
}
</script>

<template>
  <section class="ad-card ad-card-pad" aria-labelledby="ad-c-account">
    <h2 id="ad-c-account" class="ad-card-title">Compte en ligne</h2>

    <p v-if="loading" class="ad-loading">Chargement…</p>
    <p v-else-if="loadError" class="ad-alert ad-alert-error" role="alert">{{ loadError }}</p>

    <template v-else-if="data">
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

      <p v-if="!data.linked.length && !data.pending.length" class="ad-hint">
        Ce client n’a pas de compte en ligne. Il peut en créer un depuis le site (« Créer un compte »).
      </p>

      <ul v-if="data.pending.length" class="ad-sessions" aria-label="Comptes en attente">
        <li v-for="account in data.pending" :key="account.id">
          <span>
            <strong>{{ account.name }}</strong>
            <small class="ad-block">{{ account.email }} · en attente</small>
            <small class="ad-block">Ce compte utilise le même numéro. Reliez-le seulement si vous avez vérifié que c’est bien lui.</small>
          </span>
          <span v-if="confirmLink === account.id" class="ad-inline-actions">
            <button type="button" class="ad-btn ad-btn-primary ad-btn-sm" :disabled="busy !== null" @click="link(account)">Oui, c’est lui</button>
            <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="busy !== null" @click="confirmLink = null">Annuler</button>
          </span>
          <button v-else type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="busy !== null" @click="confirmLink = account.id">Relier à cette fiche</button>
        </li>
      </ul>

      <ul v-if="data.linked.length" class="ad-sessions" aria-label="Comptes reliés">
        <li v-for="account in data.linked" :key="account.id">
          <span>
            <strong>{{ account.name }}</strong>
            <small class="ad-block">{{ account.email }}</small>
            <span class="ad-badge" :class="account.active ? 'ad-badge-ok' : 'ad-badge-off'">{{ account.active ? 'Actif' : 'Désactivé' }}</span>
          </span>
          <span class="ad-inline-actions">
            <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="busy !== null" @click="sendReset(account)">Envoyer un lien de mot de passe</button>
            <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="busy !== null" @click="toggle(account)">{{ account.active ? 'Désactiver' : 'Réactiver' }}</button>
            <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="busy !== null" @click="unlink(account)">Dissocier</button>
          </span>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.ad-inline-actions { display: flex; flex-wrap: wrap; gap: 8px; }
</style>
