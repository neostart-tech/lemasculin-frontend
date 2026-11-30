<script setup lang="ts">
import { AccountApiError, useAccountApi } from '~/services/account-api'
import type { AddressErrors, DeliveryAddress } from '~/types/account'
import { ADDRESS_LIMITS, mapAccountApiErrors, validateAddress } from '~/utils/account'

/**
 * Ajout ou modification d'une adresse de livraison.
 * Le nom et le téléphone de la personne connectée sont proposés pour une nouvelle adresse.
 */
const props = defineProps<{
  address: DeliveryAddress | null
  defaultName: string
  defaultPhone: string
  /** Vrai = c'est la toute première adresse : elle sera automatiquement celle par défaut. */
  first: boolean
}>()
const emit = defineEmits<{ saved: [list: DeliveryAddress[]]; cancel: [] }>()

const { saveAddress } = useAccountApi()

function blank() {
  return {
    label: props.address?.label ?? '',
    recipient: props.address?.recipient ?? props.defaultName,
    phone: props.address?.phone ?? props.defaultPhone,
    city: props.address?.city ?? '',
    district: props.address?.district ?? '',
    details: props.address?.details ?? '',
    is_default: props.address?.is_default ?? props.first
  }
}

const form = reactive(blank())
const errors = ref<AddressErrors>({})
const formError = ref('')
const saving = ref(false)

// Un autre choix de « Modifier » (ou « Annuler ») remet le formulaire à zéro.
watch(() => props.address?.id ?? 0, () => {
  Object.assign(form, blank())
  errors.value = {}
  formError.value = ''
})

async function submit() {
  if (saving.value) return
  formError.value = ''
  errors.value = validateAddress(form)
  if (Object.keys(errors.value).length) return

  saving.value = true
  try {
    const list = await saveAddress({ ...form }, props.address?.id)
    emit('saved', list)
  } catch (error) {
    if (error instanceof AccountApiError && Object.keys(error.fieldErrors).length) {
      errors.value = mapAccountApiErrors(error.fieldErrors, ['label', 'recipient', 'phone', 'city', 'district', 'details'] as const)
      if (!Object.keys(errors.value).length) formError.value = error.message
    } else {
      formError.value = error instanceof AccountApiError ? error.message : 'Cette adresse n’a pas pu être enregistrée. Réessayez dans un instant.'
    }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section id="address-form" class="acc-card" aria-labelledby="address-form-title" tabindex="-1">
    <h2 id="address-form-title">{{ address ? 'Modifier l’adresse' : 'Ajouter une adresse' }}</h2>

    <form class="acc-form" novalidate @submit.prevent="submit">
      <AccountField id="addr-label" v-model="form.label" label="Nom de l’adresse (facultatif)" name="label" placeholder="Maison, bureau…" :maxlength="ADDRESS_LIMITS.label" :required="false" :error="errors.label" />
      <AccountField id="addr-recipient" v-model="form.recipient" label="Personne qui reçoit la commande" name="recipient" autocomplete="name" :maxlength="ADDRESS_LIMITS.recipient" :error="errors.recipient" />
      <AccountField id="addr-phone" v-model="form.phone" label="Téléphone du livreur à contacter" name="phone" type="tel" autocomplete="tel" :error="errors.phone" />
      <AccountField id="addr-city" v-model="form.city" label="Ville" name="city" autocomplete="address-level2" :maxlength="ADDRESS_LIMITS.city" :error="errors.city" />
      <AccountField id="addr-district" v-model="form.district" label="Quartier" name="district" autocomplete="address-level3" :maxlength="ADDRESS_LIMITS.district" :error="errors.district" />
      <AccountField
        id="addr-details"
        v-model="form.details"
        label="Repère pour le livreur"
        name="details"
        placeholder="Rue, bâtiment, pharmacie ou carrefour proche…"
        :maxlength="ADDRESS_LIMITS.details"
        :error="errors.details"
      />

      <label v-if="!first" class="acc-check">
        <input v-model="form.is_default" type="checkbox">
        <span>Utiliser comme adresse par défaut</span>
      </label>
      <p v-else class="acc-form-note">Cette première adresse sera votre adresse par défaut.</p>

      <p v-if="formError" class="form-message error-message" role="alert">{{ formError }}</p>

      <div class="acc-form-actions">
        <button type="submit" class="button button-primary" :disabled="saving">{{ saving ? 'Enregistrement…' : address ? 'Enregistrer les changements' : 'Ajouter cette adresse' }}</button>
        <button v-if="address" type="button" class="button button-ghost" :disabled="saving" @click="emit('cancel')">Annuler</button>
      </div>
    </form>
  </section>
</template>
