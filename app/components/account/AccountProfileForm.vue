<script setup lang="ts">
import { AccountApiError, useAccountApi } from '~/services/account-api'
import type { AccountProfile, ProfileErrors } from '~/types/account'
import { mapAccountApiErrors, validateProfile } from '~/utils/account'

/** « Mes informations » : nom et téléphone modifiables ; l'adresse e-mail est celle de la connexion. */
const props = defineProps<{ profile: AccountProfile }>()
const emit = defineEmits<{ saved: [profile: AccountProfile] }>()

const { updateProfile } = useAccountApi()

const form = reactive({ name: props.profile.name, phone: props.profile.phone })
const errors = ref<ProfileErrors>({})
const formError = ref('')
const notice = ref('')
const saving = ref(false)

async function submit() {
  if (saving.value) return
  formError.value = ''
  notice.value = ''
  errors.value = validateProfile(form)
  if (Object.keys(errors.value).length) return

  saving.value = true
  try {
    const saved = await updateProfile({ name: form.name, phone: form.phone })
    form.name = saved.name
    form.phone = saved.phone
    notice.value = 'Vos informations sont enregistrées.'
    emit('saved', saved)
  } catch (error) {
    if (error instanceof AccountApiError && Object.keys(error.fieldErrors).length) {
      errors.value = mapAccountApiErrors(error.fieldErrors, ['name', 'phone'] as const)
      if (!Object.keys(errors.value).length) formError.value = error.message
    } else {
      formError.value = error instanceof AccountApiError ? error.message : 'Vos informations n’ont pas pu être enregistrées. Réessayez dans un instant.'
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="acc-card" aria-labelledby="acc-info-title">
    <h2 id="acc-info-title">Mes informations</h2>

    <form class="acc-form" novalidate @submit.prevent="submit">
      <AccountField id="info-name" v-model="form.name" label="Nom et prénom" name="name" autocomplete="name" :maxlength="100" :error="errors.name" />
      <AccountField id="info-phone" v-model="form.phone" label="Numéro de téléphone" name="phone" type="tel" autocomplete="tel" :error="errors.phone" />

      <p class="acc-form-note">Adresse e-mail de connexion : <strong>{{ profile.email }}</strong>. Pour la changer, contactez le salon.</p>

      <p v-if="formError" class="form-message error-message" role="alert">{{ formError }}</p>
      <p v-if="notice" class="login-ok" role="status">{{ notice }}</p>

      <button type="submit" class="button button-primary" :disabled="saving">{{ saving ? 'Enregistrement…' : 'Enregistrer' }}</button>
    </form>
  </section>
</template>
