<script setup lang="ts">
type Prompt = {
  title: string
  text: string
}

const route = useRoute()
const { isAuthenticated, initialize } = useAuth()

const ready = ref(false)
const dismissed = ref(false)

const prompts: Record<string, Prompt> = {
  '/boutique': {
    title: 'Commandez en toute simplicité.',
    text:
      'Connectez-vous pour confirmer la disponibilité de vos articles et poursuivre votre commande.'
  },
  '/panier': {
    title: 'Préparez votre commande.',
    text:
      'Connectez-vous pour confirmer la disponibilité de vos articles. Votre panier est conservé pendant la connexion.'
  },
  '/reservation': {
    title: 'Suivez votre rendez-vous simplement.',
    text:
      'Connectez-vous pour retrouver vos rendez-vous et vos factures. Vous pouvez aussi réserver sans compte.'
  }
}

const prompt = computed(() => prompts[route.path] ?? null)
const storageKey = computed(
  () => `masculin-login-prompt:${route.path}`
)
const destination = computed(() => ({
  path: '/connexion',
  query: { redirect: route.fullPath }
}))
const signup = computed(() => ({
  path: '/inscription',
  query: { redirect: route.fullPath }
}))

const visible = computed(
  () =>
    ready.value &&
    Boolean(prompt.value) &&
    !isAuthenticated.value &&
    !dismissed.value
)

function readDismissal() {
  dismissed.value =
    import.meta.client &&
    sessionStorage.getItem(storageKey.value) === '1'
}

function dismiss() {
  dismissed.value = true

  if (import.meta.client) {
    sessionStorage.setItem(storageKey.value, '1')
  }
}

onMounted(async () => {
  readDismissal()

  try {
    await initialize()
  } finally {
    ready.value = true
  }
})

watch(
  () => route.path,
  () => {
    readDismissal()
    ready.value = true
  }
)
</script>

<template>
  <Transition name="sab-login-prompt">
    <aside
      v-if="visible && prompt"
      class="sab-login-prompt"
      role="region"
      aria-labelledby="sab-login-prompt-title"
      aria-live="polite"
    >
      <button
        type="button"
        class="sab-login-prompt-close"
        aria-label="Fermer la suggestion de connexion"
        @click="dismiss"
      >
        ×
      </button>

      <p class="eyebrow">Votre espace client</p>

      <h2 id="sab-login-prompt-title">
        {{ prompt.title }}
      </h2>

      <p>{{ prompt.text }}</p>

      <div class="sab-login-prompt-actions">
        <NuxtLink
          :to="destination"
          class="button button-primary"
        >
          Se connecter
        </NuxtLink>

        <NuxtLink
          :to="signup"
          class="sab-login-prompt-later"
        >
          Créer un compte
        </NuxtLink>

        <button
          type="button"
          class="sab-login-prompt-later"
          @click="dismiss"
        >
          Continuer sans me connecter
        </button>
      </div>
    </aside>
  </Transition>
</template>
