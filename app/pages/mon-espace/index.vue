<script setup lang="ts">
import { AccountApiError, useAccountApi } from '~/services/account-api'
import type { AccountOverview, AccountProfile } from '~/types/account'
import type { AdminReservation } from '~/types/admin'
import { firstName } from '~/utils/account'
import { badgesFromSettings, clientBadge, visitsLabel } from '~/utils/clients'
import { invoiceStatusInfo } from '~/utils/invoices'
import { discountLabel, referralsLabel, rewardStatusText, tierThreshold } from '~/utils/referral'
import { ACTIVE_STATUSES, formatClock, formatReservationPrice, formatShortDate, hasPrice, isPastReservation, reservationStatusInfo, splitScheduledAt } from '~/utils/reservations'
import { servicesLabel, sessionsLeft, sessionsLeftLabel, SUBSCRIPTION_STATES, subscriptionState } from '~/utils/subscriptions'

definePageMeta({ middleware: 'client-area' })
useSeoMeta({ title: 'Mon espace', description: 'Vos rendez-vous, vos factures et vos avantages Le Masculin.', robots: 'noindex' })

const { user, isStaff, loading, logout } = useAuth()
const { overview: loadOverview } = useAccountApi()
const { phone, phoneHref } = useSiteInfo()

const overview = ref<AccountOverview | null>(null)
const pending = ref(false)
const loadError = ref('')

async function load() {
  if (!user.value || isStaff.value) return
  pending.value = true
  loadError.value = ''
  try {
    overview.value = await loadOverview()
  } catch (error) {
    loadError.value = error instanceof AccountApiError ? error.message : 'Votre espace ne peut pas être chargé pour le moment.'
  } finally {
    pending.value = false
  }
}

onMounted(load)

const linked = computed(() => overview.value?.profile.client_id != null)
const shownName = computed(() => firstName(overview.value?.profile.name ?? user.value?.name ?? ''))

const badge = computed(() => {
  const data = overview.value
  if (!data?.badge_settings || !linked.value) return null
  return clientBadge(data.visits_count, badgesFromSettings(data.badge_settings))
})

const today = todayIso()

function byDate(a: AdminReservation, b: AdminReservation) {
  return a.scheduled_at.localeCompare(b.scheduled_at)
}

const upcoming = computed(() => (overview.value?.reservations ?? []).filter(item => ACTIVE_STATUSES.includes(item.status) && !isPastReservation(item.scheduled_at)).sort(byDate))
const history = computed(() => (overview.value?.reservations ?? []).filter(item => !upcoming.value.includes(item)).sort((a, b) => byDate(b, a)))

const subscriptions = computed(() => {
  const order: Record<string, number> = { active: 0, used_up: 1, expired: 2, cancelled: 3 }
  return [...(overview.value?.subscriptions ?? [])].sort((a, b) => (order[subscriptionState(a, today)] ?? 9) - (order[subscriptionState(b, today)] ?? 9))
})

function when(item: AdminReservation): string {
  const parts = splitScheduledAt(item.scheduled_at)
  return parts ? `${formatShortDate(parts.date)} à ${formatClock(parts.time)}` : item.scheduled_at
}

function onProfileSaved(profile: AccountProfile) {
  if (overview.value) overview.value = { ...overview.value, profile }
  if (user.value) user.value = { ...user.value, name: profile.name, phone: profile.phone }
}

async function disconnect() {
  await logout()
  await navigateTo('/connexion')
}
</script>

<template>
  <section class="acc-page">
    <div class="container">
      <!-- Compte de l'équipe : pas d'espace client -->
      <div v-if="isStaff" class="acc-card">
        <p class="eyebrow">Mon espace</p>
        <h1>Compte de l’équipe</h1>
        <p>Vous êtes connecté avec un compte de l’équipe. « Mon espace » est réservé aux clients : retrouvez votre travail dans l’administration.</p>
        <div class="login-actions">
          <NuxtLink to="/admin" class="button button-primary login-primary-action">Ouvrir l’administration</NuxtLink>
          <button type="button" class="button button-ghost" :disabled="loading" @click="disconnect">Se déconnecter</button>
        </div>
      </div>

      <template v-else>
        <header class="acc-head">
          <div class="acc-head-main">
            <p class="eyebrow">Mon espace</p>
            <h1>Bonjour {{ shownName }}</h1>
            <p v-if="badge" class="acc-muted">
              <span class="acc-badge" :class="`is-${badge.id}`">{{ badge.label }}</span>
              <span> · {{ visitsLabel(overview?.visits_count ?? 0) }} au salon</span>
            </p>
          </div>

          <div class="acc-head-actions">
            <NuxtLink to="/reservation" class="button button-primary">Prendre rendez-vous</NuxtLink>
            <NuxtLink to="/boutique" class="button button-ghost">Boutique</NuxtLink>
            <button type="button" class="button button-ghost" :disabled="loading" @click="disconnect">Se déconnecter</button>
          </div>
        </header>

        <p v-if="pending && !overview" class="acc-loading" role="status">Chargement de votre espace…</p>

        <div v-else-if="loadError && !overview" class="acc-error-card" role="alert">
          <p>{{ loadError }}</p>
          <button type="button" class="button button-primary" @click="load">Réessayer</button>
        </div>

        <template v-else-if="overview">
          <p v-if="!linked" class="acc-notice" role="status">
            <strong>Votre compte n’est pas encore relié à votre fiche.</strong>
            Pour protéger vos informations, le salon relie lui-même votre compte à votre fiche, lors de votre prochaine visite ou en l’appelant
            <template v-if="phoneHref"> au <a class="acc-action" :href="phoneHref">{{ phone }}</a></template>.
            Vos anciens rendez-vous, vos factures et vos avantages apparaîtront alors ici. Les rendez-vous pris depuis votre compte s’affichent déjà.
          </p>

          <div class="acc-layout">
            <div class="acc-stack">
              <section class="acc-card" aria-labelledby="acc-next-title">
                <h2 id="acc-next-title">Mes prochains rendez-vous</h2>

                <ul v-if="upcoming.length" class="acc-list">
                  <li v-for="item in upcoming" :key="item.id" class="acc-item">
                    <div>
                      <strong>{{ item.service_name }}</strong>
                      <span>{{ when(item) }}<template v-if="item.staff_name"> · avec {{ item.staff_name }}</template></span>
                    </div>
                    <div class="acc-item-side">
                      <span v-if="hasPrice(item.total_price)">{{ formatReservationPrice(item.total_price) }}</span>
                      <span class="acc-pill" :class="`is-${reservationStatusInfo(item.status).badge}`">{{ reservationStatusInfo(item.status).label }}</span>
                    </div>
                  </li>
                </ul>
                <p v-else class="acc-muted">Aucun rendez-vous à venir.</p>

                <p class="acc-muted">
                  Pour changer ou annuler un rendez-vous, contactez le salon<template v-if="phoneHref"> au <a class="acc-action" :href="phoneHref">{{ phone }}</a></template>.
                </p>

                <details v-if="history.length">
                  <summary>Rendez-vous passés ({{ history.length }})</summary>
                  <ul class="acc-list">
                    <li v-for="item in history" :key="item.id" class="acc-item">
                      <div>
                        <strong>{{ item.service_name }}</strong>
                        <span>{{ when(item) }}</span>
                      </div>
                      <span class="acc-pill" :class="`is-${reservationStatusInfo(item.status).badge}`">{{ reservationStatusInfo(item.status).label }}</span>
                    </li>
                  </ul>
                </details>
              </section>

              <section class="acc-card" aria-labelledby="acc-invoices-title">
                <h2 id="acc-invoices-title">Mes factures</h2>

                <ul v-if="overview.invoices.length" class="acc-list">
                  <li v-for="invoice in overview.invoices" :key="invoice.id" class="acc-item">
                    <div>
                      <strong>{{ invoice.number }}</strong>
                      <span>{{ formatLongDate(invoice.issued_on) }} · {{ formatFcfa(invoice.total) }}</span>
                    </div>
                    <div class="acc-item-side">
                      <span class="acc-pill" :class="`is-${invoiceStatusInfo(invoice.status).badge}`">{{ invoiceStatusInfo(invoice.status).label }}</span>
                      <NuxtLink :to="`/mon-espace/factures/${invoice.id}`" class="acc-action">Voir</NuxtLink>
                    </div>
                  </li>
                </ul>
                <p v-else class="acc-muted">Aucune facture pour le moment. Vos factures et vos reçus apparaîtront ici après votre passage ou votre commande.</p>
              </section>
            </div>

            <div class="acc-stack is-side">
              <section class="acc-card" aria-labelledby="acc-sub-title">
                <h2 id="acc-sub-title">Mon abonnement</h2>

                <ul v-if="subscriptions.length" class="acc-list">
                  <li v-for="item in subscriptions" :key="item.id" class="acc-item">
                    <div>
                      <strong>{{ item.package_name }}</strong>
                      <span v-if="item.services.length">{{ servicesLabel(item.services) }}</span>
                      <span>
                        <template v-if="subscriptionState(item, today) === 'active'">{{ sessionsLeftLabel(sessionsLeft(item)) }} · jusqu’au {{ formatLongDate(item.ends_on) }}</template>
                        <template v-else>Valable jusqu’au {{ formatLongDate(item.ends_on) }}</template>
                      </span>
                    </div>
                    <span class="acc-pill" :class="`is-${SUBSCRIPTION_STATES[subscriptionState(item, today)].badge}`">{{ SUBSCRIPTION_STATES[subscriptionState(item, today)].label }}</span>
                  </li>
                </ul>
                <p v-else class="acc-muted">Aucun abonnement. Découvrez les forfaits au salon.</p>
              </section>

              <section v-if="overview.referral" class="acc-card" aria-labelledby="acc-ref-title">
                <h2 id="acc-ref-title">Parrainage</h2>

                <p v-if="overview.referral.referrer" class="acc-muted">Vous avez été parrainé par {{ overview.referral.referrer.name }}.</p>
                <p>
                  <strong>{{ overview.referral.counted > 0 ? referralsLabel(overview.referral.counted) : 'Aucun client parrainé pour le moment' }}</strong>
                </p>

                <ul v-if="overview.referral.rewards.length" class="acc-list">
                  <li v-for="reward in overview.referral.rewards" :key="reward.tier_id" class="acc-item">
                    <div>
                      <strong>Réduction de {{ discountLabel(reward) }}</strong>
                      <span>{{ tierThreshold(reward) }}</span>
                      <span>{{ rewardStatusText(reward, overview.referral.counted) }}</span>
                    </div>
                    <span class="acc-pill" :class="reward.status === 'available' ? 'is-ok' : reward.status === 'used' ? 'is-off' : 'is-warn'">
                      {{ reward.status === 'available' ? 'Disponible' : reward.status === 'used' ? 'Utilisée' : 'À venir' }}
                    </span>
                  </li>
                </ul>
                <p v-else class="acc-muted">Aucune réduction de parrainage n’est proposée pour le moment.</p>
              </section>

              <section class="acc-card" aria-labelledby="acc-orders-title">
                <h2 id="acc-orders-title">Mes commandes</h2>
                <p class="acc-muted">Suivez vos achats de la boutique et retrouvez ceux qui attendent un paiement.</p>
                <NuxtLink to="/mon-espace/commandes" class="acc-action">Voir mes commandes</NuxtLink>
              </section>

              <section class="acc-card" aria-labelledby="acc-addr-title">
                <h2 id="acc-addr-title">Mes adresses</h2>
                <p class="acc-muted">Gardez vos adresses de livraison pour choisir la livraison en un clic au moment de commander.</p>
                <NuxtLink to="/mon-espace/adresses" class="acc-action">Gérer mes adresses</NuxtLink>
              </section>

              <AccountProfileForm :profile="overview.profile" @saved="onProfileSaved" />
              <AccountPasswordForm />
            </div>
          </div>
        </template>
      </template>
    </div>
  </section>
</template>
