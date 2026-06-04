import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';
import { navigateTo } from '#imports';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: null,
    loading: false,
    error: null,
  }),
  actions: {
    async login(credentials: any) {
      this.loading = true;
      this.error = null;
      try {
        const { $axios } = useNuxtApp();
        // Sanctum requires a device_name
        const payload = { ...credentials, device_name: 'web' };
        const res = await $axios.post('/auth/login', payload);
        
        const token = res.data.token || res.data.access_token;
        const user = res.data.user;

        this.token = token;
        this.user = user;

        if (import.meta.client) {
          localStorage.setItem('lemasculin-token-col', token);
          localStorage.setItem('lemasculin-user', JSON.stringify(user));
          
          // Show Toastr success message
          const toastr = (await import('toastr')).default;
          // Ensure styles are loaded
          await import('toastr/build/toastr.min.css');
          toastr.success('Connexion réussie ! Bienvenue.', 'Succès');
        }

        if (user.role === 'admin' || user.role === 'manager') {
          return navigateTo('/admin');
        } else {
          return navigateTo('/mon-compte');
        }
      } catch (err: any) {
        this.error = err.response?.data?.message || 'Identifiants incorrects.';
        
        if (import.meta.client) {
          const toastr = (await import('toastr')).default;
          await import('toastr/build/toastr.min.css');
          toastr.error(this.error as string, 'Erreur de connexion');
        }
        
        console.error('Erreur de connexion:', err);
      } finally {
        this.loading = false;
      }
    },
    
    logout() {
      this.user = null;
      this.token = null;
      if (import.meta.client) {
        localStorage.removeItem('lemasculin-token-col');
        localStorage.removeItem('lemasculin-user');
      }
      return navigateTo('/v1/login');
    },

    checkAuth() {
      if (import.meta.client) {
        const token = localStorage.getItem('lemasculin-token-col');
        const user = localStorage.getItem('lemasculin-user');
        if (token) {
          this.token = token;
          if (user) this.user = JSON.parse(user);
        }
      }
    }
  }
});
