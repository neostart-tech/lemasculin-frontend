<script setup lang="ts">
import type { AdminClientInput, ClientFormErrors } from '~/types/admin'
import { CLIENT_LIMITS } from '~/utils/clients'

const form = defineModel<AdminClientInput>({ required: true })

defineProps<{ errors: ClientFormErrors }>()
</script>

<template>
  <div class="ad-user-fields">
    <div class="ad-field" :class="{ 'has-error': errors.name }">
      <label class="ad-label" for="c-name">Nom</label>
      <input
        id="c-name"
        v-model="form.name"
        class="ad-input"
        type="text"
        autocomplete="off"
        :maxlength="CLIENT_LIMITS.name + 20"
        :aria-invalid="Boolean(errors.name)"
        :aria-describedby="errors.name ? 'c-name-error' : undefined"
      >
      <p v-if="errors.name" id="c-name-error" class="ad-error" role="alert">{{ errors.name }}</p>
    </div>

    <div class="ad-field" :class="{ 'has-error': errors.phone }">
      <label class="ad-label" for="c-phone">Téléphone</label>
      <input
        id="c-phone"
        v-model="form.phone"
        class="ad-input"
        type="tel"
        inputmode="tel"
        autocomplete="off"
        :aria-invalid="Boolean(errors.phone)"
        :aria-describedby="errors.phone ? 'c-phone-error' : 'c-phone-hint'"
      >
      <p v-if="errors.phone" id="c-phone-error" class="ad-error" role="alert">{{ errors.phone }}</p>
      <p v-else id="c-phone-hint" class="ad-hint">Exemple : +228 90 00 00 00.</p>
    </div>

    <div class="ad-field" :class="{ 'has-error': errors.note }">
      <label class="ad-label" for="c-note">Note <small>(facultatif, réservée à l’équipe)</small></label>
      <textarea
        id="c-note"
        v-model="form.note"
        class="ad-textarea ad-textarea-short"
        :maxlength="CLIENT_LIMITS.note"
        :aria-invalid="Boolean(errors.note)"
        :aria-describedby="errors.note ? 'c-note-error' : 'c-note-hint'"
      />
      <p v-if="errors.note" id="c-note-error" class="ad-error" role="alert">{{ errors.note }}</p>
      <p v-else id="c-note-hint" class="ad-hint">Par exemple : préférence, allergie signalée, rappel à faire.</p>
    </div>

    <slot />
  </div>
</template>
