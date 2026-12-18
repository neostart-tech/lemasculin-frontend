<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminRole, RoleFormErrors, RoleFormValues } from '~/types/admin'
import { mapRoleApiErrors, roleForApi, validateRoleForm } from '~/utils/roles'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Modifier un rôle' })

const route = useRoute()
const router = useRouter()
const { can } = useAuth()
const { roles } = useAdminApi()
const flash = useState<string>('ad-flash', () => '')

const allowed = computed(() => can('roles'))

const id = computed(() => Number(route.params.id))
const role = ref<AdminRole | null>(null)
const others = ref<string[]>([])
const form = ref<RoleFormValues | null>(null)
const loading = ref(true)
const notFound = ref(false)
const loadError = ref('')
const errors = ref<RoleFormErrors>({})
const formError = ref('')
const saving = ref(false)

function toForm(source: AdminRole): RoleFormValues {
  return { name: source.name, description: source.description, level: source.level, permissions: [...source.permissions], is_active: source.is_active }
}

const changes = computed<(keyof RoleFormValues)[]>(() => {
  const current = role.value
  const value = form.value
  if (!current || !value) return []

  const changed: (keyof RoleFormValues)[] = []
  if (value.name.trim() !== current.name) changed.push('name')
  if (value.description.trim() !== current.description) changed.push('description')
  if ([...value.permissions].sort().join(',') !== [...current.permissions].sort().join(',')) changed.push('permissions')
  if (value.is_active !== current.is_active) changed.push('is_active')
  return changed
})
const dirty = computed(() => changes.value.length > 0)
const { leaveOpen, stayButton, stay, leaveAnyway, allowLeave } = useLeaveGuard(dirty)

async function load() {
  loading.value = true
  notFound.value = false
  loadError.value = ''

  if (!Number.isInteger(id.value) || id.value <= 0) {
    notFound.value = true
    loading.value = false
    return
  }

  try {
    // Le contrat n'a pas de route « un seul rôle » : on le cherche dans la liste.
    const list = await roles.list()
    const found = list.find(item => item.id === id.value)
    if (!found) {
      notFound.value = true
    } else {
      role.value = found
      form.value = toForm(found)
      others.value = list.filter(item => item.id !== found.id).map(item => item.name)
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : 'Le rôle ne peut pas être chargé.'
  } finally {
    loading.value = false
  }
}

for (const key of ['name', 'description', 'permissions'] as const) {
  watch(() => form.value?.[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) formError.value = ''
  })
}

const FOCUS_ORDER: { key: keyof RoleFormErrors; id: string }[] = [
  { key: 'name', id: 'r-name' },
  { key: 'description', id: 'r-desc' },
  { key: 'permissions', id: 'r-perms-hint' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

async function submit() {
  const current = role.value
  const value = form.value
  if (!current || !value || saving.value || current.is_system) return
  formError.value = ''

  errors.value = validateRoleForm(value, others.value)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  const body = roleForApi(value)
  const patch: Partial<Omit<RoleFormValues, 'level'>> = {}
  if (changes.value.includes('name')) patch.name = body.name
  if (changes.value.includes('description')) patch.description = body.description
  if (changes.value.includes('permissions')) patch.permissions = body.permissions
  if (changes.value.includes('is_active')) patch.is_active = body.is_active

  saving.value = true
  try {
    await roles.update(current.id, patch)
    flash.value = `Le rôle « ${body.name} » est modifié.`
    allowLeave()
    await router.push(adminPath('/roles'))
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapRoleApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'Le rôle n’a pas pu être modifié.'
    }
  } finally {
    saving.value = false
  }
}

function cancelChanges() {
  if (role.value) {
    form.value = toForm(role.value)
    errors.value = {}
    formError.value = ''
  }
}

onMounted(() => {
  if (allowed.value) void load()
  else loading.value = false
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
        <h1 class="ad-title">Modifier le <em>rôle.</em></h1>
        <p v-if="role" class="ad-lead">{{ role.name }}</p>
      </div>
    </header>

    <div v-if="!allowed" class="ad-card ad-empty">
      <h2>Réservé au super administrateur</h2>
      <p>Seul le super administrateur peut modifier les rôles.</p>
      <NuxtLink :to="adminPath()" class="ad-btn ad-btn-secondary">Retour au tableau de bord</NuxtLink>
    </div>

    <p v-else-if="loading" class="ad-loading">Chargement du rôle…</p>

    <div v-else-if="loadError" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ loadError }}</p>
      <div><button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button></div>
    </div>

    <div v-else-if="notFound || !role || !form" class="ad-card ad-empty">
      <h2>Rôle introuvable</h2>
      <p>Ce rôle n’existe pas ou a été supprimé.</p>
      <NuxtLink :to="adminPath('/roles')" class="ad-btn ad-btn-secondary">Retour aux rôles</NuxtLink>
    </div>

    <form v-else class="ad-new" novalidate :aria-busy="saving" @submit.prevent="submit">
      <p v-if="role.is_system" class="ad-alert ad-alert-ok" role="status">
        C’est un rôle de départ : il ne se modifie pas. Créez un nouveau rôle si vous voulez des permissions différentes.
      </p>
      <p v-else-if="role.users_count > 0" class="ad-hint">
        {{ role.users_count }} compte{{ role.users_count > 1 ? 's ont' : ' a' }} ce rôle. Les changements s’appliquent à {{ role.users_count > 1 ? 'eux' : 'lui' }} dès leur prochaine action.
      </p>
      <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

      <AdminRoleForm v-model="form" :errors="errors" :is-new="false" :readonly="role.is_system" />

      <div class="ad-new-actions">
        <template v-if="!role.is_system">
          <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving || !dirty">
            {{ saving ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
          <button v-if="dirty" type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="cancelChanges">Annuler les changements</button>
          <NuxtLink v-else :to="adminPath('/roles')" class="ad-btn ad-btn-secondary">Retour</NuxtLink>
        </template>
        <NuxtLink v-else :to="adminPath('/roles')" class="ad-btn ad-btn-secondary">Retour</NuxtLink>
      </div>
    </form>

    <div v-if="leaveOpen" class="ad-modal-back" @click.self="stay">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-leave-title">
        <h2 id="ad-leave-title">Quitter sans enregistrer ?</h2>
        <p>Vos modifications de ce rôle ne sont pas enregistrées. Si vous quittez, elles seront perdues.</p>
        <div class="ad-modal-actions">
          <button ref="stayButton" type="button" class="ad-btn ad-btn-secondary" @click="stay">Rester ici</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="leaveAnyway">Quitter sans enregistrer</button>
        </div>
      </div>
    </div>
  </div>
</template>
