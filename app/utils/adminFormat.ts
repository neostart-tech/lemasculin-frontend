/** Montant en francs CFA, sans décimales (ex. « 15 000 F CFA »). */
export function formatFcfa(value: number | string): string {
  const amount = Number(value)

  if (!Number.isFinite(amount)) {
    return '—'
  }

  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }).format(amount).replace(/[  ]/g, ' ')} F CFA`
}

/** Message lisible pour une erreur quelconque. */
export function errorText(error: unknown, fallback = 'Une erreur est survenue. Réessayez dans un instant.'): string {
  return error instanceof Error && error.message ? error.message : fallback
}

/** Prix d'un soin : vide = « Tarif sur demande » (aucun prix inventé). */
export function formatServicePrice(value: string | null | undefined): string {
  if (value === null || value === undefined || String(value).trim() === '') {
    return 'Tarif sur demande'
  }

  return formatFcfa(value)
}

/** Durée lisible : 45 min, 1 h, 1 h 15. */
export function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes) || minutes <= 0) return '—'

  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60

  if (hours === 0) return `${rest} min`
  if (rest === 0) return `${hours} h`

  return `${hours} h ${String(rest).padStart(2, '0')}`
}
