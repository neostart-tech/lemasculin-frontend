import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useStatStore = defineStore('stat', {
  state: () => ({
    stats: {
      orders_count: 0,
      revenue: 0,
      clients_count: 0,
      products_count: 0,
      recent_orders: [],
      top_products: [],
    },
    loading: false,
    error: null,
  }),
  actions: {
    async fetchDashboardStats() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/stats/dashboard');
        
        // Merge the API response into the stats object safely
        if (res.data) {
           this.stats = { ...this.stats, ...res.data };
        }
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
        console.error("Dashboard stat fetch error:", err);
      } finally {
        this.loading = false;
      }
    }
  }
});
