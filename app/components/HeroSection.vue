<template>
  <section class="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#0a0a0a]">
    <!-- Background Image avec zoom plus fluide -->
    <div class="absolute inset-0 z-0">
      <img
        :src="parametreStore.settings?.hero_image ? getFileUrl(parametreStore.settings.hero_image) : '/barberShop_img.jpg'"
        alt="Le Masculin Barbershop"
        class="w-full h-full object-cover object-center animate-zoom opacity-90"
      />
      <!-- Overlay gradients sophistiqués -->
      <div class="absolute inset-0 bg-gradient-to-b from-[#0a0a0a]/50 via-[#0a0a0a]/20 to-[#0a0a0a]/80"></div>
      <div class="absolute inset-0 bg-black/30 backdrop-blur-[2px]"></div>
      <!-- Dégradé radial subtil pour focus sur le texte -->
      <div class="absolute inset-0 bg-radial-gradient from-transparent via-black/20 to-black/60"></div>
    </div>

    <!-- Contenu principal -->
    <div class="container mx-auto px-6 lg:px-12 relative z-10 text-center pt-20 lg:pt-32 pb-32">
      <div class="max-w-4xl mx-auto flex flex-col items-center">
        <!-- Badge avec animation AOS "fade-up" plus élégante -->
        <div
          data-aos="fade-up"
          data-aos-duration="1000"
          data-aos-delay="100"
          data-aos-easing="ease-out-cubic"
          class="mb-8 overflow-hidden"
        >
          <span class="text-[#c28c65] text-[11px] md:text-xs uppercase tracking-[0.6em] font-light block">
            {{ parametreStore.settings?.hero_badge || 'HELLO' }}
          </span>
        </div>

        <!-- Titre principal avec animation "zoom-in" et effet de texte -->
        <h1
          data-aos="zoom-in"
          data-aos-duration="1400"
          data-aos-delay="200"
          data-aos-easing="ease-out-back"
          class="text-5xl md:text-6xl lg:text-7xl font-light text-white uppercase tracking-tight mb-8 drop-shadow-2xl leading-tight"
        >
          {{ formatTitlePart(parametreStore.settings?.hero_title || 'L\'ELEGANCE CHEZ LE masculin', 0) }}
          <span class="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-[#c28c65] to-amber-500 font-serif italic lowercase tracking-normal px-2 relative inline-block">
            {{ formatTitlePart(parametreStore.settings?.hero_title || 'L\'ELEGANCE CHEZ LE masculin', 1) }}
            <!-- Effet de soulignement élégant -->
            <span class="absolute -bottom-3 left-0 w-full h-px bg-gradient-to-r from-transparent via-[#c28c65] to-transparent"></span>
          </span>
        </h1>

        <!-- Description avec animations séquencées -->
        <div class="flex flex-col items-center mb-12">
          <p
            data-aos="fade-up"
            data-aos-duration="800"
            data-aos-delay="400"
            class="text-amber-200/90 text-sm md:text-base font-light tracking-[0.3em] mb-6 uppercase"
          >
            {{ parametreStore.settings?.hero_subtitle || 'DÉCOUVREZ NOS COLLECTIONS DANS NOS SALONS' }}
          </p>
          <div
            data-aos="fade-up"
            data-aos-duration="600"
            data-aos-delay="500"
            class="w-20 h-[1px] bg-gradient-to-r from-transparent via-amber-500 to-transparent mb-6"
          ></div>
          <p
            data-aos="fade-up"
            data-aos-duration="800"
            data-aos-delay="600"
            class="text-gray-300/80 text-[11px] md:text-sm font-light tracking-[0.5em] uppercase"
          >
            <template v-for="(feature, index) in ((parametreStore.settings?.hero_features) ? parametreStore.settings.hero_features.split(',') : ['STYLE', 'BARBE', 'ELEGANCE', 'COUPE'])" :key="index">
              {{ feature.trim() }}
              <span v-if="index < ((parametreStore.settings?.hero_features) ? parametreStore.settings.hero_features.split(',').length : 4) - 1" class="px-2 text-amber-500/60 text-base leading-none relative top-0.5">•</span>
            </template>
          </p>
        </div>

        <!-- Boutons avec animations plus dynamiques -->
        <div
          data-aos="fade-up"
          data-aos-duration="1000"
          data-aos-delay="800"
          class="flex flex-col sm:flex-row items-center justify-center gap-6 w-full sm:w-auto mt-6"
        >
          <NuxtLink
            :to="parametreStore.settings?.hero_button_link || '/reservation'"
            class="group relative w-full sm:w-auto px-10 py-4 bg-gradient-to-r from-[#8c5a3a] to-[#7a4c2f] text-white text-xs font-medium tracking-[0.2em] uppercase transition-all duration-500 hover:shadow-2xl hover:shadow-[#7a4c2f]/50 overflow-hidden rounded-lg"
          >
            <span class="absolute inset-0 w-full h-full -mt-1 rounded-lg opacity-30 bg-gradient-to-b from-transparent via-transparent to-black"></span>
            <span class="relative z-10 flex items-center justify-center gap-3">
              {{ parametreStore.settings?.hero_button_text || 'PRENDRE UN RENDEZ-VOUS' }}
              <svg v-if="(parametreStore.settings?.hero_button_icon || 'right') === 'right'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform duration-500 group-hover:translate-x-2 group-hover:scale-110" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
              </svg>
              <svg v-else-if="(parametreStore.settings?.hero_button_icon) === 'down'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform duration-500 group-hover:translate-y-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
              </svg>
            </span>
            <!-- Effet de brillance au survol -->
            <span class="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 bg-gradient-to-r from-transparent via-white/20 to-transparent skew-x-12"></span>
          </NuxtLink>

          <NuxtLink
            :to="parametreStore.settings?.hero_button2_link || '#about'"
            class="group w-full sm:w-auto px-10 py-4 border border-white/30 text-white text-xs font-medium tracking-[0.2em] uppercase transition-all duration-500 hover:border-amber-400 hover:bg-white/5 backdrop-blur-md flex items-center justify-center gap-2 hover:tracking-[0.25em]"
          >
            {{ parametreStore.settings?.hero_button2_text || 'A PROPOS DE NOUS' }}
            <svg v-if="(parametreStore.settings?.hero_button2_icon || 'down') === 'right'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-transform duration-500 group-hover:translate-x-1" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3"/>
            </svg>
            <svg v-else-if="(parametreStore.settings?.hero_button2_icon || 'down') === 'down'" xmlns="http://www.w3.org/2000/svg" class="w-4 h-4 transition-all duration-500 group-hover:translate-y-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/>
            </svg>
          </NuxtLink>
        </div>
      </div>
    </div>

    <!-- Indicateur de scroll avec animation AOS et bounce -->
    <div
      data-aos="fade-up"
      data-aos-duration="1000"
      data-aos-delay="1200"
      class="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-20 flex flex-col items-center gap-2 cursor-pointer"
      @click="scrollToNext"
    >
      <span class="text-white/60 text-[10px] tracking-[0.2em] uppercase text-xs font-light">Découvrir</span>
      <div class="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center pt-1.5">
        <div class="w-1 h-2 bg-white/60 rounded-full animate-bounce"></div>
      </div>
    </div>

    <!-- Dégradé du bas plus profond -->
    <div class="absolute bottom-0 left-0 w-full h-48 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/90 to-transparent z-10 pointer-events-none"></div>
  </section>
</template>

<script setup>
import { onMounted } from "vue"
import AOS from "aos"
import "aos/dist/aos.css"
import { useParametreStore } from '~/stores/parametre'
import { getFileUrl } from '~~/config'

const parametreStore = useParametreStore()

const formatTitlePart = (title, part) => {
  if (!title) return '';
  const words = title.trim().split(' ');
  if (words.length === 1) {
    return part === 0 ? '' : words[0];
  }
  if (part === 0) {
    return words.slice(0, -1).join(' ');
  } else {
    return words[words.length - 1];
  }
};

onMounted(async () => {
  await parametreStore.fetchSettings()
  
  AOS.init({
    once: true,
    offset: 80,
    duration: 800,
    easing: 'ease-in-out',
    disable: false
  })
})

// Fonction pour scroll fluide vers la section suivante
const scrollToNext = () => {
  const nextSection = document.querySelector('#services')
  if (nextSection) {
    nextSection.scrollIntoView({ behavior: 'smooth' })
  }
}
</script>

<style scoped>
/* Animation zoom plus fluide et subtile */
@keyframes zoomEffect {
  0% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.08);
  }
  100% {
    transform: scale(1);
  }
}

.animate-zoom {
  animation: zoomEffect 28s ease-in-out infinite;
}

/* Animation bounce personnalisée pour le scroll indicator */
@keyframes bounce {
  0%, 100% {
    transform: translateY(0);
    opacity: 0.4;
  }
  50% {
    transform: translateY(6px);
    opacity: 1;
  }
}

.animate-bounce {
  animation: bounce 1.5s ease-in-out infinite;
} 

/* Dégradé radial personnalisé */
.bg-radial-gradient {
  background: radial-gradient(circle at center, transparent 0%, rgba(0,0,0,0.4) 100%);
}

/* Effet de texte plus raffiné */
h1 span {
  text-shadow: 0 2px 10px rgba(0,0,0,0.3);
}

/* Transition douce pour tous les éléments */
* {
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
}
</style>