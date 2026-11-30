<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminProduct, AdminReservation } from '~/types/admin'
import { readSeenReviewId } from '~/composables/useReviewsSeen'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Tableau de bord' })

const { products, reservations, reviews } = useAdminApi()
const { user } = useAuth()

const items = ref<AdminProduct[]>([])
const loading = ref(true)
const errorMessage = ref('')

const visible = computed(() => items.value.filter(item => item.is_active).length)
const hidden = computed(() => items.value.filter(item => !item.is_active).length)
const outOfStock = computed(() => items.value.filter(item => item.is_active && item.current_stock <= 0).length)

// Rendez-vous : les demandes à traiter et la journée. Chargés à part, pour qu'une panne d'un côté ne cache pas l'autre.
const pendingCount = ref(0)
const todayItems = ref<AdminReservation[]>([])
const loadingReservations = ref(true)
const reservationsError = ref('')

const todayActive = computed(() => todayItems.value.filter(item => ACTIVE_STATUSES.includes(item.status)))
const TODAY_LIMIT = 6

async function loadReservations() {
  try {
    const today = todayIso()
    // Équipe : les demandes du jour seulement (l'API ne donne rien d'autre à ce compte).
    const [pending, day] = await Promise.all([
      reservations.list({ status: 'pending', per_page: 1, ...(isAdmin.value ? {} : { from: today, to: today }) }),
      reservations.list({ from: today, to: today, order: 'asc', per_page: 50 })
    ])
    pendingCount.value = pending.meta.total
    todayItems.value = day.data
  } catch (error) {
    reservationsError.value = error instanceof Error ? error.message : 'Les rendez-vous ne peuvent pas être chargés.'
  } finally {
    loadingReservations.value = false
  }
}

async function loadProducts() {
  try {
    const response = await products.list({ per_page: 100 })
    items.value = response.data
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les chiffres ne peuvent pas être chargés.'
  } finally {
    loading.value = false
  }
}

// Avis : seulement pour le gérant. Chargés à part, une panne ici ne cache rien d'autre.
const isAdmin = computed(() => user.value?.role === 'admin')
const reviewTotal = ref(0)
const newReviews = ref(0)
const loadingReviews = ref(true)
const reviewsError = ref(false)

async function loadReviews() {
  try {
    const list = await reviews.list()
    const seen = readSeenReviewId()
    reviewTotal.value = list.length
    newReviews.value = list.filter(review => review.id > seen).length
  } catch {
    reviewsError.value = true
  } finally {
    loadingReviews.value = false
  }
}

onMounted(() => {
  void loadReservations()
  void loadProducts()
  if (isAdmin.value) void loadReviews()
  else loadingReviews.value = false
})
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Tableau de bord</p>
        <h1 class="ad-title">Ce qu’il y a <em>à faire.</em></h1>
        <p class="ad-lead">Les demandes à traiter, la journée et la boutique.</p>
      </div>
      <NuxtLink to="/admin/rendez-vous/nouveau" class="ad-btn ad-btn-primary" title="Pour un client qui appelle, écrit sur WhatsApp ou passe au salon">
        <AdminIcon name="plus" :size="18" />
        Ajouter un rendez-vous
      </NuxtLink>
    </header>

    <p v-if="reservationsError" class="ad-alert ad-alert-error" role="alert">{{ reservationsError }}</p>

    <section aria-label="Rendez-vous" class="ad-stats">
      <NuxtLink to="/admin/rendez-vous?statut=pending&periode=all" class="ad-card ad-stat" :class="{ 'is-alert': pendingCount > 0 }">
        <span class="ad-stat-label">{{ isAdmin ? 'Demandes à traiter' : 'Demandes à traiter aujourd’hui' }}</span>
        <span class="ad-stat-value">{{ loadingReservations ? '…' : reservationsError ? '—' : pendingCount }}</span>
        <span class="ad-stat-note">{{ reservationsError ? 'Chiffre indisponible' : pendingCount > 0 ? 'Cliquez pour répondre' : 'Rien en attente' }}</span>
      </NuxtLink>

      <NuxtLink to="/admin/rendez-vous?periode=today" class="ad-card ad-stat">
        <span class="ad-stat-label">Rendez-vous aujourd’hui</span>
        <span class="ad-stat-value">{{ loadingReservations ? '…' : reservationsError ? '—' : todayActive.length }}</span>
        <span class="ad-stat-note">{{ reservationsError ? 'Chiffre indisponible' : 'Confirmés ou en attente' }}</span>
      </NuxtLink>
    </section>

    <section v-if="!loadingReservations && !reservationsError" class="ad-card ad-card-pad ad-dayplan" aria-labelledby="ad-today-title">
      <h2 id="ad-today-title" class="ad-card-title">Aujourd’hui</h2>
      <p v-if="!todayActive.length" class="ad-hint">Aucun rendez-vous prévu aujourd’hui.</p>
      <ul v-else class="ad-todo">
        <li v-for="item in todayActive.slice(0, TODAY_LIMIT)" :key="item.id">
          <span>
            <strong>{{ formatClock(splitScheduledAt(item.scheduled_at)?.time ?? '') }}</strong>
            · {{ item.nom }} · {{ item.service_name }}
          </span>
          <span class="ad-actions-wrap">
            <span class="ad-badge" :class="`ad-badge-${reservationStatusInfo(item.status).badge}`">
              {{ reservationStatusInfo(item.status).label }}
            </span>
            <NuxtLink :to="`/admin/rendez-vous/${item.id}`" :aria-label="`Ouvrir le rendez-vous de ${item.nom}`">Ouvrir</NuxtLink>
          </span>
        </li>
      </ul>
      <NuxtLink v-if="todayActive.length > TODAY_LIMIT" to="/admin/rendez-vous?periode=today" class="ad-hint">
        Voir les {{ todayActive.length }} rendez-vous du jour
      </NuxtLink>
    </section>

    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <h2 class="ad-section-title">Boutique</h2>

    <section aria-label="Boutique" class="ad-stats">
      <NuxtLink to="/admin/produits?disponibilite=visible" class="ad-card ad-stat">
        <span class="ad-stat-label">Produits affichés</span>
        <span class="ad-stat-value">{{ loading ? '…' : visible }}</span>
        <span class="ad-stat-note">Affichés sur le site</span>
      </NuxtLink>

      <NuxtLink to="/admin/produits?disponibilite=out" class="ad-card ad-stat" :class="{ 'is-alert': outOfStock > 0 }">
        <span class="ad-stat-label">En rupture</span>
        <span class="ad-stat-value">{{ loading ? '…' : outOfStock }}</span>
        <span class="ad-stat-note">Affichés mais sans stock</span>
      </NuxtLink>

      <NuxtLink to="/admin/produits?disponibilite=hidden" class="ad-card ad-stat">
        <span class="ad-stat-label">Produits masqués</span>
        <span class="ad-stat-value">{{ loading ? '…' : hidden }}</span>
        <span class="ad-stat-note">Absents du site</span>
      </NuxtLink>
    </section>

    <template v-if="isAdmin">
      <h2 class="ad-section-title">Contenu du site</h2>

      <section aria-label="Contenu du site" class="ad-stats ad-stats-one">
        <NuxtLink to="/admin/avis" class="ad-card ad-stat" :class="{ 'is-alert': newReviews > 0 }">
          <span class="ad-stat-label">Avis sur le site</span>
          <span class="ad-stat-value">{{ loadingReviews ? '…' : reviewsError ? '—' : reviewTotal }}</span>
          <span class="ad-stat-note">{{ reviewsError ? 'Chiffre indisponible' : newReviews > 0 ? `${newReviews} nouveau${newReviews > 1 ? 'x' : ''} à relire` : reviewTotal > 0 ? 'Rien de nouveau' : 'Aucun avis pour l’instant' }}</span>
        </NuxtLink>
      </section>
    </template>
  </div>
</template>
