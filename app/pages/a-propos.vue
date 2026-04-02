<template>
  <div class="relative min-h-screen bg-[#FDFDFD] font-montserrat text-gray-900 overflow-x-hidden">
    
    <!-- Hero / Breadcrumb Integration -->
    <Breadcrumb title="Notre Maison" pageName="À Propos" />

    <div class="relative z-10 pt-24 pb-48">

      <!-- SECTION 1: THE MODERN BARBER (Two-column Intro) -->
      <section class="max-w-7xl mx-auto px-6 lg:px-12 mb-40">
        <div class="grid lg:grid-cols-2 gap-20 items-center">
          <div class="relative" data-aos="fade-right">
            <div class="aspect-[4/5] overflow-hidden shadow-2xl rounded-sm border-[12px] border-white">
              <img src="/barberShop_img.jpg" class="w-full h-full object-cover grayscale opacity-90 hover:grayscale-0 hover:scale-105 transition-all duration-1000" />
            </div>
            <!-- Floating Experience Badge -->
            <div class="absolute -bottom-10 -right-10 bg-gray-900 text-white p-10 shadow-3xl text-center hidden md:block">
              <span class="block text-4xl font-bold text-[#c6a47e] mb-1">09</span>
              <span class="block text-[8px] font-black tracking-[0.4em] uppercase">Années d'Excellence</span>
            </div>
          </div>
          
          <div data-aos="fade-left">
            <div class="flex items-center gap-4 mb-8">
               <div class="w-12 h-px bg-[#c6a47e]"></div>
               <span class="text-[#c6a47e] text-[10px] font-black uppercase tracking-[0.4em]">Depuis 2015</span>
            </div>
            <h2 class="text-3xl md:text-4xl font-black text-gray-900 uppercase tracking-tighter mb-10 leading-tight">
              L'Art de cultiver <br/> l'essence <span class="text-[#c6a47e]">Masculine</span>.
            </h2>
            <p class="text-gray-500 text-base leading-relaxed mb-10 font-medium">
              Nous croyons que chaque homme porte en lui une distinction unique. Notre mission est de la révéler à travers l'excellence du geste traditionnel et une attention dévouée aux moindres détails. 
            </p>
            <div class="grid grid-cols-2 gap-8 pt-10 border-t border-gray-100">
               <div>
                 <span class="text-2xl font-black text-gray-900 block mb-2 tracking-tighter font-title uppercase italic">Signature</span>
                 <p class="text-xs text-gray-400 font-bold tracking-[0.1em] uppercase">Grooming Couture</p>
               </div>
               <div>
                 <span class="text-2xl font-black text-gray-900 block mb-2 tracking-tighter font-title uppercase italic">LomÉ</span>
                 <p class="text-xs text-gray-400 font-bold tracking-[0.1em] uppercase">Studio de Prestige</p>
               </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 2: OUR VALUES (Icon Grid) -->
      <section class="bg-white py-32 mb-40 border-y border-gray-50">
        <div class="max-w-7xl mx-auto px-6 lg:px-12">
          <div class="text-center mb-24" data-aos="fade-up">
            <h2 class="text-2xl md:text-3xl font-black text-gray-900 uppercase tracking-[0.2em] mb-4">Nos Valeurs</h2>
            <div class="w-12 h-1 bg-[#c6a47e] mx-auto"></div>
          </div>
          
          <div class="grid md:grid-cols-3 gap-16">
            <div v-for="(value, idx) in values" :key="idx" class="text-center group" data-aos="fade-up" :data-aos-delay="idx * 100">
              <div class="w-16 h-16 rounded-full border border-gray-100 flex items-center justify-center mx-auto mb-8 group-hover:border-[#c6a47e] group-hover:bg-[#c6a47e]/5 transition-all duration-500">
                <div class="w-2 h-2 bg-[#c6a47e]"></div>
              </div>
              <h3 class="text-sm font-black text-gray-900 uppercase tracking-[0.2em] mb-6">{{ value.title }}</h3>
              <p class="text-gray-400 text-sm leading-relaxed max-w-xs mx-auto font-medium">
                {{ value.desc }}
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 3: THE RITUAL (Process Steps) -->
      <section class="max-w-7xl mx-auto px-6 lg:px-12 mb-40">
        <div class="grid lg:grid-cols-12 gap-16 items-start">
          <div class="lg:col-span-4" data-aos="fade-right">
             <h2 class="text-3xl font-black text-gray-900 uppercase tracking-tighter mb-8 leading-tight">Le Ritual <br/> <span class="text-[#c6a47e]">Le Masculin</span>.</h2>
             <p class="text-gray-500 text-sm leading-relaxed mb-10">Un protocole méticuleux qui garantit une expérience sensorielle et esthétique irréepprochable.</p>
             <NuxtLink to="/reservation" class="text-[10px] font-black uppercase tracking-[0.4em] text-[#c6a47e] border-b border-[#c6a47e] pb-2 hover:text-gray-900 transition-colors">Réserver une Séance</NuxtLink>
          </div>
          
          <div class="lg:col-span-8 flex flex-col gap-12">
            <div v-for="(step, idx) in steps" :key="idx" class="flex gap-12 group" data-aos="fade-left" :data-aos-delay="idx * 100">
               <div class="text-4xl font-black text-gray-100 group-hover:text-[#c6a47e] transition-colors duration-500 font-title italic">{{ step.id }}</div>
               <div class="pt-2 border-b border-gray-50 pb-8 flex-1">
                  <h3 class="text-sm font-black text-gray-900 uppercase tracking-widest mb-4 transition-colors group-hover:text-[#c6a47e] font-title italic uppercase">{{ step.title }}</h3>
                  <p class="text-gray-400 text-xs leading-loose max-w-lg font-bold tracking-widest uppercase">
                    {{ step.desc }}
                  </p>
               </div>
            </div>
          </div>
        </div>
      </section>

      <!-- SECTION 4: PERFORMANCE BAR (Stats) -->
      <section class="bg-gray-900 py-24 text-white overflow-hidden mb-40">
        <div class="max-w-7xl mx-auto px-6 lg:px-12">
          <div class="grid grid-cols-2 md:grid-cols-4 gap-12 text-center">
             <div v-for="(stat, idx) in stats" :key="idx" data-aos="fade-up" :data-aos-delay="idx * 100">
               <span class="block text-4xl font-black text-[#c6a47e] mb-2 tracking-tighter uppercase font-title italic">{{ stat.value }}</span>
               <span class="text-[8px] font-black tracking-[0.4em] uppercase text-gray-400">{{ stat.label }}</span>
             </div>
          </div>
        </div>
      </section>

      <!-- SECTION 5: ATMOSPHERIC GALLERY (Masonry) -->
      <section class="max-w-7xl mx-auto px-6 lg:px-12 mb-40">
        <div class="text-center mb-16" data-aos="fade-up">
           <h2 class="text-2xl font-black text-gray-900 uppercase tracking-tighter mb-4">L'AtmosphÈre du Studio</h2>
           <div class="w-12 h-[1px] bg-gray-200 mx-auto"></div>
        </div>
        
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-white shadow-sm border border-gray-100">
           <div v-for="i in 4" :key="i" class="aspect-square relative overflow-hidden group" data-aos="zoom-in" :data-aos-delay="i * 100">
             <img src="/barberShop_img.jpg" class="w-full h-full object-cover transition-all duration-1000 group-hover:scale-110 grayscale group-hover:grayscale-0" />
             <div class="absolute inset-0 bg-[#c6a47e]/10 opacity-0 group-hover:opacity-100 transition-opacity"></div>
           </div>
        </div>
      </section>

      <!-- FINAL LUXURY CTA -->
      <section class="max-w-4xl mx-auto px-6 text-center" data-aos="zoom-in">
        <div class="bg-white p-16 md:p-32 border border-gray-100 shadow-2xl relative overflow-hidden">
           <div class="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#c6a47e] to-transparent"></div>
           
           <h2 class="text-3xl font-black text-gray-900 uppercase tracking-tighter mb-4 leading-none">PrÊt pour une expÉrience Unique ?</h2>
           <p class="text-gray-400 text-xs font-black tracking-[0.2em] uppercase mb-16 italic">RÉservation de Prestige au Coeur de LomÉ</p>
           
           <NuxtLink to="/reservation" class="px-12 py-5 bg-gray-900 text-white text-[10px] font-black tracking-[0.4em] uppercase hover:bg-[#c6a47e] transition-all duration-500 shadow-xl inline-block active:scale-95 transform">
              Prendre Rendez-vous
           </NuxtLink>
        </div>
      </section>

    </div>
  </div>
</template>

<script setup>
import { onMounted } from "vue";
import AOS from "aos";
import "aos/dist/aos.css";
import Breadcrumb from "@/components/layout/Breadcrumb.vue";

const values = [
  { title: "Excellence", desc: "La recherche constante de la perfection dans chaque geste et chaque finition." },
  { title: "Tradition", desc: "Le respect des rituels ancestraux du barbier, transmis de génération en génération." },
  { title: "Art moderne", desc: "L'adaptation des styles classiques aux tendances contemporaines les plus pointues." }
];

const steps = [
  { id: '01', title: 'Consultation Signature', desc: 'Une analyse personnalisée de votre morphologie et de la nature de vos cheveux pour définir votre style idéal.' },
  { id: '02', title: 'Le Rituel de Coupe', desc: 'Une exécution méticuleuse alliant ciseaux, tondeuse et rasoir traditionnel pour une précision absolue.' },
  { id: '03', title: 'Soin & Finition', desc: 'Application de produits premium et massage du cuir chevelu pour un bien-être total.' }
];

const stats = [
  { value: "09+", label: "Années" },
  { value: "12+", label: "Artisans" },
  { value: "10k+", label: "Coupes" },
  { value: "100%", label: "Passion" }
];

onMounted(() => {
  if (process.client) {
    AOS.init({
      duration: 1000,
      once: true,
      easing: "ease-out-cubic",
      offset: 50
    });
  }
});

useHead({
  title: "À Propos | Le Masculin",
  meta: [
    { name: "description", content: "Découvrez l'âme du prestige chez Le Masculin. Notre histoire, nos valeurs et notre vision du grooming d'exception." }
  ]
});
</script>

<style scoped>
.font-montserrat {
  font-family: 'Montserrat', sans-serif;
}

.font-title {
  font-family: 'Montserrat', sans-serif;
}

/* Custom Scrollbar for premium feel */
::-webkit-scrollbar {
  width: 5px;
}
::-webkit-scrollbar-track {
  background: #f1f1f1;
}
::-webkit-scrollbar-thumb {
  background: #c6a47e;
  border-radius: 10px;
}
</style>

