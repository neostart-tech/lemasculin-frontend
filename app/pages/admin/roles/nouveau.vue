<script setup lang="ts">
import { defaultPermissions } from '~/data/permissions'
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { RoleFormErrors, RoleFormValues } from '~/types/admin'
import { mapRoleApiErrors, validateRoleForm } from '~/utils/roles'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Nouveau rôle' })

const router = useRouter()
const { can } = useAuth()
const { roles } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

// Super administrateur seulement. La vraie protection reste côté API (403).
const allowed = computed(() => can('roles'))

const blank = (): RoleFormValues => ({ name: '', description: '', level: 'employee', permissions: defaultPermissions('employee').filter(key => key === 'appointments' || key === 'clients'), is_active: true })
const form = ref<RoleFormValues>(blank())
const errors = ref<RoleFormErrors>({})
const formError = ref('')
const saving = ref(false)
const takenNames = ref<string[]>([])

const dirty = computed(() => Boolean(form.value.name.trim() || form.value.description.trim()))
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

// Une erreur disparaît dès que le champ est modifié (elle revient à l'envoi s'il est toujours incorrect).
for (const key of ['name', 'description', 'level', 'permissions'] as const) {
  watch(() => form.value[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}

const FOCUS_ORDER: { key: keyof RoleFormErrors; id: string }[] = [
  { key: 'name', id: 'r-name' },
  { key: 'description', id: 'r-desc' },
  { key: 'level', id: 'r-level' },
  { key: 'permissions', id: 'r-perms-hint' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

async function submit() {
  if (saving.value) return
  formError.value = ''

  errors.value = validateRoleForm(form.value, takenNames.value)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  saving.value = true
  try {
    await roles.create(form.value)
    flash.value = `Le rôle « ${form.value.name.trim()} » est créé.`
    allowLeave()
    await router.push(adminPath('/roles'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapRoleApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'Le rôle n’a pas pu être créé.'
    }
  } finally {
    saving.value = false
  }
}

onMounted(async () => {
  if (!allowed.value) return

  // Noms déjà pris : le formulaire le dit avant l'envoi (le serveur vérifie de toute façon).
  try {
    takenNames.value = (await roles.list()).map(role => role.name)
  } catch {
    takenNames.value = []
  }
})
</script>

<template>
  <div>
    <NuxtLink :to="adminPath('/roles')" class="ad-back">
      <AdminIcon name="back" :size="18" />
      Tous les rôles
    </NuxtLink>

    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Équipe</p>
        <h1 class="ad-title">Nouveau <em>rôle.</em></h1>
        <p class="ad-lead">Choisissez ce que les personnes qui auront ce rôle peuvent ouvrir.</p>
      </div>
    </header>

    <div v-if="!allowed" class="ad-card ad-empty">
      <h2>Réservé au super administrateur</h2>
      <p>Seul le super administrateur peut créer des rôles.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminRoleForm v-model="form" :errors="errors" is-new />

      <div class="ad-new-actions">
        <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">
          {{ saving ? 'Création…' : 'Créer le rôle' }}
        </button>
        <NuxtLink :to="adminPath('/roles')" class="ad-btn ad-btn-secondary">Annuler</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Ce rôle n’est pas encore créé. Si vous quittez, ce que vous avez écrit sera perdu.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>
