import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useCategorieProduitStore = defineStore('categorieProduit', {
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
        const res = await $axios.get('/product-categories');
        this.categories = res.data.data || res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async saveCategory(payload: any, id: number | null = null) {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        if (id) {
          await $axios.put(`/product-categories/${id}`, payload);
        } else {
          await $axios.post('/product-categories', payload);
        }
        await this.fetchCategories();
      } catch (err: any) {
        throw err;
      } finally {
        this.loading = false;
      }
    },
    async deleteCategory(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/product-categories/${id}`);
        this.categories = this.categories.filter((c: any) => c.id !== id);
      } catch (err: any) {
        throw err;
      }
    }
  }
});
