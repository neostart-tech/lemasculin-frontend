export function useApi() {
  const config = useRuntimeConfig()

  async function request<T>(path: string, options: Parameters<typeof $fetch<T>>[1] = {}) {
    return await $fetch<T>(path, {
      baseURL: config.public.apiBaseUrl,
      ...options,
      headers: {
        Accept: 'application/json',
        'X-Salon-Slug': config.public.salonSlug,
        ...(options.headers || {})
      }
    })
  }

  return { request }
}
