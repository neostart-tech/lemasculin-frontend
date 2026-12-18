<script setup lang="ts">
import {
  fieldLabel,
  INTEGRATION_CATEGORIES,
  INTEGRATION_ENVIRONMENTS,
  integrationCategory,
  integrationFields,
  integrationProviders
} from '~/data/integrations'
import type { AdminIntegration, IntegrationFormErrors, IntegrationFormValues } from '~/types/admin'
import { blankIntegration, checkLabel, formatCheckDate, INTEGRATION_LIMITS, providerLabel } from '~/utils/integrations'

const form = defineModel<IntegrationFormValues>({ required: true })

const props = defineProps<{
  errors: IntegrationFormErrors
  isNew: boolean
  /** Secrets déjà enregistrés du service qu'on modifie : « ••••a3f9 » ou null. Jamais la valeur. */
  hints?: Record<string, string | null>
  /** Le service tel qu'il est enregistré (pour la dernière vérification). */
  current?: AdminIntegration | null
  /** Démonstration : rien n'est envoyé ni gardé. */
}>()

const category = computed(() => integrationCategory(form.value.category))
const providers = computed(() => integrationProviders(form.value.category))
const specs = computed(() => integrationFields(form.value.category))
const environment = computed(() => INTEGRATION_ENVIRONMENTS.find(item => item.id === form.value.environment))
const hintOf = (key: string) => props.hints?.[key] ?? null

// Les secrets sont masqués par défaut ; « Afficher » ne montre que ce qui vient d'être saisi (rien n'est relu du serveur).
const revealed = reactive<Record<string, boolean>>({})

// Nouvelle catégorie (création seulement) : on repart des champs de cette catégorie, sans perdre ce qui a été écrit ailleurs.
watch(() => form.value.category, (next, previous) => {
  if (!props.isNew || next === previous) return

  const blank = blankIntegration(next)
  const previousLabel = providerLabel(form.value.provider)
  form.value.provider = blank.provider
  form.value.settings = blank.settings
  form.value.secrets = {}
  for (const key of Object.keys(revealed)) delete revealed[key]
  if (!form.value.name.trim() || form.value.name === previousLabel) form.value.name = blank.name
})

// Nouveau fournisseur (création seulement) : le nom suit tant qu'on ne l'a pas changé soi-même.
watch(() => form.value.provider, (next, previous) => {
  if (!props.isNew || next === previous) return
  if (!form.value.name.trim() || form.value.name === providerLabel(previous)) form.value.name = providerLabel(next)
})

// Adresse de retour de l'agrégateur de paiement (le token est ajouté par lui).
const requestUrl = useRequestURL()
const returnUrl = computed(() => `${requestUrl.origin}/paiement/retour`)
const copied = ref(false)

async function copyReturnUrl() {
  try {
    await navigator.clipboard.writeText(returnUrl.value)
    copied.value = true
    setTimeout(() => { copied.value = false }, 2000)
  } catch {
    // Pas de presse-papiers (page non sécurisée…) : l'adresse reste sélectionnable à la main.
  }
}
</script>

<template>
  <div class="ad-int">
    <section class="ad-card ad-card-pad ad-int-sec" aria-labelledby="int-s1">
      <h2 id="int-s1" class="ad-int-h"><span class="ad-int-n" aria-hidden="true">1</span>Informations générales</h2>

      <div class="ad-int-grid">
        <div class="ad-field" :class="{ 'has-error': errors.category }">
          <label class="ad-label" for="i-category">Catégorie du service</label>
          <select id="i-category" v-model="form.category" class="ad-select ad-select-full" :disabled="!isNew">
            <option v-for="option in INTEGRATION_CATEGORIES" :key="option.id" :value="option.id">{{ option.label }}</option>
          </select>
          <p v-if="errors.category" class="ad-error" role="alert">{{ errors.category }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.provider }">
          <label class="ad-label" for="i-provider">Fournisseur</label>
          <select id="i-provider" v-model="form.provider" class="ad-select ad-select-full" :disabled="!isNew" :aria-invalid="Boolean(errors.provider)">
            <option v-for="option in providers" :key="option.id" :value="option.id">{{ option.label }}</option>
          </select>
          <p v-if="errors.provider" class="ad-error" role="alert">{{ errors.provider }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.name }">
          <label class="ad-label" for="i-name">Nom du service</label>
          <input
            id="i-name"
            v-model="form.name"
            class="ad-input"
            type="text"
            autocomplete="off"
            :maxlength="INTEGRATION_LIMITS.name + 20"
            :aria-invalid="Boolean(errors.name)"
            :aria-describedby="errors.name ? 'i-name-error' : undefined"
          >
          <p v-if="errors.name" id="i-name-error" class="ad-error" role="alert">{{ errors.name }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.description }">
          <label class="ad-label" for="i-desc">Description <small>(facultatif)</small></label>
          <textarea
            id="i-desc"
            v-model="form.description"
            class="ad-textarea ad-int-area"
            rows="3"
            :maxlength="INTEGRATION_LIMITS.description + 20"
            :aria-invalid="Boolean(errors.description)"
            aria-describedby="i-desc-count"
          />
          <p v-if="errors.description" class="ad-error" role="alert">{{ errors.description }}</p>
          <p id="i-desc-count" class="ad-hint ad-int-count">{{ form.description.length }} / {{ INTEGRATION_LIMITS.description }}</p>
        </div>
      </div>
    </section>

    <section class="ad-card ad-card-pad ad-int-sec" aria-labelledby="int-s2">
      <h2 id="int-s2" class="ad-int-h"><span class="ad-int-n" aria-hidden="true">2</span>Configuration technique</h2>

      <fieldset class="ad-field ad-fieldset" :class="{ 'has-error': errors.environment }">
        <legend class="ad-label">Environnement actif</legend>
        <div class="ad-int-env" role="radiogroup" aria-label="Environnement actif">
          <label
            v-for="option in INTEGRATION_ENVIRONMENTS"
            :key="option.id"
            class="ad-int-envopt"
            :class="{ 'is-on': form.environment === option.id }"
          >
            <input v-model="form.environment" type="radio" name="i-environment" :value="option.id">
            <AdminIcon :name="option.id === 'production' ? 'rocket' : 'flask'" :size="18" />
            {{ option.label }}
          </label>
        </div>
        <p v-if="errors.environment" class="ad-error" role="alert">{{ errors.environment }}</p>
      </fieldset>

      <div class="ad-int-grid">
        <div v-for="spec in specs" :key="spec.key" class="ad-field" :class="{ 'has-error': errors[spec.key] }">
          <label class="ad-label" :for="`i-${spec.key}`">{{ fieldLabel(spec, form.environment) }}</label>

          <div v-if="spec.secret" class="ad-input-wrap">
            <input
              :id="`i-${spec.key}`"
              v-model="form.secrets[spec.key]"
              class="ad-input"
              :type="revealed[spec.key] ? 'text' : 'password'"
              autocomplete="new-password"
              autocapitalize="off"
              spellcheck="false"
              :placeholder="hintOf(spec.key) ? `Enregistrée (${hintOf(spec.key)})` : spec.placeholder"
              :aria-invalid="Boolean(errors[spec.key])"
              :aria-describedby="`i-${spec.key}-note`"
              :data-testid="`secret-${spec.key}`"
            >
            <button
              type="button"
              class="ad-reveal"
              :aria-pressed="Boolean(revealed[spec.key])"
              :aria-controls="`i-${spec.key}`"
              @click="revealed[spec.key] = !revealed[spec.key]"
            >
              {{ revealed[spec.key] ? 'Masquer' : 'Afficher' }}
            </button>
          </div>

          <select
            v-else-if="spec.kind === 'select'"
            :id="`i-${spec.key}`"
            v-model="form.settings[spec.key]"
            class="ad-select ad-select-full"
            :aria-invalid="Boolean(errors[spec.key])"
            :aria-describedby="spec.hint ? `i-${spec.key}-note` : undefined"
          >
            <option v-for="option in spec.options" :key="option.value" :value="option.value">{{ option.label }}</option>
          </select>

          <input
            v-else
            :id="`i-${spec.key}`"
            v-model="form.settings[spec.key]"
            class="ad-input"
            type="text"
            autocomplete="off"
            :inputmode="spec.kind === 'number' ? 'numeric' : spec.kind === 'email' ? 'email' : spec.kind === 'url' ? 'url' : undefined"
            :maxlength="spec.maxLength ? spec.maxLength + 20 : undefined"
            :placeholder="spec.placeholder"
            :aria-invalid="Boolean(errors[spec.key])"
            :aria-describedby="errors[spec.key] ? `i-${spec.key}-error` : spec.hint ? `i-${spec.key}-note` : undefined"
          >

          <p v-if="errors[spec.key]" :id="`i-${spec.key}-error`" class="ad-error" role="alert">{{ errors[spec.key] }}</p>
          <p v-else-if="spec.secret && hintOf(spec.key)" :id="`i-${spec.key}-note`" class="ad-hint">
            Clé enregistrée : <code>{{ hintOf(spec.key) }}</code>. Laissez vide pour la garder.
          </p>
          <p v-else-if="spec.hint" :id="`i-${spec.key}-note`" class="ad-hint">{{ spec.hint }}</p>
        </div>
      </div>

      <div v-if="form.category === 'payment'" class="ad-int-return" data-testid="int-return-url">
        <strong>Adresse de retour à donner à l’agrégateur</strong>
        <div class="ad-int-return-row">
          <code>{{ returnUrl }}</code>
          <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" @click="copyReturnUrl">
            <AdminIcon :name="copied ? 'check' : 'copy'" :size="16" />
            {{ copied ? 'Copiée' : 'Copier' }}
          </button>
        </div>
      </div>
    </section>

    <section class="ad-card ad-card-pad ad-int-sec" aria-labelledby="int-s3">
      <h2 id="int-s3" class="ad-int-h"><span class="ad-int-n" aria-hidden="true">3</span>Paramètres complémentaires</h2>

      <div class="ad-int-grid">
        <label class="ad-switch" :class="{ 'has-error': errors.is_active }">
          <span class="ad-switch-text">
            <strong>Statut du service</strong>
            <small>{{ form.is_active ? 'Actif' : 'Inactif' }}</small>
          </span>
          <input v-model="form.is_active" type="checkbox" role="switch" data-testid="int-active">
          <span class="ad-switch-track" aria-hidden="true" />
        </label>

        <div class="ad-field">
          <span class="ad-label">Dernière vérification</span>
          <p class="ad-int-lastcheck" data-testid="int-lastcheck">
            <template v-if="current && current.last_check_at">{{ formatCheckDate(current.last_check_at) }} · {{ checkLabel(current.last_check_status) }}</template>
            <template v-else>{{ checkLabel('untested') }}</template>
          </p>
        </div>

        <p v-if="errors.is_active" class="ad-error ad-int-wide" role="alert">{{ errors.is_active }}</p>

        <div class="ad-field ad-int-wide" :class="{ 'has-error': errors.notes }">
          <label class="ad-label" for="i-notes">Notes <small>(facultatif)</small></label>
          <textarea
            id="i-notes"
            v-model="form.notes"
            class="ad-textarea ad-int-area"
            rows="3"
            placeholder="Informations complémentaires"
            :maxlength="INTEGRATION_LIMITS.notes + 20"
            :aria-invalid="Boolean(errors.notes)"
            aria-describedby="i-notes-count"
          />
          <p v-if="errors.notes" class="ad-error" role="alert">{{ errors.notes }}</p>
          <p id="i-notes-count" class="ad-hint ad-int-count">{{ form.notes.length }} / {{ INTEGRATION_LIMITS.notes }}</p>
        </div>
      </div>
    </section>
  </div>
</template>
