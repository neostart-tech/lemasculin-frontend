<template>
  <section class="py-24 bg-[#050505] border-y border-white/5 relative overflow-hidden">
    <!-- Decorative -->
    <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[150px] md:text-[300px] text-white/[0.02] font-title italic pointer-events-none text-center leading-none">
      Avis
    </div>
    
    <div class="container mx-auto px-6 lg:px-12 relative z-10">
      <div class="text-center mb-16" data-aos="fade-up">
        <span class="text-brown-500 text-[10px] uppercase tracking-[0.4em] font-black block mb-4">Témoignages</span>
        <h2 class="text-4xl md:text-5xl font-light text-white uppercase tracking-tighter">Ils nous font confiance </h2>
      </div>
      
      <div class="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
        <!-- Review 1 -->
        <div data-aos="fade-up" data-aos-delay="100" class="bg-black/50 p-10 border border-white/10 hover:border-brown-500/50 transition-colors">
          <div class="flex items-center gap-2 text-brown-500 mb-6">
            <svg v-for="i in 5" :key="i" class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
          </div>
          <p class="text-gray-400 text-sm leading-loose italic mb-8">
            "Le meilleur salon de coiffure de la ville. Le service est impeccable, l'ambiance est détendue mais résolument premium. On s'y sent bien."
          </p>
          <div class="flex items-center gap-4 border-t border-white/10 pt-6 mt-auto">
            <div class="w-12 h-12 bg-brown-900 rounded-full flex items-center justify-center text-brown-400 font-bold font-title uppercase">M</div>
            <div>
              <p class="text-white font-bold uppercase text-sm tracking-widest">Marc D.</p>
              <p class="text-brown-500 text-[10px] uppercase tracking-widest mt-1">Client Fidèle</p>
            </div>
          </div>
        </div>
        
        <!-- Review 2 -->
        <div data-aos="fade-up" data-aos-delay="200" class="bg-black/50 p-10 border border-white/10 hover:border-brown-500/50 transition-colors">
          <div class="flex items-center gap-2 text-brown-500 mb-6">
            <svg v-for="i in 5" :key="i" class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
          </div>
          <p class="text-gray-400 text-sm leading-loose italic mb-8">
            "Je viens pour la taille de barbe depuis des mois. Les produits sentent divinement bon, les barbiers sont passionnés. Une vraie expérience."
          </p>
          <div class="flex items-center gap-4 border-t border-white/10 pt-6 mt-auto">
            <div class="w-12 h-12 bg-brown-900 rounded-full flex items-center justify-center text-brown-400 font-bold font-title uppercase">A</div>
            <div>
              <p class="text-white font-bold uppercase text-sm tracking-widest">Alexandre T.</p>
              <p class="text-brown-500 text-[10px] uppercase tracking-widest mt-1">Client</p>
            </div>
          </div>
        </div>

        <!-- Review 3 -->
        <div data-aos="fade-up" data-aos-delay="300" class="bg-black/50 p-10 border border-white/10 hover:border-brown-500/50 transition-colors md:col-span-2 lg:col-span-1">
          <div class="flex items-center gap-2 text-brown-500 mb-6">
            <svg v-for="i in 5" :key="i" class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
          </div>
          <p class="text-gray-400 text-sm leading-loose italic mb-8">
            "Le Forfait Royal est exceptionnel. Un moment de détente absolu. L'attention aux détails est incroyable, de l'accueil jusqu'à la finition."
          </p>
          <div class="flex items-center gap-4 border-t border-white/10 pt-6 mt-auto">
            <div class="w-12 h-12 bg-brown-900 rounded-full flex items-center justify-center text-brown-400 font-bold font-title uppercase">S</div>
            <div>
              <p class="text-white font-bold uppercase text-sm tracking-widest">Stéphane L.</p>
              <p class="text-brown-500 text-[10px] uppercase tracking-widest mt-1">Client</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
</script>

<style scoped>
.font-title {
  font-family: 'Playfair Display', serif;
}
</style>

