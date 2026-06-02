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
          <input type="text" placeholder="Rechercher un client..." class="px-4 py-2 border border-[#e8ddd4] dark:border-[#9a6642]/20 bg-white dark:bg-[#1a1410] text-sm focus:outline-none focus:border-[#9a6642] dark:focus:border-[#9a6642] text-[#1a1208] dark:text-[#faf8f5] placeholder:text-[#1a1208]/40 dark:placeholder:text-[#faf8f5]/40 transition-colors" />
        </div>
      </div>
      
      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-[#faf8f5] dark:bg-[#1a1410] border-b border-[#e8ddd4] dark:border-[#9a6642]/20 text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-[10px] uppercase tracking-widest font-bold transition-colors">
              <th class="px-6 py-4">Client</th>
              <th class="px-6 py-4">Email / Téléphone</th>
              <th class="px-6 py-4">Total Dépensé</th>
              <th class="px-6 py-4">Dernière visite</th>
              <th class="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-[#e8ddd4] dark:divide-[#9a6642]/10 text-sm text-[#1a1208] dark:text-[#faf8f5] transition-colors">
            <tr v-for="client in clients" :key="client.id" class="hover:bg-[#faf8f5] dark:hover:bg-[#0a0a0a] transition-colors">
              <td class="px-6 py-4">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 rounded-full bg-[#1a1208] dark:bg-[#faf8f5] text-white dark:text-[#1a1208] flex items-center justify-center font-serif italic text-sm">
                    {{ client.initials }}
                  </div>
                  <span class="font-bold">{{ client.name }}</span>
                </div>
              </td>
              <td class="px-6 py-4 text-[#1a1208]/60 dark:text-[#faf8f5]/60">
                <div class="flex flex-col">
                  <span>{{ client.email }}</span>
                  <span class="text-xs">{{ client.phone }}</span>
                </div>
              </td>
              <td class="px-6 py-4 font-bold text-[#9a6642]">{{ client.spent }}</td>
              <td class="px-6 py-4 text-[#1a1208]/60 dark:text-[#faf8f5]/60">{{ client.lastVisit }}</td>
              <td class="px-6 py-4 text-right space-x-3">
                <button class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-[#9a6642] dark:hover:text-[#9a6642] transition-colors" title="Profil">
                  <Icon name="lucide:user" class="w-4 h-4" />
                </button>
                <button class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 hover:text-red-600 dark:hover:text-red-400 transition-colors" title="Supprimer">
                  <Icon name="lucide:trash-2" class="w-4 h-4" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
definePageMeta({
  layout: 'dashboard'
})

const clients = [
  { id: 1, name: 'Jean Dupont', initials: 'JD', email: 'jean.d@example.com', phone: '+33 6 12 34 56 78', spent: '450,00€', lastVisit: 'Aujourd\'hui' },
  { id: 2, name: 'Marie Martin', initials: 'MM', email: 'marie.m@example.com', phone: '+33 6 98 76 54 32', spent: '1,250,50€', lastVisit: 'Il y a 3 jours' },
  { id: 3, name: 'Pierre Bernard', initials: 'PB', email: 'pierre.b@example.com', phone: '+33 7 11 22 33 44', spent: '120,00€', lastVisit: 'Il y a 1 semaine' },
  { id: 4, name: 'Sophie Leclerc', initials: 'SL', email: 'sophie.l@example.com', phone: '+33 6 55 44 33 22', spent: '890,99€', lastVisit: 'Il y a 1 mois' }
]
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
