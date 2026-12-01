const STAFF_ROLES = ['admin', 'employee']

/**
 * Protège toutes les pages de l'administration (adresse : voir utils/adminPath.ts) : il faut être connecté avec le rôle `admin` ou `employee`.
 * La vraie protection reste côté API (chaque route admin vérifie le rôle) ; ceci évite d'afficher l'admin à quelqu'un qui n'y a pas droit.
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (!isAdminPath(to.path)) {
    return
  }

  // La page de connexion de l'équipe doit rester ouverte à tout le monde.
  if (to.path === adminPath('/connexion')) {
    return
  }

  if (import.meta.server) {
    return
  }

  const config = useRuntimeConfig()
  const { user, isAuthenticated, needsSalonChoice, initialize, startMockStaffSession } = useAuth()

  await initialize()

  // Démonstration (NUXT_PUBLIC_ADMIN_MOCK=true) : par défaut on passe par la page de connexion de l'équipe, qui propose d'entrer
  // comme gérant ou comme employé. Avec NUXT_PUBLIC_ADMIN_MOCK_AUTOLOGIN=true, une session d'exemple s'ouvre toute seule
  // (utile pour travailler vite ou pour les tests automatiques).
  if (config.public.adminMock && config.public.adminMockAutologin && !isAuthenticated.value) {
    startMockStaffSession(config.public.adminMockRole === 'employee' ? 'employee' : 'admin', false)
  }

  if (!isAuthenticated.value) {
    return navigateTo({
      path: adminPath('/connexion'),
      query: { redirect: to.fullPath }
    })
  }

  if (!STAFF_ROLES.includes(user.value?.role ?? '')) {
    throw createError({
      statusCode: 403,
      message: 'Accès réservé à l’équipe du salon',
      fatal: true
    })
  }

  // Compte qui gère plusieurs salons : il doit d'abord dire lequel ouvrir (écran « Quel salon ouvrir ? » de la page de connexion de l'équipe).
  if (needsSalonChoice.value) {
    return navigateTo({
      path: adminPath('/connexion'),
      query: { redirect: to.fullPath }
    })
  }
})
