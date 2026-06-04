<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Clients</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez votre base de données clients.</p>
      </div>
      <button class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2">
        <Icon name="lucide:plus" class="w-4 h-4" /> Ajouter un client
      </button>
    </div>

    <!-- Content -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden transition-colors">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a] transition-colors gap-4">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Tous les clients</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher un client..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] placeholder:text-[#1a1208]/40 dark:placeholder:text-[#faf8f5]/40 transition-colors" />
        </div>
      </div>
      
      <!-- Table using Vue3Datatable -->
      <div class="p-4">
        <vue3-datatable
          :rows="clientStore.clients"
          :columns="cols"
          :loading="clientStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <!-- Custom template for Client Name -->
          <template #name="data">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] flex items-center justify-center font-serif italic text-sm">
                {{ getInitials(data.value.first_name, data.value.last_name) }}
              </div>
              <span class="font-bold">{{ data.value.first_name }} {{ data.value.last_name }}</span>
            </div>
          </template>

          <!-- Custom template for Contact Info -->
          <template #contact="data">
            <div class="flex flex-col">
              <span>{{ data.value.email }}</span>
              <span class="text-xs text-[#1a1208]/60 dark:text-[#faf8f5]/60">{{ data.value.phone }}</span>
            </div>
          </template>

          <!-- Custom template for Actions -->
          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Profil">
                <Icon name="lucide:user" class="w-4 h-4" />
              </button>
              <button @click="deleteClient(data.value.id)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                <Icon name="lucide:trash-2" class="w-4 h-4" />
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useClientStore } from '~/stores/client';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';

definePageMeta({
  layout: 'dashboard'
})

const clientStore = useClientStore();
const search = ref('');

const cols = [
  { field: 'name', title: 'Client' },
  { field: 'contact', title: 'Email / Téléphone' },
  { field: 'loyalty_points', title: 'Points Fidélité', type: 'number' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  clientStore.fetchClients();
});

const getInitials = (firstName, lastName) => {
  return `${(firstName || '').charAt(0)}${(lastName || '').charAt(0)}`.toUpperCase();
};

const deleteClient = async (id) => {
  if (confirm('Êtes-vous sûr de vouloir supprimer ce client ?')) {
    await clientStore.deleteClient(id);
  }
};
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif {
  font-family: 'Cormorant Garamond', Georgia, serif;
}
.font-montserrat {
  font-family: 'Montserrat', sans-serif;
}
</style>
