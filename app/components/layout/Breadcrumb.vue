<template>
  <div class="relative h-[40vh] md:h-[50vh] flex items-center justify-center overflow-hidden font-sans">
    <!-- Background Image with Parallax effect (simulated with scroll) -->
    <div class="absolute inset-0 z-0">
      <img src="/breadcrumb-image.jpg" alt="Background" class="w-full h-full object-cover scale-110" />
      <!-- Dark overlay for readability -->
      <div class="absolute inset-0 bg-black/60 backdrop-blur-[2px]"></div>
    </div>

    <!-- Content -->
    <div class="relative z-10 text-center px-6" data-aos="fade-up">
      <h1 class="text-5xl md:text-4xl font-medium text-white uppercase tracking-tighter mb-6 font-title leading-none">
        {{ title }}
      </h1>
      
      <nav class="flex items-center justify-center gap-4 text-[10px] md:text-[12px] font-medium uppercase tracking-[0.4em] text-white/70 pl-[0.4em]">
        <NuxtLink to="/" class="hover:text-brown-400 transition-colors">Accueil</NuxtLink>
        <span class="text-brown-500">/</span>
        <span class="text-white">{{ pageName }}</span>
      </nav>
    </div>
    
    <!-- Decorative border bottom -->
    <div class="absolute bottom-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-brown-500/50 to-transparent"></div>
  </div>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  pageName: {
    type: String,
    required: true
  }
})
</script>

<style scoped>
.font-title {
  font-family: 'Montserrat', sans-serif;
}
</style>
