<template>
  <footer class="bg-black text-white pt-24 pb-12 px-6 border-t border-white/10">
    <div class="max-w-7xl mx-auto">

      <!-- GRID -->
      <div class="grid md:grid-cols-4 gap-12">

        <!-- BRAND -->
        <div class="space-y-6">
          <NuxtLink to="/">
            <img src="/logo.jpeg" alt="Le Masculin" class="h-16 w-auto" />
          </NuxtLink>

          <div>
            <h4 class="text-sm font-semibold tracking-widest uppercase">
              L'Âme de l'Excellence
            </h4>
            <p class="text-white/50 text-sm mt-2 leading-relaxed">
              Redéfinir le grooming masculin à travers l’art du geste parfait.
            </p>
          </div>

          <div class="flex gap-4">
            <a href="#" class="w-10 h-10 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition">
              FB
            </a>
            <a href="#" class="w-10 h-10 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition">
              IN
            </a>
            <a href="#" class="w-10 h-10 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition">
              TK
            </a>
            <a href="#" class="w-10 h-10 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition">
              WA
            </a>
          </div>
        </div>

        <!-- NAVIGATION -->
        <div>
          <h4 class="text-sm font-semibold mb-6 uppercase tracking-widest">
            Navigation
          </h4>
          <ul class="space-y-3">
            <li v-for="item in menu" :key="item.name">
              <NuxtLink
                :to="item.link"
                class="text-white/50 hover:text-white transition block"
              >
                {{ item.name }}
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- HOURS -->
        <div>
  <h4 class="text-sm font-semibold mb-6 uppercase tracking-widest">
    Le Studio
  </h4>

  <ul class="space-y-3 text-white/50">
    <li class="flex items-center gap-6">
      <span class="min-w-[90px]">Lun - Ven</span>
      <span class="text-white">09h — 20h</span>
    </li>

    <li class="flex items-center gap-6">
      <span class="min-w-[90px]">Samedi</span>
      <span class="text-white">09h — 19h</span>
    </li>

    <li class="flex items-center gap-6">
      <span class="min-w-[90px]">Dimanche</span>
      <span class="italic">Fermé</span>
    </li>
  </ul>
        </div>

        <!-- NEWSLETTER -->
        <div>
          <h4 class="text-sm font-semibold mb-6 uppercase tracking-widest">
            Newsletter
          </h4>
          <p class="text-white/50 text-sm mb-4">
            Recevez nos offres exclusives et nouveautés.
          </p>

          <div class="flex border border-white/20 rounded-full overflow-hidden">
            <input
              type="email"
              placeholder="Votre email"
              class="bg-transparent px-4 py-2 flex-1 outline-none text-sm"
            />
            <button class="px-4 bg-white text-black text-sm font-medium hover:bg-gray-200 transition">
              OK
            </button>
          </div>
        </div>

      </div>

      <!-- BOTTOM -->
      <div class="border-t border-white/10 mt-16 pt-6 flex flex-col md:flex-row justify-between items-center gap-4 text-sm text-white/40">

        <!-- Bloc gauche -->
        <div class="flex flex-col items-center md:items-start">
          <p>© 2026 Maison Le Masculin — Tous droits réservés</p>
          <p class="mt-1">Développé par Neo Start Technology</p>
        </div>

        <!-- Bloc droite -->
        <div class="flex gap-6">
          <a href="#" class="hover:text-white transition">Mentions légales</a>
          <a href="#" class="hover:text-white transition">Confidentialité</a>
        </div>

      </div>

    </div>
  </footer>
</template>

<script setup>
const menu = [
  { name: 'Accueil', link: '/' },
  { name: 'Services', link: '/services' },
  { name: 'À propos', link: '/a-propos' },
  { name: 'Contact', link: '/contact' },
  { name: 'Réserver', link: '/reservation' }
]
</script>

<style>
footer {
  font-family: 'Montserrat', sans-serif;
}
</style>