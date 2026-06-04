import { defineStore } from 'pinia';
import { useNuxtApp } from '#app';

export const useProduitStore = defineStore('produit', {
  state: () => ({
    produits: [],
    loading: false,
    error: null,
  }),
  actions: {
    async fetchProduits() {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get('/stock');
        this.produits = res.data.data || res.data;
        // Map backend fields to frontend fields
        this.produits = this.produits.map((p: any) => ({
          ...p,
          price: p.unit_price,
          stock: p.current_stock
        }));
      } catch (err: any) {
        this.error = err.response?.data?.message || err.message;
      } finally {
        this.loading = false;
      }
    },
    async saveProduit(payload: any, id: number | null = null) {
      this.loading = true;
      try {
        const { $axios } = useNuxtApp();
        const isFormData = payload.image instanceof File;
        let backendPayload;

        if (isFormData) {
          backendPayload = new FormData();
          Object.keys(payload).forEach(key => {
            if (payload[key] === null || payload[key] === undefined) return;
            if (key === 'price') backendPayload.append('unit_price', payload[key]);
            else if (key === 'stock') backendPayload.append('current_stock', payload[key]);
            else backendPayload.append(key, payload[key]);
          });
          if (id) {
            backendPayload.append('_method', 'PUT');
          }
        } else {
          backendPayload = {
            ...payload,
            unit_price: payload.price,
            current_stock: payload.stock
          };
        }
        
        if (id) {
          if (isFormData) {
            await $axios.post(`/stock/${id}`, backendPayload, {
              headers: { 'Content-Type': 'multipart/form-data' }
            });
          } else {
            await $axios.put(`/stock/${id}`, backendPayload);
          }
        } else {
          await $axios.post('/stock', backendPayload, {
            headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined
          });
        }
        await this.fetchProduits();
      } catch (err: any) {
        throw err;
      } finally {
        this.loading = false;
      }
    },
    async deleteProduit(id: number) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.delete(`/stock/${id}`);
        this.produits = this.produits.filter((p: any) => p.id !== id);
      } catch (err: any) {
        throw err;
      }
    },
    async recordMovement(payload: { stock_item_id: number, quantity: number, type: 'in' | 'out', reason: string, notes?: string }) {
      try {
        const { $axios } = useNuxtApp();
        await $axios.post('/stock/move', payload);
        await this.fetchProduits(); // Refresh stock
      } catch (err: any) {
        throw err;
      }
    },
    async getProductMovements(id: number) {
      try {
        const { $axios } = useNuxtApp();
        const res = await $axios.get(`/stock/${id}`);
        return res.data.movements || [];
      } catch (err: any) {
        throw err;
      }
    }
  }
});
