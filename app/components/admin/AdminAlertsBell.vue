<script setup lang="ts">
/** La cloche d'alertes : un chiffre sur la cloche, et la liste de ce qui attend. */
const props = defineProps<{ placement: 'side' | 'top' }>()

const route = useRoute()
const { alerts, total, checkedAt, loading, failed, refresh, start, stop } = useAdminAlerts()

const open = ref(false)
const button = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const panelStyle = ref<Record<string, string>>({})
const panelId = `ad-alerts-${props.placement}`

const countText = computed(() => (total.value > 9 ? '9+' : String(total.value)))
const buttonLabel = computed(() => (total.value > 0 ? `Alertes : ${total.value} à voir` : 'Alertes : rien à signaler'))
const checkedText = computed(() => {
  if (!checkedAt.value) return ''
  return new Date(checkedAt.value).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
})

function place() {
  const rect = button.value?.getBoundingClientRect()
  if (!rect) return

  if (props.placement === 'top') {
    panelStyle.value = { top: `${Math.round(rect.bottom + 8)}px`, left: '12px', right: '12px' }
    return
  }

  // Le panneau s'ouvre à droite du menu (pas par-dessus), à la hauteur de la cloche.
  const menuRight = button.value?.closest('.ad-side')?.getBoundingClientRect().right ?? rect.right
  const top = Math.max(12, Math.round(rect.top))
  panelStyle.value = { top: `${top}px`, left: `${Math.round(menuRight + 12)}px`, maxHeight: `${Math.max(180, window.innerHeight - top - 16)}px` }
}

async function openPanel() {
  place()
  open.value = true
  void refresh(true)
  await nextTick()
  panel.value?.focus()
}

function closePanel(returnFocus = false) {
  open.value = false
  if (returnFocus) button.value?.focus()
}

function toggle() {
  if (open.value) closePanel()
  else void openPanel()
}

function onPointerDown(event: PointerEvent) {
  if (!open.value) return

  const target = event.target as Node
  if (panel.value?.contains(target) || button.value?.contains(target)) return
  closePanel()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    event.stopPropagation()
    closePanel(true)
  }
}

onMounted(() => {
  start()
  document.addEventListener('pointerdown', onPointerDown)
  document.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', place)
})

onBeforeUnmount(() => {
  stop()
  document.removeEventListener('pointerdown', onPointerDown)
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', place)
})

// Après une page changée, les chiffres ont pu bouger (demande confirmée, avis lu…) : on relit, sans se presser.
watch(() => route.path, () => {
  open.value = false
  void refresh()
})
</script>

<template>
  <div class="ad-alerts" :class="`is-${placement}`">
    <button
      ref="button"
      type="button"
      class="ad-alerts-btn"
      :aria-label="buttonLabel"
      :aria-expanded="open"
      :aria-controls="open ? panelId : undefined"
      @click="toggle"
    >
      <AdminIcon name="bell" :size="20" />
      <span v-if="total > 0" class="ad-alerts-dot" aria-hidden="true">{{ countText }}</span>
    </button>

    <div v-if="open" :id="panelId" ref="panel" class="ad-alerts-panel" :style="panelStyle" role="region" aria-label="Alertes" tabindex="-1">
      <div class="ad-alerts-head">
        <strong>Alertes</strong>
        <button type="button" class="ad-alerts-refresh" :disabled="loading" @click="refresh(true)">
          {{ loading ? 'Mise à jour…' : 'Actualiser' }}
        </button>
      </div>

      <ul v-if="alerts.length" class="ad-alerts-list">
        <li v-for="alert in alerts" :key="alert.id">
          <NuxtLink :to="alert.to" class="ad-alerts-item" @click="closePanel()">
            <span class="ad-alerts-count" :class="`is-${alert.tone}`">{{ alert.count }}</span>
            <span class="ad-alerts-text">{{ alert.label }}</span>
            <AdminIcon name="chevron-right" :size="16" />
          </NuxtLink>
        </li>
      </ul>
      <p v-else class="ad-alerts-empty">Rien à signaler pour le moment.</p>

      <p v-if="failed" class="ad-alerts-note" role="status">Certaines alertes n’ont pas pu être lues.</p>
      <p v-if="checkedText" class="ad-alerts-foot">Mis à jour à {{ checkedText }}</p>
    </div>
  </div>
</template>
