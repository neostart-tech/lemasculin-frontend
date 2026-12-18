<script setup lang="ts">
import { cleanPermissions, defaultPermissions, permissionGroups } from '~/data/permissions'
import type { PermissionKey, RoleFormErrors, RoleFormValues } from '~/types/admin'
import { ROLE_LEVELS, ROLE_LIMITS } from '~/utils/roles'

const form = defineModel<RoleFormValues>({ required: true })

const props = defineProps<{
  errors: RoleFormErrors
  isNew: boolean
  /** Rôle de départ (Gérant, Employé) : tout est en lecture seule. */
  readonly?: boolean
}>()

const groups = computed(() => permissionGroups(form.value.level))
const levelHint = computed(() => ROLE_LEVELS.find(level => level.id === form.value.level)?.hint ?? '')
const chosenCount = computed(() => cleanPermissions(form.value.permissions, form.value.level).length)
const totalCount = computed(() => defaultPermissions(form.value.level).length)

const isChosen = (key: PermissionKey) => form.value.permissions.includes(key)

function toggle(key: PermissionKey) {
  if (props.readonly) return
  form.value.permissions = isChosen(key) ? form.value.permissions.filter(value => value !== key) : [...form.value.permissions, key]
}

function selectAll() {
  if (!props.readonly) form.value.permissions = defaultPermissions(form.value.level)
}

function selectNone() {
  if (!props.readonly) form.value.permissions = []
}

// Changer de niveau (nouveau rôle seulement) retire les permissions que le nouveau niveau ne peut pas avoir.
watch(() => form.value.level, (level) => {
  form.value.permissions = cleanPermissions(form.value.permissions, level)
})
</script>

<template>
  <div class="ad-role-fields">
    <div class="ad-field" :class="{ 'has-error': errors.name }">
      <label class="ad-label" for="r-name">Nom du rôle</label>
      <input
        id="r-name"
        v-model="form.name"
        class="ad-input"
        type="text"
        autocomplete="off"
        :readonly="readonly"
        :maxlength="ROLE_LIMITS.name + 20"
        :aria-invalid="Boolean(errors.name)"
        :aria-describedby="errors.name ? 'r-name-error' : 'r-name-hint'"
      >
      <p v-if="errors.name" id="r-name-error" class="ad-error" role="alert">{{ errors.name }}</p>
      <p v-else id="r-name-hint" class="ad-hint">Par exemple « Comptable », « Responsable boutique », « Accueil ».</p>
    </div>

    <div class="ad-field" :class="{ 'has-error': errors.description }">
      <label class="ad-label" for="r-desc">Description <small>(facultatif)</small></label>
      <input
        id="r-desc"
        v-model="form.description"
        class="ad-input"
        type="text"
        autocomplete="off"
        :readonly="readonly"
        :maxlength="ROLE_LIMITS.description + 20"
        :aria-invalid="Boolean(errors.description)"
        :aria-describedby="errors.description ? 'r-desc-error' : undefined"
      >
      <p v-if="errors.description" id="r-desc-error" class="ad-error" role="alert">{{ errors.description }}</p>
    </div>

    <div class="ad-field" :class="{ 'has-error': errors.level }">
      <label class="ad-label" for="r-level">Niveau</label>
      <select
        id="r-level"
        v-model="form.level"
        class="ad-select ad-select-full"
        :disabled="!isNew || readonly"
        :aria-invalid="Boolean(errors.level)"
        aria-describedby="r-level-hint"
      >
        <option v-for="level in ROLE_LEVELS" :key="level.id" :value="level.id">{{ level.label }}</option>
      </select>
      <p v-if="errors.level" class="ad-error" role="alert">{{ errors.level }}</p>
      <p id="r-level-hint" class="ad-hint">
        {{ levelHint }}
        <template v-if="!isNew"> Le niveau ne change plus après la création.</template>
      </p>
    </div>

    <fieldset class="ad-field ad-fieldset ad-perms" :class="{ 'has-error': errors.permissions }" aria-describedby="r-perms-hint">
      <legend class="ad-label">Ce que ce rôle peut ouvrir</legend>

      <div class="ad-perms-bar">
        <p id="r-perms-hint" class="ad-hint" role="status">{{ chosenCount }} sur {{ totalCount }} cochées.</p>
        <div v-if="!readonly" class="ad-actions-wrap">
          <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="selectAll">Tout cocher</button>
          <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="selectNone">Tout décocher</button>
        </div>
      </div>

      <div v-for="group in groups" :key="group.name" class="ad-perms-group">
        <h3 class="ad-perms-title">{{ group.name }}</h3>
        <ul class="ad-perms-list">
          <li v-for="permission in group.items" :key="permission.key">
            <label class="ad-perm" :class="{ 'is-on': isChosen(permission.key) }">
              <input
                type="checkbox"
                :checked="isChosen(permission.key)"
                :disabled="readonly"
                @change="toggle(permission.key)"
              >
              <span class="ad-perm-text">
                <strong>{{ permission.label }}</strong>
                <small>{{ permission.hint }}</small>
              </span>
            </label>
          </li>
        </ul>
      </div>

      <p v-if="errors.permissions" class="ad-error" role="alert">{{ errors.permissions }}</p>
    </fieldset>

    <label class="ad-switch" :class="{ 'is-disabled': readonly }">
      <span class="ad-switch-text">
        <strong>Rôle actif</strong>
        <small>
          {{ form.is_active ? 'Les personnes qui ont ce rôle peuvent se connecter et travailler.' : 'Désactivé : les personnes qui ont ce rôle n’accèdent plus à l’administration. Leur compte et leurs données restent.' }}
        </small>
      </span>
      <input v-model="form.is_active" type="checkbox" :disabled="readonly">
      <span class="ad-switch-track" aria-hidden="true" />
    </label>
  </div>
</template>
