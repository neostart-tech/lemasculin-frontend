<script setup lang="ts">
import { AdminApiError, useAdminApi } from '~/services/admin-api'
import type { AdminTask, AdminUser, TaskFormErrors, TaskFormValues, TaskStatus } from '~/types/admin'
import {
  formatDueDate,
  isOverdue,
  mapTaskApiErrors,
  openTaskCount,
  sortTasks,
  TASK_LIMITS,
  TASK_STATUSES,
  taskStatusBadge,
  taskStatusLabel,
  validateTaskForm
} from '~/utils/tasks'
import { userRoleName } from '~/utils/users'

definePageMeta({ layout: 'admin' })
useSeoMeta({ title: 'Tâches' })

const { user, can } = useAuth()
const { tasks, users } = useAdminApi()
const { refresh: refreshAlerts } = useAdminAlerts()

// Chacun voit et met à jour SES tâches. Créer, attribuer et supprimer demande la permission « tasks » (le serveur refuse sinon).
const canManage = computed(() => can('tasks'))

const flash = useState<string>('ad-flash', () => '')
const notice = ref(flash.value)
flash.value = ''

const scope = ref<'mine' | 'all'>('mine')
const items = ref<AdminTask[]>([])
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')
const busyId = ref<number | null>(null)

const sorted = computed(() => sortTasks(items.value))
const openCount = computed(() => openTaskCount(items.value))
const overdueCount = computed(() => items.value.filter(task => isOverdue(task)).length)
const isMine = (task: AdminTask) => task.assignee_id === user.value?.id
const canChangeStatus = (task: AdminTask) => canManage.value || isMine(task)

async function load() {
  loading.value = true
  errorMessage.value = ''

  try {
    items.value = await tasks.list({ scope: scope.value })
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'Les tâches ne peuvent pas être chargées.'
  } finally {
    loading.value = false
  }
}

function chooseScope(next: 'mine' | 'all') {
  if (scope.value === next) return
  scope.value = next
  notice.value = ''
  actionError.value = ''
  void load()
}

async function changeStatus(task: AdminTask, event: Event) {
  const status = (event.target as HTMLSelectElement).value as TaskStatus
  if (status === task.status || busyId.value !== null) return

  busyId.value = task.id
  actionError.value = ''
  notice.value = ''

  try {
    await tasks.update(task.id, { status })
    items.value = await tasks.list({ scope: scope.value })
    notice.value = status === 'done' ? `« ${task.title} » est terminée.` : `« ${task.title} » : ${taskStatusLabel(status).toLowerCase()}.`
    void refreshAlerts(true)
  } catch (error) {
    // La liste est relue : le choix revient à l'état réel.
    items.value = await tasks.list({ scope: scope.value }).catch(() => items.value)
    actionError.value = `L’état de cette tâche n’a pas pu être changé. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }
}

/* ---------- Créer / modifier ---------- */

const people = ref<AdminUser[]>([])
const peopleState = ref<'idle' | 'loading' | 'ok' | 'failed'>('idle')

async function loadPeople() {
  if (peopleState.value === 'ok' || peopleState.value === 'loading') return

  peopleState.value = 'loading'
  try {
    people.value = (await users.list()).sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    peopleState.value = 'ok'
  } catch {
    peopleState.value = 'failed'
  }
}

const editing = ref<AdminTask | 'new' | null>(null)
const form = ref<TaskFormValues>({ title: '', description: '', assignee_id: null, due_date: '' })
const errors = ref<TaskFormErrors>({})
const formError = ref('')
const saving = ref(false)
let formTrigger: HTMLElement | null = null

async function openForm(target: AdminTask | 'new', event?: Event) {
  formTrigger = (event?.currentTarget as HTMLElement | undefined) ?? null
  editing.value = target
  errors.value = {}
  formError.value = ''
  form.value = target === 'new'
    ? { title: '', description: '', assignee_id: null, due_date: '' }
    : { title: target.title, description: target.description, assignee_id: target.assignee_id, due_date: target.due_date }

  void loadPeople()
  await nextTick()
  document.getElementById('t-title')?.focus()
}

function closeForm() {
  editing.value = null
  nextTick(() => formTrigger?.focus())
}

const FOCUS_ORDER: { key: keyof TaskFormErrors; id: string }[] = [
  { key: 'title', id: 't-title' },
  { key: 'description', id: 't-desc' },
  { key: 'assignee_id', id: 't-assignee' },
  { key: 'due_date', id: 't-due' }
]

async function focusFirstError() {
  await nextTick()
  const first = FOCUS_ORDER.find(entry => errors.value[entry.key])
  if (first) document.getElementById(first.id)?.focus()
}

async function submit() {
  const target = editing.value
  if (!target || saving.value) return
  formError.value = ''

  errors.value = validateTaskForm(form.value)
  if (Object.values(errors.value).some(Boolean)) {
    formError.value = 'Vérifiez les champs signalés.'
    await focusFirstError()
    return
  }

  const value = form.value
  const body = { title: value.title, description: value.description, assignee_id: value.assignee_id as number, due_date: value.due_date }

  saving.value = true
  try {
    if (target === 'new') await tasks.create(body)
    else await tasks.update(target.id, body)

    notice.value = target === 'new' ? `La tâche « ${value.title.trim()} » est créée.` : `La tâche « ${value.title.trim()} » est modifiée.`
    editing.value = null
    items.value = await tasks.list({ scope: scope.value })
    void refreshAlerts(true)
    await nextTick()
    document.getElementById('tsk-title')?.focus()
  } catch (error) {
    if (error instanceof AdminApiError && error.status === 422 && Object.keys(error.fieldErrors).length > 0) {
      errors.value = mapTaskApiErrors(error.fieldErrors)
      formError.value = error.message || 'Vérifiez les champs signalés.'
      await focusFirstError()
    } else {
      formError.value = error instanceof Error ? error.message : 'La tâche n’a pas pu être enregistrée.'
    }
  } finally {
    saving.value = false
  }
}

/* ---------- Supprimer ---------- */

const removing = ref<AdminTask | null>(null)
const keepButton = ref<HTMLButtonElement | null>(null)
let removeTrigger: HTMLElement | null = null

function askRemove(task: AdminTask, event: Event) {
  removeTrigger = event.currentTarget as HTMLElement
  removing.value = task
  nextTick(() => keepButton.value?.focus())
}

function closeRemove() {
  removing.value = null
  nextTick(() => removeTrigger?.focus())
}

async function doRemove() {
  const task = removing.value
  if (!task || busyId.value !== null) return

  busyId.value = task.id
  actionError.value = ''
  notice.value = ''
  removing.value = null

  try {
    await tasks.remove(task.id)
    items.value = await tasks.list({ scope: scope.value })
    notice.value = `La tâche « ${task.title} » est supprimée.`
    void refreshAlerts(true)
  } catch (error) {
    actionError.value = `La tâche n’a pas pu être supprimée. ${error instanceof AdminApiError ? error.message : ''}`.trim()
  } finally {
    busyId.value = null
  }

  await nextTick()
  document.getElementById('tsk-title')?.focus()
}

function closeOnEscape(event: KeyboardEvent) {
  if (event.key !== 'Escape') return
  if (removing.value) closeRemove()
  else if (editing.value && !saving.value) closeForm()
}

onMounted(() => {
  window.addEventListener('keydown', closeOnEscape)
  // Sans la permission de tout gérer, on ne voit que ses tâches.
  if (canManage.value) scope.value = 'all'
  void load()
})
onBeforeUnmount(() => window.removeEventListener('keydown', closeOnEscape))
</script>

<template>
  <div>
    <header class="ad-head">
      <div>
        <p class="ad-eyebrow">Au quotidien</p>
        <h1 id="tsk-title" class="ad-title" tabindex="-1">{{ scope === 'all' ? 'Les tâches de' : 'Vos' }} <em>{{ scope === 'all' ? 'l’équipe.' : 'tâches.' }}</em></h1>
        <p class="ad-lead">
          {{ scope === 'all' ? 'Ce que chacun a à faire. Vous pouvez en créer et les attribuer.' : 'Ce qu’on vous a demandé de faire. Changez l’état au fur et à mesure.' }}
        </p>
      </div>
      <button v-if="canManage" type="button" class="ad-btn ad-btn-primary" @click="openForm('new', $event)">
        <AdminIcon name="plus" :size="18" />
        Nouvelle tâche
      </button>
    </header>

    <div v-if="canManage" class="ad-chips ad-task-scope" role="group" aria-label="Quelles tâches afficher">
      <button type="button" class="ad-chip" :class="{ 'is-active': scope === 'mine' }" :aria-pressed="scope === 'mine'" @click="chooseScope('mine')">Mes tâches</button>
      <button type="button" class="ad-chip" :class="{ 'is-active': scope === 'all' }" :aria-pressed="scope === 'all'" @click="chooseScope('all')">Toutes les tâches</button>
    </div>

    <p v-if="loading" class="ad-loading">Chargement des tâches…</p>

    <div v-else-if="errorMessage" class="ad-card ad-card-pad">
      <p class="ad-alert ad-alert-error" role="alert">{{ errorMessage }}</p>
      <div>
        <button type="button" class="ad-btn ad-btn-secondary" @click="load">Réessayer</button>
      </div>
    </div>

    <template v-else>
      <p v-if="notice" class="ad-alert ad-alert-ok" role="status">{{ notice }}</p>
      <p v-if="actionError" class="ad-alert ad-alert-error" role="alert">{{ actionError }}</p>

      <div v-if="items.length === 0" class="ad-card ad-empty">
        <h2>Aucune tâche</h2>
        <p>{{ scope === 'all' ? 'Créez la première tâche et attribuez-la à quelqu’un.' : 'Rien à faire pour le moment.' }}</p>
        <button v-if="canManage" type="button" class="ad-btn ad-btn-primary" @click="openForm('new', $event)">Nouvelle tâche</button>
      </div>

      <section v-else class="ad-card ad-tasks" aria-label="Liste des tâches">
        <p class="ad-hint ad-count" role="status">
          {{ openCount }} à faire{{ overdueCount > 0 ? ` · ${overdueCount} en retard` : '' }} · {{ items.length - openCount }} terminée{{ items.length - openCount > 1 ? 's' : '' }}
        </p>

        <ul class="ad-task-list">
          <li v-for="task in sorted" :key="task.id" class="ad-task" :class="{ 'is-done': task.status === 'done', 'is-late': isOverdue(task) }">
            <div class="ad-task-main">
              <strong class="ad-task-title">{{ task.title }}</strong>
              <p v-if="task.description" class="ad-task-desc">{{ task.description }}</p>
              <p class="ad-task-meta">
                <span v-if="scope === 'all' || !isMine(task)">Pour {{ task.assignee_name || 'quelqu’un' }}</span>
                <span v-if="task.due_date" :class="{ 'ad-task-late': isOverdue(task) }">
                  {{ isOverdue(task) ? 'En retard · ' : '' }}Avant le {{ formatDueDate(task.due_date) }}
                </span>
                <span v-else>Sans date limite</span>
                <span v-if="task.created_by_name">Demandée par {{ task.created_by_name }}</span>
              </p>
            </div>

            <div class="ad-task-side">
              <label v-if="canChangeStatus(task)" class="ad-task-status">
                <span class="sr-only">État de la tâche « {{ task.title }} »</span>
                <select
                  class="ad-select"
                  :value="task.status"
                  :disabled="busyId !== null"
                  @change="changeStatus(task, $event)"
                >
                  <option v-for="status in TASK_STATUSES" :key="status.id" :value="status.id">{{ status.label }}</option>
                </select>
              </label>
              <span v-else class="ad-badge" :class="`ad-badge-${taskStatusBadge(task.status)}`">{{ taskStatusLabel(task.status) }}</span>

              <div v-if="canManage" class="ad-actions">
                <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="busyId !== null" :aria-label="`Modifier la tâche ${task.title}`" @click="openForm(task, $event)">
                  <AdminIcon name="edit" :size="16" />
                  Modifier
                </button>
                <button type="button" class="ad-btn ad-btn-secondary ad-btn-sm" :disabled="busyId !== null" :aria-label="`Supprimer la tâche ${task.title}`" @click="askRemove(task, $event)">
                  <AdminIcon name="trash" :size="16" />
                  Supprimer
                </button>
              </div>
            </div>
          </li>
        </ul>
      </section>
    </template>

    <div v-if="editing" class="ad-modal-back" @click.self="!saving && closeForm()">
      <form class="ad-modal ad-modal-form" role="dialog" aria-modal="true" aria-labelledby="ad-task-form-title" novalidate :aria-busy="saving" @submit.prevent="submit">
        <h2 id="ad-task-form-title">{{ editing === 'new' ? 'Nouvelle tâche' : 'Modifier la tâche' }}</h2>

        <p v-if="formError" class="ad-alert ad-alert-error" role="alert">{{ formError }}</p>

        <div class="ad-field" :class="{ 'has-error': errors.title }">
          <label class="ad-label" for="t-title">Ce qu’il y a à faire</label>
          <input id="t-title" v-model="form.title" class="ad-input" type="text" autocomplete="off" :maxlength="TASK_LIMITS.title + 20" :aria-invalid="Boolean(errors.title)" :aria-describedby="errors.title ? 't-title-error' : undefined">
          <p v-if="errors.title" id="t-title-error" class="ad-error" role="alert">{{ errors.title }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.description }">
          <label class="ad-label" for="t-desc">Détails <small>(facultatif)</small></label>
          <textarea id="t-desc" v-model="form.description" class="ad-textarea" rows="3" :maxlength="TASK_LIMITS.description + 20" :aria-invalid="Boolean(errors.description)" :aria-describedby="errors.description ? 't-desc-error' : undefined" />
          <p v-if="errors.description" id="t-desc-error" class="ad-error" role="alert">{{ errors.description }}</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.assignee_id }">
          <label class="ad-label" for="t-assignee">Pour qui</label>
          <select id="t-assignee" v-model="form.assignee_id" class="ad-select ad-select-full" :aria-invalid="Boolean(errors.assignee_id)" :aria-describedby="errors.assignee_id ? 't-assignee-error' : 't-assignee-hint'">
            <option :value="null" disabled>Choisir une personne</option>
            <option v-for="person in people" :key="person.id" :value="person.id">{{ person.name }} · {{ userRoleName(person) }}</option>
          </select>
          <p v-if="errors.assignee_id" id="t-assignee-error" class="ad-error" role="alert">{{ errors.assignee_id }}</p>
          <p v-else-if="peopleState === 'loading'" id="t-assignee-hint" class="ad-hint">Chargement des personnes…</p>
          <p v-else-if="peopleState === 'failed'" id="t-assignee-hint" class="ad-hint">La liste des personnes ne peut pas être chargée pour le moment.</p>
          <p v-else id="t-assignee-hint" class="ad-hint">La personne la verra dans ses tâches et dans la cloche.</p>
        </div>

        <div class="ad-field" :class="{ 'has-error': errors.due_date }">
          <label class="ad-label" for="t-due">Avant le <small>(facultatif)</small></label>
          <input id="t-due" v-model="form.due_date" class="ad-input" type="date" :aria-invalid="Boolean(errors.due_date)" :aria-describedby="errors.due_date ? 't-due-error' : undefined">
          <p v-if="errors.due_date" id="t-due-error" class="ad-error" role="alert">{{ errors.due_date }}</p>
        </div>

        <div class="ad-modal-actions">
          <button type="button" class="ad-btn ad-btn-secondary" :disabled="saving" @click="closeForm">Annuler</button>
          <button type="submit" class="ad-btn ad-btn-primary" :disabled="saving">{{ saving ? 'Enregistrement…' : editing === 'new' ? 'Créer la tâche' : 'Enregistrer' }}</button>
        </div>
      </form>
    </div>

    <div v-if="removing" class="ad-modal-back" @click.self="closeRemove">
      <div class="ad-modal" role="dialog" aria-modal="true" aria-labelledby="ad-remove-title">
        <h2 id="ad-remove-title">Supprimer cette tâche ?</h2>
        <p>« {{ removing.title }} » sera supprimée. Cette action est définitive.</p>
        <div class="ad-modal-actions">
          <button ref="keepButton" type="button" class="ad-btn ad-btn-secondary" @click="closeRemove">Garder la tâche</button>
          <button type="button" class="ad-btn ad-btn-danger" @click="doRemove">Supprimer</button>
        </div>
      </div>
    </div>
  </div>
</template>
