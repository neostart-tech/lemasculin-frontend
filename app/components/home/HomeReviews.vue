<script setup lang="ts">
import type { ReviewFormErrors } from '~/types/admin'

const { enabled, reviews, status, submit } = useReviews()
// Client connecté : son prénom est déjà dans le champ (il peut le changer).
const { known, firstName, ready } = useAccountPrefill()

// Six avis au plus : la section reste courte.
const shown = computed(() => reviews.value.slice(0, 6))

const open = ref(false)
const sending = ref(false)
const form = reactive({ author: '', quote: '', service: '', website: '' })
const errors = ref<ReviewFormErrors>({})
const failure = ref('')
const thanks = ref('')
const thanksNote = ref<HTMLParagraphElement | null>(null)

onMounted(ready)

async function toggle() {
  open.value = !open.value
  if (open.value) {
    thanks.value = ''
    if (known.value && !form.author.trim()) form.author = firstName.value
    await nextTick()
    // Prénom déjà connu : on place le curseur directement sur l'avis.
    document.getElementById(form.author.trim() ? 'review-quote' : 'review-author')?.focus()
  }
}

// Une erreur disparaît dès que le champ est modifié.
for (const key of ['author', 'quote', 'service'] as const) {
  watch(() => form[key], () => {
    if (errors.value[key]) errors.value = { ...errors.value, [key]: undefined }
    if (!Object.values(errors.value).some(Boolean)) failure.value = ''
  })
}

async function send() {
  if (sending.value) return
  failure.value = ''

  // Champ caché « website » : une personne ne le voit pas, un robot le remplit. On fait comme si c'était envoyé.
  if (form.website.trim()) {
    thanks.value = 'Merci pour votre avis !'
    open.value = false
    return
  }

  sending.value = true
  const result = await submit({ author: form.author, quote: form.quote, service: form.service })
  sending.value = false

  if (result.ok) {
    form.author = ''
    form.quote = ''
    form.service = ''
    errors.value = {}
    open.value = false
    thanks.value = result.message
    await nextTick()
    thanksNote.value?.focus()
    return
  }

  errors.value = result.errors ?? {}
  failure.value = result.message
  await nextTick()
  const first = (['author', 'quote', 'service'] as const).find(key => errors.value[key])
  if (first) document.getElementById(`review-${first}`)?.focus()
}
</script>

<template>
  <section v-if="enabled" class="section reviews" aria-labelledby="reviews-title">
    <div class="container">
      <div class="reviews-head">
        <div>
          <p class="eyebrow">Avis de clients</p>
          <h2 id="reviews-title">Ce que disent <em>nos clients.</em></h2>
        </div>

        <button
          type="button"
          class="button button-ghost"
          :aria-expanded="open"
          aria-controls="review-form"
          @click="toggle"
        >
          Laisser un avis
        </button>
      </div>

      <p v-if="thanks" ref="thanksNote" class="reviews-thanks" role="status" tabindex="-1">{{ thanks }}</p>

      <form v-if="open" id="review-form" class="review-form" novalidate :aria-busy="sending" @submit.prevent="send">
        <p v-if="failure" class="review-failure" role="alert">{{ failure }}</p>

        <label class="review-field">
          <span>Votre prénom</span>
          <input
            id="review-author"
            v-model="form.author"
            type="text"
            autocomplete="given-name"
            maxlength="80"
            :aria-invalid="Boolean(errors.author)"
            :aria-describedby="errors.author ? 'review-author-error' : undefined"
          >
          <span v-if="errors.author" id="review-author-error" class="review-error" role="alert">{{ errors.author }}</span>
        </label>

        <label class="review-field">
          <span>Votre avis</span>
          <textarea
            id="review-quote"
            v-model="form.quote"
            rows="4"
            :aria-invalid="Boolean(errors.quote)"
            :aria-describedby="errors.quote ? 'review-quote-error' : undefined"
          />
          <span v-if="errors.quote" id="review-quote-error" class="review-error" role="alert">{{ errors.quote }}</span>
        </label>

        <label class="review-field">
          <span>Soin concerné <small>(facultatif)</small></span>
          <input
            id="review-service"
            v-model="form.service"
            type="text"
            maxlength="80"
            :aria-invalid="Boolean(errors.service)"
            :aria-describedby="errors.service ? 'review-service-error' : undefined"
          >
          <span v-if="errors.service" id="review-service-error" class="review-error" role="alert">{{ errors.service }}</span>
        </label>

        <div class="review-trap" aria-hidden="true">
          <label>Ne pas remplir <input v-model="form.website" type="text" tabindex="-1" autocomplete="off"></label>
        </div>

        <p class="review-note">Votre avis s’affichera sur le site avec votre prénom.</p>

        <div class="review-actions">
          <button type="submit" class="button button-primary" :disabled="sending">
            {{ sending ? 'Envoi…' : 'Envoyer mon avis' }}
          </button>
          <button type="button" class="button button-ghost" :disabled="sending" @click="toggle">Annuler</button>
        </div>
      </form>

      <ul v-if="shown.length" class="reviews-grid">
        <li v-for="review in shown" :key="review.id">
          <figure class="review-card">
            <blockquote>{{ review.quote }}</blockquote>
            <figcaption>
              <strong>{{ review.author }}</strong>
              <span v-if="review.service">{{ review.service }}</span>
            </figcaption>
          </figure>
        </li>
      </ul>

      <p v-else-if="status === 'ok'" class="reviews-empty">Aucun avis pour l’instant. Soyez la première à partager votre expérience.</p>
    </div>
  </section>
</template>
