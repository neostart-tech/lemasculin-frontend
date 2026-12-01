<script setup lang="ts">
import { OrderApiError, useAdminDeliveryZones } from '~/services/order-api'
import type { DeliveryZone, DeliveryZoneErrors, DeliveryZoneInput } from '~/types/order'
import { validateZones, ZONE_LIMITS, zonesToInputs } from '~/utils/orders'

/**
 * « Zones de livraison » (Infos du site) : les endroits où le salon livre, avec les frais et le délai de chacun.
 * Le client choisit sa zone au panier. Aucune zone n'est écrite dans le code : le gérant les saisit.
 * Carte à part de l'assistant « Coordonnées / Réseaux » : elle s'enregistre seule.
 */
type Row = DeliveryZoneInput & { key: number }

const { list, save } = useAdminDeliveryZones()

let counter = 0
const toRows = (zones: DeliveryZone[]): Row[] => zonesToInputs(zones).map(row => ({ ...row, key: ++counter }))
const plain = (items: DeliveryZoneInput[]) => JSON.stringify(items.map(({ id, name, fee, delay }) => ({ id, name: name.trim(), fee: fee.trim(), delay: delay.trim() })))

const loading = ref(true)
const loadError = ref('')
const savedKey = ref('[]')
const rows = ref<Row[]>([])
const errors = ref<DeliveryZoneErrors>({})
const message = ref<{ kind: 'ok' | 'error'; text: string } | null>(null)
const saving = ref(false)

const dirty = computed(() => plain(rows.value) !== savedKey.value)
const full = computed(() => rows.value.length >= ZONE_LIMITS.count)

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const zones = await list()
    rows.value = toRows(zones)
    savedKey.value = plain(rows.value)
  } catch (error) {
    loadError.value = error instanceof OrderApiError ? error.message : 'Les zones de livraison ne peuvent pas être chargées.'
  } finally {
    loading.value = false
  }
}

onMounted(load)

async function addRow() {
  if (full.value) return
  rows.value.push({ key: ++counter, id: null, name: '', fee: '', delay: '' })
  message.value = null
  await nextTick()
  document.getElementById(`zone-name-${rows.value.length - 1}`)?.focus()
}

function removeRow(index: number) {
  rows.value.splice(index, 1)
  errors.value = {}
  message.value = null
}

function clearError(index: number, field: 'name' | 'fee' | 'delay') {
  const row = errors.value[index]
  if (!row?.[field]) return
  const next = { ...errors.value, [index]: { ...row } }
  delete next[index]![field]
  errors.value = next
}

function cancel() {
  const saved = JSON.parse(savedKey.value) as DeliveryZoneInput[]
  rows.value = saved.map(row => ({ ...row, key: ++counter }))
  errors.value = {}
  message.value = null
}

async function submit() {
  if (saving.value) return
  message.value = null
  errors.value = validateZones(rows.value)

  const firstBad = Object.keys(errors.value).map(Number).sort((a, b) => a - b)[0]
  if (firstBad !== undefined) {
    message.value = { kind: 'error', text: 'Vérifiez les zones signalées.' }
    const field = errors.value[firstBad]?.name ? 'name' : errors.value[firstBad]?.fee ? 'fee' : 'delay'
    await nextTick()
    document.getElementById(`zone-${field}-${firstBad}`)?.focus()
    return
  }

  saving.value = true
  try {
    const zones = await save(rows.value)
    rows.value = toRows(zones)
    savedKey.value = plain(rows.value)
    message.value = { kind: 'ok', text: zones.length ? 'Les zones de livraison sont enregistrées.' : 'Plus aucune zone : le panier dira que la livraison est confirmée par le salon.' }
  } catch (error) {
    if (error instanceof OrderApiError && Object.keys(error.fieldErrors).length) {
      const mapped: DeliveryZoneErrors = {}
      for (const [key, messages] of Object.entries(error.fieldErrors)) {
        const match = /^zones\.(\d+)\.(name|fee|delay)$/.exec(key)
        if (match && messages[0]) (mapped[Number(match[1])] ??= {})[match[2] as 'name' | 'fee' | 'delay'] = messages[0]
      }
      errors.value = mapped
    }
    message.value = { kind: 'error', text: error instanceof OrderApiError ? error.message : 'Les zones n’ont pas pu être enregistrées. Réessayez dans un instant.' }
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="ad-card ad-card-pad ad-zones" aria-labelledby="ad-zones-title">
    <div>
      <h2 id="ad-zones-title" class="ad-card-title">Zones de livraison</h2>
      <p class="ad-hint">
        Les endroits où vous livrez, avec le prix et le délai de chacun. Le client choisit sa zone au panier et le prix s’ajoute à sa commande.
        Sans zone, le panier indique que la livraison est confirmée par le salon.
      </p>
    </div>

    <p v-if="loading" class="ad-loading">Chargement des zones…</p>

    <div v-else-if="loadError" class="ad-stack">
      <p class="ad-alert ad-alert-error" role="alert">{{ loadError }}</p>
      <div><button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button></div>
    </div>

    <form v-else class="ad-zones-form" novalidate @submit.prevent="submit">
      <p v-if="!rows.length" class="ad-hint">Aucune zone pour le moment.</p>

      <ul v-else class="ad-zone-list">
        <li v-for="(row, index) in rows" :key="row.key" class="ad-zone-row">
          <div class="ad-field" :class="{ 'has-error': errors[index]?.name }">
            <label class="ad-label" :for="`zone-name-${index}`">Zone {{ index + 1 }}</label>
            <input
              :id="`zone-name-${index}`"
              v-model="row.name"
              class="ad-input"
              type="text"
              :maxlength="ZONE_LIMITS.name + 10"
              autocomplete="off"
              placeholder="Nom de la zone"
              :aria-invalid="Boolean(errors[index]?.name)"
              :aria-describedby="errors[index]?.name ? `zone-name-${index}-error` : undefined"
              @input="clearError(index, 'name')"
            >
            <p v-if="errors[index]?.name" :id="`zone-name-${index}-error`" class="ad-error" role="alert">{{ errors[index]?.name }}</p>
          </div>

          <div class="ad-field" :class="{ 'has-error': errors[index]?.fee }">
            <label class="ad-label" :for="`zone-fee-${index}`">Frais (FCFA)</label>
            <input
              :id="`zone-fee-${index}`"
              v-model="row.fee"
              class="ad-input"
              type="text"
              inputmode="numeric"
              autocomplete="off"
              placeholder="0 = offerte"
              :aria-invalid="Boolean(errors[index]?.fee)"
              :aria-describedby="errors[index]?.fee ? `zone-fee-${index}-error` : undefined"
              @input="clearError(index, 'fee')"
            >
            <p v-if="errors[index]?.fee" :id="`zone-fee-${index}-error`" class="ad-error" role="alert">{{ errors[index]?.fee }}</p>
          </div>

          <div class="ad-field" :class="{ 'has-error': errors[index]?.delay }">
            <label class="ad-label" :for="`zone-delay-${index}`">Délai <small>(facultatif)</small></label>
            <input
              :id="`zone-delay-${index}`"
              v-model="row.delay"
              class="ad-input"
              type="text"
              :maxlength="ZONE_LIMITS.delay + 10"
              autocomplete="off"
              placeholder="Dans la journée, 24 à 48 h…"
              :aria-invalid="Boolean(errors[index]?.delay)"
              :aria-describedby="errors[index]?.delay ? `zone-delay-${index}-error` : undefined"
              @input="clearError(index, 'delay')"
            >
            <p v-if="errors[index]?.delay" :id="`zone-delay-${index}-error`" class="ad-error" role="alert">{{ errors[index]?.delay }}</p>
          </div>

          <button type="button" class="ad-btn ad-btn-secondary ad-zone-remove" :aria-label="`Retirer la zone ${row.name.trim() || index + 1}`" @click="removeRow(index)">Retirer</button>
        </li>
      </ul>

      <p
        v-if="message"
        class="ad-alert"
        :class="message.kind === 'ok' ? 'ad-alert-ok' : 'ad-alert-error'"
        :role="message.kind === 'ok' ? 'status' : 'alert'"
      >
        {{ message.text }}
      </p>

      <div class="ad-hours-actions">
        <button type="button" class="ad-btn ad-btn-secondary" :disabled="full || saving" @click="addRow">Ajouter une zone</button>
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || !dirty">{{ saving ? 'Enregistrement…' : 'Enregistrer les zones' }}</button>
        <button v-if="dirty" type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="cancel">Annuler les changements</button>
        <span v-if="dirty && !saving" class="ad-hint">Modifications non enregistrées.</span>
      </div>
    </form>
  </section>
</template>
