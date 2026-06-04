import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useServiceStore = defineStore('service', {
  state: () => ({
    services: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchServices() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/services');
        this.services = res.data.data || res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async deleteService(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/services/${id}`);
        this.services = this.services.filter((s: any) => s.id !== id);
      } catch (err: any) {
        throw err;
      }
    },
    async createService(data: any) {
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.post('/services', data);
        this.services.push(res.data);
        return res.data;
      } catch (err: any) {
        throw err;
      }
    },
    async updateService(id: number, data: any) {
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.put(`/services/${id}`, data);
        const index = this.services.findIndex((s: any) => s.id === id);
        if (index !== -1) {
          this.services[index] = res.data;
        }
        return res.data;
      } catch (err: any) {
        throw err;
      }
    }
  }
});
