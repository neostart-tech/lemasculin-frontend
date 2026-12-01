<script setup lang="ts">
useSeoMeta({
  title: 'Barbershop et salon de coiffure pour homme',
  description:
    'Le Masculin : barbershop et salon de coiffure premium pour homme. Coupe, barbe, rasage et soins du visage.'
})
</script>

<template>
  <div>
    <HomeHero />
    <HomeAbout />
    <HomeServices />
    <HomePackages />
    <HomeGallery />
    <HomeCommitments />
    <HomeAdvice />
    <HomeReviews />

    <section class="section final-cta mh-final">
      <img
        class="final-cta-bg"
        src="/images/masculin/accueil-1320.webp"
        srcset="/images/masculin/accueil-1320.webp 1320w, /images/masculin/accueil-1920.webp 1920w"
        sizes="100vw"
        width="1920"
        height="706"
        alt=""
        loading="lazy"
      >
      <div class="container final-cta-inner">
        <div>
          <p class="eyebrow">Votre séance de luxe</p>
          <h2>L’excellence commence <em>ici.</em></h2>
        </div>

        <NuxtLink
          to="/reservation"
          class="button button-primary button-animated"
        >
          <span>Prendre rendez-vous</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
