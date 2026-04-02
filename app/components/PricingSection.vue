<template>
  <section class="py-24 bg-[#050505] border-y border-white/5 relative overflow-hidden">
    <!-- Decorative -->
    <div class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-[150px] md:text-[300px] text-white/[0.02] font-title italic pointer-events-none text-center leading-none uppercase">
      Tarifs
    </div>
    
    <div class="container mx-auto px-6 lg:px-12 relative z-10">
      <div class="text-center mb-16">
        <span class="text-brown-500 text-[10px] uppercase tracking-[0.4em] font-black block mb-4">Prix & Services</span>
        <h2 class="text-4xl md:text-5xl font-black text-white uppercase tracking-tighter font-title uppercase">Nos Tarifs</h2>
      </div>
      
      <div class="grid lg:grid-cols-2 gap-x-20 gap-y-12 max-w-6xl mx-auto">
        <div v-for="item in prices" :key="item.name" class="flex justify-between items-end border-b border-white/5 pb-4 group hover:border-brown-500 transition-colors duration-500">
          <div class="text-left">
            <h3 class="text-white font-bold uppercase text-lg tracking-wider group-hover:text-brown-500 transition-colors">{{ item.name }}</h3>
            <p class="text-gray-500 text-xs mt-2 italic">{{ item.desc }}</p>
          </div>
          <div class="text-right">
            <span class="text-brown-500 font-bold text-xl font-title italic">{{ item.price }} <span class="text-[10px] uppercase ml-1 font-sans not-italic">FCFA</span></span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
const prices = [
  { name: "Coupe Signature", price: "15.000", desc: "Coupe personnalisée + shampoing + soin", icon: "" },
  { name: "Barbe Impériale", price: "12.000", desc: "Taille sculptée + serviette chaude + huile", icon: "" },
  { name: "Rasage Traditionnel", price: "10.000", desc: "Rasage à l'ancienne au coupe-chou", icon: "" },
  { name: "Soin Visage Détox", price: "15.000", desc: "Nettoyage profond + masque purifiant", icon: "" },
  { name: "Forfait Royal", price: "25.000", desc: "Coupe + Barbe + Soin Complet", icon: "" },
  { name: "Coupe Enfant", price: "8.000", desc: "Moins de 12 ans", icon: "" }
]
</script>

<style scoped>
.font-title {
  font-family: 'Montserrat', sans-serif;
}
</style>


