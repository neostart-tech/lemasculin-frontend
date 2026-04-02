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
import HeroSection from '~/components/HeroSection.vue'
import AboutSection from '~/components/AboutSection.vue'
import ServicesSection from '~/components/ServicesSection.vue'
import PricingSection from '~/components/PricingSection.vue'
import EngagementSection from '~/components/EngagementSection.vue'
import TestimonialSection from '~/components/TestimonialSection.vue'
import ContactSection from '~/components/ContactSection.vue'

useHead({
  title: 'Le Masculin - L\'Art du Soin Premium',
  meta: [
    { name: 'description', content: 'Découvrez l\'excellence du soin pour hommes chez Le Masculin. Coupe, Taille de Barbe, Soins Visage dans un cadre premium.' }
  ]
})
</script>
