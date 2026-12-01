<script setup lang="ts">
definePageMeta({ layout: 'auth' })

import { AccountApiError, useAccountPublicApi } from '~/services/account-api'
import type { RegisterErrors, RegisterInput } from '~/types/account'
import { mapAccountApiErrors, validateRegister } from '~/utils/account'
import { defaultLanding, safeInternalRedirect } from '~/utils/safeRedirect'

const route = useRoute()
const router = useRouter()
const { register } = useAccountPublicApi()
// Une session d'équipe n'est pas une session de client : sur cette page, seul un client connecté est « déjà connecté ».
const { isClient: isAuthenticated, user, initialize, startSession } = useAuth()

// Comme sur la réservation : prénom et nom séparés. Le compte garde « Prénom Nom ».
const form = reactive({ prenom: '', nom: '', phone: '', email: '', password: '', password_confirmation: '' })
const errors = ref<RegisterErrors & { prenom?: string }>({})
const formError = ref('')
const saving = ref(false)

const requestedPath = computed(() => safeInternalRedirect(route.query.redirect))
const linkQuery = computed(() => (requestedPath.value ? { redirect: requestedPath.value } : {}))
const REGISTER_FIELDS = ['name', 'phone', 'email', 'password', 'password_confirmation'] as const

onMounted(() => { void initialize() })

async function submit() {
  if (saving.value) return
  formError.value = ''

  const input: RegisterInput = {
    name: `${form.prenom.trim()} ${form.nom.trim()}`.trim(),
    phone: form.phone,
    email: form.email,
    password: form.password,
    password_confirmation: form.password_confirmation
  }
  const found: RegisterErrors & { prenom?: string } = validateRegister(input)
  // « Indiquez votre nom » : on dit précisément lequel des deux champs manque.
  delete found.name
  if (!form.prenom.trim()) found.prenom = 'Indiquez votre prénom.'
  if (!form.nom.trim()) found.name = 'Indiquez votre nom.'
  else if (input.name.length > 100) found.name = 'Ce nom est trop long (100 caractères au maximum).'
  errors.value = found
  if (Object.keys(found).length) return

  saving.value = true
  try {
    startSession(await register(input))
    await router.push(requestedPath.value || defaultLanding(user.value?.role))
  } catch (error) {
    if (error instanceof AccountApiError && Object.keys(error.fieldErrors).length) {
      errors.value = mapAccountApiErrors(error.fieldErrors, REGISTER_FIELDS)
      if (!Object.keys(errors.value).length) formError.value = error.message
    } else {
      formError.value = error instanceof AccountApiError ? error.message : 'Le compte n’a pas pu être créé. Réessayez dans un instant.'
    }
  } finally {
    saving.value = false
  }
}

useSeoMeta({
  title: 'Créer un compte',
  description: 'Créez votre compte Le Masculin pour suivre vos rendez-vous, retrouver vos factures et profiter de vos avantages.'
})
</script>

<template>
  <AuthStage :title="isAuthenticated ? 'Vous êtes déjà connecté' : 'Créer un compte'">
    <template v-if="!isAuthenticated" #lead>
      Un compte vous permet de suivre vos rendez-vous, de retrouver vos factures, de voir vos avantages et de commander dans la boutique.
      Pour réserver, il n’est pas obligatoire.
    </template>

    <div v-if="isAuthenticated" class="login-actions">
      <NuxtLink :to="defaultLanding(user?.role)" class="button button-primary login-primary-action">
        {{ user?.role === 'client' ? 'Aller à Mon espace' : 'Ouvrir l’administration' }}
      </NuxtLink>
    </div>

    <form v-else class="login-form" novalidate @submit.prevent="submit">
      <div class="login-grid">
        <AccountField id="register-firstname" v-model="form.prenom" label="Prénom" name="given-name" autocomplete="given-name" :maxlength="60" :error="errors.prenom" />
        <AccountField id="register-lastname" v-model="form.nom" label="Nom" name="family-name" autocomplete="family-name" :maxlength="60" :error="errors.name" />
      </div>

      <div class="login-grid">
        <AccountField
          id="register-phone"
          v-model="form.phone"
          label="Numéro de téléphone"
          name="phone"
          type="tel"
          autocomplete="tel"
          placeholder="+228 90 00 00 00"
          hint="Le numéro que vous donnez au salon."
          :error="errors.phone"
        />
        <AccountField id="register-email" v-model="form.email" label="Adresse e-mail" name="email" type="email" autocomplete="email" :maxlength="150" :error="errors.email" />
      </div>

      <div class="login-grid">
        <AccountField
          id="register-password"
          v-model="form.password"
          label="Mot de passe"
          name="password"
          type="password"
          autocomplete="new-password"
          hint="8 caractères au moins."
          :error="errors.password"
        />
        <AccountField
          id="register-password-confirmation"
          v-model="form.password_confirmation"
          label="Écrivez-le de nouveau"
          name="password_confirmation"
          type="password"
          autocomplete="new-password"
          :error="errors.password_confirmation"
        />
      </div>

      <p v-if="formError" class="form-message error-message" role="alert">{{ formError }}</p>

      <button type="submit" class="login-submit-button" :disabled="saving">
        <span>{{ saving ? 'Création en cours...' : 'Créer mon compte' }}</span>
      </button>

      <p class="login-links">
        <span>Vous avez déjà un compte ?</span>
        <NuxtLink :to="{ path: '/connexion', query: linkQuery }" class="login-link">Se connecter</NuxtLink>
      </p>
    </form>
  </AuthStage>
</template>
