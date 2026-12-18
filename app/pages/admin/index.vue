<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import { useAdminOrdersApi } from '~/services/order-api'
import type { AdminMessage, AdminProduct, AdminReservation } from '~/types/admin'
import { formatMessageDate, messageSnippet, unreadMessageCount } from '~/utils/messages'
import { isOverdue, openTaskCount } from '~/utils/tasks'
import { readSeenReviewId } from '~/composables/useReviewsSeen'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Tableau de bord' })

const { products, reservations, reviews, articles, messages, tasks } = useAdminApi()
const { user, can } = useAuth()
const { list: listOrders } = useAdminOrdersApi()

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

// Commandes payées à préparer (l'employé : les siennes) et, pour le gérant, celles à attribuer. Chargées à part.
const paidOrders = ref(0)
const unassignedOrders = ref(0)
const loadingOrders = ref(true)
const ordersError = ref(false)

async function loadOrders() {
  try {
    const [paid, toAssign] = await Promise.all([
      listOrders({ status: 'paid', per_page: 1 }),
      isAdmin.value ? listOrders({ assignment: 'unassigned', per_page: 1 }) : Promise.resolve(null)
    ])
    paidOrders.value = paid.meta.total
    unassignedOrders.value = toAssign?.meta.total ?? 0
  } catch {
    ordersError.value = true
  } finally {
    loadingOrders.value = false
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

// Conseils (articles) : publiés / brouillons. Même principe : chargés à part.
const articleTotal = ref(0)
const articleDrafts = ref(0)
const loadingArticles = ref(true)
const articlesError = ref(false)

async function loadArticles() {
  try {
    const list = await articles.list()
    articleTotal.value = list.length
    articleDrafts.value = list.filter(article => article.status !== 'published').length
  } catch {
    articlesError.value = true
  } finally {
    loadingArticles.value = false
  }
}

// Messages du site (contact, lettre d'information) : les plus récents et ceux qui attendent une réponse.
const LAST_MESSAGES = 4
const lastMessages = ref<AdminMessage[]>([])
const newMessages = ref(0)
const loadingMessages = ref(true)
const messagesError = ref(false)

async function loadMessages() {
  try {
    const list = await messages.list()
    newMessages.value = unreadMessageCount(list)
    lastMessages.value = list.slice(0, LAST_MESSAGES)
  } catch {
    messagesError.value = true
  } finally {
    loadingMessages.value = false
  }
}

// Chaque bloc ne se charge que si le rôle donne la permission (le menu masque déjà le reste ; le serveur refuse de toute façon).
const showAppointments = computed(() => can('appointments'))
const showShop = computed(() => can('orders') || can('products'))
const showMessages = computed(() => isAdmin.value && can('messages'))
const showReviews = computed(() => isAdmin.value && can('reviews'))
const showArticles = computed(() => isAdmin.value && can('articles'))

// Tâches : celles de la personne connectée, toujours.
const openTasks = ref(0)
const lateTasks = ref(0)
const loadingTasks = ref(true)
const tasksError = ref(false)

async function loadTasks() {
  try {
    const list = await tasks.list({ scope: 'mine' })
    openTasks.value = openTaskCount(list)
    lateTasks.value = list.filter(task => isOverdue(task)).length
  } catch {
    tasksError.value = true
  } finally {
    loadingTasks.value = false
  }
}

onMounted(() => {
  void loadTasks()
  if (showAppointments.value) void loadReservations()
  else loadingReservations.value = false
  if (can('products')) void loadProducts()
  else loading.value = false
  if (can('orders')) void loadOrders()
  else loadingOrders.value = false
  if (showReviews.value) void loadReviews()
  else loadingReviews.value = false
  if (showArticles.value) void loadArticles()
  else loadingArticles.value = false
  if (showMessages.value) void loadMessages()
  else loadingMessages.value = false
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
      <NuxtLink v-if="showAppointments" :to="adminPath('/rendez-vous/nouveau')" class="ad-btn ad-btn-primary" title="Pour un client qui appelle, écrit sur WhatsApp ou passe au salon">
        <AdminIcon name="plus" :size="18" />
        Ajouter un rendez-vous
      </NuxtLink>
    </header>

    <p v-if="showAppointments && reservationsError" class="ad-alert ad-alert-error" role="alert">{{ reservationsError }}</p>

    <section aria-label="Rendez-vous et tâches" class="ad-stats">
      <NuxtLink :to="adminPath('/taches')" class="ad-card ad-stat" :class="{ 'is-alert': lateTasks > 0 }">
        <span class="ad-stat-label">Mes tâches</span>
        <span class="ad-stat-value">{{ loadingTasks ? '…' : tasksError ? '—' : openTasks }}</span>
        <span class="ad-stat-note">{{ tasksError ? 'Chiffre indisponible' : lateTasks > 0 ? `${lateTasks} en retard` : openTasks > 0 ? 'À faire' : 'Rien à faire' }}</span>
      </NuxtLink>

      <NuxtLink v-if="showAppointments" :to="adminPath('/rendez-vous?statut=pending&periode=all')" class="ad-card ad-stat" :class="{ 'is-alert': pendingCount > 0 }">
        <span class="ad-stat-label">{{ isAdmin ? 'Demandes à traiter' : 'Demandes à traiter aujourd’hui' }}</span>
        <span class="ad-stat-value">{{ loadingReservations ? '…' : reservationsError ? '—' : pendingCount }}</span>
        <span class="ad-stat-note">{{ reservationsError ? 'Chiffre indisponible' : pendingCount > 0 ? 'Cliquez pour répondre' : 'Rien en attente' }}</span>
      </NuxtLink>

      <NuxtLink v-if="showAppointments" :to="adminPath('/rendez-vous?periode=today')" class="ad-card ad-stat">
        <span class="ad-stat-label">Rendez-vous aujourd’hui</span>
        <span class="ad-stat-value">{{ loadingReservations ? '…' : reservationsError ? '—' : todayActive.length }}</span>
        <span class="ad-stat-note">{{ reservationsError ? 'Chiffre indisponible' : 'Confirmés ou en attente' }}</span>
      </NuxtLink>

      <NuxtLink v-if="showMessages" :to="adminPath('/messages')" class="ad-card ad-stat" :class="{ 'is-alert': newMessages > 0 }">
        <span class="ad-stat-label">Messages à lire</span>
        <span class="ad-stat-value">{{ loadingMessages ? '…' : messagesError ? '—' : newMessages }}</span>
        <span class="ad-stat-note">{{ messagesError ? 'Chiffre indisponible' : newMessages > 0 ? 'Cliquez pour lire' : 'Rien de nouveau' }}</span>
      </NuxtLink>
    </section>

    <section v-if="showMessages && !loadingMessages && !messagesError" class="ad-card ad-card-pad" aria-labelledby="ad-msgs-title">
      <h2 id="ad-msgs-title" class="ad-card-title">
        Derniers messages
        <span v-if="newMessages > 0" class="ad-tag ad-tag-inline">{{ newMessages }} nouveau{{ newMessages > 1 ? 'x' : '' }}</span>
      </h2>
      <p v-if="!lastMessages.length" class="ad-hint">Aucun message pour l’instant. Ceux écrits depuis le site apparaîtront ici.</p>
      <ul v-else class="ad-dash-msgs">
        <li v-for="message in lastMessages" :key="message.id">
          <NuxtLink :to="adminPath('/messages')" :aria-label="`Ouvrir les messages, dont celui de ${message.name || message.email}`">
            <strong>
              <span v-if="message.status === 'new'" class="ad-dash-dot" aria-hidden="true" />
              {{ message.name || message.email }}
            </strong>
            <span class="ad-dash-snippet">{{ message.subject ? `${message.subject} — ` : '' }}{{ messageSnippet(message, 70) }}</span>
            <span class="ad-dash-when">{{ formatMessageDate(message.created_at) }}</span>
          </NuxtLink>
        </li>
      </ul>
      <NuxtLink :to="adminPath('/messages')" class="ad-hint">Voir tous les messages</NuxtLink>
    </section>

    <section v-if="showAppointments && !loadingReservations && !reservationsError" class="ad-card ad-card-pad ad-dayplan" aria-labelledby="ad-today-title">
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
            <NuxtLink :to="adminPath(`/rendez-vous/${item.id}`)" :aria-label="`Ouvrir le rendez-vous de ${item.nom}`">Ouvrir</NuxtLink>
          </span>
        </li>
      </ul>
      <NuxtLink v-if="todayActive.length > TODAY_LIMIT" :to="adminPath('/rendez-vous?periode=today')" class="ad-hint">
        Voir les {{ todayActive.length }} rendez-vous du jour
      </NuxtLink>
    </section>

    <p v-if="errorMessage" class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>

    <h2 v-if="showShop" class="ad-section-title">Boutique</h2>

    <section v-if="showShop" aria-label="Boutique" class="ad-stats">
      <NuxtLink v-if="can('orders')" :to="adminPath('/commandes?statut=paid')" class="ad-card ad-stat" :class="{ 'is-alert': paidOrders > 0 }">
        <span class="ad-stat-label">Commandes à préparer</span>
        <span class="ad-stat-value">{{ loadingOrders ? '…' : ordersError ? '—' : paidOrders }}</span>
        <span class="ad-stat-note">{{ ordersError ? 'Chiffre indisponible' : isAdmin && unassignedOrders > 0 ? `${unassignedOrders} à attribuer à l’équipe` : paidOrders > 0 ? 'Payées par les clients' : 'Rien en attente' }}</span>
      </NuxtLink>

      <NuxtLink v-if="can('products')" :to="adminPath('/produits?disponibilite=visible')" class="ad-card ad-stat">
        <span class="ad-stat-label">Produits affichés</span>
        <span class="ad-stat-value">{{ loading ? '…' : visible }}</span>
        <span class="ad-stat-note">Affichés sur le site</span>
      </NuxtLink>

      <NuxtLink v-if="can('products')" :to="adminPath('/produits?disponibilite=out')" class="ad-card ad-stat" :class="{ 'is-alert': outOfStock > 0 }">
        <span class="ad-stat-label">En rupture</span>
        <span class="ad-stat-value">{{ loading ? '…' : outOfStock }}</span>
        <span class="ad-stat-note">Affichés mais sans stock</span>
      </NuxtLink>

      <NuxtLink v-if="can('products')" :to="adminPath('/produits?disponibilite=hidden')" class="ad-card ad-stat">
        <span class="ad-stat-label">Produits masqués</span>
        <span class="ad-stat-value">{{ loading ? '…' : hidden }}</span>
        <span class="ad-stat-note">Absents du site</span>
      </NuxtLink>
    </section>

    <template v-if="showArticles || showReviews">
      <h2 class="ad-section-title">Contenu du site</h2>

      <section aria-label="Contenu du site" class="ad-stats">
        <NuxtLink v-if="showArticles" :to="adminPath('/conseils')" class="ad-card ad-stat">
          <span class="ad-stat-label">Journal</span>
          <span class="ad-stat-value">{{ loadingArticles ? '…' : articlesError ? '—' : articleTotal }}</span>
          <span class="ad-stat-note">{{ articlesError ? 'Chiffre indisponible' : articleDrafts > 0 ? `${articleDrafts} brouillon${articleDrafts > 1 ? 's' : ''} à publier` : articleTotal > 0 ? 'Tout est publié' : 'Aucun article' }}</span>
        </NuxtLink>

        <NuxtLink v-if="showReviews" :to="adminPath('/avis')" class="ad-card ad-stat" :class="{ 'is-alert': newReviews > 0 }">
          <span class="ad-stat-label">Avis sur le site</span>
          <span class="ad-stat-value">{{ loadingReviews ? '…' : reviewsError ? '—' : reviewTotal }}</span>
          <span class="ad-stat-note">{{ reviewsError ? 'Chiffre indisponible' : newReviews > 0 ? `${newReviews} nouveau${newReviews > 1 ? 'x' : ''} à relire` : reviewTotal > 0 ? 'Rien de nouveau' : 'Aucun avis pour l’instant' }}</span>
        </NuxtLink>
      </section>
    </template>
  </div>
</template>
