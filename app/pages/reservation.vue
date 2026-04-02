<template>
  <div class="min-h-screen bg-premium-black pt-32 pb-20 px-6 font-sans flex items-center justify-center">
    <div class="container mx-auto">
      
      <div class="max-w-6xl mx-auto grid lg:grid-cols-12 items-stretch bg-premium-dark border border-white/5 shadow-3xl reveal active">
          
          <!-- Info Side -->
          <div class="lg:col-span-4 p-16 bg-gold-600 text-black flex flex-col justify-between relative overflow-hidden text-left">
              <div class="absolute -top-20 -right-20 w-64 h-64 bg-black/10 rounded-full blur-3xl"></div>
              
              <div class="relative z-10">
                  <span class="text-[10px] font-black tracking-widest uppercase mb-4 block">Système de Réservation</span>
                  <h1 class="text-5xl font-black tracking-tighter mb-8 leading-none">VOTRE<br/> SÉANCE<br/> DE LUXE</h1>
                  <p class="text-black/70 font-bold italic text-sm pr-4">L'excellence commence ici. Choisissez votre prestation de prestige.</p>
              </div>

              <div class="space-y-6 relative z-10">
                  <div class="h-px bg-black/20 w-12 text-left"></div>
                  <p class="text-[9px] font-black tracking-[0.3em] uppercase">Besoin d'aide ?</p>
                  <p class="text-2xl font-black italic">+225 07 45 89 12 00</p>
              </div>
          </div>

          <!-- Form Side -->
          <div class="lg:col-span-8 p-12 lg:p-24 bg-premium-dark relative">
              <div class="absolute top-10 right-10 opacity-5 pointer-events-none">
                  <img src="/logo.jpeg" alt="Logo" class="h-40 w-auto invert" />
              </div>
              
              <form @submit.prevent class="space-y-12 text-left relative z-10">
                  
                  <div class="space-y-6">
                      <div class="flex items-center gap-4 text-gold-500">
                          <span class="text-2xl font-light italic">1.</span>
                          <h2 class="text-[10px] font-black tracking-[0.3em] uppercase">Prestation & Expert</h2>
                      </div>
                      <div class="grid md:grid-cols-2 gap-10">
                          <div class="space-y-2">
                             <label class="text-[9px] uppercase tracking-widest font-black text-white/30">Service de Prestige</label>
                             <select class="w-full bg-transparent border-b border-white/10 py-4 text-white font-bold focus:border-gold-500 outline-none transition-luxury">
                                <option>Coupe Signature</option>
                                <option>Ancient Shave</option>
                                <option>Pack Prestige</option>
                             </select>
                          </div>
                          <div class="space-y-2">
                             <label class="text-[9px] uppercase tracking-widest font-black text-white/30">Maître Barbier</label>
                             <select class="w-full bg-transparent border-b border-white/10 py-4 text-white font-bold focus:border-gold-500 outline-none transition-luxury">
                                <option>Premier disponible</option>
                                <option>Expert Senior</option>
                             </select>
                          </div>
                      </div>
                  </div>

                  <div class="space-y-6">
                      <div class="flex items-center gap-4 text-gold-500">
                          <span class="text-2xl font-light italic">2.</span>
                          <h2 class="text-[10px] font-black tracking-[0.3em] uppercase">Planification</h2>
                      </div>
                      <div class="grid md:grid-cols-2 gap-10">
                          <input type="date" class="bg-white/5 border border-white/10 p-4 text-white font-bold text-xs rounded-sm focus:border-gold-500 outline-none transition-luxury" />
                          <input type="time" class="bg-white/5 border border-white/10 p-4 text-white font-bold text-xs rounded-sm focus:border-gold-500 outline-none transition-luxury" />
                      </div>
                  </div>

                  <div class="space-y-6">
                      <div class="flex items-center gap-4 text-gold-500">
                          <span class="text-2xl font-light italic">3.</span>
                          <h2 class="text-[10px] font-black tracking-[0.3em] uppercase">Coordonnées</h2>
                      </div>
                      <input type="text" placeholder="Nom Complet" class="w-full bg-transparent border-b-2 border-white/10 py-4 text-lg font-black text-white placeholder:text-white/20 focus:border-gold-500 outline-none transition-luxury uppercase tracking-tighter italic" />
                  </div>

                  <button class="w-full bg-white hover:bg-gold-600 text-black py-6 text-xs font-black tracking-[0.4em] uppercase transition-luxury shadow-2xl active:scale-95">
                      Confirmer ma session
                  </button>
              </form>
          </div>

      </div>

    </div>
  </div>
</template>

<script setup>
useHead({
  title: 'Réservation | Le Masculin',
  bodyAttrs: { class: 'bg-premium-black' }
})
</script>