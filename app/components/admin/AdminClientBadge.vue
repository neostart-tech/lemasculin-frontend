<script setup lang="ts">
import { clientBadge } from '~/utils/clients'

/** Le badge du client (titre à côté de son nom), d'après son nombre de passages. N'affiche rien s'il n'en a pas encore. */
const props = defineProps<{ visits: number }>()

const { badges, load } = useClientBadges()
const badge = computed(() => clientBadge(props.visits, badges.value))

onMounted(() => { void load() })
</script>

<template>
  <span v-if="badge" class="ad-client-badge" :class="`is-${badge.id}`">{{ badge.label }}</span>
</template>
