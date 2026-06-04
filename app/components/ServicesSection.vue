<template>
  <section id="services" class="bg-offWhite py-32 font-sans overflow-hidden">
    
    <!-- HEADER -->
    <div class="text-center max-w-3xl mx-auto px-6 mb-24 relative z-10">
      <span 
        class="text-brown-500 text-[10px] uppercase tracking-[0.4em] font-black block mb-4"
        data-aos="fade-down"
      >
        {{ parametreStore.settings?.services_subtitle || 'Savoir-Faire & Excellence' }}
      </span>
      <h2 
        class="text-4xl md:text-6xl font-light text-gray-900 uppercase tracking-tighter mb-6 font-title"
        data-aos="fade-up"
      >
        {{ parametreStore.settings?.services_title || 'Nos Services' }}
      </h2>

      <p 
        class="text-gray-600 text-base md:text-lg leading-relaxed max-w-xl mx-auto opacity-80"
        data-aos="fade-up"
        data-aos-delay="200"
      >
        {{ parametreStore.settings?.services_description || 'L\'art du grooming masculin d\'exception. Découvrez nos rituels de soins sur-mesure conçus pour l\'homme moderne.' }}
      </p>

      <div 
        class="w-24 h-[1px] bg-brown-400 mx-auto mt-10 opacity-30"
        data-aos="zoom-in"
        data-aos-delay="300"
      ></div>
    </div>

    <!-- CONTENT -->
    <div class="relative max-w-7xl mx-auto px-6 lg:min-h-[500px]">
      
      <!-- CENTER IMAGE -->
      <div class="hidden lg:flex justify-center items-center absolute inset-0 pointer-events-none">
        <div 
          class="w-[450px] h-[450px] rounded-full overflow-hidden border-[15px] border-white shadow-2xl relative"
          data-aos="zoom-in"
          data-aos-duration="1500"
        >
          <div class="absolute inset-0 bg-brown-900/10 mix-blend-multiply"></div>
          <img 
            :src="parametreStore.settings?.services_image ? getFileUrl(parametreStore.settings.services_image) : '/barberShop_img.jpg'"
            class="w-full h-full object-cover scale-110 hover:scale-100 transition-transform duration-1000"
            alt="Le Masculin Barbershop"
          />
        </div>
      </div>

      <!-- SERVICES GRID -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-16 lg:gap-0 lg:flex lg:items-center lg:justify-between relative z-10">
        
        <!-- LEFT SERVICES (Items 0 to 2) -->
        <div class="space-y-16 max-w-sm">
          <div v-for="(service, index) in leftServices" :key="index" data-aos="fade-right" :data-aos-delay="index * 200" class="group">
            <div class="flex items-center gap-4 mb-4">
              <span class="text-brown-500 font-title italic text-2xl opacity-50">{{ service.id }}</span>
              <h3 class="text-xl font-bold uppercase tracking-wider text-gray-900 group-hover:text-brown-500 transition-colors">{{ service.title }}</h3>
            </div>
            <p class="text-gray-600 text-sm leading-relaxed pl-10 border-l-2 border-brown-200 group-hover:border-brown-500 transition-colors">
              {{ service.desc }}
            </p>
          </div>
        </div>

        <!-- RIGHT SERVICES (Items 3 to 5) -->
        <div class="space-y-16 max-w-sm lg:text-right">
          <div v-for="(service, index) in rightServices" :key="index" data-aos="fade-left" :data-aos-delay="index * 200" class="group">
            <div class="flex items-center lg:flex-row-reverse gap-4 mb-4">
              <span class="text-brown-500 font-title italic text-2xl opacity-50">{{ service.id }}</span>
              <h3 class="text-xl font-bold uppercase tracking-wider text-gray-900 group-hover:text-brown-500 transition-colors">{{ service.title }}</h3>
            </div>
            <p class="text-gray-600 text-sm leading-relaxed lg:pr-10 lg:border-r-2 lg:border-l-0 border-l-2 border-brown-200 group-hover:border-brown-500 transition-colors">
              {{ service.desc }}
            </p>
          </div>
        </div>

      </div>

    </div>

  </section>
</template>

<script setup>
import { onMounted, computed } from "vue"
import AOS from "aos"
import "aos/dist/aos.css"
import { useParametreStore } from '~/stores/parametre'
import { useServiceStore } from '~/stores/service'
import { getFileUrl } from '~~/config'

const parametreStore = useParametreStore()
const serviceStore = useServiceStore()

onMounted(async () => {
  if (!parametreStore.settings) {
    parametreStore.fetchSettings();
  }
  if (serviceStore.services.length === 0) {
    serviceStore.fetchServices();
  }
  if (import.meta.client) {
    AOS.init({
      duration: 1000,
      once: true,
      easing: "ease-out-cubic"
    })
  }
})

const defaultServices = [
  { id: "01", title: "Coupe Signature", desc: "Une coupe personnalisée adaptée à votre morphologie et à votre style par nos maîtres coiffeurs." },
  { id: "02", title: "Taille de Barbe", desc: "Sculpture précise aux ciseaux et tondeuse, finitions au rasoir et application d'huiles essentielles." },
  { id: "03", title: "Rasage Classique", desc: "Le rituel traditionnel au coupe-chou avec serviettes chaudes pour une peau incroyablement lisse." },
  { id: "04", title: "Soin du Visage", desc: "Nettoyage profond, gommage et hydratation intense pour une peau masculine rafraîchie." },
  { id: "05", title: "L'Expérience Royale", desc: "Le forfait ultime incluant coupe premium, taille de barbe complète et massage crânien." },
  { id: "06", title: "Coloration Barbe", desc: "Uniformisez votre barbe et camouflez les poils blancs avec un résultat naturel et discret." }
];

const activeServices = computed(() => {
  const services = serviceStore.services
    .filter(s => s.is_active !== false)
    .sort((a, b) => (a.category?.order_index || 0) - (b.category?.order_index || 0));

  if (services.length === 0 && !serviceStore.loading) {
    return defaultServices;
  }
  
  return services.slice(0, 6).map((s, idx) => ({
    id: String(idx + 1).padStart(2, '0'),
    title: s.name,
    desc: s.description || s.category?.subtitle || s.category_name || ''
  }));
});

const leftServices = computed(() => activeServices.value.slice(0, 3));
const rightServices = computed(() => activeServices.value.slice(3, 6));
</script>

<style scoped>
/* Optional: Add custom textures if needed */
.bg-offWhite {
  background-color: #FAF9F6;
  background-image: radial-gradient(circle at 50% 50%, rgba(255, 255, 255, 0.5) 0%, transparent 100%);
}
</style>