<script setup lang="ts">
import { navigation } from '~/data/navigation'

const route = useRoute()
const menuOpen = ref(false)
const { cartCount } = useCart()
const { isClient, initialize } = useAuth()

// Lien du compte : « Mon espace » pour un client connecté, « Connexion » pour tout le reste. Le site public ne mène jamais à l'administration,
// même quand une session d'équipe est ouverte dans le navigateur : l'équipe y entre par sa propre adresse.
const account = computed(() => isClient.value ? { to: '/mon-espace', label: 'Mon espace' } : { to: '/connexion', label: 'Connexion' })

onMounted(() => { void initialize() })

// Le menu est fixe : il reste en haut de l’écran quand on défile (il ne se cache pas, il ne bouge pas).
// Sur l’accueil, tout en haut de la page, il est transparent sur la photo ; dès qu’on défile (et sur toutes les autres pages), il est en « verre » pour rester lisible.
const scrolled = ref(false)

function updateScrolled() {
  scrolled.value = window.scrollY > 16
}

onMounted(() => {
  updateScrolled()
  window.addEventListener('scroll', updateScrolled, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', updateScrolled)
})

const overlay = computed(() => route.path === '/' && !menuOpen.value && !scrolled.value)

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  }
)
</script>

<template>
  <header
    class="site-header sab-header"
    :class="{ 'is-overlay': overlay, 'is-glass': !overlay, 'is-scrolled': scrolled }"
  >
    <div class="container header-inner sab-header-inner">
      <NuxtLink
        to="/"
        class="brand sab-brand"
        aria-label="Le Masculin by Sab - Accueil"
      >
        <img
          src="/brand/logo-masculin-clair.png"
          alt=""
          class="sab-brand-logo"
          width="88"
          height="58"
        >
      </NuxtLink>

      <button
        class="sab-menu-button"
        type="button"
        :aria-expanded="menuOpen"
        aria-controls="main-navigation"
        :aria-label="menuOpen ? 'Fermer le menu' : 'Ouvrir le menu'"
        @click="menuOpen = !menuOpen"
      >
        <svg
          v-if="!menuOpen"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>

        <svg
          v-else
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="m6 6 12 12M18 6 6 18" />
        </svg>
      </button>

      <nav
        id="main-navigation"
        class="main-navigation sab-navigation"
        :class="{ 'is-open': menuOpen }"
        aria-label="Navigation principale"
      >
        <NuxtLink
          v-for="item in navigation"
          :key="item.to"
          :to="item.to"
          :class="{ active: item.to.startsWith('/#') ? false : route.path === item.to }"
        >
          {{ item.label }}
        </NuxtLink>

        <NuxtLink
          to="/panier"
          class="cart-link sab-cart-link"
          data-cart-target
          aria-label="Voir le panier"
        >
          <svg
            class="sab-cart-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M6 8h12l-1 12H7L6 8Z" />
            <path d="M9 8a3 3 0 0 1 6 0" />
          </svg>
          Panier

          <output
            v-if="cartCount > 0"
            class="sab-cart-count"
            :aria-label="`${cartCount} article${cartCount > 1 ? 's' : ''} dans le panier`"
          >
            {{ cartCount }}
          </output>
        </NuxtLink>

        <NuxtLink
          :to="account.to"
          class="sab-account-link"
          :class="{ active: route.path === account.to || (account.to === '/mon-espace' && route.path.startsWith('/mon-espace')) }"
          :aria-label="account.label"
          :title="account.label"
        >
          <svg
            class="sab-cart-icon"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle cx="12" cy="8" r="3.6" />
            <path d="M4.5 20c.9-3.6 3.9-5.6 7.5-5.6s6.6 2 7.5 5.6" />
          </svg>
          <span class="sab-account-label">{{ account.label }}</span>
        </NuxtLink>

        <NuxtLink
          to="/reservation"
          class="button button-primary header-cta"
        >
          <span>Réserver</span>
          <span
            class="sab-cta-arrow"
            aria-hidden="true"
          >→</span>
        </NuxtLink>
      </nav>
    </div>
  </header>
</template>

<style scoped>
/* Le Masculin : en-tête noir. Sur l'accueil, tout en haut de la page, il est transparent sur la photo ; ailleurs (et dès qu'on défile) il est noir. */
.sab-header-inner {
  position: relative;
}

.site-header {
  border-bottom: 1px solid rgba(198, 164, 126, .22);
  background: #0A0A0A;
  color: #FAF8F5;
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  transition: background-color .35s ease, border-color .35s ease, box-shadow .35s ease;
}

.site-header.is-scrolled {
  background: #0A0A0A;
  box-shadow: 0 14px 40px rgba(0, 0, 0, .45);
}

.site-header.is-overlay {
  border-bottom-color: transparent;
  background: transparent;
  box-shadow: none;
}

/* Fine ligne bronze sous le menu noir */
.site-header:not(.is-overlay)::after {
  position: absolute;
  right: 0;
  bottom: -1px;
  left: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(194, 140, 101, .7) 30%, rgba(140, 90, 58, .45) 70%, transparent);
  content: '';
  pointer-events: none;
}

.sab-brand {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  margin-right: 12px;
}

.sab-brand-logo {
  width: auto;
  height: 58px;
  object-fit: contain;
}

.sab-navigation {
  gap: 20px !important;
  flex-wrap: nowrap;
}

.sab-navigation > a {
  flex: 0 0 auto;
  white-space: nowrap;
}

/* Liens : petites capitales espacées, trait bronze qui se dessine */
.sab-navigation > a:not(.header-cta) {
  position: relative;
  padding: 10px 1px;
  color: #FAF8F5;
  font-size: .8rem;
  font-weight: 500;
  letter-spacing: .16em;
  text-transform: uppercase;
  transition: color .25s ease;
}

.sab-navigation > a:not(.header-cta):hover,
.sab-navigation > a:not(.header-cta):focus-visible,
.sab-navigation > a.active {
  color: #C28C65;
}

.sab-navigation > a:not(.header-cta)::after {
  position: absolute;
  right: 0;
  bottom: 3px;
  left: 0;
  height: 1px;
  background: #C28C65;
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform .4s cubic-bezier(.2, .7, .2, 1);
  content: '';
}

.sab-navigation > a:not(.header-cta):hover::after,
.sab-navigation > a:not(.header-cta):focus-visible::after,
.sab-navigation > a.active::after {
  transform: scaleX(1);
}

.sab-cart-icon {
  width: 19px;
  height: 19px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.7;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.sab-cart-link,
.sab-account-link {
  display: inline-flex;
  align-items: center;
  gap: 9px;
}

.header-cta {
  gap: 8px;
  padding-inline: 22px;
  background: linear-gradient(135deg, #8C5A3A, #7A4C2F);
  box-shadow: 0 8px 22px rgba(140, 90, 58, .3);
  font-size: .8rem;
  letter-spacing: .14em;
  text-transform: uppercase;
  transition: transform .25s ease, box-shadow .25s ease;
}

.header-cta:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 30px rgba(140, 90, 58, .45), 0 0 0 4px rgba(194, 140, 101, .22);
}

.sab-cta-arrow {
  transition: transform .25s ease;
}

.header-cta:hover .sab-cta-arrow {
  transform: translateX(4px);
}

.sab-cart-count {
  display: inline-grid !important;
  min-width: 26px;
  height: 26px;
  place-items: center;
  border-radius: 999px;
  background: #C28C65;
  padding: 0 7px;
  color: #0A0A0A;
  font-family: var(--font-ui);
  font-size: .76rem;
  font-weight: 800;
  line-height: 1;
}

.sab-menu-button {
  display: none;
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  place-items: center;
  border: 1px solid rgba(250, 248, 245, .28);
  border-radius: 50%;
  background: transparent;
  color: #FAF8F5;
  cursor: pointer;
}

.sab-menu-button svg {
  width: 25px;
  height: 25px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2;
  stroke-linecap: round;
}

/* Ordinateur : le menu est déjà plein ; le lien du compte garde son icône (son nom reste lu par les lecteurs d'écran, et affiché dans le menu téléphone). */
@media (min-width: 961px) {
  .sab-account-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  /* Le logo est petit : les liens se rangent juste à côté de lui (comme chez Sab Esthétique), et seul le bouton « Réserver » reste collé à droite. */
  .sab-navigation {
    flex: 1 1 auto;
    margin-left: 36px;
  }

  .sab-navigation > .header-cta {
    margin-left: auto;
  }
}

@media (min-width: 1181px) {
  .sab-navigation {
    gap: 28px !important;
  }
}

@media (max-width: 1180px) and (min-width: 961px) {
  .sab-navigation {
    gap: 22px !important;
  }

  .sab-navigation > a:not(.header-cta) {
    font-size: .74rem;
    letter-spacing: .12em;
  }

  .sab-brand-logo {
    height: 50px;
  }
}

@media (max-width: 1040px) and (min-width: 961px) {
  .sab-navigation {
    gap: 10px !important;
  }

  .header-cta {
    padding-inline: 16px;
  }

  .sab-cta-arrow {
    display: none;
  }
}

@media (max-width: 960px) {
  .sab-brand-logo {
    height: 50px;
  }

  .sab-menu-button {
    display: grid !important;
    position: relative;
    z-index: 3;
  }

  .sab-navigation {
    position: absolute;
    z-index: 2;
    top: calc(100% + 1px);
    right: 0;
    left: 0;
    display: none !important;
    gap: 0;
    border-bottom: 1px solid rgba(198, 164, 126, .25);
    background: #0A0A0A;
    padding: 18px 20px 24px;
    box-shadow: 0 22px 45px rgba(0, 0, 0, .5);
  }

  .sab-navigation.is-open {
    display: grid !important;
  }

  .sab-navigation > a {
    min-height: 48px;
    align-items: center;
  }

  .sab-navigation .header-cta {
    margin-top: 12px;
  }
}

@media (max-width: 420px) {
  .sab-brand-logo {
    height: 44px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sab-navigation > a::after,
  .header-cta,
  .sab-cta-arrow {
    transition: none;
  }
}
</style>
