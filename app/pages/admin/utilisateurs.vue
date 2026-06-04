<template>
  <div class="space-y-8 font-montserrat">
    <!-- Header -->
    <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
      <div>
        <h1 class="text-4xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] mb-2 italic transition-colors">Utilisateurs</h1>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm transition-colors">Gérez les accès et rôles administrateurs.</p>
      </div>
      <button 
        @click="showAddModal = true"
        class="bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] px-6 py-3 text-[10px] uppercase tracking-widest font-bold hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] transition-colors duration-300 flex items-center gap-2"
      >
        <Icon name="lucide:user-plus" class="w-4 h-4" /> Nouvel Utilisateur
      </button>
    </div>

    <!-- Stats -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div class="bg-white dark:bg-[#1a1410] border-l-4 border-[#9a6642] rounded-lg p-4 shadow-sm">
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Total</p>
        <p class="text-2xl font-bold text-[#9a6642]">{{ totalUsers }}</p>
      </div>
      <div class="bg-white dark:bg-[#1a1410] border-l-4 border-green-600 rounded-lg p-4 shadow-sm">
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Admins</p>
        <p class="text-2xl font-bold text-green-600">{{ admins }}</p>
      </div>
      <div class="bg-white dark:bg-[#1a1410] border-l-4 border-blue-500 rounded-lg p-4 shadow-sm">
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-sm">Managers</p>
        <p class="text-2xl font-bold text-blue-500">{{ managers }}</p>
      </div>
    </div>

    <!-- Content -->
    <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl shadow-sm overflow-hidden transition-colors">
      <div class="p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20 flex flex-col sm:flex-row sm:justify-between sm:items-center bg-[#faf8f5] dark:bg-[#0a0a0a] transition-colors gap-4">
        <h2 class="text-lg font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">Tous les utilisateurs</h2>
        <div class="flex gap-2">
          <input v-model="search" type="text" placeholder="Rechercher..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] transition-colors" />
        </div>
      </div>
      
      <!-- Table using Vue3Datatable -->
      <div class="p-4">
        <vue3-datatable
          :rows="utilisateurStore.utilisateurs"
          :columns="cols"
          :loading="utilisateurStore.loading"
          :search="search"
          :sortable="true"
          class="alt-pagination"
        >
          <!-- Custom template for Name -->
          <template #name="data">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] flex items-center justify-center font-serif italic text-sm">
                {{ (data.value.name || '').charAt(0).toUpperCase() }}
              </div>
              <span class="font-bold">{{ data.value.name }}</span>
            </div>
          </template>

          <!-- Custom template for Role -->
          <template #role="data">
            <span :class="['px-2 py-1 rounded text-xs font-semibold', data.value.role === 'Admin' ? 'bg-red-100 text-red-800' : 'bg-blue-100 text-blue-800']">
              {{ data.value.role }}
            </span>
          </template>
          
          <!-- Custom template for Status -->
          <template #active="data">
            <span :class="['px-2 py-1 rounded text-xs font-semibold', data.value.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800']">
              {{ data.value.active ? 'Actif' : 'Inactif' }}
            </span>
          </template>

          <!-- Custom template for Actions -->
          <template #actions="data">
            <div class="flex justify-end gap-3">
              <button @click="editUser(data.value)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Modifier">
                <Icon name="lucide:edit" class="w-4 h-4" />
              </button>
              <button @click="deleteUser(data.value.id)" class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                <Icon name="lucide:trash-2" class="w-4 h-4" />
              </button>
            </div>
          </template>
        </vue3-datatable>
      </div>
    </div>

    <!-- Modal -->
    <Teleport to="body">
      <Transition name="fade">
        <div v-if="showAddModal" @click.self="showAddModal = false" class="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div class="bg-white dark:bg-[#1a1410] rounded-lg shadow-lg max-w-md w-full mx-4">
            <div class="flex items-center justify-between p-6 border-b border-[#e8ddd4] dark:border-[#9a6642]/20">
              <h2 class="text-xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5]">{{ editingId ? 'Éditer' : 'Ajouter' }} Utilisateur</h2>
              <button @click="showAddModal = false" class="text-[#1a1208]/40 hover:text-[#1a1208] dark:text-[#faf8f5]/40 dark:hover:text-[#faf8f5]">
                <Icon name="lucide:x" class="w-5 h-5" />
              </button>
            </div>
            <form @submit.prevent="saveUser" class="p-6 space-y-4">
              <div>
                <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-1">Nom Complet</label>
                <input v-model="form.name" type="text" required class="w-full px-3 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-white dark:bg-[#1a1410] text-[#1a1208] dark:text-[#faf8f5]" />
              </div>
              <div>
                <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-1">Email</label>
                <input v-model="form.email" type="email" required class="w-full px-3 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-white dark:bg-[#1a1410] text-[#1a1208] dark:text-[#faf8f5]" />
              </div>
              <div>
                <label class="block text-sm font-medium text-[#1a1208] dark:text-[#faf8f5] mb-1">Rôle</label>
                <select v-model="form.role" required class="w-full px-3 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-lg focus:outline-none focus:border-[#9a6642] bg-white dark:bg-[#1a1410] text-gray-900">
                  <option value="Manager" class="text-gray-900 bg-white">Manager</option>
                  <option value="Admin" class="text-gray-900 bg-white">Admin</option>
                </select>
              </div>
              <div class="flex gap-3 pt-4">
                <button type="submit" class="flex-1 bg-[#1a1208] dark:bg-[#faf8f5] hover:bg-[#9a6642] dark:hover:bg-[#dcbfa6] text-white dark:text-[#1a1208] py-2 rounded-lg font-bold uppercase text-xs tracking-widest transition-colors">
                  {{ editingId ? 'Mettre à jour' : 'Ajouter' }}
                </button>
                <button type="button" @click="showAddModal = false" class="flex-1 border border-[#e8ddd4] dark:border-[#9a6642]/20 hover:bg-[#faf8f5] dark:hover:bg-[#1a1410] text-[#1a1208] dark:text-[#faf8f5] py-2 rounded-lg font-bold uppercase text-xs tracking-widest transition-colors">
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { useUtilisateurStore } from '~/stores/utilisateur';
import Vue3Datatable from '@bhplugin/vue3-datatable';
import '@bhplugin/vue3-datatable/dist/style.css';

definePageMeta({
  layout: 'dashboard'
})

const utilisateurStore = useUtilisateurStore();
const search = ref('');
const showAddModal = ref(false);
const editingId = ref(null);

const form = ref({ name: '', email: '', role: 'Manager' });

const cols = [
  { field: 'name', title: 'Nom' },
  { field: 'email', title: 'Email' },
  { field: 'role', title: 'Rôle' },
  { field: 'active', title: 'Statut' },
  { field: 'actions', title: 'Actions', sort: false, headerClass: 'justify-end' },
];

onMounted(() => {
  utilisateurStore.fetchUtilisateurs();
});

const totalUsers = computed(() => utilisateurStore.utilisateurs.length);
const admins = computed(() => utilisateurStore.utilisateurs.filter(u => u.role === 'Admin').length);
const managers = computed(() => utilisateurStore.utilisateurs.filter(u => u.role === 'Manager').length);

const saveUser = async () => {
  try {
    await utilisateurStore.saveUtilisateur(form.value, editingId.value);
    showAddModal.value = false;
    editingId.value = null;
    form.value = { name: '', email: '', role: 'Manager' };
  } catch(e) {
    if (editingId.value) {
      const idx = utilisateurStore.utilisateurs.findIndex(u => u.id === editingId.value);
      utilisateurStore.utilisateurs[idx] = { ...utilisateurStore.utilisateurs[idx], ...form.value };
    } else {
      utilisateurStore.utilisateurs.push({
        id: Math.max(...utilisateurStore.utilisateurs.map(u => u.id), 0) + 1,
        ...form.value,
        active: true
      });
    }
    showAddModal.value = false;
    editingId.value = null;
    form.value = { name: '', email: '', role: 'Manager' };
  }
};

const editUser = (user) => {
  editingId.value = user.id;
  form.value = { ...user };
  showAddModal.value = true;
};

const deleteUser = async (id) => {
  if (confirm('Êtes-vous sûr de vouloir supprimer cet utilisateur ?')) {
    try {
      await utilisateurStore.deleteUtilisateur(id);
    } catch(e) {
      utilisateurStore.utilisateurs = utilisateurStore.utilisateurs.filter(u => u.id !== id);
    }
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
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}
</style>
