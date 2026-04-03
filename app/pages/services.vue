<template>
  <div class="page-wrapper bg-[#faf8f5] min-h-screen flex flex-col font-montserrat text-[#1a1208] overflow-x-hidden selection:bg-[#c6a47e] selection:text-white">
    
    <Breadcrumb title="L'Art du Soin" pageName="Nos Services" />

    <main class="relative z-10 w-full max-w-[1200px] mx-auto px-6 lg:px-12 pb-32 pt-16">
      
      <!-- HERO HEADER -->
      <section class="text-center mb-32" data-aos="fade-up">
        <p class="text-[9px] uppercase tracking-[0.4em] text-[#9a6642] mb-6 font-bold">L'Excellence du Détail</p>
        <h1 class="font-serif text-5xl md:text-7xl font-light italic text-[#1a1208] leading-tight tracking-tight">
          Nos <br> Services
        </h1>
        <div class="w-px h-24 bg-[#e8ddd4] mx-auto mt-12"></div>
      </section>

      <!-- CATEGORIES -->
      <div class="flex flex-col gap-32">
        <section v-for="(cat, cIdx) in categories" :key="cat.name" class="relative" data-aos="fade-up">
          
          <div class="grid lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            
            <!-- Category Header -->
            <div class="lg:col-span-4 sticky top-32">
              <div class="font-serif text-8xl text-[#e8ddd4] leading-none mb-4 font-light italic">{{ String(cIdx + 1).padStart(2, '0') }}</div>
              <h2 class="font-sans text-2xl uppercase tracking-widest text-[#1a1208] font-bold mb-2">{{ cat.name }}</h2>
              <p class="text-[10px] uppercase tracking-[0.3em] text-[#9a6642] font-semibold">{{ cat.subtitle }}</p>
            </div>

            <!-- Services List -->
            <div class="lg:col-span-8 flex flex-col">
              <NuxtLink v-for="(service, sIdx) in cat.items" :key="service.title" to="/reservation" class="group border-b border-[#e8ddd4]/60 py-10 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:bg-[#1a1208]/[0.02] transition-colors duration-500 px-4 -mx-4 rounded-sm">
                <div class="flex-1">
                  <div class="flex items-baseline gap-4 mb-3">
                    <h3 class="font-serif text-3xl italic text-[#1a1208] group-hover:text-[#6b4226] transition-colors duration-300">{{ service.title }}</h3>
                    <span class="text-[9px] uppercase tracking-[0.2em] text-[#9a6642] font-bold">{{ service.duration }}</span>
                  </div>
                  <p class="text-[13px] text-[#1a1208]/60 font-medium leading-relaxed max-w-md">{{ service.description }}</p>
                </div>

                <div class="flex items-center gap-6 md:text-right">
                  <div>
                    <span class="font-serif text-4xl italic text-[#6b4226] block leading-none">{{ service.price }}</span>
                    <span class="text-[9px] uppercase tracking-[0.2em] text-[#1a1208]/40 font-bold mt-2 block">FCFA</span>
                  </div>
                  <div class="w-8 h-8 rounded-full border border-[#e8ddd4] flex items-center justify-center group-hover:bg-[#6b4226] group-hover:border-[#6b4226] transition-all duration-300 flex-shrink-0">
                    <span class="text-[#1a1208]/40 group-hover:text-white text-sm transform group-hover:translate-x-1 transition-all">→</span>
                  </div>
                </div>
              </NuxtLink>
            </div>
            
          </div>
        </section>
      </div>

      <!-- EXPÉRIENCE ROYALE -->
      <section class="mt-40 relative bg-[#1a1208] text-white overflow-hidden p-12 md:p-20" data-aos="zoom-in">
        <div class="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-bl-full pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 w-48 h-48 bg-[#9a6642]/10 rounded-tr-full pointer-events-none"></div>

        <div class="relative z-10 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div class="inline-flex items-center gap-4 mb-8">
              <span class="w-8 h-px bg-[#c6a47e]"></span>
              <span class="text-[9px] uppercase tracking-[0.3em] text-[#c6a47e] font-bold">L'ultime privilège</span>
            </div>
            <h2 class="font-serif text-5xl md:text-7xl font-light italic text-white mb-6 leading-none">
              L'Expérience <br>
              <span class="text-[#c6a47e]">Royale</span>
            </h2>
            <p class="text-[13px] text-white/70 font-medium leading-relaxed max-w-sm mb-10">
              Notre signature absolue — coupe personnalisée, taille de barbe complète, soin du visage purifiant et massage crânien relaxant pour une déconnexion totale.
            </p>
          </div>

          <div class="flex flex-col lg:items-end">
            <div class="text-left lg:text-right mb-10">
              <span class="font-serif text-6xl md:text-8xl italic text-[#c6a47e] block leading-none">45.000</span>
              <span class="text-[10px] uppercase tracking-[0.3em] text-white/40 font-bold mt-4 block">FCFA · TOUT INCLUS</span>
            </div>
            <NuxtLink to="/reservation" class="inline-flex items-center justify-center bg-white text-[#1a1208] hover:bg-[#c6a47e] hover:text-white transition-colors duration-500 px-10 py-5 text-[10px] font-bold uppercase tracking-widest gap-4 group">
              Réserver votre moment
              <span class="transform group-hover:translate-x-2 transition-transform">→</span>
            </NuxtLink>
          </div>
        </div>

        <span class="absolute -bottom-16 -right-8 font-serif text-[180px] italic text-white/5 pointer-events-none select-none">Royale</span>
      </section>

    </main>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import AOS from 'aos'
import 'aos/dist/aos.css'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'

const categories = [
  {
    name: 'Coiffure & Coupe',
    subtitle: 'Précision & Style',
    items: [
      {
        title: 'Coupe Signature',
        price: '15.000',
        duration: '1 h',
        description: 'Approche personnalisée alliant précision et style. Inclut shampoing massant et soin.',
      },
      {
        title: 'Coupe Entretien',
        price: '10.000',
        duration: '45 min',
        description: 'Rafraîchissement parfait de vos contours et de votre longueur habituelle.',
      },
      {
        title: 'Soin Capillaire',
        price: '8.000',
        duration: '30 min',
        description: 'Traitement purifiant et hydratant pour un cuir chevelu sain et des cheveux vigoureux.',
      },
    ],
  },
  {
    name: 'Barbe & Rasage',
    subtitle: "Rituel d'homme",
    items: [
      {
        title: 'Barbe Impériale',
        price: '12.000',
        duration: '45 min',
        description: 'Sculpture millimétrée, contours au rasoir et rituel complet aux serviettes chaudes.',
      },
      {
        title: 'Rasage Artisanal',
        price: '10.000',
        duration: '45 min',
        description: 'Le rituel traditionnel au coupe-chou avec onguents artisanaux et huiles essentielles.',
      },
      {
        title: 'Taille de Barbe',
        price: '8.000',
        duration: '30 min',
        description: 'Un tracé rapide et précis pour garder une allure soignée en toutes circonstances.',
      },
    ],
  },
  {
    name: 'Soins & Visage',
    subtitle: 'Bien-être absolu',
    items: [
      {
        title: 'Nettoyage Détox',
        price: '15.000',
        duration: '45 min',
        description: "Extraction d'impuretés, gommage doux et masque purifiant pour un teint éclatant.",
      },
      {
        title: 'Massage Crânien',
        price: '15.000',
        duration: '30 min',
        description: 'Un moment de détente absolue pour relâcher les tensions du cuir chevelu.',
      },
      {
        title: 'Soin Visage Complet',
        price: '25.000',
        duration: '1 h 15 min',
        description: 'Le protocole total : nettoyage, hydratation intense et acupression faciale.',
      },
    ],
  },
]

onMounted(() => {
  if (process.client) {
    AOS.init({
      duration: 1000,
      once: true,
      easing: 'ease-out-cubic',
      offset: 50
    })
  }
})

useHead({
  title: 'Nos Services | Le Masculin',
  meta: [
    { name: 'description', content: "Découvrez nos prestations de coiffure, barbe et soins dans un cadre d'exception. Coupe signature, rasage artisanal, soin visage complet." }
  ]
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');

.font-serif {
  font-family: 'Cormorant Garamond', Georgia, serif;
}
.font-montserrat {
  font-family: 'Montserrat', sans-serif;
}
.font-sans {
  font-family: 'Montserrat', sans-serif;
}
</style>
