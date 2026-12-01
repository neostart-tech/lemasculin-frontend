<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminService, UserFormErrors, UserFormValues } from '~/types/admin'
import { JOB_TITLE_SUGGESTIONS, USER_LIMITS, USER_ROLES } from '~/utils/users'

const form = defineModel<UserFormValues>({ required: true })

defineProps<{
  errors: UserFormErrors
  isNew: boolean
  /** C'est le compte de la personne connecté : elle ne peut pas changer son propre rôle. */
  isSelf?: boolean
}>()

const showPassword = ref(false)
const roleHint = computed(() => USER_ROLES.find(role => role.id === form.value.role)?.hint ?? '')

// Soins du catalogue, pour dire ce que la personne réalise (facultatif).
const { services } = useAdminApi()
const serviceList = ref<AdminService[]>([])
const servicesState = ref<'loading' | 'ok' | 'failed'>('loading')

onMounted(async () => {
  try {
    serviceList.value = (await services.list({ per_page: 100 })).data
    servicesState.value = 'ok'
  } catch {
    servicesState.value = 'failed'
  }
})

const isChosen = (id: number) => form.value.service_ids.includes(id)

function toggleService(id: number) {
  form.value.service_ids = isChosen(id) ? form.value.service_ids.filter(value => value !== id) : [...form.value.service_ids, id]
}
</script>

<template>
  <div class="ad-user-fields">
    <div class="ad-field" :class="{ 'has-error': errors.name }">
      <label class="ad-label" for="u-name">Nom</label>
      <input
        id="u-name"
        v-model="form.name"
        class="ad-input"
        type="text"
        autocomplete="off"
        :maxlength="USER_LIMITS.name + 20"
        :aria-invalid="Boolean(errors.name)"
        :aria-describedby="errors.name ? 'u-name-error' : undefined"
      >
      <p v-if="errors.name" id="u-name-error" class="ad-error" role="alert">{{ errors.name }}</p>
    </div>

    <div class="ad-field" :class="{ 'has-error': errors.email }">
      <label class="ad-label" for="u-email">Adresse e-mail</label>
      <input
        id="u-email"
        v-model="form.email"
        class="ad-input"
        type="email"
        inputmode="email"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        :maxlength="USER_LIMITS.email + 20"
        :aria-invalid="Boolean(errors.email)"
        :aria-describedby="errors.email ? 'u-email-error' : 'u-email-hint'"
      >
      <p v-if="errors.email" id="u-email-error" class="ad-error" role="alert">{{ errors.email }}</p>
      <p v-else id="u-email-hint" class="ad-hint">Elle sert à se connecter.</p>
    </div>

    <div class="ad-field" :class="{ 'has-error': errors.role }">
      <label class="ad-label" for="u-role">Rôle</label>
      <select
        id="u-role"
        v-model="form.role"
        class="ad-select ad-select-full"
        :disabled="isSelf"
        :aria-invalid="Boolean(errors.role)"
        aria-describedby="u-role-hint"
      >
        <option v-for="role in USER_ROLES" :key="role.id" :value="role.id">{{ role.label }}</option>
      </select>
      <p v-if="errors.role" class="ad-error" role="alert">{{ errors.role }}</p>
      <p id="u-role-hint" class="ad-hint">
        {{ isSelf ? 'Vous ne pouvez pas changer votre propre rôle.' : roleHint }}
      </p>
    </div>

    <div class="ad-field" :class="{ 'has-error': errors.job_title }">
      <label class="ad-label" for="u-job">Poste <small>(facultatif)</small></label>
      <input
        id="u-job"
        v-model="form.job_title"
        class="ad-input"
        type="text"
        list="u-job-ideas"
        autocomplete="off"
        :maxlength="USER_LIMITS.jobTitle + 20"
        :aria-invalid="Boolean(errors.job_title)"
        :aria-describedby="errors.job_title ? 'u-job-error' : 'u-job-hint'"
      >
      <datalist id="u-job-ideas">
        <option v-for="idea in JOB_TITLE_SUGGESTIONS" :key="idea" :value="idea" />
      </datalist>
      <p v-if="errors.job_title" id="u-job-error" class="ad-error" role="alert">{{ errors.job_title }}</p>
      <p v-else id="u-job-hint" class="ad-hint">Ce que fait la personne dans le salon. Écrivez ce que vous voulez ou choisissez une idée.</p>
    </div>

    <fieldset class="ad-field ad-fieldset">
      <legend class="ad-label">Soins réalisés <small>(facultatif)</small></legend>
      <p v-if="servicesState === 'loading'" class="ad-hint">Chargement des soins…</p>
      <p v-else-if="servicesState === 'failed'" class="ad-hint">Les soins ne peuvent pas être chargés pour le moment. Ce choix pourra se faire plus tard.</p>
      <p v-else-if="serviceList.length === 0" class="ad-hint">Aucun soin dans le catalogue pour l’instant.</p>
      <div v-else id="u-services" class="ad-chips" role="group" aria-label="Soins réalisés par cette personne">
        <button
          v-for="service in serviceList"
          :key="service.id"
          type="button"
          class="ad-chip"
          :class="{ 'is-active': isChosen(service.id) }"
          :aria-pressed="isChosen(service.id)"
          @click="toggleService(service.id)"
        >
          {{ service.name }}
        </button>
      </div>
      <p v-if="servicesState === 'ok' && serviceList.length" class="ad-hint">Touchez les soins que cette personne réalise. Rien n’est obligatoire.</p>
    </fieldset>

    <div class="ad-field" :class="{ 'has-error': errors.password }">
      <label class="ad-label" for="u-password">
        {{ isNew ? 'Mot de passe' : 'Nouveau mot de passe' }}
        <small v-if="!isNew">(facultatif)</small>
      </label>
      <div class="ad-input-wrap">
        <input
          id="u-password"
          v-model="form.password"
          class="ad-input"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="new-password"
          autocapitalize="off"
          spellcheck="false"
          :aria-invalid="Boolean(errors.password)"
          :aria-describedby="errors.password ? 'u-password-error' : 'u-password-hint'"
        >
        <button
          type="button"
          class="ad-reveal"
          :aria-pressed="showPassword"
          aria-controls="u-password"
          @click="showPassword = !showPassword"
        >
          {{ showPassword ? 'Masquer' : 'Afficher' }}
        </button>
      </div>
      <p v-if="errors.password" id="u-password-error" class="ad-error" role="alert">{{ errors.password }}</p>
      <p v-else id="u-password-hint" class="ad-hint">
        {{ isNew ? `Au moins ${USER_LIMITS.passwordMin} caractères. Donnez-le à la personne.` : 'Laissez vide pour garder le mot de passe actuel.' }}
      </p>
    </div>
  </div>
</template>
