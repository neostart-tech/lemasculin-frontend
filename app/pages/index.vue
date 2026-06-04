<template>
   <div class="font-sans selection:bg-brown-500 selection:text-white bg-[#fafafa] text-gray-900">
    <HeroSection />
    <AboutSection />
    <ServicesSection />
    <PricingSection />
    <EngagementSection />
    <TestimonialSection />
    <ContactSection />
  </div>

</template>

<script setup>
import { onMounted } from 'vue'
import AOS from 'aos'
import 'aos/dist/aos.css'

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
  title: 'Accueil | Le Masculin',
  meta: [
    { name: 'description', content: 'Le Masculin - Barbershop et salon de coiffure premium pour homme.' }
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
