/**
 * Protège « Mon espace » : il faut être connecté avec un compte de client (une session d'équipe n'ouvre pas cet espace). Sans session de client, on renvoie vers la connexion
 * puis on ramène ici (paramètre redirect). La vraie protection reste côté API (routes /me/*).
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) {
    return
  }

  const { isClient, initialize } = useAuth()

  await initialize()

  if (!isClient.value) {
    return navigateTo({
      path: '/connexion',
      query: { redirect: to.fullPath }
    })
  }
})
