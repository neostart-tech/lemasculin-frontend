<script setup lang="ts">
const config = useRuntimeConfig()
const { address } = useSiteInfo()

const form = reactive({
  nom: '',
  email: '',
  telephone: '',
  sujet: '',
  message: ''
})
const feedback = ref('')

// La carte n'apparaît que si le gérant a saisi l'adresse du salon (Infos du site).
const mapQuery = computed(() => encodeURIComponent(`Le Masculin ${address.value}`))
const mapEmbedUrl = computed(() => `https://www.google.com/maps?q=${mapQuery.value}&output=embed`)
const directionsUrl = computed(() => `https://www.google.com/maps/search/?api=1&query=${mapQuery.value}`)
const canSend = computed(() => Boolean(config.public.newsletterEmail))

function submitContact() {
  feedback.value = ''

  if (!form.nom || !form.email || !form.message) {
    feedback.value = 'Veuillez compléter les champs obligatoires.'
    return
  }

  const subject = encodeURIComponent(form.sujet || 'Demande depuis le site Le Masculin')
  const body = encodeURIComponent(
    `Nom : ${form.nom}
E-mail : ${form.email}
Téléphone : ${form.telephone}

${form.message}`
  )

  window.location.href = `mailto:${config.public.newsletterEmail}?subject=${subject}&body=${body}`
}

useSeoMeta({
  title: 'Contact',
  description: 'Contactez et localisez Le Masculin à Lomé.'
})
</script>

<template>
  <div>
    <section class="page-hero page-hero-compact">
      <div class="container page-hero-grid">
        <div>
          <p class="eyebrow">Nous trouver</p>
          <h1>Passez au <em>salon.</em></h1>
          <p>
            Une question ? Envie de prendre rendez-vous ? N’hésitez pas à nous contacter ou à passer directement
            au salon pour découvrir notre univers.
          </p>
        </div>

        <img
          class="page-hero-photo"
          src="/images/masculin/accueil-1320.webp"
          alt="Le salon Le Masculin vu depuis l’accueil"
        >
      </div>
    </section>

    <section class="section section-after-compact">
      <div class="container contact-main-grid">
        <form v-if="canSend" class="contact-form" @submit.prevent="submitContact">
          <p class="eyebrow">Écrivez-nous</p>
          <h2>Comment pouvons-nous vous aider ?</h2>

          <div class="form-grid">
            <label>
              <span>Nom complet *</span>
              <input v-model="form.nom" type="text" autocomplete="name" required>
            </label>

            <label>
              <span>Adresse e-mail *</span>
              <input v-model="form.email" type="email" autocomplete="email" required>
            </label>

            <label>
              <span>Téléphone</span>
              <input v-model="form.telephone" type="tel" autocomplete="tel">
            </label>

            <label>
              <span>Sujet</span>
              <input v-model="form.sujet" type="text">
            </label>
          </div>

          <label>
            <span>Message *</span>
            <textarea v-model="form.message" rows="4" required />
          </label>

          <p v-if="feedback" class="form-message error-message">{{ feedback }}</p>

          <button type="submit" class="button button-primary">
            Envoyer le message
          </button>
        </form>

        <div v-if="address" class="contact-map">
          <div class="map-card compact-map">
            <iframe
              :src="mapEmbedUrl"
              title="Localisation du Masculin à Lomé"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
              allowfullscreen
            />
          </div>

          <a :href="directionsUrl" target="_blank" rel="noopener noreferrer" class="button button-secondary">
            Obtenir l’itinéraire
          </a>
        </div>

        <div v-if="!canSend && !address" class="contact-empty">
          <p class="eyebrow">Bientôt</p>
          <p>
            L’adresse du salon et le formulaire de contact seront ajoutés ici dès qu’ils seront renseignés.
            En attendant, vous pouvez réserver en ligne.
          </p>
          <NuxtLink to="/reservation" class="button button-primary">Prendre rendez-vous</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
