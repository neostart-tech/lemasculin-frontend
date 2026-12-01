<script setup lang="ts">
definePageMeta({ layout: 'auth' })

import { AccountApiError, useAccountPublicApi } from '~/services/account-api'
import { mapAccountApiErrors, validateReset } from '~/utils/account'

const route = useRoute()
const { resetPassword } = useAccountPublicApi()

// Le lien reçu par e-mail porte l'adresse et le jeton : /reinitialiser-mot-de-passe?email=…&token=…
const email = computed(() => String(Array.isArray(route.query.email) ? route.query.email[0] : route.query.email ?? '').trim())
const token = computed(() => String(Array.isArray(route.query.token) ? route.query.token[0] : route.query.token ?? '').trim())
const linkIsComplete = computed(() => Boolean(email.value && token.value))

const form = reactive({ password: '', password_confirmation: '' })
const errors = ref<Partial<Record<'password' | 'password_confirmation', string>>>({})
const formError = ref('')
const linkExpired = ref(false)
const saving = ref(false)
const done = ref(false)

async function submit() {
  if (saving.value) return
  formError.value = ''
  linkExpired.value = false
  errors.value = validateReset(form)
  if (Object.keys(errors.value).length) return

  saving.value = true
  try {
    await resetPassword({ email: email.value, token: token.value, password: form.password, password_confirmation: form.password_confirmation })
    done.value = true
  } catch (error) {
    if (error instanceof AccountApiError && error.fieldErrors && Object.keys(error.fieldErrors).length) {
      errors.value = mapAccountApiErrors(error.fieldErrors, ['password', 'password_confirmation'] as const)
      // Une erreur sur l'adresse ou le jeton = lien périmé ou déjà utilisé.
      if (!Object.keys(errors.value).length) linkExpired.value = true
    } else if (error instanceof AccountApiError && error.status === 422) {
      linkExpired.value = true
    } else {
      formError.value = error instanceof AccountApiError ? error.message : 'Le mot de passe n’a pas pu être changé. Réessayez dans un instant.'
    }
  } finally {
    saving.value = false
  }
}

useSeoMeta({
  title: 'Nouveau mot de passe',
  description: 'Choisissez un nouveau mot de passe pour votre compte Le Masculin.'
})
</script>

<template>
  <AuthStage :title="done ? 'Mot de passe changé' : (!linkIsComplete || linkExpired) ? 'Ce lien ne fonctionne plus' : 'Nouveau mot de passe'" :points="[]">
    <template v-if="!done" #lead>
      <template v-if="!linkIsComplete || linkExpired">
        {{ linkIsComplete ? 'Il a déjà servi, ou il est trop ancien.' : 'Il est incomplet : copiez-le en entier depuis votre e-mail.' }}
        Demandez-en un nouveau, il arrive en quelques instants.
      </template>
      <template v-else>
        Compte : <strong>{{ email }}</strong>
      </template>
    </template>

    <div v-if="done" class="login-form">
      <p class="login-ok" role="status">Votre nouveau mot de passe est enregistré. Vous pouvez vous connecter.</p>
      <div class="login-actions">
        <NuxtLink to="/connexion" class="button button-primary login-primary-action">Se connecter</NuxtLink>
      </div>
    </div>

    <div v-else-if="!linkIsComplete || linkExpired" class="login-form">
      <div class="login-actions">
        <NuxtLink to="/mot-de-passe-oublie" class="button button-primary login-primary-action">Demander un nouveau lien</NuxtLink>
      </div>
    </div>

    <form v-else class="login-form" novalidate @submit.prevent="submit">
      <AccountField
        id="reset-password"
        v-model="form.password"
        label="Nouveau mot de passe"
        name="password"
        type="password"
        autocomplete="new-password"
        hint="8 caractères au moins."
        :error="errors.password"
      />
      <AccountField
        id="reset-password-confirmation"
        v-model="form.password_confirmation"
        label="Écrivez-le de nouveau"
        name="password_confirmation"
        type="password"
        autocomplete="new-password"
        :error="errors.password_confirmation"
      />

      <p v-if="formError" class="form-message error-message" role="alert">{{ formError }}</p>

      <button type="submit" class="login-submit-button" :disabled="saving">
        <span>{{ saving ? 'Enregistrement...' : 'Enregistrer le mot de passe' }}</span>
      </button>
    </form>
  </AuthStage>
</template>
