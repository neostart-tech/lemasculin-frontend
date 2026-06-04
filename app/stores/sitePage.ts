import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useSitePageStore = defineStore('sitePage', {
  state: () => ({
    pages: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchPages() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/site-pages');
        this.pages = res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async createPage(payload: any) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.post('/site-pages', payload);
        await this.fetchPages();
      } catch (err: any) {
        throw err;
      }
    },
    async updatePage(id: number, payload: any) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.put(`/site-pages/${id}`, payload);
        await this.fetchPages();
      } catch (err: any) {
        throw err;
      }
    },
    async deletePage(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/site-pages/${id}`);
        await this.fetchPages();
      } catch (err: any) {
        throw err;
      }
    }
  }
});
