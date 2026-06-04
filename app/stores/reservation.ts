import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useReservationStore = defineStore('reservation', {
  state: () => ({
    reservations: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchReservations() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/reservations');
        this.reservations = res.data.data || res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async updateReservationStatus(id: number, status: string) {
      try {
        const { $axios } = useNuxtApp();
        // Assuming endpoint to process reservation
        await $axios.post(`/reservations/${id}/traiter`, { status });
        await this.fetchReservations();
      } catch (err: any) {
        throw err;
      }
    }
  }
});
