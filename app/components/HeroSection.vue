<template>
  <section class="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#0f0f0f] -mt-20">
    
    <!-- Background UNIQUE -->
    <div class="absolute inset-0 z-0">
      <img 
        src="/barberShop_img.jpg" 
        alt="Le Masculin Barbershop"
        class="w-full h-full object-cover object-center animate-zoom"
      />

      <!-- Overlay propre (pas trop sombre) -->
      <div class="absolute inset-0 bg-[#0f0f0f]/40"></div>
      <div class="absolute inset-0 bg-gradient-to-t from-[#0f0f0f]/80 via-[#0f0f0f]/30 to-transparent"></div>
    </div>

    <!-- Content -->
    <div class="container mx-auto px-6 lg:px-12 relative z-10 text-center mt-20">
      <div class="max-w-3xl mx-auto flex flex-col items-center">

        <!-- Badge -->
        <div class="mb-6" data-aos="fade-down">
          <span class="text-brown-500 text-[10px] md:text-sm uppercase tracking-[0.4em] font-black block backdrop-blur-sm">
            Bienvenue Chez
          </span>
        </div>

        <!-- Title -->
        <h1 
          class="text-4xl md:text-6xl lg:text-7xl font-black text-white uppercase tracking-tighter mb-5 drop-shadow-2xl"
          data-aos="fade-up"
        >
          Le <span class="text-brown-500 font-title italic lowercase">Masculin</span>
        </h1>

        <!-- Description -->
        <p 
          class="text-gray-300 text-xs md:text-base font-light tracking-widest uppercase mb-10 border-t border-white/20 pt-4 inline-block drop-shadow-md"
          data-aos="fade-up"
          data-aos-delay="200"
        >
          Excellence & Tradition
        </p>

        <p 
          class="text-gray-400 text-[10px] md:text-xs font-light tracking-[0.3em] uppercase mb-8 opacity-80"
          data-aos="fade-up"
          data-aos-delay="300"
        >
          Coupe • Barbe • Style • Élégance
        </p>

        <!-- Buttons -->
        <div 
          class="flex flex-col sm:flex-row items-center justify-center gap-4"
          data-aos="fade-up"
          data-aos-delay="400"
        >
          <NuxtLink 
            to="/reservation"
            class="group relative px-8 py-3 bg-brown-500 text-white text-[10px] font-bold tracking-[0.25em] uppercase transition-all hover:bg-brown-400 shadow-lg"
          >
            <span class="relative z-10 flex items-center gap-2">
              Réserver
              <svg xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
              </svg>
            </span>
          </NuxtLink>

          <a 
            href="#services"
            class="group px-8 py-3 border border-white/20 text-white text-[10px] font-bold tracking-[0.25em] uppercase transition-all hover:border-brown-400 hover:text-brown-400 backdrop-blur-sm flex items-center gap-2"
          >
            Services
          </a>
        </div>

      </div>
    </div>

    <!-- Bottom Gradient -->
    <div class="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-[#0f0f0f]/90 to-transparent z-10 pointer-events-none"></div>
  </section>
</template>

<script setup>
import { onMounted } from "vue"
import AOS from "aos"
import "aos/dist/aos.css"

onMounted(() => {
  AOS.init({
    duration: 1000,
    once: true,
    easing: "ease-out-cubic"
  })
})
</script>

<style scoped>
/* Animation zoom IN / OUT fluide */
@keyframes zoomEffect {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
  100% {
    transform: scale(1);
  }
}

.animate-zoom {
  animation: zoomEffect 18s ease-in-out infinite;
}
</style>