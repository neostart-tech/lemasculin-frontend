<template>
  <div class="min-h-screen bg-[#faf8f5] dark:bg-[#0a0a0a] text-[#1a1208] dark:text-[#faf8f5] flex font-sans overflow-x-hidden selection:bg-[#9a6642] selection:text-white transition-colors duration-500">
    <!-- Sidebar -->
    <div class="fixed left-0 top-0 h-screen z-50">
      <Sidebar :is-open="isSidebarOpen" @close="isSidebarOpen = false" />
    </div>
    
    <!-- Overlay mobile -->
    <div 
      v-if="isSidebarOpen" 
      class="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-all duration-500"
      @click="isSidebarOpen = false"
    ></div>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col min-w-0 transition-all duration-500 md:ml-72">
      <!-- Topbar -->
      <Topbar @toggle-sidebar="isSidebarOpen = !isSidebarOpen" />
      
      <!-- Content -->
      <main class="flex-1 overflow-y-auto overflow-x-hidden px-4 py-8 md:px-8 md:py-10">
        <slot />
      </main>

      <!-- Footer -->
      <footer class="border-t border-[#e8ddd4] dark:border-[#9a6642]/20 px-8 py-6 text-center text-xs text-[#1a1208]/60 dark:text-[#faf8f5]/40 uppercase tracking-widest font-light transition-colors duration-500">
        © 2026 Le Masculin — Excellence & Tradition
      </footer>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import Sidebar from '../components/dashboard/Sidebar.vue'
import Topbar from '../components/dashboard/Topbar.vue'

const isSidebarOpen = ref(false)
</script>
