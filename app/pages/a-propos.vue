<template>
  <div class="page-wrapper bg-[#faf8f5] min-h-screen flex flex-col font-montserrat text-[#1a1208] overflow-x-hidden selection:bg-[#c6a47e] selection:text-white">
    
    <Breadcrumb title="Notre Identité" pageName="À Propos" />

    <main class="relative z-10 w-full max-w-[1200px] mx-auto px-6 lg:px-12 pb-32 pt-16">
      
      <!-- HERO HEADER -->
      <section class="text-center mb-32" data-aos="fade-up">
        <p class="text-[9px] uppercase tracking-[0.4em] text-[#9a6642] mb-6 font-bold">La Maison Le Masculin</p>
        <h1 class="font-serif text-5xl md:text-7xl font-light italic text-[#1a1208] leading-tight tracking-tight">
          L'Élégance <br> Intemporelle
        </h1>
        <div class="w-px h-24 bg-[#e8ddd4] mx-auto mt-12"></div>
      </section>

      <!-- HISTOIRE & ESSENCE -->
      <section class="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center mb-32">
        <div class="relative" data-aos="fade-right">
          <div class="aspect-[3/4] relative overflow-hidden bg-[#e8ddd4] p-2">
            <img src="/barberShop_img.jpg" class="w-full h-full object-cover filter grayscale hover:grayscale-0 transition-all duration-[1.5s]" alt="L'Essence du Barbier" />
          </div>
          <!-- Vintage Badge -->
          <div class="absolute -bottom-6 -right-6 bg-white p-8 border border-[#e8ddd4] shadow-xl text-center hidden md:block">
            <span class="font-serif text-5xl text-[#6b4226] italic block leading-none">2015</span>
            <span class="text-[8px] font-bold uppercase tracking-[0.3em] text-[#9a6642] mt-2 block">Fondation</span>
          </div>
        </div>

        <div data-aos="fade-left" class="flex flex-col justify-center">
          <h2 class="font-serif text-4xl italic text-[#1a1208] mb-8">Un Savoir-Faire d'Exception</h2>
          <p class="text-[13px] leading-relaxed text-[#1a1208]/70 mb-6 font-medium text-justify">
            Fondée sur la conviction que l'homme moderne mérite un lieu de raffinement absolu, <strong class="text-[#1a1208]">Le Masculin</strong> a redessiné les contours du toilettage masculin à Lomé. Plus qu'un simple barbershop, nous sommes un studio de prestige où l'artisanat rencontre l'avant-garde.
          </p>
          <p class="text-[13px] leading-relaxed text-[#1a1208]/70 font-medium text-justify">
            Chaque coupe, chaque rasage est exécuté avec une précision chirurgicale, transformant un simple rendez-vous en une véritable expérience sensorielle et esthétique. Notre dévouement à l'excellence se reflète dans l'atmosphère apaisante et unique de notre salon.
          </p>
        </div>
      </section>

      <!-- MISSION & VISION BENTO GRID -->
      <section class="mb-32">
        <div class="grid md:grid-cols-2 gap-6">
          
          <!-- MISSION -->
          <div class="bg-white border border-[#e8ddd4] p-12 lg:p-16 relative overflow-hidden group hover:border-[#9a6642] transition-colors duration-500" data-aos="fade-up">
            <div class="absolute top-0 right-0 w-32 h-32 bg-[#faf8f5] rounded-bl-full -z-10 group-hover:scale-110 transition-transform duration-700"></div>
            <div class="w-12 h-12 rounded-full border border-[#9a6642]/30 flex items-center justify-center mb-8">
              <span class="text-[#9a6642] text-sm">✦</span>
            </div>
            <h3 class="font-serif text-3xl italic text-[#1a1208] mb-4">Notre Mission</h3>
            <p class="text-[13px] leading-relaxed text-[#1a1208]/70 font-medium">
              Révéler et sublimer la distinction unique de chaque homme. Nous nous engageons à offrir une perfection technique irréprochable combinée à un service sur-mesure, pour faire de chaque visite un moment exclusif de détente et de renouveau professionnel.
            </p>
          </div>

          <!-- VISION -->
          <div class="bg-[#1a1208] text-white p-12 lg:p-16 relative overflow-hidden group" data-aos="fade-up" data-aos-delay="100">
            <div class="absolute bottom-0 right-0 w-48 h-48 bg-white/5 rounded-tl-[100px] -z-10 group-hover:bg-white/10 transition-colors duration-700"></div>
            <div class="w-12 h-12 rounded-full border border-white/20 flex items-center justify-center mb-8 bg-white/5">
              <span class="text-white text-sm">✧</span>
            </div>
            <h3 class="font-serif text-3xl italic text-white mb-4">Notre Vision</h3>
            <p class="text-[13px] leading-relaxed text-white/70 font-medium">
              Devenir l'institution incontournable pour l'élégance masculine. Nous aspirons à élever les standards de l'art du grooming, en créant une communauté d'hommes qui apprécient le luxe discret, le respect de la tradition et le goût de la modernité.
            </p>
          </div>

        </div>
      </section>

      <!-- NOS VALEURS -->
      <section class="mb-32 border-t border-[#e8ddd4] pt-24 relative">
        <div class="text-center mb-20" data-aos="fade-up">
          <p class="text-[9px] uppercase tracking-[0.4em] text-[#9a6642] mb-4 font-bold">L'ADN Le Masculin</p>
          <h2 class="font-serif text-4xl italic text-[#1a1208]">Nos Valeurs Fondamentales</h2>
        </div>

        <div class="grid md:grid-cols-3 gap-12 lg:gap-16">
          
          <div class="text-center group" data-aos="fade-up" data-aos-delay="0">
            <div class="font-serif text-6xl italic text-[#e8ddd4] group-hover:text-[#6b4226] transition-colors duration-500 mb-6 font-light">01</div>
            <h4 class="text-[11px] font-bold uppercase tracking-widest text-[#1a1208] mb-4">Excellence Artisane</h4>
            <div class="w-8 h-px bg-[#9a6642] mx-auto mb-6"></div>
            <p class="text-[12.5px] leading-relaxed text-[#1a1208]/60 font-medium max-w-xs mx-auto">
              La recherche constante de la perfection globale. Chaque geste, de la coupe au rasage de précision, est exécuté avec une extrême maîtrise.
            </p>
          </div>

          <div class="text-center group" data-aos="fade-up" data-aos-delay="100">
            <div class="font-serif text-6xl italic text-[#e8ddd4] group-hover:text-[#6b4226] transition-colors duration-500 mb-6 font-light">02</div>
            <h4 class="text-[11px] font-bold uppercase tracking-widest text-[#1a1208] mb-4">Héritage & Tradition</h4>
            <div class="w-8 h-px bg-[#9a6642] mx-auto mb-6"></div>
            <p class="text-[12.5px] leading-relaxed text-[#1a1208]/60 font-medium max-w-xs mx-auto">
              Le respect profond des vieux rituels du barbier, pérennisés aujourd'hui à travers notre célèbre préparation relaxante à la serviette chaude.
            </p>
          </div>

          <div class="text-center group" data-aos="fade-up" data-aos-delay="200">
            <div class="font-serif text-6xl italic text-[#e8ddd4] group-hover:text-[#6b4226] transition-colors duration-500 mb-6 font-light">03</div>
            <h4 class="text-[11px] font-bold uppercase tracking-widest text-[#1a1208] mb-4">Discrétion & Luxe</h4>
            <div class="w-8 h-px bg-[#9a6642] mx-auto mb-6"></div>
            <p class="text-[12.5px] leading-relaxed text-[#1a1208]/60 font-medium max-w-xs mx-auto">
              Un cadre confidentiel et sophistiqué où votre seul confort prévaut. Le studio vous offre une véritable parenthèse d'apaisement total.
            </p>
          </div>

        </div>
      </section>

      <!-- CTA -->
      <section class="max-w-3xl mx-auto text-center border-t border-[#e8ddd4] pt-24" data-aos="zoom-in">
        <h2 class="font-serif text-3xl md:text-5xl italic text-[#1a1208] mb-8">Rejoignez l'Élite.</h2>
        <p class="text-[13px] text-[#1a1208]/70 mb-10 font-medium">L'expérience Le Masculin vous attend. Réservez votre siège et laissez nos Maîtres Barbiers prendre soin de vous.</p>
        <NuxtLink to="/reservation" class="inline-flex items-center justify-center border border-[#6b4226] text-[#6b4226] hover:bg-[#6b4226] hover:text-white transition-colors duration-300 px-10 py-5 text-[10px] font-bold uppercase tracking-widest">
          Prendre un Rendez-vous
        </NuxtLink>
      </section>

    </main>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import AOS from 'aos'
import 'aos/dist/aos.css'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'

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
  title: 'Notre Identité | Le Masculin',
  meta: [
    { name: 'description', content: "Découvrez notre histoire, nos valeurs et la mission qui nous pousse à redéfinir l'art du grooming pour les hommes d'exception." }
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


