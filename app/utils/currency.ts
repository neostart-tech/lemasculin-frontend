export function formatPrice(value: number) {
  if (value <= 0) return 'Tarif sur demande'
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'XOF', maximumFractionDigits: 0
  }).format(value)
}
