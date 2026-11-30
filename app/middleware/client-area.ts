/**
 * Protège « Mon espace » : il faut être connecté. Sans session, on renvoie vers la connexion
 * puis on ramène ici (paramètre redirect). La vraie protection reste côté API (routes /me/*).
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) {
    return
  }

  const { isAuthenticated, initialize } = useAuth()

  await initialize()

  if (!isAuthenticated.value) {
    return navigateTo({
      path: '/connexion',
      query: { redirect: to.fullPath }
    })
  }
})
