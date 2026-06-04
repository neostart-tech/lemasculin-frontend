import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useEmployeStore = defineStore('employe', {
  state: () => ({
    employes: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchEmployes() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/employees');
        this.employes = res.data.data || res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async saveEmploye(payload: any, id: number | null = null) {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        if (id) {
          await $axios.put(`/employees/${id}`, payload);
        } else {
          await $axios.post('/employees', payload);
        }
        await this.fetchEmployes();
      } catch (err: any) {
        throw err;
      } finally {
        this.loading = false;
      }
    },
    async deleteEmploye(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/employees/${id}`);
        this.employes = this.employes.filter((e: any) => e.id !== id);
      } catch (err: any) {
        throw err;
      }
    }
  }
});
