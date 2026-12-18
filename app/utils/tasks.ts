import type { AdminTask, TaskFormErrors, TaskFormValues, TaskStatus } from '~/types/admin'

export const TASK_LIMITS = { title: 120, description: 600 } as const

export const TASK_STATUSES: { id: TaskStatus; label: string; badge: string }[] = [
  { id: 'todo', label: 'À faire', badge: 'off' },
  { id: 'doing', label: 'En cours', badge: 'warn' },
  { id: 'done', label: 'Terminée', badge: 'ok' }
]

export function taskStatusLabel(status: TaskStatus): string {
  return TASK_STATUSES.find(entry => entry.id === status)?.label ?? status
}

export function taskStatusBadge(status: TaskStatus): string {
  return TASK_STATUSES.find(entry => entry.id === status)?.badge ?? 'off'
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function unwrap(payload: unknown): unknown {
  if (isRecord(payload) && 'data' in payload) return payload.data
  return payload
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** Aujourd'hui en AAAA-MM-JJ, à l'heure de l'appareil. */
export function todayIsoDate(now = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function normalizeTask(payload: unknown): AdminTask | null {
  const record = unwrap(payload)
  if (!isRecord(record)) return null

  const id = Number(record.id)
  const title = text(record.title)
  const assigneeId = Number(record.assignee_id ?? (isRecord(record.assignee) ? record.assignee.id : undefined))
  if (!Number.isInteger(id) || id <= 0 || !title || !Number.isInteger(assigneeId) || assigneeId <= 0) return null

  const status: TaskStatus = record.status === 'doing' || record.status === 'done' ? record.status : 'todo'
  const due = text(record.due_date)
  const assigneeName = text(record.assignee_name) || (isRecord(record.assignee) ? text(record.assignee.name) : '')

  return {
    id,
    title,
    description: text(record.description),
    assignee_id: assigneeId,
    assignee_name: assigneeName,
    due_date: isIsoDate(due) ? due : '',
    status,
    created_by_name: text(record.created_by_name),
    created_at: text(record.created_at),
    completed_at: text(record.completed_at) || null
  }
}

export function normalizeTaskList(payload: unknown): AdminTask[] | null {
  const list = unwrap(payload)
  if (!Array.isArray(list)) return null

  const tasks = list.map(normalizeTask).filter((task): task is AdminTask => task !== null)
  if (list.length > 0 && tasks.length === 0) return null
  return tasks
}

/** Vrai si la date limite est passée et que la tâche n'est pas terminée. */
export function isOverdue(task: AdminTask, today = todayIsoDate()): boolean {
  return task.status !== 'done' && task.due_date !== '' && task.due_date < today
}

/** Les tâches à faire d'abord (en retard en premier, puis par date limite), les terminées à la fin. */
export function sortTasks(tasks: AdminTask[], today = todayIsoDate()): AdminTask[] {
  const rank = (task: AdminTask) => (task.status === 'done' ? 2 : isOverdue(task, today) ? 0 : 1)

  return [...tasks].sort((a, b) => {
    const byRank = rank(a) - rank(b)
    if (byRank !== 0) return byRank
    if (a.due_date !== b.due_date) {
      if (!a.due_date) return 1
      if (!b.due_date) return -1
      return a.due_date.localeCompare(b.due_date)
    }
    return b.id - a.id
  })
}

/** Nombre de tâches ouvertes (à faire ou en cours). */
export function openTaskCount(tasks: AdminTask[]): number {
  return tasks.filter(task => task.status !== 'done').length
}

export function formatDueDate(value: string): string {
  if (!isIsoDate(value)) return ''
  return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`))
}

export function validateTaskForm(values: TaskFormValues): TaskFormErrors {
  const errors: TaskFormErrors = {}

  const title = values.title.trim()
  if (!title) errors.title = 'Écrivez ce qu’il y a à faire.'
  else if (title.length < 3) errors.title = 'Ce titre est trop court.'
  else if (title.length > TASK_LIMITS.title) errors.title = `Ce titre est trop long (${TASK_LIMITS.title} caractères au maximum).`

  if (values.description.trim().length > TASK_LIMITS.description) errors.description = `Au plus ${TASK_LIMITS.description} caractères.`

  if (values.assignee_id === null || !Number.isInteger(values.assignee_id) || values.assignee_id <= 0) errors.assignee_id = 'Choisissez la personne.'

  if (values.due_date && !isIsoDate(values.due_date)) errors.due_date = 'Cette date n’est pas valide.'

  return errors
}

export function mapTaskApiErrors(fieldErrors: Record<string, string[]>): TaskFormErrors {
  const errors: TaskFormErrors = {}

  for (const [rawKey, messages] of Object.entries(fieldErrors)) {
    const message = Array.isArray(messages) ? messages[0] : undefined
    if (!message) continue

    const key = rawKey.split('.')[0] ?? rawKey
    if (key === 'title' || key === 'description' || key === 'assignee_id' || key === 'due_date') errors[key] ??= message
  }

  return errors
}
