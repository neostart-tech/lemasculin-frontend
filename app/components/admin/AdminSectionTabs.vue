<script setup lang="ts">
import { adminNav, pathMatches, tabVisible } from '~/data/adminNav'

/**
 * Onglets en haut des pages d'une même section du menu
 * (ex. Clients : Clients · Passages · Abonnements · Parrainage).
 * Ils n'apparaissent que s'il y a au moins deux pages permises pour le rôle.
 */
const route = useRoute()
const { user, can } = useAuth()

const role = computed(() => (user.value?.role === 'admin' ? 'admin' : 'employee'))

const section = computed(() =>
  adminNav.find(item => item.tabs?.some(tab => pathMatches(route.path, tab.to)))
)

const tabs = computed(() => (section.value?.tabs ?? []).filter(tab => tabVisible(tab, role.value, can)))

// Si deux adresses correspondent, la plus précise gagne.
const activeTo = computed(() =>
  tabs.value
    .filter(tab => pathMatches(route.path, tab.to))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to
)
</script>

<template>
  <nav
    v-if="section && tabs.length > 1"
    class="ad-section-tabs"
    :aria-label="`Pages de la section ${section.label}`"
  >
    <NuxtLink
      v-for="tab in tabs"
      :key="tab.to"
      :to="tab.to"
      class="ad-section-tab"
      :class="{ 'is-active': tab.to === activeTo }"
      :aria-current="tab.to === activeTo ? 'page' : undefined"
    >
      {{ tab.label }}
    </NuxtLink>
  </nav>
</template>
