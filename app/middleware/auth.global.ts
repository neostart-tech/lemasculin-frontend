export default defineNuxtRouteMiddleware((to, from) => {
  if (import.meta.client) {
    const token = localStorage.getItem('lemasculin-token-col');

    // Protect the admin URL
    if (to.path.startsWith('/admin')) {
      if (!token) {
        return navigateTo('/v1/login');
      }
    }

    // Redirect to dashboard if already logged in and trying to access login page
    if (to.path === '/v1/login' && token) {
      return navigateTo('/admin');
    }
  }
});
