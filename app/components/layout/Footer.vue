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
              <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
            </a>
            <a href="#" class="w-10 h-10 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition">
              <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
            </a>
            <a href="#" class="w-10 h-10 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition">
              <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 2.12-1.02 4.13-2.6 5.58-1.58 1.45-3.69 2.22-5.83 2.15-2.14-.07-4.18-.94-5.68-2.48C.98 20.54.12 18.42.02 16.27c-.1-2.15.61-4.28 1.95-5.9 1.34-1.62 3.32-2.63 5.42-2.84 1.16-.11 2.33.04 3.42.45v4.22c-.67-.28-1.41-.39-2.12-.32-.71.07-1.39.37-1.93.85-.54.48-.91 1.13-1.06 1.83-.15.7-.07 1.43.23 2.08.3.65.81 1.19 1.44 1.51.63.32 1.36.43 2.06.31.7-.12 1.34-.48 1.81-1.02.47-.54.76-1.25.82-1.97.12-3.15.05-6.3.08-9.45z"/></svg>
            </a>
            <a href="#" class="w-10 h-10 flex items-center justify-center border border-white/20 rounded-full hover:bg-white hover:text-black transition">
              <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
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