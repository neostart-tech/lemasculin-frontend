<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminRole, AdminService, UserFormErrors, UserFormValues } from '~/types/admin'
import { roleLevelLabel, sortRoles } from '~/utils/roles'
import { JOB_TITLE_SUGGESTIONS, USER_LIMITS } from '~/utils/users'

const form = defineModel<UserFormValues>({ required: true })

const props = defineProps<{
  errors: UserFormErrors
  isNew: boolean
  /** C'est le compte de la personne connecté : elle ne peut pas changer son propre rôle. */
  isSelf?: boolean
  /** Le compte modifié est le super administrateur : son rôle ne change pas. */
  targetIsSuperAdmin?: boolean
  /** Nom du rôle actuel (compte existant), affiché quand on ne peut pas le choisir. */
  currentRoleName?: string
}>()

const showPassword = ref(false)

// Le rôle se choisit seulement en super administrateur. Sinon : un nouveau compte est un « Employé », et un compte existant garde son rôle.
const { isSuperAdmin } = useAuth()
const { services, roles } = useAdminApi()
const roleList = ref<AdminRole[]>([])
const rolesState = ref<'idle' | 'loading' | 'ok' | 'failed'>('idle')

const roleLocked = computed(() => Boolean(props.isSelf || props.targetIsSuperAdmin))
// Rôles proposés : les actifs, et celui que la personne a déjà (même désactivé, pour ne pas afficher une case vide).
const roleChoices = computed(() => sortRoles(roleList.value.filter(role => role.is_active || role.id === form.value.role_id)))
const chosenRole = computed(() => roleList.value.find(role => role.id === form.value.role_id) ?? null)
const roleHint = computed(() => {
  if (props.targetIsSuperAdmin) return 'Le rôle du super administrateur ne change pas.'
  if (props.isSelf) return 'Vous ne pouvez pas changer votre propre rôle.'
  return chosenRole.value?.description || ''
})

// Le niveau du compte suit le rôle choisi (gérance ou équipe).
watch(() => form.value.role_id, (id) => {
  const role = roleList.value.find(item => item.id === id)
  if (role && form.value.role !== role.level) form.value.role = role.level
})

async function loadRoles() {
  if (!isSuperAdmin.value) return

  rolesState.value = 'loading'
  try {
    roleList.value = await roles.list()
    rolesState.value = 'ok'

    // Nouveau compte : le rôle de départ « Employé » est déjà choisi.
    if (props.isNew && form.value.role_id === null) {
      const staff = roleList.value.find(role => role.is_system && role.level === 'employee')
      if (staff) form.value.role_id = staff.id
    }
  } catch {
    rolesState.value = 'failed'
  }
}

// Soins du catalogue, pour dire ce que la personne réalise (facultatif).
const serviceList = ref<AdminService[]>([])
const servicesState = ref<'loading' | 'ok' | 'failed'>('loading')

onMounted(async () => {
  void loadRoles()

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

    <div class="ad-field" :class="{ 'has-error': errors.role || errors.role_id }">
      <label class="ad-label" for="u-role">Rôle</label>

      <select
        v-if="isSuperAdmin && rolesState === 'ok'"
        id="u-role"
        v-model="form.role_id"
        class="ad-select ad-select-full"
        :disabled="roleLocked"
        :aria-invalid="Boolean(errors.role || errors.role_id)"
        aria-describedby="u-role-hint"
      >
        <option v-for="role in roleChoices" :key="role.id" :value="role.id">
          {{ role.name }} · {{ roleLevelLabel(role.level) }}{{ role.is_active ? '' : ' (désactivé)' }}
        </option>
      </select>

      <input
        v-else
        id="u-role"
        class="ad-input"
        type="text"
        readonly
        :value="isNew ? 'Employé' : (currentRoleName || '—')"
        aria-describedby="u-role-hint"
      >

      <p v-if="errors.role || errors.role_id" class="ad-error" role="alert">{{ errors.role || errors.role_id }}</p>
      <p v-if="isSuperAdmin && rolesState === 'loading'" id="u-role-hint" class="ad-hint">Chargement des rôles…</p>
      <p v-else-if="isSuperAdmin && rolesState === 'failed'" id="u-role-hint" class="ad-hint">Les rôles ne peuvent pas être chargés pour le moment. Réessayez dans un instant.</p>
      <p v-else-if="!isSuperAdmin" id="u-role-hint" class="ad-hint">
        {{ isNew ? 'Les nouveaux comptes sont des employés. Le super administrateur peut leur attribuer un autre rôle ensuite.' : 'Le rôle est attribué par le super administrateur.' }}
      </p>
      <p v-else id="u-role-hint" class="ad-hint">{{ roleHint }}</p>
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
