<script setup lang="ts">
/**
 * Un champ des pages de compte : étiquette, saisie, aide et erreur sous le champ.
 * Le type « password » ajoute le bouton afficher / masquer.
 */
const props = withDefaults(defineProps<{
  id: string
  label: string
  type?: 'text' | 'email' | 'tel' | 'password'
  name?: string
  autocomplete?: string
  placeholder?: string
  hint?: string
  error?: string
  maxlength?: number
  required?: boolean
  /** « none » pour un identifiant : pas de majuscule automatique sur téléphone. */
  autocapitalize?: string
  spellcheck?: boolean
}>(), { type: 'text', name: undefined, autocomplete: undefined, placeholder: undefined, hint: undefined, error: undefined, maxlength: undefined, required: true, autocapitalize: undefined, spellcheck: undefined })

const model = defineModel<string>({ required: true })
const visible = ref(false)

const isPassword = computed(() => props.type === 'password')
const describedBy = computed(() => (props.error ? `${props.id}-error` : props.hint ? `${props.id}-hint` : undefined))
</script>

<template>
  <div class="login-field" :class="{ 'has-error': error }">
    <label :for="id">{{ label }}</label>

    <div :class="{ 'password-input-wrap': isPassword }">
      <input
        :id="id"
        v-model="model"
        :name="name ?? id"
        :type="isPassword && visible ? 'text' : type"
        :autocomplete="autocomplete"
        :autocapitalize="autocapitalize"
        :spellcheck="spellcheck"
        :inputmode="type === 'tel' ? 'tel' : undefined"
        :placeholder="placeholder"
        :maxlength="maxlength"
        :required="required"
        :aria-invalid="Boolean(error)"
        :aria-describedby="describedBy"
      >

      <button
        v-if="isPassword"
        type="button"
        class="password-toggle"
        :aria-label="visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'"
        :aria-pressed="visible"
        @click="visible = !visible"
      >
        <svg v-if="visible" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M3 3l18 18" />
          <path d="M10.6 6.2A10.4 10.4 0 0 1 12 6c6 0 9.5 6 9.5 6a17.6 17.6 0 0 1-2.1 2.8" />
          <path d="M6.6 6.7C4 8.4 2.5 12 2.5 12s3.5 6 9.5 6a9.7 9.7 0 0 0 3.3-.6" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
        </svg>
      </button>
    </div>

    <small v-if="error" :id="`${id}-error`" class="login-error" role="alert">{{ error }}</small>
    <small v-else-if="hint" :id="`${id}-hint`" class="login-hint">{{ hint }}</small>
  </div>
</template>
