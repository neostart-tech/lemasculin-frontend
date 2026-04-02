<template>
  <div class="min-h-screen bg-offWhite pb-32 font-sans">
    <Breadcrumb title="L'Art du Soin" pageName="Nos Services" />
    
    <div class="container mx-auto px-6 mt-24">

      <!-- SERVICE CATEGORIES -->
      <div v-for="(category, cIdx) in categories" :key="category.name" class="mb-48 last:mb-32">
        <!-- Category Header -->
        <div class="flex items-center gap-12 mb-24" data-aos="fade-right">
            <h2 class="text-3xl md:text-4xl font-black tracking-tighter uppercase text-gray-900 shrink-0 font-title italic">{{ category.name }}</h2>
            <div class="h-[1px] bg-brown-200/50 w-full"></div>
        </div>

        <!-- Services Grid -->
        <div class="grid lg:grid-cols-2 gap-x-24 gap-y-16">
            <div 
              v-for="(service, sIdx) in category.items" 
              :key="service.title" 
              class="group flex justify-between items-start border-b border-gray-100 pb-12 transition-all duration-500 hover:border-brown-300"
              data-aos="fade-up"
              :data-aos-delay="sIdx * 100"
            >
                <div class="max-w-md text-left space-y-4">
                    <div class="flex items-center gap-3">
                         <span class="text-[10px] text-brown-500 font-black opacity-30">{{ sIdx + 1 < 10 ? '0' + (sIdx + 1) : sIdx + 1 }}</span>
                         <h3 class="text-2xl font-black text-gray-800 group-hover:text-brown-500 transition-colors uppercase tracking-tight font-title">{{ service.title }}</h3>
                    </div>
                    <p class="text-gray-500 text-xs font-medium leading-loose pl-7">{{ service.description }}</p>
                </div>
                <div class="flex flex-col items-end shrink-0 pt-1">
                    <span class="text-brown-600 font-black tracking-tighter text-2xl font-title italic">{{ service.price }} <span class="text-[10px] uppercase ml-1 font-sans not-italic">FCFA</span></span>
                    <span class="text-[9px] text-gray-400 uppercase tracking-[0.3em] mt-3 font-bold">{{ service.duration }}</span>
                </div>
            </div>
        </div>
      </div>

      <!-- CTA / EXPERIENCE ROYALE -->
      <div 
        class="bg-white p-12 md:p-32 text-center shadow-2xl relative overflow-hidden group border border-gray-50"
        data-aos="zoom-in"
      >
          <!-- Accent element -->
          <div class="absolute -right-20 -bottom-20 w-80 h-80 bg-offWhite rounded-full opacity-50 group-hover:scale-110 transition-transform duration-1000"></div>
          
          <span class="text-brown-500 text-[10px] font-black tracking-[0.6em] uppercase mb-8 block relative z-10 italic">L'Expérience Ultime</span>
          <h3 class="text-5xl md:text-7xl font-black text-gray-900 mb-10 uppercase tracking-tighter font-title italic relative z-10 leading-none">L'Expérience <br/> Royale</h3>
          <p class="text-gray-500 mb-14 max-w-xl mx-auto font-medium leading-relaxed relative z-10 text-sm italic">Notre signature absolue : inclut une coupe personnalisée, une taille de barbe complète, un soin du visage purifiant et un massage crânien relaxant.</p>
          
          <div class="relative z-10 inline-flex flex-col items-center">
             <span class="text-3xl font-title font-black text-brown-600 italic mb-10">45.000 FCFA</span>
             <NuxtLink to="/reservation" class="bg-gray-900 hover:bg-brown-600 text-white px-20 py-6 text-[10px] font-black tracking-[0.4em] uppercase transition-all duration-500 transform hover:-translate-y-1 shadow-xl">
               Réserver l'Exception
             </NuxtLink>
          </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { onMounted } from "vue"
import AOS from "aos"
import "aos/dist/aos.css"
import Breadcrumb from "@/components/layout/Breadcrumb.vue"

const categories = [
  {
    name: "Coiffure & Coupe",
    items: [
      { title: "Coupe Signature", price: "15.000", duration: "1h", description: "Une approche personnalisée alliant précision et style. Inclut shampoing massant et soin." },
      { title: "Coupe Entretien", price: "10.000", duration: "45 min", description: "Le rafraîchissement parfait de vos contours et de votre longueur habituelle." },
      { title: "Soin Capillaire", price: "8.000", duration: "30 min", description: "Traitement purifiant et hydratant pour un cuir chevelu sain et des cheveux vigoureux." }
    ]
  },
  {
    name: "Barbe & Rasage",
    items: [
      { title: "Barbe Impériale", price: "12.000", duration: "45 min", description: "Sculpture millimétrée, contours au rasoir et rituel complet aux serviettes chaudes." },
      { title: "Rasage Artisanal", price: "10.000", duration: "45 min", description: "Le rituel traditionnel au coupe-chou avec onguents artisanaux et huiles essentielles." },
      { title: "Taille de Barbe", price: "8.000", duration: "30 min", description: "Un tracé rapide et précis pour garder une allure soignée en toutes circonstances." }
    ]
  },
  {
    name: "Soins & Visage",
    items: [
      { title: "Nettoyage Détox", price: "15.000", duration: "45 min", description: "Extraction d'impuretés, gommage doux et masque purifiant pour un teint éclatant." },
      { title: "Massage Crânien", price: "15.000", duration: "30 min", description: "Un moment de détente absolue pour relâcher les tensions musculaires du cuir chevelu." },
      { title: "Soin Visage Complet", price: "25.000", duration: "1h 15min", description: "Le protocole de soin total : nettoyage, hydratation intense et acupression faciale." }
    ]
  }
]

onMounted(() => {
  if (process.client) {
    AOS.init({
      duration: 1200,
      once: true,
      easing: "ease-out-quint"
    })
  }
})

useHead({
  title: 'Nos Services | Le Masculin',
  bodyAttrs: { class: 'bg-offWhite' }
})
</script>

<style scoped>
/* Optional styling for gradient or special fonts if needed */
.font-title {
  font-family: 'Montserrat', sans-serif;
}
</style>