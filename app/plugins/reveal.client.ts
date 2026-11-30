/**
 * Apparition douce des cadres quand on arrive sur une page ou qu'on descend (même effet que sur le site Le Masculin).
 *
 * Comment ça marche :
 *  - un petit script dans l'en-tête de la page (nuxt.config.ts) ajoute la classe `reveal-on` sur <html> avant le premier affichage ;
 *    sans cette classe (JavaScript coupé, « réduire les animations » demandé), rien n'est caché et rien ne bouge ;
 *  - reveal.css cache alors les cadres listés dans TARGETS ;
 *  - ici, on les fait apparaître un par un (léger décalage entre cadres voisins) dès qu'ils entrent à l'écran, une seule fois.
 * Réglages : --reveal-duration, --reveal-step et --reveal-distance dans reveal.css.
 */
const TARGETS = [
  '.sx-card',
  '.sx-pack',
  '.sx-commit-list > li',
  '.sx-gallery-grid > li',
  '.sx-institut-media > *',
  '.sx-masculin-photos > li',
  '.reviews-grid > *',
  '.product-card',
  '.article-card',
  '.featured-article',
  '.service-showcase-card',
  '.principle-grid > article',
  '.space-card',
  '.contact-form',
  '.contact-map',
  '.rsv-shell',
  '.auth-stage',
  '.cart-item',
  '.shop-cart-summary',
  '.empty-cart'
].join(',')

const MAX_STEPS = 6

export default defineNuxtPlugin((nuxtApp) => {
  const root = document.documentElement
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // --reveal-step est un nombre de millisecondes sans unité (le compresseur de CSS réécrit « 120ms » en « .12s »)
  const step = () => parseFloat(getComputedStyle(root).getPropertyValue('--reveal-step')) || 120

  let observer: IntersectionObserver | null = null
  let watcher: MutationObserver | null = null

  // Le script ajoute `is-revealed` à des éléments que Vue n'a pas toujours fini d'hydrater (page qui attend ses données) : en développement,
  // Vue signalait alors une « Hydration class mismatch ». Cette classe est voulue, on le dit à Vue (sans effet en production).
  function allowClassMismatch(item: HTMLElement) {
    if (!item.hasAttribute('data-allow-mismatch')) item.setAttribute('data-allow-mismatch', 'class')
  }

  function show(element: Element, index: number) {
    const item = element as HTMLElement
    allowClassMismatch(item)
    item.style.setProperty('--reveal-delay', `${Math.min(index, MAX_STEPS) * step()}ms`)
    item.classList.add('is-revealed')
    observer?.unobserve(item)
  }

  function scan() {
    if (!root.classList.contains('reveal-on')) return
    document.querySelectorAll<HTMLElement>(TARGETS).forEach((element) => {
      if (element.classList.contains('is-revealed')) return
      element.dataset.reveal = '1'
      allowClassMismatch(element)
      if (observer) observer.observe(element)
      else show(element, 0)
    })
  }

  // Un saut de page (touche Fin, lien vers une ancre) peut dépasser des cadres sans qu'ils entrent à l'écran : on les montre alors, hors écran, pour qu'aucun ne reste caché.
  let scrollQueued = false
  function revealPassed() {
    scrollQueued = false
    document.querySelectorAll<HTMLElement>('[data-reveal]:not(.is-revealed)').forEach((element) => {
      if (element.getBoundingClientRect().bottom < 0) show(element, 0)
    })
  }
  window.addEventListener('scroll', () => {
    if (scrollQueued || !root.classList.contains('reveal-on')) return
    scrollQueued = true
    requestAnimationFrame(revealPassed)
  }, { passive: true })

  function start() {
    observer?.disconnect()
    watcher?.disconnect()
    // Pages publiques seulement : l'admin n'a pas d'animation d'arrivée.
    const isAdmin = window.location.pathname.startsWith('/admin')
    if (reduced || isAdmin) {
      root.classList.remove('reveal-on')
      return
    }
    root.classList.add('reveal-on')
    root.classList.add('reveal-ready')

    if (!('IntersectionObserver' in window)) { scan(); return }

    observer = new IntersectionObserver((entries) => {
      // Les cadres qui apparaissent en même temps s'enchaînent dans l'ordre de la page.
      entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => (a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
        .forEach((entry, index) => show(entry.target, index))
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' })

    scan()

    // Cadres qui arrivent après coup (stock chargé, avis…) : même effet.
    const main = document.getElementById('main-content')
    if (main) {
      let queued = false
      watcher = new MutationObserver(() => {
        if (queued) return
        queued = true
        requestAnimationFrame(() => { queued = false; scan() })
      })
      watcher.observe(main, { childList: true, subtree: true })
    }
  }

  nuxtApp.hook('app:mounted', start)
  nuxtApp.hook('page:finish', start)
})
