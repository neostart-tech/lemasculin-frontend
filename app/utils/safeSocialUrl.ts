export type SocialPlatform =
  | 'instagram'
  | 'facebook'
  | 'tiktok'

const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001f\u007f]/
const ENCODED_CONTROL_PATTERN = /%(?:[01][0-9a-f]|7f)/i

const ALLOWED_SOCIAL_HOSTS: Record<
  SocialPlatform,
  ReadonlySet<string>
> = {
  instagram: new Set([
    'instagram.com',
    'www.instagram.com'
  ]),
  facebook: new Set([
    'facebook.com',
    'www.facebook.com',
    'm.facebook.com',
    'web.facebook.com'
  ]),
  tiktok: new Set([
    'tiktok.com',
    'www.tiktok.com'
  ])
}

export function normalizeSocialUrl(
  value: unknown,
  platform: SocialPlatform
): string {
  if (typeof value !== 'string') {
    return ''
  }

  const candidate = value.trim()

  if (
    !candidate ||
    candidate.startsWith('//') ||
    candidate.includes('\\') ||
    CONTROL_CHARACTER_PATTERN.test(candidate) ||
    ENCODED_CONTROL_PATTERN.test(candidate)
  ) {
    return ''
  }

  try {
    const normalized = new URL(candidate)

    if (
      normalized.protocol !== 'https:' ||
      normalized.port !== '' ||
      normalized.username ||
      normalized.password
    ) {
      return ''
    }

    const hostname = normalized.hostname.toLowerCase()

    if (!ALLOWED_SOCIAL_HOSTS[platform].has(hostname)) {
      return ''
    }

    return normalized.toString()
  } catch {
    return ''
  }
}
