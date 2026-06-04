import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useCommandeStore = defineStore('commande', {
  state: () => ({
    commandes: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchCommandes() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/commandes');
        this.commandes = res.data.data || res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    }
  }
});
