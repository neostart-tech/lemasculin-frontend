<template>
  <div class="min-h-screen bg-white font-sans">
    <Breadcrumb title="Nous Trouver" pageName="Contact" />
    
    <!-- Contact Info & Form (Copied from ContactSection) -->
    <section class="py-24 relative overflow-hidden">
      <div class="container mx-auto px-6 lg:px-12">
        <div class="grid lg:grid-cols-2 gap-16">
          
          <!-- Contact Info -->
          <div data-aos="fade-right">
            <span class="text-brown-500 text-[10px] uppercase tracking-[0.4em] font-black block mb-4">Contact</span>
            <h2 class="text-4xl md:text-5xl font-black text-gray-900 uppercase tracking-tighter mb-8 font-title">Passez au salon</h2>
            
            <p class="text-gray-600 text-sm leading-relaxed mb-12 max-w-md">
              Une question ? Envie de prendre rendez-vous ? N'hésitez pas à nous contacter ou à passer directement au salon pour découvrir notre univers.
            </p>
            
            <div class="space-y-8">
              <div class="flex items-start gap-6">
                <div class="w-12 h-12 border border-gray-200 flex items-center justify-center text-brown-500 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                </div>
                <div>
                  <h4 class="text-gray-900 font-bold uppercase tracking-widest mb-1 text-sm">Adresse</h4>
                  <p class="text-gray-600 text-sm">Rue du Commerce, Immeuble Horizon, Lomé, Togo</p>
                </div>
              </div>
              
              <div class="flex items-start gap-6">
                <div class="w-12 h-12 border border-gray-200 flex items-center justify-center text-brown-500 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg>
                </div>
                <div>
                  <h4 class="text-gray-900 font-bold uppercase tracking-widest mb-1 text-sm">Téléphone</h4>
                  <p class="text-gray-600 text-sm">+228 90 00 00 00</p>
                </div>
              </div>
              
              <div class="flex items-start gap-6">
                <div class="w-12 h-12 border border-gray-200 flex items-center justify-center text-brown-500 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
                <div>
                  <h4 class="text-gray-900 font-bold uppercase tracking-widest mb-1 text-sm">Heures d'Ouverture</h4>
                  <p class="text-gray-600 text-sm">Lun - Sam : 09:00 — 20:00<br/>Dimanche : Fermé</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Contact Form -->
          <div class="bg-gray-50 p-8 md:p-12 border border-gray-100" data-aos="fade-left">
            <h3 class="text-2xl font-black text-gray-900 uppercase tracking-tighter mb-8 font-title">Écrivez-nous</h3>
            <form class="space-y-6">
              <div class="grid grid-cols-2 gap-6">
                <div>
                  <label class="block text-gray-500 text-[10px] uppercase tracking-widest mb-2">Prénom</label>
                  <input type="text" class="w-full bg-white border border-gray-200 text-gray-900 px-4 py-3 focus:outline-none focus:border-brown-500 transition-colors" placeholder="John" />
                </div>
                <div>
                  <label class="block text-gray-500 text-[10px] uppercase tracking-widest mb-2">Nom</label>
                  <input type="text" class="w-full bg-white border border-gray-200 text-gray-900 px-4 py-3 focus:outline-none focus:border-brown-500 transition-colors" placeholder="Doe" />
                </div>
              </div>
              <div>
                <label class="block text-gray-500 text-[10px] uppercase tracking-widest mb-2">Email</label>
                <input type="email" class="w-full bg-white border border-gray-200 text-gray-900 px-4 py-3 focus:outline-none focus:border-brown-500 transition-colors" placeholder="john@example.com" />
              </div>
              <div>
                <label class="block text-gray-500 text-[10px] uppercase tracking-widest mb-2">Message</label>
                <textarea rows="4" class="w-full bg-white border border-gray-200 text-gray-900 px-4 py-3 focus:outline-none focus:border-brown-500 transition-colors resize-none" placeholder="Votre message..."></textarea>
              </div>
              <button type="button" class="w-full bg-brown-500 text-white px-8 py-4 text-[11px] font-black tracking-[0.3em] uppercase transition-all hover:bg-brown-400">
                Envoyer le Message
              </button>
            </form>
          </div>
          
        </div>
      </div>
    </section>

    <!-- Google Map Section -->
    <section class="w-full h-[450px] mt-12 overflow-hidden shadow-inner transition-all duration-1000" data-aos="fade-up">
      <iframe 
        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d15865.048593450977!2d1.22!3d6.13!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x102145326588f6a9%3A0x6b779a51d904797!2sLom%C3%A9%2C%20Togo!5e0!3m2!1sfr!2stg!4v1700000000000!5m2!1sfr!2stg" 
        class="w-full h-full border-0" 
        allowfullscreen="" 
        loading="lazy" 
        referrerpolicy="no-referrer-when-downgrade"
      ></iframe>
    </section>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import AOS from "aos"
import "aos/dist/aos.css"
import Breadcrumb from "@/components/layout/Breadcrumb.vue"

onMounted(() => {
  if (process.client) {
    AOS.init({
      duration: 1000,
      once: true,
      easing: "ease-out-cubic"
    })
  }
})

useHead({
  title: 'Contact | Le Masculin',
  bodyAttrs: { class: 'bg-white' }
})
</script>

<style scoped>
.font-title {
  font-family: 'Montserrat', sans-serif;
}
</style>




