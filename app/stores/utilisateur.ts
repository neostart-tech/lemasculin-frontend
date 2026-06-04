import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useUtilisateurStore = defineStore('utilisateur', {
  state: () => ({
    utilisateurs: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchUtilisateurs() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/users');
        this.utilisateurs = res.data.data || res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async saveUtilisateur(payload: any, id: number | null = null) {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        if (id) {
          await $axios.put(`/users/${id}`, payload);
        } else {
          await $axios.post('/users', payload);
        }
        await this.fetchUtilisateurs();
      } catch (err: any) {
        throw err;
      } finally {
        this.loading = false;
      }
    },
    async deleteUtilisateur(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/users/${id}`);
        this.utilisateurs = this.utilisateurs.filter((u: any) => u.id !== id);
      } catch (err: any) {
        throw err;
      }
    }
  }
});
