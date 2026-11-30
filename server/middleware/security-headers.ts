import {
  defineEventHandler,
  getRequestURL,
  setResponseHeaders
} from 'h3'

const SENSITIVE_HTML_PATHS = new Set([
  '/boutique',
  '/connexion',
  '/panier',
  '/reservation'
])

function normalizeOrigin(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  try {
    const url = new URL(value)

    if (!['http:', 'https:'].includes(url.protocol)) {
      return null
    }

    return url.origin
  } catch {
    return null
  }
}

function isHtmlRoute(pathname: string): boolean {
  if (pathname.startsWith('/_nuxt/')) {
    return false
  }

  return !/\.[a-zA-Z0-9]{2,8}$/.test(pathname)
}

function buildContentSecurityPolicy(
  apiOrigin: string | null
): string {
  const connectSources = ["'self'"]
  // Les photos envoyées depuis l'admin peuvent être servies par l'API : son adresse est autorisée pour les images.
  const imageSources = ["'self'", 'data:', 'blob:']

  if (apiOrigin) {
    connectSources.push(apiOrigin)
    imageSources.push(apiOrigin)
  }

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'unsafe-inline'",
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imageSources.join(' ')}`,
    "font-src 'self' data:",
    `connect-src ${connectSources.join(' ')}`,
    "frame-src https://www.google.com https://maps.google.com",
    "media-src 'self'",
    "worker-src 'self' blob:",
    "manifest-src 'self'"
  ].join('; ')
}

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const requestUrl = getRequestURL(event)
  const apiOrigin = normalizeOrigin(
    config.public.apiBaseUrl
  )

  const headers: Record<string, string> = {
    'Content-Security-Policy':
      buildContentSecurityPolicy(apiOrigin),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy':
      'strict-origin-when-cross-origin',
    'Permissions-Policy': [
      'accelerometer=()',
      'camera=()',
      'geolocation=()',
      'gyroscope=()',
      'magnetometer=()',
      'microphone=()',
      'payment=()',
      'usb=()'
    ].join(', '),
    'X-Frame-Options': 'DENY',
    'Cross-Origin-Opener-Policy':
      'same-origin',
    'X-Permitted-Cross-Domain-Policies':
      'none'
  }

  if (
    ['GET', 'HEAD'].includes(event.method) &&
    isHtmlRoute(requestUrl.pathname)
  ) {
    const isAdminPath =
      requestUrl.pathname === '/admin' ||
      requestUrl.pathname.startsWith('/admin/')

    headers['Cache-Control'] =
      SENSITIVE_HTML_PATHS.has(requestUrl.pathname) || isAdminPath
        ? 'no-store'
        : 'public, max-age=0, must-revalidate'

    if (isAdminPath) {
      headers['X-Robots-Tag'] = 'noindex, nofollow'
    }
  }

  const forwardedProtocol =
    event.node.req.headers['x-forwarded-proto']

  if (
    requestUrl.protocol === 'https:' ||
    forwardedProtocol === 'https'
  ) {
    headers['Strict-Transport-Security'] =
      'max-age=31536000; includeSubDomains'
  }

  setResponseHeaders(event, headers)
})
