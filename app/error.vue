<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const code = computed(() => props.error.statusCode ?? 500)

const title = computed(() => {
  if (code.value === 403) return 'Accès réservé.'
  if (code.value === 404) return 'Page introuvable.'
  return 'Un souci est survenu.'
})

const text = computed(() => {
  if (code.value === 403) {
    return 'Cette page est réservée à l’équipe du salon. Connectez-vous avec un compte autorisé.'
  }
  if (code.value === 404) {
    return 'Cette page n’existe pas ou a changé d’adresse.'
  }
  return 'La page n’a pas pu s’afficher. Réessayez dans un instant.'
})

useHead({ title: title })

function goHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <main class="sab-error">
    <p class="sab-error-eyebrow">Erreur {{ code }}</p>
    <h1>{{ title }}</h1>
    <p class="sab-error-text">{{ text }}</p>
    <button type="button" class="sab-error-button" @click="goHome">
      Retour à l’accueil
    </button>
  </main>
</template>

<style>
.sab-error {
  display: grid;
  min-height: 100vh;
  align-content: center;
  justify-items: center;
  gap: 18px;
  padding: 40px 24px;
  background: #FAF8F5;
  color: #1A1208;
  font-family: var(--font-ui, system-ui, sans-serif);
  text-align: center;
}

.sab-error h1 {
  margin: 0;
  font-family: var(--font-display, Georgia, serif);
  font-size: clamp(2.2rem, 5vw, 3.4rem);
  font-weight: 500;
  line-height: 1.1;
}

.sab-error-eyebrow {
  margin: 0;
  color: #6B4226;
  font-size: .75rem;
  font-weight: 700;
  letter-spacing: .18em;
  text-transform: uppercase;
}

.sab-error-text {
  max-width: 420px;
  margin: 0;
  color: #1A1410;
}

.sab-error-button {
  min-height: 48px;
  border: 0;
  border-radius: 999px;
  background: #8C5A3A;
  padding: 0 26px;
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-weight: 700;
}

.sab-error-button:hover {
  background: #6B4226;
}
</style>
