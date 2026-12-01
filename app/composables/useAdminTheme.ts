export type ThemePreference = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'masc-admin-theme'

/**
 * Thème de l'admin : clair ou sombre.
 * Tant que la personne n'a rien choisi, on suit le réglage de son appareil ; son choix est ensuite mémorisé dans ce navigateur.
 * (Seul l'admin est concerné : le site public reste clair.)
 */
export function useAdminTheme() {
  const preference = useState<ThemePreference>('ad-theme-preference', () => 'auto')
  const systemDark = useState<boolean>('ad-theme-system-dark', () => false)

  const theme = computed<ResolvedTheme>(() => {
    if (preference.value === 'auto') {
      return systemDark.value ? 'dark' : 'light'
    }

    return preference.value
  })

  /** À appeler une fois au montage du layout (navigateur seulement). */
  function init() {
    if (!import.meta.client) return

    try {
      const stored = window.localStorage.getItem(STORAGE_KEY)
      if (stored === 'light' || stored === 'dark') {
        preference.value = stored
      }
    } catch {
      // Stockage indisponible (navigation privée, par exemple) : on suit l'appareil.
    }

    const query = window.matchMedia('(prefers-color-scheme: dark)')
    systemDark.value = query.matches
    query.addEventListener('change', (event) => {
      systemDark.value = event.matches
    })
  }

  function setTheme(value: ResolvedTheme) {
    preference.value = value

    try {
      window.localStorage.setItem(STORAGE_KEY, value)
    } catch {
      // Le choix reste valable pour cette visite.
    }
  }

  function toggle() {
    setTheme(theme.value === 'dark' ? 'light' : 'dark')
  }

  return { preference, theme, init, setTheme, toggle }
}
