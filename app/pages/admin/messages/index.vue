<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminMessage, MessageStatus } from '~/types/admin'
import {
  formatMessageDate,
  mailtoHref,
  messageKindLabel,
  messageSnippet,
  messageStatusLabel,
  replyMailto,
  replyWhatsApp,
  unreadMessageCount
} from '~/utils/messages'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Messages' })

const config = useRuntimeConfig()
const { user } = useAuth()
const { messages } = useAdminApi()

// Gérant seulement. La vraie protection reste côté API (403).
const isAdmin = computed(() => user.value?.role === 'admin')

type Filter = 'all' | 'new' | 'read' | 'answered' | 'newsletter'
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tous' },
  { id: 'new', label: 'Nouveaux' },
  { id: 'read', label: 'Lus' },
  { id: 'answered', label: 'Répondus' },
  { id: 'newsletter', label: 'Lettre d’information' }
]

const items = ref<AdminMessage[]>([])
const loading = ref(true)
const errorMessage = ref('')
const notice = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)
const filter = ref<Filter>('all')
const openId = ref<number | null>(null)

const newCount = computed(() => unreadMessageCount(items.value))
const shown = computed(() => items.value.filter((item) => {
  if (filter.value === 'all') return true
  if (filter.value === 'newsletter') return item.kind === 'newsletter'
  return item.status === filter.value
}))

function countFor(id: Filter): number {
  if (id === 'all') return items.value.length
  if (id === 'newsletter') return items.value.filter(item => item.kind === 'newsletter').length
  return items.value.filter(item => item.status === id).length
}

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    items.value = await messages.list()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les messages ne peuvent pas être chargés.'
  } finally {
    loading.value = false
  }
}

function replaceItem(updated: AdminMessage | null, id: number, status: MessageStatus) {
  // Réponse vide du serveur : on applique l'état demandé sur la copie locale.
  items.value = items.value.map(item => (item.id === id ? (updated ?? { ...item, status }) : item))
}

async function setStatus(item: AdminMessage, status: MessageStatus, silent = false) {
  if (busyId.value !== null || item.status === status) return

  busyId.value = item.id
  actionError.value = ''
  if (!silent) notice.value = ''

  try {
    replaceItem(await messages.setStatus(item.id, status), item.id, status)
    if (!silent) notice.value = `Le message de ${item.name || item.email} est marqué « ${messageStatusLabel(status, item.kind).toLowerCase()} ».`
  } catch (error) {
    actionError.value = `L’état du message n’a pas pu être changé. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }
}

// Ouvrir un message nouveau le marque comme lu (comme une boîte mail).
async function toggle(item: AdminMessage) {
  if (openId.value === item.id) {
    openId.value = null
    return
  }
  openId.value = item.id
  if (item.status === 'new') await setStatus(item, 'read', true)
}

/* ---------- Supprimer ---------- */

const removing = ref<AdminMessage | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(item: AdminMessage, event: Event) {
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
    await messages.remove(item.id)
    items.value = await messages.list()
    if (openId.value === item.id) openId.value = null
    notice.value = `Le message de ${item.name || item.email} est supprimé.`
  } catch (error) {
    actionError.value = `Le message n’a pas pu être supprimé. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.getElementById('msg-title')?.focus()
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
        <p class="ad-eyebrow">Contenu du site</p>
        <h1 id="msg-title" class="ad-title" tabindex="-1">Vos <em>messages.</em></h1>
        <p class="ad-lead">Écrits depuis le formulaire de contact et l’inscription à la lettre d’information du site.</p>
      </div>
    </header>

    <div v-if="!isAdmin" class="ad-card ad-empty">
      <h2>Réservé au gérant</h2>
      <p>Seul le gérant peut lire les messages reçus par le site.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement des messages…</p>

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
        <h2>Aucun message pour l’instant</h2>
        <p>Les messages écrits sur le site apparaîtront ici, avec une alerte dans la cloche et sur le tableau de bord.</p>
      </div>

      <section v-else class="ad-card ad-msgs" aria-label="Liste des messages">
        <div class="ad-msgs-top">
          <div class="ad-chips" role="group" aria-label="Filtrer les messages">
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
            {{ items.length }} message{{ items.length > 1 ? 's' : '' }}<template v-if="newCount > 0"> · {{ newCount }} nouveau{{ newCount > 1 ? 'x' : '' }}</template>
          </p>
        </div>

        <p v-if="shown.length === 0" class="ad-hint ad-msgs-none">Aucun message dans cette catégorie.</p>

        <ul v-else class="ad-msg-list">
          <li v-for="item in shown" :key="item.id" class="ad-msg" :class="{ 'is-new': item.status === 'new', 'is-open': openId === item.id }">
            <button
              type="button"
              class="ad-msg-head"
              :aria-expanded="openId === item.id"
              :aria-controls="`msg-body-${item.id}`"
              @click="toggle(item)"
            >
              <span class="ad-msg-who">
                <strong>{{ item.name || item.email }}</strong>
                <span v-if="item.status === 'new'" class="ad-tag">Nouveau</span>
                <span v-else-if="item.status === 'answered'" class="ad-tag ad-tag-ok">{{ messageStatusLabel(item.status, item.kind) }}</span>
                <span v-if="item.kind === 'newsletter'" class="ad-tag ad-tag-role">Lettre d’information</span>
              </span>
              <span class="ad-msg-snippet">{{ item.subject ? `${item.subject} — ` : '' }}{{ messageSnippet(item) }}</span>
              <span class="ad-hint ad-msg-date">{{ formatMessageDate(item.created_at) || '—' }}</span>
            </button>

            <div v-if="openId === item.id" :id="`msg-body-${item.id}`" class="ad-msg-body">
              <dl class="ad-msg-meta">
                <div>
                  <dt>E-mail</dt>
                  <dd><a :href="mailtoHref(item.email)">{{ item.email }}</a></dd>
                </div>
                <div v-if="item.phone">
                  <dt>Téléphone</dt>
                  <dd><a :href="`tel:${item.phone.replace(/[^+\d]/g, '')}`">{{ item.phone }}</a></dd>
                </div>
                <div>
                  <dt>Compte en ligne</dt>
                  <dd>{{ item.account_id ? 'Oui, envoyé depuis un compte' : 'Non, envoyé sans compte' }}</dd>
                </div>
                <div>
                  <dt>Type</dt>
                  <dd>{{ messageKindLabel(item.kind) }}</dd>
                </div>
              </dl>

              <p v-if="item.subject" class="ad-msg-subject"><strong>Sujet :</strong> {{ item.subject }}</p>
              <p class="ad-msg-text">{{ item.kind === 'newsletter' ? 'Cette personne souhaite recevoir vos actualités et offres.' : item.message }}</p>

              <div class="ad-actions ad-msg-actions">
                <a
                  v-if="item.kind === 'contact'"
                  class="ad-btn ad-btn-primary ad-btn-sm"
                  :href="replyMailto(item, String(config.public.siteName))"
                  @click="setStatus(item, 'answered', true)"
                >
                  <AdminIcon name="external" :size="16" />
                  Répondre par e-mail
                </a>
                <a
                  v-if="item.kind === 'contact' && replyWhatsApp(item)"
                  class="ad-btn ad-btn-secondary ad-btn-sm"
                  :href="replyWhatsApp(item)"
                  target="_blank"
                  rel="noopener noreferrer"
                  @click="setStatus(item, 'answered', true)"
                >
                  WhatsApp
                </a>
                <button
                  v-if="item.status !== 'answered'"
                  type="button"
                  class="ad-btn ad-btn-secondary ad-btn-sm"
                  :disabled="busyId !== null"
                  @click="setStatus(item, 'answered')"
                >
                  <AdminIcon name="check" :size="16" />
                  Marquer {{ item.kind === 'newsletter' ? 'comme traité' : 'comme répondu' }}
                </button>
                <button
                  v-else
                  type="button"
                  class="ad-btn ad-btn-secondary ad-btn-sm"
                  :disabled="busyId !== null"
                  @click="setStatus(item, 'new')"
                >
                  Remettre en « nouveau »
                </button>
                <button
                  type="button"
                  class="ad-btn ad-btn-secondary ad-btn-sm"
                  :disabled="busyId !== null"
                  :aria-label="`Supprimer le message de ${item.name || item.email}`"
                  @click="askRemove(item, $event)"
                >
                  <AdminIcon name="trash" :size="16" />
                  Supprimer
                </button>
              </div>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer ce message ?</h2>
        <p>Le message de {{ removing.name || removing.email }} sera effacé. Cette action est définitive.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder le message</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>
