<script setup lang="ts">
import '~/assets/css/admin-themes.css'
import '~/assets/css/admin.css'
import { adminNav, adminShortcuts, itemVisible, pathMatches, permissionForPath, tabVisible } from '~/data/adminNav'
import type { AdminNavChild, AdminNavItem } from '~/data/adminNav'
import type { StaffRole } from '~/types/admin'

const route = useRoute()
const { user, logout, hasSeveralSalons, clearSalon, can, isSuspended, isSuperAdmin, refreshAccess } = useAuth()
const { theme, init: initTheme, setTheme, toggle: toggleTheme } = useAdminTheme()

if (import.meta.client) {
  initTheme()
}

const NAV_KEY = 'masc-admin-nav'

/** Menu réduit : choix mémorisé ; sans choix, on réduit sur les écrans peu hauts pour que tout tienne. */
function readRail(): boolean {
  if (!import.meta.client) return false

  try {
    const stored = window.localStorage.getItem(NAV_KEY)
    if (stored === 'rail') return true
    if (stored === 'full') return false
  } catch {
    // Stockage indisponible : on décide d'après la hauteur de l'écran.
  }

  return window.innerHeight < 800
}

const rail = ref(readRail())
const sheetOpen = ref(false)
const sheetEl = ref<HTMLElement | null>(null)
const plusButton = ref<HTMLButtonElement | null>(null)

const role = computed<StaffRole>(() => (user.value?.role === 'admin' ? 'admin' : 'employee'))
// Super admin ou nom du rôle attribué ; sans nom (serveur qui ne le donne pas encore), le niveau.
const roleLabel = computed(() => {
  if (isSuperAdmin.value) return 'Super admin'
  return user.value?.role_name?.trim() || (role.value === 'admin' ? 'Gérant' : 'Équipe')
})
const displayName = computed(() => user.value?.name?.trim() || 'Compte')
const initial = computed(() => displayName.value.charAt(0).toUpperCase())
const logoSrc = computed(() => (theme.value === 'dark' ? '/brand/logo-masculin-clair.png' : '/brand/logo-masculin.png'))

// Le menu ne montre que ce que le niveau du compte ET son rôle permettent (le serveur refuse le reste).
const visibleNav = computed(() => (isSuspended.value ? [] : adminNav.filter(item => itemVisible(item, role.value, can))))
const shortcuts = computed(() => (isSuspended.value ? [] : adminShortcuts.filter(item => item.roles.includes(role.value) && can(item.permission))))

// Page ouverte sans la permission (adresse tapée à la main, lien d'un ancien signet) : on dit pourquoi, sans charger la page.
const blockedPage = computed(() => !isSuspended.value && !can(permissionForPath(route.path)))

const groups = computed(() => {
  const result: { name: string; items: AdminNavItem[] }[] = []

  for (const item of visibleNav.value) {
    const found = result.find(group => group.name === item.group)
    if (found) {
      found.items.push(item)
    } else {
      result.push({ name: item.group, items: [item] })
    }
  }

  return result
})

// Téléphone : les pages déjà construites marquées « tab » deviennent des onglets, le reste est dans « Plus ».
const tabs = computed(() => visibleNav.value.filter(item => item.tab && item.ready))
const moreItems = computed(() => visibleNav.value.filter(item => !(item.tab && item.ready)))

function childrenOf(item: AdminNavItem): AdminNavChild[] {
  return (item.children ?? []).filter(child => child.roles.includes(role.value))
}

/** Page d'arrivée de l'entrée pour ce rôle (le premier onglet autorisé). */
function landing(item: AdminNavItem) {
  return (item.tabs ?? []).find(tab => tabVisible(tab, role.value, can))?.to ?? item.to
}

function isActive(item: AdminNavItem) {
  const paths = item.tabs?.length ? item.tabs.map(tab => tab.to) : [item.to]

  return paths.some(path => pathMatches(route.path, path))
}

function isChildActive(child: AdminNavChild) {
  if (child.id === 'new') return route.path === adminPath('/produits/nouveau')
  if (child.id === 'out') return route.path === adminPath('/produits') && route.query.disponibilite === 'out'

  return route.path === adminPath('/produits') && route.query.disponibilite !== 'out'
}

function currentValue(item: AdminNavItem): 'page' | 'true' | undefined {
  if (!isActive(item)) return undefined

  return childrenOf(item).some(isChildActive) ? 'true' : 'page'
}

async function disconnect() {
  await logout()
  await navigateTo(adminPath('/connexion'))
}

// Compte qui gère plusieurs salons : retour à l'écran « Quel salon ouvrir ? », sans se reconnecter.
async function switchSalon() {
  clearSalon()
  await navigateTo(adminPath('/connexion'))
}

/* ---------- Menu réduit : bulle au survol ---------- */

type Flyout = { top: number; item: AdminNavItem }

const flyout = ref<Flyout | null>(null)
let hideTimer: ReturnType<typeof setTimeout> | undefined

function showFlyout(item: AdminNavItem, event: Event) {
  if (!rail.value) return

  clearTimeout(hideTimer)
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const kids = childrenOf(item).length
  const height = kids ? 52 + kids * 40 : 36
  const wanted = kids ? rect.top - 6 : rect.top + 4

  flyout.value = { top: Math.max(8, Math.min(wanted, window.innerHeight - height - 12)), item }
}

function hideFlyout() {
  clearTimeout(hideTimer)
  hideTimer = setTimeout(() => {
    flyout.value = null
  }, 140)
}

function keepFlyout() {
  clearTimeout(hideTimer)
}

function toggleRail() {
  rail.value = !rail.value
  flyout.value = null

  try {
    window.localStorage.setItem(NAV_KEY, rail.value ? 'rail' : 'full')
  } catch {
    // Le choix reste valable pour cette visite.
  }
}

/* ---------- Téléphone : feuille « Plus » ---------- */

async function openSheet() {
  sheetOpen.value = true
  await nextTick()
  sheetEl.value?.focus()
}

function closeSheet(returnFocus = true) {
  sheetOpen.value = false

  if (returnFocus) {
    plusButton.value?.focus()
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape') return

  if (sheetOpen.value) closeSheet()
  flyout.value = null
}

function onResize() {
  if (window.innerWidth > 900 && sheetOpen.value) {
    closeSheet(false)
  }
}

watch(() => route.fullPath, () => {
  sheetOpen.value = false
  flyout.value = null
})

// Le rôle a pu être modifié ou désactivé depuis l'ouverture de la session : on le relit au retour sur l'onglet.
function onFocus() {
  void refreshAccess()
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
  window.addEventListener('focus', onFocus)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('focus', onFocus)
  clearTimeout(hideTimer)
})

useHead(() => ({
  meta: [
    { name: 'robots', content: 'noindex, nofollow' },
    { name: 'color-scheme', content: 'light dark' },
    { name: 'theme-color', content: theme.value === 'dark' ? '#0A0A0A' : '#FAF8F5' }
  ],
  bodyAttrs: { style: `background:${theme.value === 'dark' ? '#0A0A0A' : '#FAF8F5'}` },
  titleTemplate: (title?: string) => (title ? `${title} | Admin Le Masculin` : 'Admin Le Masculin')
}))
</script>

<template>
  <div class="ad" :class="{ 'is-rail': rail }" :data-theme="theme">
    <a class="ad-skip" href="#ad-content">Aller au contenu</a>

    <!-- Ordinateur : menu latéral -->
    <aside class="ad-side-wrap">
      <div class="ad-side">
        <div class="ad-side-head">
          <NuxtLink :to="adminPath()" class="ad-brand" aria-label="Admin Le Masculin, tableau de bord">
            <img :src="logoSrc" alt="" width="49" height="32">
            <span class="ad-brand-name">Admin</span>
          </NuxtLink>
          <NuxtLink :to="adminPath()" class="ad-monogram" aria-label="Admin Le Masculin, tableau de bord">M</NuxtLink>

          <AdminAlertsBell placement="side" />

          <button
            type="button"
            class="ad-collapse"
            :aria-label="rail ? 'Déplier le menu' : 'Replier le menu'"
            :aria-expanded="!rail"
            @click="toggleRail"
          >
            <AdminIcon :name="rail ? 'chevron-right' : 'chevron-left'" :size="18" />
          </button>
        </div>

        <nav class="ad-nav" aria-label="Navigation de l’admin" @scroll.passive="flyout = null">
          <div v-for="group in groups" :key="group.name" class="ad-nav-group">
            <p class="ad-nav-title">{{ group.name }}</p>

            <div
              v-for="item in group.items"
              :key="item.to"
              class="ad-nav-row"
              @mouseenter="showFlyout(item, $event)"
              @mouseleave="hideFlyout"
              @focusin="showFlyout(item, $event)"
              @focusout="hideFlyout"
            >
              <NuxtLink
                v-if="item.ready"
                :to="landing(item)"
                class="ad-nav-item"
                :class="{ 'is-active': isActive(item) }"
                :aria-current="currentValue(item)"
              >
                <AdminIcon :name="item.icon" :size="22" />
                <span class="ad-nav-label">{{ item.label }}</span>
                <AdminIcon
                  v-if="childrenOf(item).length"
                  name="chevron-down"
                  :size="16"
                  class="ad-chev"
                  :class="{ 'is-open': isActive(item) }"
                />
              </NuxtLink>

              <span v-else class="ad-nav-item is-soon" aria-disabled="true">
                <AdminIcon :name="item.icon" :size="22" />
                <span class="ad-nav-label">{{ item.label }}</span>
                <small>Bientôt</small>
              </span>

              <div v-if="!rail && isActive(item) && childrenOf(item).length" class="ad-sub">
                <NuxtLink
                  v-for="child in childrenOf(item)"
                  :key="child.id"
                  :to="child.to"
                  class="ad-sub-item"
                  :class="{ 'is-active': isChildActive(child) }"
                  :aria-current="isChildActive(child) ? 'page' : undefined"
                >
                  {{ child.label }}
                </NuxtLink>
              </div>
            </div>
          </div>

          <div v-if="shortcuts.length" class="ad-nav-group ad-shortcuts">
            <p class="ad-nav-title">Raccourcis</p>
            <NuxtLink
              v-for="shortcut in shortcuts"
              :key="shortcut.to"
              :to="shortcut.to"
              class="ad-nav-item ad-shortcut"
              :title="shortcut.label"
            >
              <span class="ad-shortcut-plus" aria-hidden="true"><AdminIcon name="plus" :size="15" /></span>
              <span class="ad-nav-label">{{ shortcut.label }}</span>
            </NuxtLink>
          </div>
        </nav>

        <div class="ad-side-foot">
          <div class="ad-theme" role="group" aria-label="Thème d’affichage">
            <button type="button" :aria-pressed="theme === 'light'" @click="setTheme('light')">
              <AdminIcon name="sun" :size="16" />
              Clair
            </button>
            <button type="button" :aria-pressed="theme === 'dark'" @click="setTheme('dark')">
              <AdminIcon name="moon" :size="16" />
              Sombre
            </button>
          </div>

          <div class="ad-user">
            <span class="ad-avatar" aria-hidden="true">{{ initial }}</span>
            <span class="ad-user-text">
              <strong>{{ displayName }}</strong>
              <small>{{ roleLabel }}</small>
            </span>
            <button
              type="button"
              class="ad-icon-button ad-theme-icon"
              :aria-label="theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'"
              :title="theme === 'dark' ? 'Thème clair' : 'Thème sombre'"
              @click="toggleTheme"
            >
              <AdminIcon :name="theme === 'dark' ? 'sun' : 'moon'" :size="18" />
            </button>
            <NuxtLink
              to="/"
              class="ad-icon-button"
              target="_blank"
              rel="noopener"
              aria-label="Voir le site (nouvel onglet)"
              title="Voir le site"
            >
              <AdminIcon name="external" :size="18" />
            </NuxtLink>
            <button v-if="hasSeveralSalons" type="button" class="ad-icon-button" aria-label="Changer de salon" title="Changer de salon" @click="switchSalon">
              <AdminIcon name="switch" :size="18" />
            </button>
            <button type="button" class="ad-icon-button" aria-label="Se déconnecter" title="Se déconnecter" @click="disconnect">
              <AdminIcon name="logout" :size="18" />
            </button>
          </div>
        </div>
      </div>
    </aside>

    <div class="ad-main">
      <!-- Téléphone : barre du haut -->
      <header class="ad-top">
        <NuxtLink :to="adminPath()" class="ad-brand" aria-label="Admin Le Masculin, tableau de bord">
          <img :src="logoSrc" alt="" width="49" height="32">
          <span class="ad-brand-name">Admin</span>
        </NuxtLink>
        <div class="ad-top-actions">
          <AdminAlertsBell placement="top" />
          <span class="ad-avatar" aria-hidden="true">{{ initial }}</span>
        </div>
      </header>

      <main id="ad-content" class="ad-content" tabindex="-1">
        <div v-if="isSuspended" class="ad-card ad-empty" role="alert">
          <h2>Accès suspendu</h2>
          <p>Votre rôle{{ user?.role_name ? ` « ${user.role_name} »` : '' }} est désactivé pour le moment. Vos données sont intactes : demandez au super administrateur de le réactiver.</p>
          <button type="button" class="ad-btn ad-btn-secondary" @click="disconnect">Se déconnecter</button>
        </div>

        <div v-else-if="blockedPage" class="ad-card ad-empty" role="alert">
          <h2>Accès non autorisé</h2>
          <p>Votre rôle{{ user?.role_name ? ` « ${user.role_name} »` : '' }} ne donne pas accès à cette page. Si c’est une erreur, demandez au super administrateur.</p>
          <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
        </div>

        <template v-else>
          <AdminSectionTabs />
          <slot />
        </template>
      </main>
    </div>

    <!-- Menu réduit : bulle qui suit la souris ou le clavier -->
    <div
      v-if="flyout && rail"
      class="ad-flyout"
      :style="{ top: `${flyout.top}px` }"
      @mouseenter="keepFlyout"
      @mouseleave="hideFlyout"
    >
      <div v-if="childrenOf(flyout.item).length && flyout.item.ready" class="ad-flyout-card">
        <strong>{{ flyout.item.label }}</strong>
        <NuxtLink
          v-for="child in childrenOf(flyout.item)"
          :key="child.id"
          :to="child.to"
          :class="{ 'is-active': isChildActive(child) }"
        >
          {{ child.label }}
        </NuxtLink>
      </div>
      <div v-else class="ad-flyout-chip" aria-hidden="true">
        {{ flyout.item.label }}<template v-if="!flyout.item.ready"> (bientôt)</template>
      </div>
    </div>

    <!-- Téléphone : onglets du bas et feuille « Plus » -->
    <nav class="ad-tabbar" aria-label="Navigation principale">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.to"
        :to="landing(tab)"
        class="ad-tab"
        :class="{ 'is-active': isActive(tab) && !sheetOpen }"
        :aria-current="currentValue(tab)"
      >
        <AdminIcon :name="tab.icon" :size="24" />
        <span>{{ tab.tabLabel ?? tab.label }}</span>
      </NuxtLink>

      <button
        ref="plusButton"
        type="button"
        class="ad-tab"
        :class="{ 'is-active': sheetOpen }"
        :aria-expanded="sheetOpen"
        aria-controls="ad-sheet"
        @click="sheetOpen ? closeSheet(false) : openSheet()"
      >
        <AdminIcon name="menu" :size="24" />
        <span>Plus</span>
      </button>
    </nav>

    <template v-if="sheetOpen">
      <div class="ad-sheet-scrim" aria-hidden="true" @click="closeSheet(false)" />

      <section
        id="ad-sheet"
        ref="sheetEl"
        class="ad-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ad-sheet-title"
        tabindex="-1"
      >
        <span class="ad-sheet-grab" aria-hidden="true" />

        <div class="ad-sheet-head">
          <h2 id="ad-sheet-title" class="ad-sheet-title">Toutes les <em>pages.</em></h2>
          <button type="button" class="ad-icon-button" aria-label="Fermer" @click="closeSheet()">
            <AdminIcon name="close" />
          </button>
        </div>

        <div class="ad-tiles">
          <template v-for="item in moreItems" :key="item.to">
            <NuxtLink v-if="item.ready" :to="landing(item)" class="ad-tile">
              <AdminIcon :name="item.icon" :size="24" />
              <span>{{ item.label }}</span>
            </NuxtLink>

            <span v-else class="ad-tile is-soon" aria-disabled="true">
              <AdminIcon :name="item.icon" :size="24" />
              <span>{{ item.label }}</span>
              <small>Bientôt</small>
            </span>
          </template>

          <NuxtLink to="/" class="ad-tile" target="_blank" rel="noopener">
            <AdminIcon name="external" :size="24" />
            <span>Voir le site</span>
          </NuxtLink>
        </div>

        <div class="ad-sheet-foot">
          <div class="ad-theme" role="group" aria-label="Thème d’affichage">
            <button type="button" :aria-pressed="theme === 'light'" @click="setTheme('light')">
              <AdminIcon name="sun" :size="16" />
              Clair
            </button>
            <button type="button" :aria-pressed="theme === 'dark'" @click="setTheme('dark')">
              <AdminIcon name="moon" :size="16" />
              Sombre
            </button>
          </div>

          <div class="ad-user">
            <span class="ad-avatar" aria-hidden="true">{{ initial }}</span>
            <span class="ad-user-text">
              <strong>{{ displayName }}</strong>
              <small>{{ roleLabel }}</small>
            </span>
            <button v-if="hasSeveralSalons" type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="switchSalon">
              <AdminIcon name="switch" :size="16" />
              Changer de salon
            </button>
            <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="disconnect">
              <AdminIcon name="logout" :size="16" />
              Se déconnecter
            </button>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
