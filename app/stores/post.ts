import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const usePostStore = defineStore('post', {
  state: () => ({
    posts: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchPosts() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/posts');
        this.posts = res.data;
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async createPost(payload: FormData) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.post('/posts', payload, {
           headers: { 'Content-Type': 'multipart/form-data' }
        });
        await this.fetchPosts();
      } catch (err: any) {
        throw err;
      }
    },
    async updatePost(id: number, payload: FormData) {
      try {
        const { $axios } = useNuxtApp();
        // Laravel needs _method=PUT when sending FormData
        payload.append('_method', 'PUT');
        await $axios.post(`/posts/${id}`, payload, {
           headers: { 'Content-Type': 'multipart/form-data' }
        });
        await this.fetchPosts();
      } catch (err: any) {
        throw err;
      }
    },
    async deletePost(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/posts/${id}`);
        await this.fetchPosts();
      } catch (err: any) {
        throw err;
      }
    }
  }
});
