<script setup lang="ts">
import type { AddressErrors, SignupAddress } from '~/types/account'
import { ADDRESS_LIMITS, newSignupAddress } from '~/utils/account'

/**
 * Adresses de livraison à l'inscription (facultatif, 5 au maximum, comme dans « Mes adresses »).
 * Le nom de la personne et son numéro sont proposés pour chaque nouvelle adresse. Les adresses sont enregistrées APRÈS la création du compte
 * (POST /me/addresses, la même route que « Mes adresses »). Un bloc laissé vide est ignoré.
 */
const props = defineProps<{
  defaultName: string
  defaultPhone: string
  /** Erreurs par bloc (même ordre que la liste), calculées par la page à l'envoi. */
  errors: AddressErrors[]
}>()

const addresses = defineModel<SignupAddress[]>({ required: true })

const full = computed(() => addresses.value.length >= ADDRESS_LIMITS.count)
const defaultUid = computed(() => addresses.value.find(address => address.is_default)?.uid ?? null)

async function add() {
  if (full.value) return
  const created = newSignupAddress(props.defaultName, props.defaultPhone, addresses.value.length === 0)
  addresses.value = [...addresses.value, created]
  await nextTick()
  document.getElementById(`reg-addr-${created.uid}-label`)?.focus()
}

function remove(uid: number) {
  const left = addresses.value.filter(address => address.uid !== uid)
  // La première adresse restante prend le relais si on retire celle par défaut.
  if (left.length && !left.some(address => address.is_default)) left[0] = { ...left[0]!, is_default: true }
  addresses.value = left
}

function makeDefault(uid: number) {
  addresses.value = addresses.value.map(address => ({ ...address, is_default: address.uid === uid }))
}
</script>

<template>
  <fieldset class="reg-addresses">
    <legend>Adresses de livraison <small>(facultatif)</small></legend>
    <p class="reg-addresses-hint" id="reg-addresses-hint">
      Ajoutez une ou plusieurs adresses (maison, bureau…) : à la commande, vous n’aurez qu’à choisir parmi elles. Vous pourrez en ajouter d’autres plus tard dans Mon espace ({{ ADDRESS_LIMITS.count }} au maximum).
    </p>

    <div v-for="(address, index) in addresses" :key="address.uid" class="reg-address" role="group" :aria-label="`Adresse ${index + 1}`">
      <div class="reg-address-head">
        <strong>Adresse {{ index + 1 }}</strong>
        <button type="button" class="acc-action" :aria-label="`Retirer l’adresse ${index + 1}`" @click="remove(address.uid)">Retirer</button>
      </div>

      <div class="login-grid">
        <AccountField :id="`reg-addr-${address.uid}-label`" v-model="address.label" label="Nom de l’adresse (facultatif)" name="label" placeholder="Maison, bureau…" :maxlength="ADDRESS_LIMITS.label" :required="false" :error="errors[index]?.label" />
        <AccountField :id="`reg-addr-${address.uid}-recipient`" v-model="address.recipient" label="Personne qui reçoit la commande" name="recipient" autocomplete="name" :maxlength="ADDRESS_LIMITS.recipient" :required="false" :error="errors[index]?.recipient" />
      </div>
      <div class="login-grid">
        <AccountField :id="`reg-addr-${address.uid}-phone`" v-model="address.phone" label="Téléphone du livreur à contacter" name="phone" type="tel" autocomplete="tel" :required="false" :error="errors[index]?.phone" />
        <AccountField :id="`reg-addr-${address.uid}-city`" v-model="address.city" label="Ville" name="city" autocomplete="address-level2" :maxlength="ADDRESS_LIMITS.city" :required="false" :error="errors[index]?.city" />
      </div>
      <div class="login-grid">
        <AccountField :id="`reg-addr-${address.uid}-district`" v-model="address.district" label="Quartier" name="district" autocomplete="address-level3" :maxlength="ADDRESS_LIMITS.district" :required="false" :error="errors[index]?.district" />
        <AccountField :id="`reg-addr-${address.uid}-details`" v-model="address.details" label="Repère pour le livreur" name="details" placeholder="Rue, bâtiment, repère proche…" :maxlength="ADDRESS_LIMITS.details" :required="false" :error="errors[index]?.details" />
      </div>

      <label v-if="addresses.length > 1" class="acc-check">
        <input type="radio" name="reg-default-address" :checked="defaultUid === address.uid" @change="makeDefault(address.uid)">
        <span>Utiliser comme adresse par défaut</span>
      </label>
      <p v-else class="acc-form-note">Cette adresse sera votre adresse par défaut.</p>
    </div>

    <p v-if="full" class="reg-addresses-hint">Vous avez ajouté {{ ADDRESS_LIMITS.count }} adresses, le maximum.</p>
    <button v-else type="button" class="button button-ghost reg-add" aria-describedby="reg-addresses-hint" @click="add">
      {{ addresses.length ? 'Ajouter une autre adresse' : 'Ajouter une adresse de livraison' }}
    </button>
  </fieldset>
</template>

<style scoped>
.reg-addresses { display: grid; gap: 18px; min-width: 0; margin: 0; border: 0; padding: 0; }
.reg-addresses > legend { margin: 0 0 4px; padding: 0; color: #1A1208; font-size: 1.05rem; font-weight: 850; }
.reg-addresses > legend small { color: #4d4a47; font-weight: 600; }
.reg-addresses-hint { margin: 0; color: #4d4a47; font-size: .95rem; }
.reg-address { display: grid; gap: 18px; border: 1px solid rgba(26, 18, 8, .14); border-radius: 20px; padding: 18px; }
.reg-address-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.reg-add { justify-self: start; border: 1px solid rgba(26, 18, 8, .3); cursor: pointer; }
/* Dans le formulaire d'inscription, une règle plus générale mettait l'étiquette en grille : on remet la case à côté de son texte. */
.reg-address .acc-check { display: flex; align-items: center; gap: 12px; justify-self: start; }
.reg-address .acc-check input { width: 22px; height: 22px; min-height: 0; flex: none; margin: 0; padding: 0; }
</style>
