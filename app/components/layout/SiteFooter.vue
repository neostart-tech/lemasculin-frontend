<script setup lang="ts">
import { footerNavigation } from '~/data/navigation'

const config = useRuntimeConfig()
const { hoursLines } = useOpeningHours()
const { address, phone, phoneHref, whatsappUrl, instagramUrl, facebookUrl, tiktokUrl } = useSiteInfo()

const currentYear = new Date().getFullYear()
const email = ref('')
const message = ref('')

type SocialLink = [
  label: string,
  href: string
]

const socialLinks = computed<SocialLink[]>(() => {
  const links: SocialLink[] = [
    ['Instagram', instagramUrl.value],
    ['Facebook', facebookUrl.value],
    ['TikTok', tiktokUrl.value]
  ]

  return links.filter(([, href]) => Boolean(href))
})

function subscribe() {
  const value = email.value.trim()

  if (!value || !value.includes('@')) {
    message.value = 'Saisissez une adresse e-mail valide.'
    return
  }

  const subject = encodeURIComponent(
    'Inscription à la newsletter Le Masculin'
  )

  const body = encodeURIComponent(
    `Bonjour, je souhaite recevoir les actualités du Masculin à l’adresse suivante : ${value}`
  )

  if (!config.public.newsletterEmail) {
    message.value = 'L’inscription n’est pas encore disponible.'
    return
  }

  window.location.href =
    `mailto:${config.public.newsletterEmail}?subject=${subject}&body=${body}`

  message.value =
    'Confirmez votre inscription dans votre application de messagerie.'
}
</script>

<template>
  <footer class="site-footer">
    <div class="container sab-footer-desktop">
      <div class="sab-ft-grid">
        <section class="sab-ft-brand">
          <img class="footer-logo" src="/brand/logo-masculin-clair.png" alt="Le Masculin" width="160" height="106">

          <p class="footer-intro">
            L’âme de l’excellence : redéfinir le grooming masculin
            à travers l’art du geste parfait.
          </p>

          <div
            v-if="socialLinks.length"
            class="social-links"
            aria-label="Réseaux sociaux"
          >
            <a
              v-for="[label, href] in socialLinks"
              :key="label"
              :href="href"
              target="_blank"
              rel="noopener noreferrer"
            >
              {{ label }}
            </a>
          </div>
        </section>

        <nav class="sab-ft-nav" aria-label="Navigation de pied de page">
          <p class="footer-title">Navigation</p>

          <NuxtLink
            v-for="item in footerNavigation"
            :key="item.to"
            :to="item.to"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>

        <section class="sab-ft-info">
          <p class="footer-title">Le salon</p>

          <p v-if="address" class="sab-ft-address">{{ address }}</p>

          <p class="sab-ft-contact">
            <a v-if="phoneHref" :href="phoneHref">{{ phone }}</a>

            <a
              v-if="whatsappUrl"
              :href="whatsappUrl"
              target="_blank"
              rel="noopener noreferrer"
            >
              WhatsApp
            </a>
          </p>

          <p
            v-for="line in hoursLines"
            :key="line"
            class="sab-ft-hours"
          >
            {{ line }}
          </p>
        </section>

        <section class="sab-ft-news">
          <p class="footer-title">Newsletter</p>

          <p class="newsletter-copy">
            Recevez nos offres exclusives et nouveautés.
          </p>

          <form
            class="masc-newsletter-form"
            @submit.prevent="subscribe"
          >
            <div class="masc-newsletter-control">
              <input
                id="masc-newsletter-desktop"
                aria-label="Votre adresse e-mail"
                v-model="email"
                type="email"
                inputmode="email"
                autocomplete="email"
                placeholder="nom@exemple.com"
                required
              >

              <button
                type="submit"
                aria-label="S’inscrire à la newsletter"
              >
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </form>

          <p v-if="message" class="newsletter-message">
            {{ message }}
          </p>
        </section>
      </div>
    </div>

    <div class="container sab-footer-mobile">
      <div class="sab-footer-mobile-brand">
        <div>
          <img class="footer-logo" src="/brand/logo-masculin-clair.png" alt="Le Masculin" width="160" height="106">
          <p>L’âme de l’excellence.</p>
        </div>

        <div
          v-if="socialLinks.length"
          class="social-links"
          aria-label="Réseaux sociaux"
        >
          <a
            v-for="[label, href] in socialLinks"
            :key="label"
            :href="href"
            target="_blank"
            rel="noopener noreferrer"
          >
            {{ label }}
          </a>
        </div>
      </div>

      <details class="sab-footer-details">
        <summary>Navigation</summary>

        <nav class="sab-footer-mobile-links">
          <NuxtLink
            v-for="item in footerNavigation"
            :key="item.to"
            :to="item.to"
          >
            {{ item.label }}
          </NuxtLink>
        </nav>
      </details>

      <details class="sab-footer-details">
        <summary>Nous contacter</summary>

        <div class="sab-footer-mobile-links">
          <a v-if="phoneHref" :href="phoneHref">
            {{ phone }}
          </a>

          <a
            v-if="whatsappUrl" :href="whatsappUrl"
            target="_blank"
            rel="noopener noreferrer"
          >
            WhatsApp
          </a>

          <p v-if="address">{{ address }}</p>
        </div>
      </details>

      <details class="sab-footer-details">
        <summary>Horaires</summary>

        <div class="sab-footer-mobile-hours">
          <p
            v-for="line in hoursLines"
            :key="line"
          >
            {{ line }}
          </p>
        </div>
      </details>

      <section class="sab-footer-mobile-newsletter">
        <p class="footer-title">Newsletter</p>

        <form
          class="masc-newsletter-form"
          @submit.prevent="subscribe"
        >
<div class="masc-newsletter-control">
            <input
              id="masc-newsletter-mobile"
                aria-label="Votre adresse e-mail"
              v-model="email"
              type="email"
              inputmode="email"
              autocomplete="email"
              placeholder="nom@exemple.com"
              required
            >

            <button
              type="submit"
              aria-label="S’inscrire à la newsletter"
            >
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>

        <p v-if="message" class="newsletter-message">
          {{ message }}
        </p>
      </section>
    </div>

    <div class="container footer-bottom">
      <span>© {{ currentYear }} Le Masculin</span>

      <div class="footer-legal">
        <NuxtLink to="/mentions-legales">
          Mentions légales
        </NuxtLink>

        <NuxtLink to="/confidentialite">
          Confidentialité
        </NuxtLink>
      </div>

      <span class="footer-credit">
        Développé par
        <a
          class="footer-credit-link"
          :href="config.public.developerUrl"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Neo Start Technology (s’ouvre dans un nouvel onglet)"
        >Neo Start Technology</a>
      </span>
    </div>
  </footer>
</template>
