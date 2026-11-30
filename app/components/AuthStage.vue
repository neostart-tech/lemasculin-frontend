<script setup lang="ts">
// Mise en page commune aux pages du compte : connexion, inscription, mot de passe oublié, nouveau mot de passe.
// À gauche (5 colonnes de la grille) : le titre de la page sur la photo du salon, avec le grand « Sab » transparent en bas.
// À droite (7 colonnes) : le formulaire, passé en contenu (slot). La page ne contient qu'un seul <h1> : celui d'ici.
withDefaults(defineProps<{
  title: string
  /** Cadre plus grand (ordinateur) : il remplit la hauteur de l'écran. Utilisé par l'espace équipe. */
  large?: boolean
  eyebrow?: string
  /** Les trois lignes sous le titre : par défaut celles de l'espace client. Liste vide = aucune ligne (pages où elles ne servent à rien). */
  points?: string[]
  /** La petite phrase en bas du panneau. */
  note?: string
}>(), {
  large: false,
  eyebrow: 'Espace client',
  points: () => ['Vos rendez-vous à venir et passés', 'Vos factures et vos reçus', 'Votre abonnement et votre parrainage'],
  note: 'Pas besoin de compte pour réserver.'
})
</script>

<template>
  <section class="auth-page" :class="{ 'auth-page--large': large }">
    <!-- Fond façon accueil : la photo de l'enseigne en halo flou, avec la lueur ambre de la lumière LED (dessiné en CSS : .auth-bg) -->
    <div class="auth-bg" aria-hidden="true" />

    <div class="container auth-container">
      <div class="auth-stage">
        <div class="auth-side">
          <div class="auth-side-body">
            <p class="eyebrow">{{ eyebrow }}</p>
            <h1>{{ title }}</h1>
            <p v-if="$slots.lead" class="auth-lead">
              <slot name="lead" />
            </p>
            <ul v-if="points.length" class="auth-points">
              <li v-for="point in points" :key="point">{{ point }}</li>
            </ul>
          </div>

          <p class="auth-note">{{ note }}</p>

          <!-- Le « M » du logo, en grand, transparent, sans fond : il déborde du cadre en bas -->
          <span class="auth-watermark" aria-hidden="true">M</span>
        </div>

        <div class="login-card auth-main">
          <slot />
        </div>
      </div>
    </div>

    <!-- Bas de page : la vague de la lumière LED, comme en bas de l'accueil, sur le pied de page sombre -->
    <svg class="sx-wave auth-wave" viewBox="0 0 1440 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path class="sx-wave-fill" d="M0,56 C120,22 230,70 370,44 C510,18 570,8 710,34 C850,60 930,72 1070,42 C1210,12 1330,30 1440,52 L1440,90 L0,90 Z" />
      <path class="sx-wave-line" d="M0,56 C120,22 230,70 370,44 C510,18 570,8 710,34 C850,60 930,72 1070,42 C1210,12 1330,30 1440,52" />
    </svg>
  </section>
</template>
