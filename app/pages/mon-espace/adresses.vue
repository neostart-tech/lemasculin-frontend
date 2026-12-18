<script setup lang="ts">
import { AccountApiError, useAccountApi } from '~/services/account-api'
import type { DeliveryAddress } from '~/types/account'
import { ADDRESS_LIMITS, addressLine, addressTitle } from '~/utils/account'

definePageMeta({ middleware: 'client-area' })
useSeoMeta({ title: 'Mes adresses', description: 'Vos adresses de livraison.', robots: 'noindex' })

const route = useRoute()
const { user, isStaff } = useAuth()
const { addresses: loadAddresses, saveAddress, removeAddress } = useAccountApi()

const addresses = ref<DeliveryAddress[]>([])
const loading = ref(true)
const loadError = ref('')
// Message laissé par l'inscription quand une adresse n'a pas pu être enregistrée, affiché une seule fois.
const accountFlash = useState<string>('acc-flash', () => '')
const actionError = ref(accountFlash.value)
accountFlash.value = ''
const notice = ref('')
const editing = ref<DeliveryAddress | null>(null)
const confirmingId = ref<number | null>(null)
const busyId = ref<number | null>(null)
// Change après chaque enregistrement : le formulaire repart vide.
const formRun = ref(0)

// Seul le retour vers le panier est accepté (jamais une adresse venue de l'extérieur).
const backToCart = computed(() => route.query.retour === 'panier')
const full = computed(() => addresses.value.length >= ADDRESS_LIMITS.count)
// Le formulaire reste visible : sans adresse libre, seul « Modifier » l'ouvre.
const formVisible = computed(() => Boolean(editing.value) || !full.value)

async function load() {
  if (isStaff.value) {
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    addresses.value = await loadAddresses()
  } catch (error) {
    loadError.value = error instanceof AccountApiError ? error.message : 'Vos adresses ne peuvent pas être chargées pour le moment.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

function onSaved(list: DeliveryAddress[]) {
  notice.value = editing.value ? 'L’adresse est mise à jour.' : 'L’adresse est ajoutée.'
  actionError.value = ''
  addresses.value = list
  editing.value = null
  formRun.value += 1
}

async function edit(address: DeliveryAddress) {
  notice.value = ''
  confirmingId.value = null
  editing.value = address
  await nextTick()
  const form = document.getElementById('address-form')
  form?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  form?.focus({ preventScroll: true })
}

async function makeDefault(address: DeliveryAddress) {
  if (busyId.value) return
  busyId.value = address.id
  actionError.value = ''
  notice.value = ''
  try {
    const { id: _id, ...rest } = address
    addresses.value = await saveAddress({ ...rest, is_default: true }, address.id)
    notice.value = `« ${addressTitle(address)} » est maintenant votre adresse par défaut.`
  } catch (error) {
    actionError.value = error instanceof AccountApiError ? error.message : 'Le changement n’a pas pu être enregistré. Réessayez dans un instant.'
  } finally {
    busyId.value = null
  }
}

async function remove(address: DeliveryAddress) {
  if (busyId.value) return
  busyId.value = address.id
  actionError.value = ''
  notice.value = ''
  try {
    addresses.value = await removeAddress(address.id)
    if (editing.value?.id === address.id) editing.value = null
    confirmingId.value = null
    notice.value = 'L’adresse est supprimée.'
  } catch (error) {
    actionError.value = error instanceof AccountApiError ? error.message : 'L’adresse n’a pas pu être supprimée. Réessayez dans un instant.'
  } finally {
    busyId.value = null
  }
}
</script>

<template>
  <section class="acc-page">
    <div class="container">
      <div v-if="isStaff" class="acc-card">
        <p class="eyebrow">Mes adresses</p>
        <h1>Compte de l’équipe</h1>
        <p>Les adresses de livraison sont réservées aux clients. Retrouvez votre travail dans l’administration.</p>
        <div class="login-actions">
          <NuxtLink :to="adminPath()" class="button button-primary login-primary-action">Ouvrir l’administration</NuxtLink>
        </div>
      </div>

      <template v-else>
        <header class="acc-head">
          <div class="acc-head-main">
            <p class="eyebrow">Mon espace</p>
            <h1>Mes adresses</h1>
            <p class="acc-muted">Où voulez-vous recevoir vos commandes de la boutique&nbsp;? Vous pouvez garder {{ ADDRESS_LIMITS.count }} adresses.</p>
          </div>

          <div class="acc-head-actions">
            <NuxtLink v-if="backToCart" to="/panier" class="button button-primary">Retourner au panier</NuxtLink>
            <NuxtLink to="/mon-espace" class="button button-ghost">Retour à Mon espace</NuxtLink>
          </div>
        </header>

        <p v-if="loading" class="acc-loading" role="status">Chargement de vos adresses…</p>

        <div v-else-if="loadError" class="acc-error-card" role="alert">
          <p>{{ loadError }}</p>
          <button type="button" class="button button-primary" @click="load">Réessayer</button>
        </div>

        <div v-else class="acc-layout">
          <div class="acc-stack">
            <section class="acc-card" aria-labelledby="address-list-title">
              <h2 id="address-list-title">Mes adresses de livraison</h2>

              <p v-if="notice" class="login-ok" role="status">{{ notice }}</p>
              <p v-if="actionError" class="form-message error-message" role="alert">{{ actionError }}</p>

              <ul v-if="addresses.length" class="acc-list">
                <li v-for="address in addresses" :key="address.id" class="acc-item acc-address">
                  <div>
                    <strong>
                      {{ addressTitle(address) }}
                      <span v-if="address.is_default" class="acc-pill is-ok">Par défaut</span>
                    </strong>
                    <span>{{ addressLine(address) }}</span>
                    <span>{{ address.recipient }} · {{ address.phone }}</span>
                  </div>

                  <div v-if="confirmingId === address.id" class="acc-address-confirm" role="group" :aria-label="`Supprimer ${addressTitle(address)}`">
                    <span>Supprimer cette adresse ?</span>
                    <button type="button" class="acc-action" :disabled="busyId === address.id" @click="remove(address)">Oui, supprimer</button>
                    <button type="button" class="acc-action" :disabled="busyId === address.id" @click="confirmingId = null">Annuler</button>
                  </div>
                  <div v-else class="acc-item-side">
                    <button type="button" class="acc-action" @click="edit(address)">Modifier</button>
                    <button v-if="!address.is_default" type="button" class="acc-action" :disabled="busyId === address.id" @click="makeDefault(address)">Définir par défaut</button>
                    <button type="button" class="acc-action" @click="confirmingId = address.id">Supprimer</button>
                  </div>
                </li>
              </ul>
              <p v-else class="acc-muted">Aucune adresse pour le moment. Ajoutez-en une pour choisir la livraison au moment de commander.</p>

              <p class="acc-muted">Les frais et les délais de livraison sont confirmés par le salon au moment de votre commande.</p>
            </section>
          </div>

          <div class="acc-stack is-side">
            <AccountAddressForm
              v-if="formVisible"
              :key="`${editing?.id ?? 'new'}-${formRun}`"
              :address="editing"
              :default-name="user?.name ?? ''"
              :default-phone="user?.phone ?? ''"
              :first="addresses.length === 0"
              @saved="onSaved"
              @cancel="editing = null"
            />
            <section v-else class="acc-card">
              <h2>Carnet complet</h2>
              <p class="acc-muted">Vous avez déjà {{ ADDRESS_LIMITS.count }} adresses. Supprimez-en une pour en ajouter une autre.</p>
            </section>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
