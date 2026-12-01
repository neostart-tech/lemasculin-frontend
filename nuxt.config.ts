import { resolveAdminBase } from './app/utils/adminPath'

// Adresse de l'administration : NUXT_PUBLIC_ADMIN_PATH (ex. /masculin/administrateur). Lue à la construction du site : après l'avoir changée, relancer `npm run dev` ou reconstruire.
// Voir app/utils/adminPath.ts : tous les liens de l'admin et les pages elles-mêmes suivent cette valeur.
const ADMIN_BASE = resolveAdminBase(process.env.NUXT_PUBLIC_ADMIN_PATH)

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',

  css: [
    '@fontsource/bodoni-moda/500.css',
    '@fontsource/bodoni-moda/600.css',
    '@fontsource/bodoni-moda/500-italic.css',
    '@fontsource-variable/jost/index.css',
    '~/assets/css/main.css',
    '~/assets/css/home.css',
    '~/assets/css/typography.css',
    '~/assets/css/spacing.css',
    '~/assets/css/grid.css',
    '~/assets/css/account.css',
    '~/assets/css/addresses.css',
    '~/assets/css/orders.css',
    '~/assets/css/club.css',
    '~/assets/css/reveal.css',
    '~/assets/css/masculin-home.css',
    '~/assets/css/salon-chooser.css',
    '~/assets/css/messages.css'
  ],

  runtimeConfig: {
    public: {
      apiBaseUrl:
        process.env.NUXT_PUBLIC_API_BASE_URL ||
        'http://127.0.0.1:8000/api',

      salonSlug:
        process.env.NUXT_PUBLIC_SALON_SLUG ||
        'le-masculin',

      // Connexion commune de l'équipe : adresses des tableaux de bord des autres salons (écran « Quel salon ouvrir ? »). Vide = non relié.
      sabAdminUrl: process.env.NUXT_PUBLIC_SAB_ADMIN_URL || '',
      masculinAdminUrl: process.env.NUXT_PUBLIC_MASCULIN_ADMIN_URL || '',

      // Admin : vrai = données simulées gardées dans le navigateur (développement, démonstration, tant que l'API admin n'existe pas).
      // Doit rester faux en production.
      adminMock:
        process.env.NUXT_PUBLIC_ADMIN_MOCK === 'true',

      // Rôle de la session simulée : 'admin' (gérante) ou 'employee' (équipe), pour tester les deux vues.
      adminMockRole:
        process.env.NUXT_PUBLIC_ADMIN_MOCK_ROLE === 'employee' ? 'employee' : 'admin',

      // Vrai = en démonstration, /admin ouvre tout de suite une session d'exemple (rôle ci-dessus), sans passer par la page de connexion.
      // Faux (par défaut) = /admin renvoie vers /admin/connexion, qui propose « Entrer comme gérante » ou « Entrer comme employée ».
      adminMockAutologin:
        process.env.NUXT_PUBLIC_ADMIN_MOCK_AUTOLOGIN === 'true',

      // Vrai = le site public lit ses soins dans l'API (GET /public/services), avec les soins du code en secours si l'API ne répond pas.
      // À activer quand le back a livré cette route. Faux = les cinq soins écrits dans le code.
      servicesFromApi:
        process.env.NUXT_PUBLIC_SERVICES_FROM_API === 'true',

      // Vrai = le site public lit ses horaires dans l'API (GET /public/opening-hours) : pied de page, accueil, contact et jours fermés du calendrier.
      // Les horaires du code restent en secours si l'API ne répond pas. À activer quand le back a livré cette route.
      openingHoursFromApi:
        process.env.NUXT_PUBLIC_OPENING_HOURS_FROM_API === 'true',

      siteFromApi:
        process.env.NUXT_PUBLIC_SITE_FROM_API === 'true',

      galleryFromApi:
        process.env.NUXT_PUBLIC_GALLERY_FROM_API === 'true',

      // Vrai = le site public lit les forfaits affichés dans l'API (GET /public/packages).
      // Faux = aucun forfait affiché sur le site (rien n'est inventé). À activer quand le back a livré cette route.
      packagesFromApi:
        process.env.NUXT_PUBLIC_PACKAGES_FROM_API === 'true',

      // Vrai = le site public lit les seuils des badges et les paliers de parrainage dans l'API (GET /public/club).
      // Faux = la page « Le Club » décrit le principe sans aucun chiffre (rien n'est inventé).
      clubFromApi:
        process.env.NUXT_PUBLIC_CLUB_FROM_API === 'true',

      articlesFromApi:
        process.env.NUXT_PUBLIC_ARTICLES_FROM_API === 'true',

      reviewsFromApi:
        process.env.NUXT_PUBLIC_REVIEWS_FROM_API === 'true',

      // Formulaire de contact et inscription à la lettre d'information : POST /public/messages (sinon, démonstration seulement).
      messagesFromApi:
        process.env.NUXT_PUBLIC_MESSAGES_FROM_API === 'true',

      // Adresse du site Sab Esthétique (lien « Découvrir Sab Esthétique » du pied de page). Vide = rien n'est affiché.
      sabSiteUrl:
        process.env.NUXT_PUBLIC_SAB_SITE_URL ||
        '',

      siteUrl:
        process.env.NUXT_PUBLIC_SITE_URL ||
        'http://localhost:3000',

      siteName:
        process.env.NUXT_PUBLIC_SITE_NAME ||
        'Le Masculin',

      contactPhone:
        process.env.NUXT_PUBLIC_CONTACT_PHONE ||
        '',

      whatsappPhone:
        process.env.NUXT_PUBLIC_WHATSAPP_PHONE ||
        '',

      instagramUrl:
        process.env.NUXT_PUBLIC_INSTAGRAM_URL ||
        '',

      facebookUrl:
        process.env.NUXT_PUBLIC_FACEBOOK_URL ||
        '',

      tiktokUrl:
        process.env.NUXT_PUBLIC_TIKTOK_URL ||
        '',

      // Crédit du pied de page : le lien « Neo Start Technology » ouvre ce site (adresse trouvée sur neostart.tech).
      developerUrl:
        process.env.NUXT_PUBLIC_DEVELOPER_URL ||
        'https://www.neostart.tech/'
    }
  },

  // L'admin se charge seulement dans le navigateur : le jeton de connexion y est gardé (sessionStorage).
  routeRules: {
    [`${ADMIN_BASE}/**`]: { ssr: false, headers: { 'X-Robots-Tag': 'noindex, nofollow, noarchive' } },
    // Pages privées de la cliente : rendues dans le navigateur (la session n'existe que là), jamais indexées.
    '/mon-espace': { ssr: false },
    '/mon-espace/**': { ssr: false },
    // Page de paiement simulée (démonstration) : liée à la session du navigateur, jamais indexée.
    '/paiement/**': { ssr: false }
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'fr'
      },

      titleTemplate: '%s | Le Masculin',

      // Apparition des cadres : la classe `reveal-on` est posée avant le premier affichage (pas de clignotement).
      // Pas de JavaScript ou animations réduites : rien n'est caché. Si l'effet n'a pas démarré au bout de 4 s, on rend tout visible.
      script: [
        {
          innerHTML: "(function(){try{var d=document.documentElement;if(window.matchMedia('(prefers-reduced-motion: reduce)').matches||location.pathname.indexOf('" + ADMIN_BASE + "')===0)return;d.classList.add('reveal-on');setTimeout(function(){if(!d.classList.contains('reveal-ready'))d.classList.remove('reveal-on')},4000)}catch(e){}})();",
          tagPosition: 'head'
        }
      ],

      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '48x48' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
      ],

      meta: [
        {
          name: 'description',
          content:
            'Le Masculin : barbershop et salon de coiffure pour homme.'
        },
        {
          property: 'og:image',
          content: '/og-image.png'
        },
        {
          name: 'theme-color',
          content: '#0A0A0A'
        }
      ]
    }
  },

  // Les pages du dossier app/pages/admin sont servies sous l'adresse choisie (ADMIN_BASE) et non sous /admin, qui répond alors « introuvable ».
  hooks: {
    'pages:extend'(pages) {
      const move = (list: { path: string; children?: unknown[] }[]) => {
        for (const page of list) {
          if (page.path === '/admin' || page.path.startsWith('/admin/')) {
            page.path = `${ADMIN_BASE}${page.path.slice('/admin'.length)}`
          }
          if (Array.isArray(page.children)) move(page.children as { path: string; children?: unknown[] }[])
        }
      }
      move(pages as { path: string; children?: unknown[] }[])
    }
  },

  // Valeur lue par app/utils/adminPath.ts (même valeur côté navigateur et côté serveur).
  vite: {
    define: {
      __ADMIN_BASE__: JSON.stringify(ADMIN_BASE)
    }
  },

  typescript: {
    strict: true,
    typeCheck: true
  },

  devtools: {
    enabled: process.env.NODE_ENV === 'development'
  }
})
