import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useCategoryStore = defineStore('category', {
  state: () => ({
    categories: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchCategories() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/client-categories');
        this.categories = res.data.data || res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async deleteCategory(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/client-categories/${id}`);
        this.categories = this.categories.filter((c: any) => c.id !== id);
      } catch (err: any) {
        throw err;
      }
    }
  }
});
