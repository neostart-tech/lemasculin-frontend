<script setup lang="ts">
import { useAdminApi } from '~/services/admin-api'
import type { AdminClient, ClientReferrer } from '~/types/admin'

/** « Parrainé par » : on cherche le client qui a recommandé le salon, par son nom ou son téléphone. */
const model = defineModel<ClientReferrer | null>({ required: true })

const props = withDefaults(defineProps<{
  inputId?: string
  /** Un client ne peut pas se parrainer lui-même : on l'écarte de la liste. */
  excludeId?: number
  error?: string
  disabled?: boolean
}>(), { inputId: 'r-search', excludeId: 0, error: '', disabled: false })

const { clients } = useAdminApi()

const search = ref('')
const matches = ref<AdminClient[]>([])
const searching = ref(false)

let timer: ReturnType<typeof setTimeout> | undefined
let run = 0

watch(search, (value) => {
  clearTimeout(timer)
  const text = value.trim()

  if (text.length < 2) {
    matches.value = []
    searching.value = false
    return
  }

  searching.value = true
  timer = setTimeout(async () => {
    const current = ++run
    try {
      const page = await clients.list({ search: text, per_page: 6 })
      if (current === run) matches.value = page.data.filter(client => client.id !== props.excludeId)
    } catch {
      if (current === run) matches.value = []
    } finally {
      if (current === run) searching.value = false
    }
  }, 250)
})

onBeforeUnmount(() => clearTimeout(timer))

function choose(client: AdminClient) {
  model.value = { id: client.id, name: client.name }
  search.value = ''
  matches.value = []
}

async function clear() {
  model.value = null
  await nextTick()
  document.getElementById(props.inputId)?.focus()
}
</script>

<template>
  <fieldset class="ad-fieldset ad-pick" :class="{ 'has-error': error }" :disabled="disabled">
    <legend class="ad-label">Parrainé par <small>(facultatif)</small></legend>

    <div v-if="model" class="ad-chosen">
      <div>
        <strong>{{ model.name }}</strong>
        <small>Le client qui l’a recommandé.</small>
      </div>
      <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="disabled" @click="clear">Retirer</button>
    </div>

    <div v-else class="ad-field">
      <div class="ad-search">
        <AdminIcon name="search" :size="18" />
        <input
          :id="inputId"
          v-model="search"
          type="search"
          class="ad-input"
          placeholder="Nom ou téléphone"
          autocomplete="off"
          aria-label="Chercher le client qui l’a recommandé, par nom ou téléphone"
          :aria-invalid="Boolean(error)"
          :aria-describedby="error ? `${inputId}-error` : `${inputId}-hint`"
        >
      </div>

      <ul v-if="matches.length > 0" class="ad-pick-list" aria-label="Clients trouvées">
        <li v-for="client in matches" :key="client.id">
          <button type="button" class="ad-pick-item" @click="choose(client)">
            <strong>{{ client.name }}</strong>
            <small>{{ client.phone || '—' }}</small>
          </button>
        </li>
      </ul>

      <p v-if="!error" :id="`${inputId}-hint`" class="ad-hint" role="status">
        <template v-if="searching">Recherche…</template>
        <template v-else-if="search.trim().length >= 2 && matches.length === 0">Aucun client trouvé.</template>
        <template v-else>Si un client l’a recommandé, cherchez-le ici (2 lettres ou plus).</template>
      </p>
    </div>

    <p v-if="error" :id="`${inputId}-error`" class="ad-error" role="alert">{{ error }}</p>
  </fieldset>
</template>
