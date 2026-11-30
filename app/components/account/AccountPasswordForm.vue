<script setup lang="ts">
import { AccountApiError, useAccountApi } from '~/services/account-api'
import type { PasswordErrors, PasswordInput } from '~/types/account'
import { mapAccountApiErrors, validatePasswordChange } from '~/utils/account'

/** « Mot de passe » : on demande l'ancien avant d'en choisir un nouveau. */
const { changePassword } = useAccountApi()

const form = reactive<PasswordInput>({ current_password: '', password: '', password_confirmation: '' })
const errors = ref<PasswordErrors>({})
const formError = ref('')
const notice = ref('')
const saving = ref(false)

async function submit() {
  if (saving.value) return
  formError.value = ''
  notice.value = ''
  errors.value = validatePasswordChange(form)
  if (Object.keys(errors.value).length) return

  saving.value = true
  try {
    await changePassword({ ...form })
    Object.assign(form, { current_password: '', password: '', password_confirmation: '' })
    notice.value = 'Votre mot de passe est changé.'
  } catch (error) {
    if (error instanceof AccountApiError && Object.keys(error.fieldErrors).length) {
      errors.value = mapAccountApiErrors(error.fieldErrors, ['current_password', 'password', 'password_confirmation'] as const)
      if (!Object.keys(errors.value).length) formError.value = error.message
    } else {
      formError.value = error instanceof AccountApiError ? error.message : 'Le mot de passe n’a pas pu être changé. Réessayez dans un instant.'
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="acc-card" aria-labelledby="acc-password-title">
    <h2 id="acc-password-title">Mot de passe</h2>

    <form class="acc-form" novalidate @submit.prevent="submit">
      <AccountField id="pwd-current" v-model="form.current_password" label="Mot de passe actuel" name="current_password" type="password" autocomplete="current-password" :error="errors.current_password" />
      <AccountField id="pwd-new" v-model="form.password" label="Nouveau mot de passe" name="password" type="password" autocomplete="new-password" hint="8 caractères au moins." :error="errors.password" />
      <AccountField id="pwd-confirmation" v-model="form.password_confirmation" label="Écrivez-le de nouveau" name="password_confirmation" type="password" autocomplete="new-password" :error="errors.password_confirmation" />

      <p v-if="formError" class="form-message error-message" role="alert">{{ formError }}</p>
      <p v-if="notice" class="login-ok" role="status">{{ notice }}</p>

      <button type="submit" class="button button-primary" :disabled="saving">{{ saving ? 'Enregistrement…' : 'Changer le mot de passe' }}</button>
    </form>
  </section>
</template>
