<template>
  <section class="py-24 bg-[#0f0f0f] relative overflow-hidden">
    <!-- Decorative background element -->
    <div class="absolute top-0 right-0 w-1/3 h-full bg-white/[0.02] skew-x-12 translate-x-1/2"></div>
    
    <div class="container mx-auto px-6 lg:px-12 relative z-10">
      <div class="grid lg:grid-cols-2 gap-20 items-center">
        <!-- Image Side -->
        <div class="relative group" data-aos="fade-right">
          <div class="absolute -inset-4 bg-brown-500/10 blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-1000"></div>
          <div class="relative aspect-[4/5] border border-white/10 overflow-hidden">
            <img src="/barbershop-image.jpg" alt="Salon Le Masculin" class="w-full h-full object-cover transition-transform duration-[10s] group-hover:scale-110 grayscale group-hover:grayscale-0" />
            <div class="absolute inset-0 bg-black/40 group-hover:bg-transparent transition-colors duration-500"></div>
          </div>
        </div>

        <!-- Text Side -->
        <div class="text-left" data-aos="fade-left">
          <span class="text-brown-500 text-[10px] uppercase tracking-[0.4em] font-black block mb-4">Notre Histoire</span>
          <h2 class="text-4xl md:text-6xl font-light text-white mb-8 uppercase tracking-tighter leading-none">
            L'ART DU SOIN
          </h2>
          
          <div class="w-20 h-[1px] bg-brown-500 mb-10 opacity-30"></div>
          
          <p class="text-gray-300 text-base md:text-lg leading-relaxed mb-8 font-light">
            Bienvenue chez <strong>Le Masculin</strong>, un espace pensé exclusivement pour l'homme d'aujourd'hui, conjuguant l'art du toilettage traditionnel à une élégance contemporaine. 
          </p>
          
          <p class="text-gray-400 text-sm md:text-base leading-relaxed mb-12">
            Notre équipe d'experts maîtres-barbiers et esthéticiens met tout son savoir-faire à votre service pour vous offrir une prestation sur-mesure. Dans un cadre sophistiqué, détendez-vous et confiez-nous le soin de sublimer votre allure avec nos rituels d'exception.
          </p>
          
          <div class="grid grid-cols-2 gap-12 border-t border-white/10 pt-10">
            <div>
              <p class="text-4xl font-black font-title text-brown-500 mb-2">100%</p>
              <p class="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold">Satisfaction</p>
            </div>
            <div>
              <p class="text-4xl font-black font-title text-brown-500 mb-2">Premium</p>
              <p class="text-[10px] text-gray-500 uppercase tracking-[0.2em] font-bold">Produits de Soin</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted } from "vue"
import AOS from "aos"
import "aos/dist/aos.css"

onMounted(() => {
  if (process.client) {
    AOS.init({
      duration: 1000,
      once: true,
      easing: "ease-out-cubic"
    })
  }
})
</script>

