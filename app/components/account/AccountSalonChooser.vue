<script setup lang="ts">
import { salonIdentity } from '~/data/salons'
import type { AccessibleSalon } from '~/types/salon'

// Écran « Quel salon ouvrir ? », affiché après la connexion de l'équipe quand le compte gère plusieurs salons (ex. Sab et Le Masculin).
// Deux cartes côte à côte (l'une sous l'autre sur téléphone) : un clic agrandit la carte choisie, l'autre s'efface, puis on entre dans l'administration.
// Un compte qui n'a qu'un salon ne voit jamais cet écran : il entre directement.
const props = defineProps<{
  salons: AccessibleSalon[]
  /** Le salon servi par CE site : on y entre directement. Les autres s'ouvrent à leur propre adresse (réglages sabAdminUrl / masculinAdminUrl). */
  currentSlug: string
}>()

const emit = defineEmits<{ enter: [slug: string] }>()

const config = useRuntimeConfig()
const opened = ref<string | null>(null)
const notice = ref('')

const cards = computed(() => props.salons.map(salon => ({
  salon,
  identity: salonIdentity(salon.slug, salon.name)
})))

const reducedMotion = () => import.meta.client && window.matchMedia('(prefers-reduced-motion: reduce)').matches

function externalUrl(slug: string): string {
  if (slug === 'sab-esthetic') return String(config.public.sabAdminUrl || '')
  if (slug === 'le-masculin') return String(config.public.masculinAdminUrl || '')
  return ''
}

function pick(slug: string) {
  if (opened.value) return
  opened.value = slug

  window.setTimeout(() => {
    if (slug === props.currentSlug) {
      emit('enter', slug)
      return
    }

    const url = externalUrl(slug)
    if (url) {
      window.location.assign(url)
      return
    }

    const name = salonIdentity(slug).name
    notice.value = `Le tableau de bord de ${name} n’est pas encore relié à ce site.`
  }, reducedMotion() ? 0 : 650)
}

function back() {
  opened.value = null
  notice.value = ''
}
</script>

<template>
  <div class="sc">
    <p class="sc-hint">Choisissez le salon dont vous voulez ouvrir le tableau de bord.</p>

    <ul class="sc-cards" :class="{ 'is-open': opened }">
      <li
        v-for="card in cards"
        :key="card.salon.slug"
        class="sc-item"
        :class="{ 'is-chosen': opened === card.salon.slug, 'is-away': opened && opened !== card.salon.slug }"
      >
        <button
          type="button"
          class="sc-card"
          :class="`is-${card.identity.tone}`"
          :disabled="Boolean(opened)"
          :aria-label="`Ouvrir le tableau de bord de ${card.identity.name}`"
          @click="pick(card.salon.slug)"
        >
          <img
            v-if="card.identity.logo"
            class="sc-logo"
            :src="card.identity.logo"
            alt=""
            height="92"
          >
          <span class="sc-name">{{ card.identity.name }}</span>
          <span v-if="card.identity.tagline" class="sc-tagline">{{ card.identity.tagline }}</span>
          <span class="sc-go">
            {{ opened === card.salon.slug && !notice ? 'Ouverture…' : 'Ouvrir' }}
            <span aria-hidden="true">→</span>
          </span>
        </button>
      </li>
    </ul>

    <p v-if="notice" class="sc-notice" role="status">
      {{ notice }}
      <button type="button" class="login-link sc-back" @click="back">Revenir au choix</button>
    </p>

    <p class="sc-sr" role="status">{{ opened && !notice ? 'Ouverture du tableau de bord…' : '' }}</p>
  </div>
</template>
