import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useClientStore = defineStore('client', {
  state: () => ({
    clients: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchClients() {
      this.loading = true;
      this.error = null;
      try {
        const { $axios } = useNuxtApp();
        const response = await $axios.get('/clients');
        // On suppose que l'API Laravel renvoie une pagination ou les datas dans response.data.data ou response.data
        this.clients = response.data.data || response.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
        console.error('Erreur lors de la récupération des clients:', err);
      } finally {
        this.loading = false;
      }
    },
    async deleteClient(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/clients/${id}`);
        this.clients = this.clients.filter((c: any) => c.id !== id);
      } catch (err: any) {
        console.error('Erreur lors de la suppression du client:', err);
        throw err;
      }
    }
  }
});
