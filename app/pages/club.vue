<script setup lang="ts">
import { clubConfig as club } from '~/data/club'

// Le Club : le programme de fidélité. La page est la même dans Le Masculin et dans Sab Esthétique ; seuls les textes de `data/club.ts` changent.
// Elle décrit ce que fait vraiment le site : le niveau Fidèle puis VIP selon les passages, le parrainage avec réductions par paliers,
// les abonnements. Les chiffres (seuils, paliers) sont ceux réglés par le gérant ; tant qu'ils ne sont pas connus, la page décrit le principe sans nombre.
const { program } = useClubProgram()
const { packages } = usePublicPackages()

const badges = computed(() => program.value.badges)
const tiers = computed(() => program.value.tiers)

useSeoMeta({
  title: 'Le Club',
  description: `Le Club ${club.brand} : niveaux Fidèle et VIP selon vos passages, parrainage avec réductions par paliers, abonnements.`
})
</script>

<template>
  <div>
    <section class="page-hero page-hero-compact">
      <div class="container page-hero-grid">
        <div>
          <p class="eyebrow">{{ club.eyebrow }}</p>
          <h1>Le Club <em>{{ club.brand }}</em></h1>
          <p>{{ club.lead }}</p>
        </div>
        <div class="page-hero-frame"><img class="page-hero-photo" :src="club.hero.src" :alt="club.hero.alt"></div>
      </div>
    </section>

    <section class="section section-after-compact">
      <div class="container about-story-grid">
        <div>
          <p class="eyebrow">Programme privilège</p>
          <h2>Plus vous venez, <em>plus vous montez.</em></h2>
        </div>
        <div>
          <p v-for="paragraph in club.intro" :key="paragraph">{{ paragraph }}</p>
          <p>
            Votre niveau, vos parrainages et vos abonnements se retrouvent au même endroit :
            <NuxtLink to="/mon-espace" class="text-link">Mon espace</NuxtLink>.
          </p>
        </div>
      </div>
    </section>

    <section class="section section-soft">
      <div class="container">
        <div class="sx-head club-head">
          <p class="eyebrow">Comment ça marche</p>
          <h2>Trois façons <em>d’être récompensé</em></h2>
        </div>

        <div class="principle-grid">
          <article>
            <span>01</span>
            <h3>Fidèle, puis VIP</h3>
            <p>Chaque passage {{ club.atPlace }} compte. Votre niveau monte avec le nombre de passages et s’affiche dans votre espace.</p>
            <ul v-if="badges" class="club-points" aria-label="Seuils des niveaux">
              <li><span>Fidèle</span><strong>dès {{ badges.loyal_min_visits }} passages</strong></li>
              <li><span>VIP</span><strong>dès {{ badges.vip_min_visits }} passages</strong></li>
            </ul>
            <p v-else class="club-more">Les seuils sont fixés par {{ club.thePlace }}.</p>
          </article>

          <article>
            <span>02</span>
            <h3>Parrainez, économisez</h3>
            <p>Faites venir vos proches : chaque personne parrainée compte dès son premier passage et vous rapproche d’une réduction.</p>
            <ul v-if="tiers.length" class="club-points" aria-label="Paliers de parrainage">
              <li v-for="tier in tiers" :key="tier.referrals_required">
                <span>{{ referralsLabel(tier.referrals_required) }}</span>
                <strong>{{ discountLabel(tier) }} de réduction</strong>
              </li>
            </ul>
            <p v-else class="club-more">Les paliers de réduction sont fixés par {{ club.thePlace }}.</p>
          </article>

          <article>
            <span>03</span>
            <h3>Abonnements</h3>
            <p>Réservez plusieurs séances en une fois et profitez-en pendant toute la durée de validité de l’abonnement.</p>
            <p v-if="packages.length" class="club-more"><a href="#abonnements" class="text-link">Voir les abonnements</a></p>
            <p v-else class="club-more">Renseignez-vous {{ club.atPlace }} ou <NuxtLink to="/contact" class="text-link">contactez-nous</NuxtLink>.</p>
          </article>
        </div>
      </div>
    </section>

    <section v-if="club.perks.length" class="section">
      <div class="container">
        <div class="sx-head club-head">
          <p class="eyebrow">Les avantages</p>
          <h2>{{ club.perksTitle }} <em>{{ club.perksAccent }}</em></h2>
        </div>
        <div class="principle-grid">
          <article v-for="(item, index) in club.perks" :key="item.title">
            <span>0{{ index + 1 }}</span>
            <h3>{{ item.title }}</h3>
            <p>{{ item.text }}</p>
          </article>
        </div>
      </div>
    </section>

    <HomePackages />

    <section class="section final-cta">
      <img class="final-cta-bg" :src="club.closing.src" alt="" width="1320" height="486" loading="lazy">
      <div class="container final-cta-inner">
        <div>
          <p class="eyebrow">Rejoindre le Club</p>
          <h2>Prêt à rejoindre <em>le Club ?</em></h2>
          <p>
            L’inscription est gratuite. Créez votre compte en ligne, ou demandez la création de votre profil
            lors de votre prochain passage {{ club.atPlace }}.
          </p>
        </div>
        <NuxtLink to="/inscription" class="button button-primary button-animated">
          <span>Créer mon compte</span>
          <span aria-hidden="true">→</span>
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
