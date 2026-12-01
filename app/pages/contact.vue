<script setup lang="ts">
import type { MessageFormErrors } from '~/types/admin'
import { MESSAGE_LIMITS } from '~/utils/messages'

const { address } = useSiteInfo()
const { enabled, submit } = useContactMessages()
// Client connecté : son nom, son adresse e-mail et son numéro sont déjà connus, on ne les lui redemande pas.
const { known, name: accountName, email: accountEmail, phone: accountPhone, ready } = useAccountPrefill()

const form = reactive({
  nom: '',
  email: '',
  telephone: '',
  sujet: '',
  message: '',
  website: ''
})
const errors = ref<MessageFormErrors>({})
const failure = ref('')
const sending = ref(false)
const sent = ref('')
const sentNote = ref<HTMLElement | null>(null)
// « Écrire avec une autre adresse » : le client connecté peut quand même corriger ses coordonnées.
const editIdentity = ref(false)

function fillFromAccount() {
  if (!known.value) return
  if (!form.nom.trim()) form.nom = accountName.value
  if (!form.email.trim()) form.email = accountEmail.value
  if (!form.telephone.trim()) form.telephone = accountPhone.value
}

onMounted(async () => {
  await ready()
  fillFromAccount()
})

// La session peut arriver après l'affichage de la page : on remplit dès qu'on sait qui écrit.
watch(known, fillFromAccount)

// Une erreur disparaît dès que le champ est modifié.
const FIELDS = [['nom', 'name'], ['email', 'email'], ['telephone', 'phone'], ['message', 'message']] as const
for (const [model, key] of FIELDS) {
  watch(() => form[model], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) failure.value = ''
  })
}

// La carte n'apparaît que si le gérant a saisi l'adresse du salon (Infos du site).
const mapQuery = computed(() => encodeURIComponent(`Le Masculin ${address.value}`))
const mapEmbedUrl = computed(() => `https://www.google.com/maps?q=${mapQuery.value}&output=embed`)
const directionsUrl = computed(() => `https://www.google.com/maps/search/?api=1&query=${mapQuery.value}`)

// Identité masquée tant que le client connecté ne demande pas à la changer, et que ses coordonnées sont complètes.
const identityHidden = computed(() => known.value && !editIdentity.value && Boolean(form.nom.trim() && form.email.trim()))

async function send() {
  if (sending.value) return
  failure.value = ''

  sending.value = true
  const result = await submit({
    kind: 'contact',
    name: form.nom,
    email: form.email,
    phone: form.telephone,
    subject: form.sujet,
    message: form.message
  }, form.website)
  sending.value = false

  if (result.ok) {
    sent.value = result.message
    form.sujet = ''
    form.message = ''
    errors.value = {}
    await nextTick()
    sentNote.value?.focus()
    return
  }

  errors.value = result.errors ?? {}
  failure.value = result.message
  // Une erreur sur un champ masqué (identité) : on l'affiche pour qu'elle puisse être corrigée.
  if (errors.value.name || errors.value.email || errors.value.phone) editIdentity.value = true
  await nextTick()
  const first = (['name', 'email', 'phone', 'message'] as const).find(key => errors.value[key])
  if (first) document.getElementById(`contact-${first}`)?.focus()
}

function writeAgain() {
  sent.value = ''
  failure.value = ''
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
        <section v-if="enabled && sent" class="contact-form contact-sent" aria-labelledby="contact-sent-title">
          <p class="eyebrow">Message envoyé</p>
          <h2 id="contact-sent-title">Merci, c’est bien reçu.</h2>
          <p ref="sentNote" class="contact-sent-note" role="status" tabindex="-1">{{ sent }}</p>
          <div class="contact-sent-actions">
            <NuxtLink to="/reservation" class="button button-primary">Prendre rendez-vous</NuxtLink>
            <button type="button" class="button button-ghost" @click="writeAgain">Écrire un autre message</button>
          </div>
        </section>

        <form v-else-if="enabled" class="contact-form" novalidate :aria-busy="sending" @submit.prevent="send">
          <p class="eyebrow">Écrivez-nous</p>
          <h2>Comment pouvons-nous vous aider ?</h2>

          <p v-if="failure" class="form-message error-message" role="alert">{{ failure }}</p>

          <p v-if="identityHidden" class="contact-who">
            <span>Vous écrivez en tant que <strong>{{ form.nom }}</strong> ({{ form.email }}).</span>
            <button type="button" class="contact-who-change" @click="editIdentity = true">Changer</button>
          </p>

          <div class="form-grid">
            <label v-if="!identityHidden">
              <span>Nom complet *</span>
              <input
                id="contact-name"
                v-model="form.nom"
                type="text"
                autocomplete="name"
                :maxlength="MESSAGE_LIMITS.name"
                :aria-invalid="Boolean(errors.name)"
                :aria-describedby="errors.name ? 'contact-name-error' : undefined"
              >
              <span v-if="errors.name" id="contact-name-error" class="review-error" role="alert">{{ errors.name }}</span>
            </label>

            <label v-if="!identityHidden">
              <span>Adresse e-mail *</span>
              <input
                id="contact-email"
                v-model="form.email"
                type="email"
                autocomplete="email"
                :maxlength="MESSAGE_LIMITS.email"
                :aria-invalid="Boolean(errors.email)"
                :aria-describedby="errors.email ? 'contact-email-error' : undefined"
              >
              <span v-if="errors.email" id="contact-email-error" class="review-error" role="alert">{{ errors.email }}</span>
            </label>

            <label v-if="!identityHidden">
              <span>Téléphone <small>(facultatif)</small></span>
              <input
                id="contact-phone"
                v-model="form.telephone"
                type="tel"
                autocomplete="tel"
                :maxlength="MESSAGE_LIMITS.phone"
                :aria-invalid="Boolean(errors.phone)"
                :aria-describedby="errors.phone ? 'contact-phone-error' : undefined"
              >
              <span v-if="errors.phone" id="contact-phone-error" class="review-error" role="alert">{{ errors.phone }}</span>
            </label>

            <label>
              <span>Sujet <small>(facultatif)</small></span>
              <input v-model="form.sujet" type="text" :maxlength="MESSAGE_LIMITS.subject">
            </label>
          </div>

          <label>
            <span>Message *</span>
            <textarea
              id="contact-message"
              v-model="form.message"
              rows="4"
              :maxlength="MESSAGE_LIMITS.message"
              :aria-invalid="Boolean(errors.message)"
              :aria-describedby="errors.message ? 'contact-message-error' : undefined"
            />
            <span v-if="errors.message" id="contact-message-error" class="review-error" role="alert">{{ errors.message }}</span>
          </label>

          <div class="review-trap" aria-hidden="true">
            <label>Ne pas remplir <input v-model="form.website" type="text" tabindex="-1" autocomplete="off"></label>
          </div>

          <button type="submit" class="button button-primary" :disabled="sending">
            {{ sending ? 'Envoi…' : 'Envoyer le message' }}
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

        <div v-if="!enabled && !address" class="contact-empty">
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
