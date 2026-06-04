<template>
  <div class="page-wrapper bg-[#1a1208] min-h-screen flex flex-col font-montserrat text-white overflow-x-hidden selection:bg-[#c6a47e] selection:text-[#1a1208]">
    
    <Breadcrumb title="Programme Privilège" pageName="Le Club" />

    <main class="relative z-10 w-full max-w-[1200px] mx-auto px-6 lg:px-12 pb-32 pt-16">
      
      <!-- HERO HEADER -->
      <section class="text-center mb-24" data-aos="fade-up">
        <p class="text-[10px] uppercase tracking-[0.4em] text-[#c6a47e] mb-6 font-bold">La Fidélité Récompensée</p>
        <h1 class="font-serif text-5xl md:text-7xl font-light italic text-white leading-tight tracking-tight">
          Le Club <br><span class="text-[#c6a47e]">Le Masculin</span>
        </h1>
        <div class="w-px h-24 bg-[#c6a47e]/30 mx-auto mt-12"></div>
      </section>

      <!-- CONCEPT EXPLANATION -->
      <section class="grid lg:grid-cols-2 gap-16 items-center mb-32">
        <div data-aos="fade-right">
          <h2 class="font-serif text-4xl italic mb-6">L'Excellence comme standard.</h2>
          <p class="text-white/70 leading-relaxed mb-6 font-light">
            Parce que votre fidélité mérite ce qu'il y a de mieux, nous avons conçu un programme privilège exclusif. Chaque passage au salon n'est plus seulement un moment de détente, c'est aussi un pas de plus vers des avantages uniques.
          </p>
          <p class="text-white/70 leading-relaxed font-light">
            Le principe est simple : pour chaque tranche de 1 000 FCFA dépensée au salon, vous gagnez 1 Point VIP sur votre compte. Accumulez ces points à chacune de vos visites pour débloquer des soins gratuits et des services prestigieux.
          </p>
        </div>
        <div class="bg-[#241a10] border border-[#c6a47e]/20 p-10 md:p-16 relative" data-aos="fade-left">
          <Icon name="lucide:crown" class="absolute -top-8 -right-8 w-32 h-32 text-[#c6a47e]/10 rotate-12" />
          <div class="text-center">
            <span class="block text-6xl font-serif italic text-[#c6a47e] mb-4">1 000 FCFA</span>
            <span class="block text-[10px] uppercase tracking-widest text-white/50 mb-4 font-bold">=</span>
            <span class="block text-4xl font-serif text-white">1 Point VIP</span>
          </div>
        </div>
      </section>

      <!-- ADVANTAGES -->
      <section class="mb-32">
        <h3 class="text-center font-serif text-3xl italic mb-16 text-[#c6a47e]" data-aos="fade-up">Vos Avantages Exclusifs</h3>
        <div class="grid md:grid-cols-3 gap-8">
          <div class="p-8 border border-white/10 hover:border-[#c6a47e]/50 transition-colors bg-white/5 group" data-aos="fade-up" data-aos-delay="100">
            <Icon name="lucide:gift" class="w-8 h-8 text-[#c6a47e] mb-6 group-hover:scale-110 transition-transform" />
            <h4 class="text-xl font-bold uppercase tracking-wider mb-4">Soins Offerts</h4>
            <p class="text-white/60 text-sm leading-relaxed">Échangez vos points cumulés contre des prestations gratuites : contours, soins du visage ou massages crâniens.</p>
          </div>
          <div class="p-8 border border-white/10 hover:border-[#c6a47e]/50 transition-colors bg-white/5 group" data-aos="fade-up" data-aos-delay="200">
            <Icon name="lucide:calendar-check" class="w-8 h-8 text-[#c6a47e] mb-6 group-hover:scale-110 transition-transform" />
            <h4 class="text-xl font-bold uppercase tracking-wider mb-4">Priorité Réservation</h4>
            <p class="text-white/60 text-sm leading-relaxed">En tant que membre, bénéficiez de créneaux réservés même lors de nos périodes de forte affluence (week-ends et fêtes).</p>
          </div>
          <div class="p-8 border border-white/10 hover:border-[#c6a47e]/50 transition-colors bg-white/5 group" data-aos="fade-up" data-aos-delay="300">
            <Icon name="lucide:glass-water" class="w-8 h-8 text-[#c6a47e] mb-6 group-hover:scale-110 transition-transform" />
            <h4 class="text-xl font-bold uppercase tracking-wider mb-4">Accueil Premium</h4>
            <p class="text-white/60 text-sm leading-relaxed">Boissons chaudes ou fraîches offertes à chaque visite, et invitations privées lors de la sortie de nouveaux produits.</p>
          </div>
        </div>
      </section>

      <!-- CTA -->
      <section class="text-center" data-aos="zoom-in">
        <div class="bg-[#c6a47e] text-[#1a1208] p-12 md:p-20 relative overflow-hidden">
          <div class="relative z-10">
            <h2 class="font-serif text-4xl italic mb-6">Prêt à rejoindre l'élite ?</h2>
            <p class="text-[#1a1208]/80 max-w-lg mx-auto mb-10 font-medium">L'inscription au Club est gratuite. Demandez simplement la création de votre profil client lors de votre prochain passage au salon pour commencer à cumuler vos points.</p>
            <NuxtLink to="/reservation" class="inline-flex items-center gap-4 bg-[#1a1208] text-white px-10 py-5 text-[10px] uppercase tracking-widest font-bold hover:bg-white hover:text-[#1a1208] transition-colors duration-300">
              Prendre rendez-vous
              <Icon name="lucide:arrow-right" class="w-4 h-4" />
            </NuxtLink>
          </div>
        </div>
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
      easing: 'ease-out-cubic'
    })
  }
})

useHead({
  title: 'Le Club VIP | Le Masculin',
  meta: [
    { name: 'description', content: "Rejoignez le programme privilège Le Masculin. Cumulez des points à chaque passage et profitez de soins offerts et d'avantages exclusifs." }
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
</style>
