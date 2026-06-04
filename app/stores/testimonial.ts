import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useTestimonialStore = defineStore('testimonial', {
  state: () => ({
    testimonials: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchTestimonials() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/testimonials');
        this.testimonials = res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async createTestimonial(payload: any) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.post('/testimonials', payload);
        await this.fetchTestimonials();
      } catch (err: any) {
        throw err;
      }
    },
    async updateTestimonial(id: number, payload: any) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.put(`/testimonials/${id}`, payload);
        await this.fetchTestimonials();
      } catch (err: any) {
        throw err;
      }
    },
    async deleteTestimonial(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/testimonials/${id}`);
        await this.fetchTestimonials();
      } catch (err: any) {
        throw err;
      }
    }
  }
});
