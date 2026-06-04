import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useServiceCategoryStore = defineStore('serviceCategory', {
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
        const res = await $axios.get('/service-categories');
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
        await $axios.delete(`/service-categories/${id}`);
        this.categories = this.categories.filter((c: any) => c.id !== id);
      } catch (err: any) {
        throw err;
      }
    },
    async createCategory(data: any) {
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.post('/service-categories', data);
        this.categories.push(res.data);
        return res.data;
      } catch (err: any) {
        throw err;
      }
    },
    async updateCategory(id: number, data: any) {
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.put(`/service-categories/${id}`, data);
        const index = this.categories.findIndex((c: any) => c.id === id);
        if (index !== -1) {
          this.categories[index] = res.data;
        }
        return res.data;
      } catch (err: any) {
        throw err;
      }
    }
  }
});
