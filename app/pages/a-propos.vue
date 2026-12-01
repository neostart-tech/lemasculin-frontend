<script setup lang="ts">
const values = [
  {
    title: 'Excellence artisane',
    text: 'La recherche constante de la perfection globale. Chaque geste, de la coupe au rasage de précision, est exécuté avec une extrême maîtrise.'
  },
  {
    title: 'Héritage et tradition',
    text: 'Le respect profond des vieux rituels du barbier, pérennisés aujourd’hui à travers notre célèbre préparation relaxante à la serviette chaude.'
  },
  {
    title: 'Discrétion et luxe',
    text: 'Un cadre confidentiel et sophistiqué où votre seul confort prévaut. Le salon vous offre une véritable parenthèse d’apaisement total.'
  }
]

useSeoMeta({
  title: 'À propos',
  description: 'La maison Le Masculin : un savoir-faire d’exception, des valeurs d’artisan, un cadre feutré.'
})
</script>

<template>
  <div>
    <section class="page-hero page-hero-compact">
      <div class="container page-hero-grid">
        <div>
          <p class="eyebrow">La maison Le Masculin</p>
          <h1>L’élégance <em>intemporelle.</em></h1>
          <p>Un espace pensé exclusivement pour l’homme d’aujourd’hui.</p>
        </div>
        <img
          class="page-hero-photo"
          src="/images/masculin/salon-cuir-1320.webp"
          alt="Fauteuils en cuir de l’espace d’accueil du Masculin"
        >
      </div>
    </section>

    <section class="section section-after-compact">
      <div class="container about-story-grid">
        <div>
          <p class="eyebrow">Notre histoire</p>
          <h2>Un savoir-faire <em>d’exception</em></h2>
        </div>
        <div>
          <p>
            Fondée sur la conviction que l’homme moderne mérite un lieu de raffinement absolu, <strong>Le Masculin</strong>
            a redessiné les contours du toilettage masculin à Lomé. Plus qu’un simple barbershop, nous sommes un studio de
            prestige où l’artisanat rencontre l’avant-garde.
          </p>
          <p>
            Chaque coupe, chaque rasage est exécuté avec une précision chirurgicale, transformant un simple rendez-vous en une
            véritable expérience sensorielle et esthétique. Notre dévouement à l’excellence se reflète dans l’atmosphère
            apaisante et unique de notre salon.
          </p>
        </div>
      </div>
    </section>

    <section class="section mh-mission">
      <div class="container principle-grid mh-mission-grid">
        <article>
          <span>✦</span>
          <h3>Notre mission</h3>
          <p>
            Révéler et sublimer la distinction unique de chaque homme. Nous nous engageons à offrir une perfection technique
            irréprochable combinée à un service sur-mesure, pour faire de chaque visite un moment exclusif de détente et de
            renouveau professionnel.
          </p>
        </article>
        <article>
          <span>✧</span>
          <h3>Notre vision</h3>
          <p>
            Devenir l’institution incontournable pour l’élégance masculine. Nous aspirons à élever les standards de l’art du
            grooming, en créant une communauté d’hommes qui apprécient le luxe discret, le respect de la tradition et le goût
            de la modernité.
          </p>
        </article>
      </div>
    </section>

    <section class="section section-soft">
      <div class="container">
        <div class="sx-head mh-head-center">
          <p class="eyebrow">L’ADN Le Masculin</p>
          <h2>Nos valeurs <em>fondamentales</em></h2>
        </div>
        <div class="principle-grid">
          <article v-for="(value, index) in values" :key="value.title">
            <span>0{{ index + 1 }}</span>
            <h3>{{ value.title }}</h3>
            <p>{{ value.text }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section final-cta mh-final">
      <img
        class="final-cta-bg"
        src="/images/masculin/accueil-1320.webp"
        alt=""
        width="1320"
        height="486"
        loading="lazy"
      >
      <div class="container final-cta-inner">
        <div>
          <p class="eyebrow">Votre séance de luxe</p>
          <h2>L’excellence commence <em>ici.</em></h2>
        </div>
        <NuxtLink to="/reservation" class="button button-primary button-animated">
          <span>Prendre rendez-vous</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
