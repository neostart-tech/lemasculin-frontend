<template>
  <div class="page-wrapper bg-[#faf8f5] min-h-screen flex flex-col font-montserrat text-[#1a1208] overflow-x-hidden selection:bg-[#c6a47e] selection:text-white">
   
    <Breadcrumb title="La Boutique" pageName="Boutique" />
    <main class="relative z-10 w-full max-w-[1400px] mx-auto px-6 lg:px-12 pb-32 pt-16">
      <div class="flex flex-col lg:flex-row gap-12">

        <aside class="w-full lg:w-64 flex-shrink-0" data-aos="fade-right">
          <div class="sticky top-28 lg:h-[calc(100vh-160px)] overflow-y-auto pr-4 custom-scrollbar space-y-12">
            <div>
              <h3 class="text-[11px] font-bold uppercase tracking-widest text-[#1a1208] mb-6">Recherche</h3>
              <div class="relative">
                <input
                  v-model="searchQuery"
                  type="text"
                  placeholder="Rechercher..."
                  class="w-full bg-white border border-[#e8ddd4] px-4 py-3 text-[13px] focus:border-[#9a6642] outline-none transition-colors font-medium"
                />
              </div>
            </div>
            <div>
              <h3 class="text-[11px] font-bold uppercase tracking-widest text-[#1a1208] mb-6">Catégories</h3>
              <ul class="space-y-4">
                <li v-for="cat in categories" :key="cat.id">
                  <button
                    @click="activeCategory = cat.id"
                    class="group flex items-center justify-between w-full text-left transition-all duration-300"
                    :class="activeCategory === cat.id ? 'text-[#9a6642]' : 'text-[#1a1208]/60 hover:text-[#1a1208]'"
                  >
                    <span class="text-[13px] font-medium tracking-wide" :class="{ 'font-bold': activeCategory === cat.id }">
                      {{ cat.name }}
                    </span>
                    <span class="text-[10px] opacity-0 group-hover:opacity-100 transition-opacity" v-if="activeCategory !== cat.id">✦</span>
                    <span class="text-[10px]" v-else>✦</span>
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <h3 class="text-[11px] font-bold uppercase tracking-widest text-[#1a1208] mb-6">Trier par</h3>
              <div class="relative">
                <select
                  v-model="sortBy"
                  class="w-full bg-white border border-[#e8ddd4] px-4 py-3 text-[13px] focus:border-[#9a6642] outline-none transition-colors font-medium appearance-none cursor-pointer"
                >
                  <option value="newest">Nouveautés</option>
                  <option value="price-asc">Prix croissant</option>
                  <option value="price-desc">Prix décroissant</option>
                  <option value="name-asc">Nom (A-Z)</option>
                </select>
                <div class="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg class="w-3 h-3 text-[#1a1208]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            <div class="pt-6 hidden lg:block">
              <h3 class="text-[11px] font-bold uppercase tracking-widest text-[#1a1208] mb-6 border-t border-[#e8ddd4] pt-8">À Découvrir</h3>
              <div class="relative w-full aspect-[4/5] overflow-hidden bg-[#e8ddd4] group">
                <div 
                  v-for="(prod, index) in latestProducts" 
                  :key="prod.id"
                  class="absolute inset-0 transition-opacity duration-1000"
                  :class="index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0'"
                >
                  <img :src="prod.image" :alt="prod.name" class="w-full h-full object-cover grayscale transition-all duration-[2s] group-hover:grayscale-0 group-hover:scale-105" />
                  <div class="absolute inset-0 bg-gradient-to-t from-[#1a1208]/90 via-[#1a1208]/20 to-transparent"></div>
                  <div class="absolute bottom-4 left-4 right-4 text-white">
                    <p class="text-[8px] uppercase tracking-[0.2em] text-[#9a6642] mb-1 font-bold">{{ prod.categoryName }}</p>
                    <p class="font-serif text-sm italic line-clamp-1 group-hover:text-[#9a6642] transition-colors">{{ prod.name }}</p>
                  </div>
                </div>

                <div class="absolute top-4 right-4 flex flex-col gap-1.5 z-20">
                  <button 
                    v-for="(_, index) in latestProducts" 
                    :key="'dot-'+index"
                    @click="currentSlide = index"
                    class="w-1.5 h-1.5 rounded-full transition-all duration-300"
                    :class="index === currentSlide ? 'bg-white scale-125' : 'bg-white/40 hover:bg-white/70'"
                  ></button>
                </div>
              </div>
            </div>           
          </div>
        </aside>

        <div class="flex-1">

          <div class="flex justify-between items-end mb-12" data-aos="fade-up">
            <div>
              <p class="text-[9px] uppercase tracking-[0.4em] text-[#9a6642] mb-4 font-bold">Sélection Premium</p>
              <h2 class="font-serif text-4xl italic text-[#1a1208]">Nos Produits</h2>
            </div>
            <p class="text-[11px] font-medium text-[#1a1208]/40 uppercase tracking-widest">
              {{ filteredProducts.length }} Articles trouvés
            </p>
          </div>

          <div v-if="filteredProducts.length === 0" class="py-20 text-center" data-aos="fade-up">
            <p class="text-[#1a1208]/50 italic font-serif text-2xl mb-8">Aucun produit ne correspond à votre recherche.</p>
            <button @click="resetFilters" class="text-[10px] font-bold uppercase tracking-widest text-[#6b4226] border-b border-[#6b4226] pb-1">Réinitialiser les filtres</button>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-x-8 gap-y-16">
            <div
              v-for="(product, index) in filteredProducts"
              :key="product.id"
              class="group"
              data-aos="fade-up"
              :data-aos-delay="index * 50"
            >
              <div class="relative aspect-[4/5] overflow-hidden bg-[#e8ddd4] mb-6">
                <img
                  :src="product.image"
                  :alt="product.name"
                  class="w-full h-full object-cover grayscale hover:grayscale-0 transition-all duration-[1.5s] group-hover:scale-110"
                />
                <div class="absolute top-4 right-4 bg-white/90 backdrop-blur-sm text-[#1a1208] px-3 py-1 text-[10px] font-bold tracking-widest uppercase">
                  {{ product.price.toLocaleString() }} FCFA
                </div>
               
                <div class="absolute inset-0 bg-[#1a1208]/40 opacity-0 group-hover:opacity-100 transition-opacity duration-500 flex items-center justify-center pointer-events-none group-hover:pointer-events-auto">
                   <button
                    @click="quickAddToCart(product)"
                    class="bg-white text-[#1a1208] px-6 py-3 text-[9px] font-bold uppercase tracking-widest hover:bg-[#6b4226] hover:text-white transition-colors duration-300 pointer-events-auto"
                  >
                    Ajout Rapide
                  </button>
                </div>
              </div>
              <div class="text-center px-4">
                <p class="text-[9px] uppercase tracking-[0.2em] text-[#9a6642] mb-2 font-bold">{{ product.categoryName }}</p>
                <h3 class="font-serif text-xl italic text-[#1a1208] mb-3 group-hover:text-[#6b4226] transition-colors">
                  {{ product.name }}
                </h3>
                <p class="text-[11px] leading-relaxed text-[#1a1208]/60 font-medium mb-6 line-clamp-2 px-4">
                  {{ product.description }}
                </p>

                <div class="flex items-center justify-center gap-6 pt-2">
                  <div class="flex items-center border border-[#e8ddd4] bg-white">
                    <button
                      @click="decreaseQuantity(product.id)"
                      class="px-3 py-2 text-[#1a1208] hover:bg-[#faf8f5] transition-colors text-[10px]"
                    >
                      －
                    </button>
                    <span class="w-8 text-center text-[11px] font-bold">
                      {{ quantities[product.id] || 0 }}
                    </span>
                    <button
                      @click="increaseQuantity(product.id)"
                      class="px-3 py-2 text-[#1a1208] hover:bg-[#faf8f5] transition-colors text-[10px]"
                    >
                      ＋
                    </button>
                  </div>
                 
                  <button
                    @click="addProductToCart(product)"
                    :disabled="!quantities[product.id]"
                    class="text-[10px] font-bold uppercase tracking-widest border-b border-[#1a1208] pb-1 hover:text-[#6b4226] hover:border-[#6b4226] transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    Ajouter
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <section class="mt-32 pt-24 border-t border-[#e8ddd4] text-center" data-aos="fade-up">
        <h2 class="font-serif text-3xl italic text-[#1a1208] mb-12">Poursuivre l'Expérience</h2>
        <div class="flex flex-wrap justify-center gap-6">
          <NuxtLink
            to="/"
            class="px-10 py-5 border border-[#1a1208] text-[#1a1208] hover:bg-[#1a1208] hover:text-white transition-all text-[10px] font-bold uppercase tracking-widest"
          >
            Accueil
          </NuxtLink>
          <NuxtLink
            to="/panier"
            class="px-10 py-5 bg-[#6b4226] text-white hover:bg-[#1a1208] transition-all text-[10px] font-bold uppercase tracking-widest shadow-xl"
          >
            Consulter le Panier
          </NuxtLink>
        </div>
      </section>
    </main>
  </div>
</template>
<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useCart } from '~/composables/useCart'
import AOS from 'aos'
import 'aos/dist/aos.css'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'
const { addToCart } = useCart()
const quantities = ref({})
const searchQuery = ref('')
const activeCategory = ref('all')
const sortBy = ref('newest')
const categories = [
  { id: 'all', name: 'Tous les produits' },
  { id: 'cheveux', name: 'Soins Cheveux' },
  { id: 'barbe', name: 'Soins Barbe' },
  { id: 'visage', name: 'Soins Visage' },
  { id: 'accessoires', name: 'Accessoires' }
]
const products = [
  {
    id: '1',
    name: 'Shampooing Premium',
    price: 12000,
    category: 'cheveux',
    categoryName: 'Cheveux',
    description: 'Shampooing naturel fortifiant pour tous types de cheveux.',
    image: 'produit/produit.jpg',
    date: '2024-03-01'
  },
  {
    id: '2',
    name: 'Après-Shampooing Luxe',
    price: 15000,
    category: 'cheveux',
    categoryName: 'Cheveux',
    description: 'Après-shampooing hydratant et nourrissant à l\'huile d\'argan.',
    image: 'produit/produit-1.jpg',
    date: '2024-03-05'
  },
  {
    id: '3',
    name: 'Gel Coiffant Professionnel',
    price: 8000,
    category: 'cheveux',
    categoryName: 'Cheveux',
    description: 'Gel de coiffage forte tenue et brillance naturelle.',
    image: 'produit/produit-2.jpg',
    date: '2024-02-15'
  },
  {
    id: '4',
    name: 'Huile à Barbe Élite',
    price: 7000,
    category: 'barbe',
    categoryName: 'Barbe',
    description: 'Huile nourrissante pour une barbe souple et parfumée.',
    image: 'produit/produit-3.jpg',
    date: '2024-03-10'
  },
  {
    id: '5',
    name: 'Savon Rasage Artisanal',
    price: 5000,
    category: 'barbe',
    categoryName: 'Barbe',
    description: 'Savon traditionnel pour un rasage doux et précis.',
    image: 'produit/produit-4.jpg',
    date: '2024-01-20'
  },
  {
    id: '6',
    name: 'Baume Après-Rasage',
    price: 12000,
    category: 'barbe',
    categoryName: 'Barbe',
    description: 'Baume apaisant et hydratant, cicatrisation immédiate.',
    image: 'produit/produit-5.jpg',
    date: '2024-03-12'
  }
]
const latestProducts = computed(() => {
  return [...products].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3)
})
const currentSlide = ref(0)
let slideInterval = null

const filteredProducts = computed(() => {
  let result = [...products]
  // Filtre par catégori
  if (activeCategory.value !== 'all') {
    result = result.filter(p => p.category === activeCategory.value)
  }

  if (searchQuery.value) {
    const query = searchQuery.value.toLowerCase()
    result = result.filter(p =>
      p.name.toLowerCase().includes(query) ||
      p.description.toLowerCase().includes(query)
    )
  }

  if (sortBy.value === 'price-asc') {
    result.sort((a, b) => a.price - b.price)
  } else if (sortBy.value === 'price-desc') {
    result.sort((a, b) => b.price - a.price)
  } else if (sortBy.value === 'name-asc') {
    result.sort((a, b) => a.name.localeCompare(b.name))
  } else if (sortBy.value === 'newest') {
    result.sort((a, b) => new Date(b.date) - new Date(a.date))
  }
  return result
})
const increaseQuantity = (productId) => {
  quantities.value[productId] = (quantities.value[productId] || 0) + 1
}
const decreaseQuantity = (productId) => {
  if (quantities.value[productId] > 0) {
    quantities.value[productId]--
  }
}
const resetFilters = () => {
  searchQuery.value = ''
  activeCategory.value = 'all'
  sortBy.value = 'newest'
}
const addProductToCart = (product) => {
  const quantity = quantities.value[product.id] || 0
  if (quantity > 0) {
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: product.id,
        name: product.name,
        price: product.price,
        image: product.image
      })
    }
    quantities.value[product.id] = 0
  }
}
const quickAddToCart = (product) => {
  addToCart({
    id: product.id,
    name: product.name,
    price: product.price,
    image: product.image
  })
}
onMounted(() => {
  if (process.client) {
    AOS.init({
      duration: 1000,
      once: true,
      easing: 'ease-out-cubic'
    })
    
    slideInterval = setInterval(() => {
      currentSlide.value = (currentSlide.value + 1) % latestProducts.value.length
    }, 4000)
  }
})

onUnmounted(() => {
  if (slideInterval) clearInterval(slideInterval)
})

useHead({
  title: 'La Boutique | Le Masculin',
  meta: [
    { name: 'description', content: "Découvrez notre sélection exclusive de produits de soins pour homme : cheveux, barbe et visage." }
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

.custom-scrollbar::-webkit-scrollbar {
  width: 3px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #faf8f5;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #e8ddd4;
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #9a6642;
}
/* For Firefox */
.custom-scrollbar {
  scrollbar-width: thin;
  scrollbar-color: #e8ddd4 #faf8f5;
}
</style>