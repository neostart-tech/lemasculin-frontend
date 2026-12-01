<script setup lang="ts">
definePageMeta({ layout: 'auth' })

import { AccountApiError, useAccountPublicApi } from '~/services/account-api'
import { validateEmailValue } from '~/utils/account'
import { safeInternalRedirect } from '~/utils/safeRedirect'

const route = useRoute()
const { forgotPassword } = useAccountPublicApi()
const { phone, phoneHref } = useSiteInfo()

const email = ref('')
const emailError = ref('')
const formError = ref('')
const sending = ref(false)
const sent = ref(false)

const requestedPath = computed(() => safeInternalRedirect(route.query.redirect))

async function submit() {
  if (sending.value) return
  formError.value = ''
  emailError.value = validateEmailValue(email.value)
  if (emailError.value) return

  sending.value = true
  try {
    // Même réponse que l'adresse ait un compte ou non : on ne révèle jamais qui est inscrite.
    await forgotPassword(email.value)
    sent.value = true
  } catch (error) {
    formError.value = error instanceof AccountApiError ? error.message : 'La demande n’a pas pu être envoyée. Réessayez dans un instant.'
  } finally {
    sending.value = false
  }
}

useSeoMeta({
  title: 'Mot de passe oublié',
  description: 'Recevez un lien pour choisir un nouveau mot de passe.'
})
</script>

<template>
  <AuthStage :title="sent ? 'Regardez vos e-mails' : 'Mot de passe oublié'" :points="[]">
    <template v-if="!sent" #lead>
      Écrivez l’adresse e-mail de votre compte. Nous vous envoyons un lien pour choisir un nouveau mot de passe.
    </template>

    <div v-if="sent" class="login-form">
      <p class="login-ok" role="status">
        Si un compte existe avec l’adresse {{ email.trim() }}, un e-mail vient de partir avec un lien pour choisir un nouveau mot de passe.
      </p>
      <p class="login-lead">Pensez à regarder dans vos courriers indésirables. Le lien ne sert qu’une fois.</p>

      <p class="login-links">
        <NuxtLink :to="{ path: '/connexion', query: requestedPath ? { redirect: requestedPath } : {} }" class="login-link">Retour à la connexion</NuxtLink>
        <a v-if="phoneHref" :href="phoneHref" class="login-link">Rien reçu ? Appelez le {{ phone }}</a>
      </p>
    </div>

    <form v-else class="login-form" novalidate @submit.prevent="submit">
      <AccountField id="forgot-email" v-model="email" label="Adresse e-mail" name="email" type="email" autocomplete="email" :error="emailError" />

      <p v-if="formError" class="form-message error-message" role="alert">{{ formError }}</p>

      <button type="submit" class="login-submit-button" :disabled="sending">
        <span>{{ sending ? 'Envoi en cours...' : 'Envoyer le lien' }}</span>
      </button>

      <p class="login-links">
        <NuxtLink :to="{ path: '/connexion', query: requestedPath ? { redirect: requestedPath } : {} }" class="login-link">Retour à la connexion</NuxtLink>
      </p>
    </form>
  </AuthStage>
</template>
