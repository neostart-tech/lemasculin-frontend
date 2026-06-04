import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useParametreStore = defineStore('parametre', {
  state: () => ({
    settings: null,
    paymentMethods: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchSettings() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/site/settings');
        const settingsObj: Record<string, any> = {};
        if (Array.isArray(res.data)) {
           res.data.forEach((item: any) => {
             let val = item.value;
             if (val === 'true') val = true;
             if (val === 'false') val = false;
             settingsObj[item.key] = val;
           });
           this.settings = settingsObj;
        }
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async saveSettings(payload: any) {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const promises = Object.keys(payload).map(key => {
          const value = payload[key];
          
          if (value instanceof File) {
             const formData = new FormData();
             formData.append('key', key);
             formData.append('value', value);
             formData.append('group', 'general');
             return $axios.post('/site/settings', formData, {
               headers: { 'Content-Type': 'multipart/form-data' }
             });
          }

          return $axios.post('/site/settings', {
            key: key,
            value: value === null ? '' : value,
            group: 'general'
          });
        });
        await Promise.all(promises);
        await this.fetchSettings();
      } catch (err: any) {
        throw err;
      } finally {
        this.loading = false;
      }
    },
  }
});
