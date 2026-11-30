const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/
const ENCODED_CONTROL_PATTERN = /%(?:[01][0-9a-f]|7f)/i
const PHONE_CHARACTER_PATTERN = /^\+?[0-9\s().-]+$/

type NormalizedPhone = {
  hasInternationalPrefix: boolean
  digits: string
}

function normalizePhone(
  value: unknown
): NormalizedPhone | null {
  if (typeof value !== 'string') {
    return null
  }

  const candidate = value.trim()

  if (
    !candidate ||
    candidate.includes('\\') ||
    CONTROL_CHARACTER_PATTERN.test(candidate) ||
    ENCODED_CONTROL_PATTERN.test(candidate) ||
    !PHONE_CHARACTER_PATTERN.test(candidate)
  ) {
    return null
  }

  const hasInternationalPrefix = candidate.startsWith('+')
  const digits = candidate.replace(/\D/g, '')

  if (digits.length < 6 || digits.length > 15) {
    return null
  }

  return {
    hasInternationalPrefix,
    digits
  }
}

export function normalizePhoneHref(
  value: unknown
): string {
  const phone = normalizePhone(value)

  if (!phone) {
    return ''
  }

  const prefix = phone.hasInternationalPrefix
    ? '+'
    : ''

  return `tel:${prefix}${phone.digits}`
}

export function normalizeWhatsAppUrl(
  value: unknown
): string {
  const phone = normalizePhone(value)

  if (!phone) {
    return ''
  }

  return `https://wa.me/${phone.digits}`
}
