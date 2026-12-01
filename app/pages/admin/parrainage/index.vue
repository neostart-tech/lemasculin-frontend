<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminReferralTier } from '~/types/admin'
import { discountLabel, tierThreshold } from '~/utils/referral'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Parrainage' })

const { user } = useAuth()
const { referral } = useAdminApi()

// Le parrainage se règle depuis cette page : réservé au gérant. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const tiers = ref<AdminReferralTier[]>([])
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')

async function load() {
  if (!isAdmin.value) {
    loading.value = false
    return
  }

  loading.value = true
  errorMessage.value = ''

  try {
    tiers.value = await referral.listTiers()
  } catch (error) {
    errorMessage.value = errorText(error, 'Les paliers ne peuvent pas être chargés pour le moment.')
  } finally {
    loading.value = false
  }
}

onMounted(load)

/* ---------- Suppression ---------- */

const removing = ref<AdminReferralTier | null>(null)
const removingBusy = ref(false)
const keepButton = ref<HTMLButtonElement | null>(null)
let opener: HTMLElement | null = null

async function askRemove(tier: AdminReferralTier, event: Event) {
  opener = event.currentTarget as HTMLElement
  removing.value = tier
  actionError.value = ''
  await nextTick()
  keepButton.value?.focus()
}

function closeRemove() {
  removing.value = null
  opener?.focus()
}

async function doRemove() {
  const tier = removing.value
  if (!tier || removingBusy.value) return

  removingBusy.value = true
  try {
    await referral.removeTier(tier.id)
    notice.value = `Le palier « ${tierThreshold(tier)} » est supprimé.`
    removing.value = null
    await load()
  } catch (error) {
    removing.value = null
    actionError.value = error instanceof AdminApiError && error.status === 404
      ? 'Ce palier n’existe plus. La liste est mise à jour.'
      : errorText(error, 'Le palier n’a pas pu être supprimé.')
    await load()
  } finally {
    removingBusy.value = false
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && removing.value) closeRemove()
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 class="ad-title">Le <em>parrainage.</em></h1>
        <p class="ad-lead">Remerciez les clients qui en amènent d’autres. Vous choisissez les paliers et les réductions.</p>
      </div>
      <NuxtLink v-if="isAdmin" :to="adminPath('/parrainage/nouveau')" class="ad-btn ad-btn-primary">
        <AdminIcon name="plus" :size="18" />
        Nouveau palier
      </NuxtLink>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant règle le parrainage. À la caisse, la réduction apparaît toute seule quand un client y a droit.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="actionError" class="ad-alert ad-alert-error" role="alert">{{ actionError }}</p>

      <section class="ad-card ad-card-pad ad-how" aria-labelledby="ad-how-title">
        <h2 id="ad-how-title" class="ad-card-title">Comment ça marche</h2>
        <ul class="ad-how-list">
          <li>Quand un nouveau client vient grâce à un autre, notez-le sur sa fiche : « Parrainé par ».</li>
          <li>Il compte pour le client qui l’a recommandé dès son premier passage.</li>
          <li>Quand le client atteint un palier, la réduction apparaît à son prochain passage. Chaque palier ne s’utilise qu’une seule fois.</li>
          <li>La réduction ne s’ajoute pas à une séance d’abonnement.</li>
        </ul>
      </section>

      <p v-if="loading" class="ad-loading">Chargement des paliers…</p>

      <div v-else-if="errorMessage" class="ad-card ad-empty">
        <h2>Les paliers n’ont pas pu être lus.</h2>
        <p>{{ errorMessage }}</p>
        <button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button>
      </div>

      <div v-else-if="tiers.length === 0" class="ad-card ad-empty">
        <h2>Aucun palier pour l’instant.</h2>
        <p>Choisissez vous-même combien de clients parrainés donnent droit à une réduction, et de combien.</p>
        <NuxtLink :to="adminPath('/parrainage/nouveau')" class="ad-btn ad-btn-primary">Ajouter le premier palier</NuxtLink>
      </div>

      <section v-else class="ad-card ad-card-pad" aria-labelledby="ad-tiers-title">
        <h2 id="ad-tiers-title" class="ad-card-title">Les paliers</h2>

        <ul class="ad-tier-list">
          <li v-for="tier in tiers" :key="tier.id">
            <span class="ad-tier-text">
              <strong>{{ tierThreshold(tier) }}</strong>
              <small class="ad-block">{{ discountLabel(tier) }} de réduction, une seule fois</small>
            </span>
            <span class="ad-tier-actions">
              <NuxtLink :to="adminPath(`/parrainage/${tier.id}`)" class="ad-btn ad-btn-secondary ad-btn-sm" :aria-label="`Modifier le palier : ${tierThreshold(tier)}`">Modifier</NuxtLink>
              <button type="button" class="ad-btn ad-btn-danger ad-btn-sm" :aria-label="`Supprimer le palier : ${tierThreshold(tier)}`" @click="askRemove(tier, $event)">Supprimer</button>
            </span>
          </li>
        </ul>
      </section>
    </template>

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer ce palier ?</h2>
        <p>
          « {{ tierThreshold(removing) }} : {{ discountLabel(removing) }} de réduction ».
          Les clients qui n’ont pas encore utilisé cette réduction la perdent. Les réductions déjà accordées restent dans les passages.
        </p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder le palier</button>
          <button type="button" class="ad-btn ad-btn-danger" :disabled="removingBusy" @click="doRemove">{{ removingBusy ? 'Suppression…' : 'Supprimer' }}</button>
        </div>
      </div>
    </div>
  </div>
</template>
