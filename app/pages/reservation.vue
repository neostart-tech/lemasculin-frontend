<template>
  <div class="page">
    <div class="grain" aria-hidden="true"></div>

    <Breadcrumb title="Votre Séance" pageName="Réservation" />

    <div class="outer">
      <div class="shell">

        <!-- LEFT PANEL -->
        <aside class="panel-left">
          <div class="panel-top">
            <div class="brand-tag">Système de réservation</div>

            <h1 class="panel-title">
              Votre<br />
              <em>Séance</em><br />
              de Luxe
            </h1>

            <p class="panel-sub">
              L'excellence commence ici.<br />
              Choisissez votre prestation de prestige.
            </p>

            <!-- Step indicators -->
            <nav class="steps" aria-label="Progression">
              <div
                v-for="(s, i) in steps"
                :key="i"
                class="step-item"
                :class="{ active: currentStep === i, done: currentStep > i }"
              >
                <div class="step-marker">
                  <span v-if="currentStep > i" class="step-check">✓</span>
                  <span v-else>{{ String(i + 1).padStart(2, '0') }}</span>
                </div>
                <span class="step-label">{{ s }}</span>
              </div>
            </nav>
          </div>

          <div class="panel-bottom">
            <div class="contact-sep"></div>
            <p class="contact-label">Besoin d'aide ?</p>
            <p class="contact-tel">+228 90 00 00 00</p>
          </div>

          <span class="watermark" aria-hidden="true">Le<br />Masculin</span>
        </aside>

        <!-- RIGHT PANEL -->
        <div class="panel-right">
          <div class="top-accent" aria-hidden="true"></div>

          <!-- STEP 1 : Prestation -->
          <Transition name="step">
            <section v-if="currentStep === 0" key="step0" class="step-section">
              <div class="step-head">
                <div class="step-num">01</div>
                <div>
                  <p class="step-eyebrow">Première étape</p>
                  <h2 class="step-title">Prestation & Expert</h2>
                </div>
              </div>

              <div class="field-group">
                <div class="field">
                  <label class="field-label" for="service">Service de prestige</label>
                  <div class="select-wrap">
                    <select id="service" v-model="form.service" class="field-select">
                      <option value="" disabled>Choisir une prestation…</option>
                      <option v-for="svc in services" :key="svc.id" :value="svc.id">
                        {{ svc.label }}
                      </option>
                    </select>
                    <span class="select-arrow" aria-hidden="true"></span>
                  </div>
                </div>

                <div class="field" v-if="selectedService">
                  <div class="service-card">
                    <div class="service-card-info">
                      <span class="service-card-name">{{ selectedService.label }}</span>
                      <span class="service-card-duration">{{ selectedService.duration }}</span>
                    </div>
                    <span class="service-card-price">{{ selectedService.price }}</span>
                  </div>
                </div>

                <div class="field">
                  <label class="field-label" for="expert">Maître Barbier</label>
                  <div class="select-wrap">
                    <select id="expert" v-model="form.expert" class="field-select">
                      <option value="dispo">Premier disponible</option>
                      <option value="senior">Expert Senior</option>
                    </select>
                    <span class="select-arrow" aria-hidden="true"></span>
                  </div>
                </div>
              </div>

              <div class="step-nav">
                <button class="btn-next" @click="nextStep" :disabled="!form.service">
                  <span>Continuer</span>
                  <span class="btn-arrow">→</span>
                </button>
              </div>
            </section>
          </Transition>

          <!-- STEP 2 : Date & créneau -->
          <Transition name="step">
            <section v-if="currentStep === 1" key="step1" class="step-section">
              <div class="step-head">
                <div class="step-num">02</div>
                <div>
                  <p class="step-eyebrow">Deuxième étape</p>
                  <h2 class="step-title">Date & Créneau</h2>
                </div>
              </div>

              <div class="field-group">
                <div class="field">
                  <label class="field-label" for="date">Date souhaitée</label>
                  <input
                    id="date"
                    type="date"
                    v-model="form.date"
                    class="field-input"
                    :min="minDate"
                  />
                </div>

                <div class="field">
                  <p class="field-label">Créneau horaire</p>
                  <div class="slots">
                    <button
                      v-for="slot in slots"
                      :key="slot.time"
                      type="button"
                      class="slot"
                      :class="{ sel: form.slot === slot.time, off: slot.unavailable }"
                      :disabled="slot.unavailable"
                      @click="form.slot = slot.time"
                    >
                      {{ slot.time }}
                    </button>
                  </div>
                </div>
              </div>

              <div class="step-nav two">
                <button class="btn-back" @click="prevStep">
                  <span class="btn-arrow">←</span>
                  <span>Retour</span>
                </button>
                <button class="btn-next" @click="nextStep" :disabled="!form.date || !form.slot">
                  <span>Continuer</span>
                  <span class="btn-arrow">→</span>
                </button>
              </div>
            </section>
          </Transition>

          <!-- STEP 3 : Coordonnées -->
          <Transition name="step">
            <section v-if="currentStep === 2" key="step2" class="step-section">
              <div class="step-head">
                <div class="step-num">03</div>
                <div>
                  <p class="step-eyebrow">Troisième étape</p>
                  <h2 class="step-title">Coordonnées</h2>
                </div>
              </div>

              <div class="field-group">
                <div class="field">
                  <label class="field-label" for="nom">Nom complet</label>
                  <input
                    id="nom"
                    type="text"
                    v-model="form.nom"
                    placeholder="Jean Dupont"
                    class="field-input"
                    autocomplete="name"
                  />
                </div>
                <div class="field">
                  <label class="field-label" for="tel">Téléphone</label>
                  <input
                    id="tel"
                    type="tel"
                    v-model="form.tel"
                    placeholder="+225 07 00 00 00"
                    class="field-input"
                    autocomplete="tel"
                  />
                </div>
              </div>

              <!-- Récapitulatif -->
              <div class="recap" v-if="selectedService">
                <p class="recap-label">Récapitulatif</p>
                <div class="recap-grid">
                  <div class="recap-item">
                    <span class="recap-key">Prestation</span>
                    <span class="recap-val">{{ selectedService.label }}</span>
                  </div>
                  <div class="recap-item">
                    <span class="recap-key">Date</span>
                    <span class="recap-val">{{ formatDate(form.date) }}</span>
                  </div>
                  <div class="recap-item">
                    <span class="recap-key">Heure</span>
                    <span class="recap-val">{{ form.slot }}</span>
                  </div>
                  <div class="recap-item">
                    <span class="recap-key">Tarif</span>
                    <span class="recap-val accent">{{ selectedService.price }}</span>
                  </div>
                </div>
              </div>

              <div class="step-nav two">
                <button class="btn-back" @click="prevStep">
                  <span class="btn-arrow">←</span>
                  <span>Retour</span>
                </button>
                <button
                  class="btn-confirm"
                  @click="submit"
                  :disabled="!form.nom || !form.tel"
                >
                  <span>Confirmer ma session</span>
                  <span class="btn-arrow">→</span>
                </button>
              </div>
            </section>
          </Transition>

          <!-- SUCCESS -->
          <Transition name="step">
            <section v-if="currentStep === 3" key="step3" class="step-section success-section">
              <div class="success-icon" aria-hidden="true">✓</div>
              <h2 class="success-title">Réservation confirmée</h2>
              <p class="success-sub">
                Nous vous attendons avec plaisir.<br />
                Un SMS de confirmation vous sera envoyé.
              </p>
              <NuxtLink to="/" class="btn-home">
                <span>Retour à l'accueil</span>
                <span class="btn-arrow">→</span>
              </NuxtLink>
            </section>
          </Transition>

        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'

/* ── Steps ── */
const steps = ['Prestation & Expert', 'Date & Créneau', 'Coordonnées']
const currentStep = ref(0)

const nextStep = () => { if (currentStep.value < 3) currentStep.value++ }
const prevStep = () => { if (currentStep.value > 0) currentStep.value-- }
const submit   = () => { currentStep.value = 3 }

/* ── Services ── */
const services = [
  { id: 'coupe-sig',    label: 'Coupe Signature',       price: '15.000 FCFA', duration: '1 h' },
  { id: 'coupe-ent',    label: 'Coupe Entretien',        price: '10.000 FCFA', duration: '45 min' },
  { id: 'soin-cap',     label: 'Soin Capillaire',        price: '8.000 FCFA',  duration: '30 min' },
  { id: 'barbe-imp',    label: 'Barbe Impériale',        price: '12.000 FCFA', duration: '45 min' },
  { id: 'rasage-art',   label: 'Rasage Artisanal',       price: '10.000 FCFA', duration: '45 min' },
  { id: 'taille-barbe', label: 'Taille de Barbe',        price: '8.000 FCFA',  duration: '30 min' },
  { id: 'nettoyage',    label: 'Nettoyage Détox',        price: '15.000 FCFA', duration: '45 min' },
  { id: 'massage',      label: 'Massage Crânien',        price: '15.000 FCFA', duration: '30 min' },
  { id: 'soin-visage',  label: 'Soin Visage Complet',    price: '25.000 FCFA', duration: '1 h 15 min' },
  { id: 'royale',       label: "L'Expérience Royale",    price: '45.000 FCFA', duration: '2 h 30 min' },
]

/* ── Form state ── */
const form = ref({ service: '', expert: 'dispo', date: '', slot: '', nom: '', tel: '' })

const selectedService = computed(() =>
  services.find(s => s.id === form.value.service) || null
)

/* ── Date ── */
const minDate = new Date().toISOString().split('T')[0]

const formatDate = (d) => {
  if (!d) return ''
  const dt = new Date(d + 'T00:00:00')
  return dt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

/* ── Slots ── */
const slots = [
  { time: '09:00' }, { time: '10:00' }, { time: '11:00' },
  { time: '12:00', unavailable: true }, { time: '14:00' },
  { time: '15:00' }, { time: '16:00' }, { time: '17:00' },
]

/* ── SEO ── */
useHead({
  title: 'Réservation | Le Masculin',
  meta: [{ name: 'description', content: "Réservez votre prestation de prestige chez Le Masculin — coupe, rasage, soin." }],
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=DM+Mono:wght@300;400&display=swap');

.page {
  --cafe:       #6b4226;
  --cafe-l:     #9a6642;
  --cafe-p:     #e8ddd4;
  --cream:      #ffffff;
  --dark:       #1a1208;
  --ink:        #100c05;
  --bg-color:   #faf8f5;
  --border:     rgba(107,66,38,0.15);

  background: var(--bg-color);
  font-family: var(--mono);
  font-size: 13px;
  color: var(--dark);
  min-height: 100vh;
  position: relative;
  overflow-x: hidden;
}

/* Grain */
.grain {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: 0.03;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 256px 256px;
}

/* Layout */
.outer {
  padding: 48px 40px 80px;
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: center;
}
.shell {
  width: 100%;
  max-width: 1020px;
  display: grid;
  grid-template-columns: 320px 1fr;
  min-height: 580px;
  border: 1px solid var(--border);
  background: #ffffff;
  box-shadow: 0 20px 40px rgba(0,0,0,0.04);
}

/* LEFT PANEL */
.panel-left {
  background: var(--cafe-p);
  padding: 52px 40px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  overflow: hidden;
}
.watermark {
  position: absolute;
  bottom: -30px;
  left: -12px;
  font-family: var(--serif);
  font-size: 120px;
  font-style: italic;
  font-weight: 300;
  line-height: 0.85;
  color: rgba(26,18,8,0.03);
  letter-spacing: -0.04em;
  pointer-events: none;
  user-select: none;
}
.brand-tag {
  font-size: 8px;
  letter-spacing: 0.32em;
  text-transform: uppercase;
  color: rgba(26,18,8,0.6);
  margin-bottom: 24px;
}
.panel-title {
  font-family: var(--serif);
  font-size: 54px;
  font-weight: 300;
  line-height: 0.88;
  letter-spacing: -0.03em;
  color: var(--dark);
  margin-bottom: 20px;
}
.panel-title em { font-style: italic; }
.panel-sub {
  font-size: 11.5px;
  color: rgba(26,18,8,0.7);
  line-height: 1.8;
  font-style: italic;
  margin: 0;
}

/* Steps nav */
.steps {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 36px;
}
.step-item {
  display: flex;
  align-items: center;
  gap: 12px;
  opacity: 0.4;
  transition: opacity 0.35s;
}
.step-item.active { opacity: 1; }
.step-item.done   { opacity: 0.6; }
.step-marker {
  width: 26px;
  height: 26px;
  border: 1px solid rgba(26,18,8,0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 9px;
  letter-spacing: 0.05em;
  color: var(--dark);
  flex-shrink: 0;
  transition: background 0.3s, border-color 0.3s, color 0.3s;
}
.step-item.active .step-marker {
  background: var(--dark);
  border-color: var(--dark);
  color: #fff;
}
.step-item.done .step-marker {
  background: rgba(26,18,8,0.08);
}
.step-check { font-size: 11px; }
.step-label {
  font-size: 9px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: var(--dark);
}

/* Contact block */
.contact-sep {
  width: 28px;
  height: 1px;
  background: rgba(26,18,8,0.15);
  margin-bottom: 16px;
}
.contact-label {
  font-size: 8px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: rgba(26,18,8,0.5);
  margin: 0 0 8px;
}
.contact-tel {
  font-family: var(--serif);
  font-size: 20px;
  font-style: italic;
  font-weight: 300;
  color: var(--dark);
  margin: 0;
}

/* RIGHT PANEL */
.panel-right {
  background: #ffffff;
  padding: 52px 52px 48px;
  position: relative;
  overflow: hidden;
}
.top-accent {
  position: absolute;
  top: 0; left: 0; right: 0;
  height: 2px;
  background: linear-gradient(90deg, var(--cafe-l) 0%, transparent 70%);
}

/* Step section */
.step-section {
  display: flex;
  flex-direction: column;
  gap: 36px;
  animation: fadeUp 0.45s ease both;
}
@keyframes fadeUp {
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
}

/* Step transitions */
.step-enter-active, .step-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.step-enter-from { opacity: 0; transform: translateX(16px); }
.step-leave-to   { opacity: 0; transform: translateX(-16px); }

/* Step header */
.step-head {
  display: flex;
  align-items: flex-end;
  gap: 18px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border);
}
.step-num {
  font-family: var(--serif);
  font-size: 64px;
  font-weight: 300;
  line-height: 1;
  color: rgba(107,66,38,0.1);
  letter-spacing: -0.04em;
  flex-shrink: 0;
}
.step-eyebrow {
  font-size: 8px;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--cafe-l);
  margin: 0 0 6px;
}
.step-title {
  font-family: var(--serif);
  font-size: 28px;
  font-style: italic;
  font-weight: 300;
  color: var(--dark);
  margin: 0;
  letter-spacing: -0.01em;
}

/* Fields */
.field-group {
  display: flex;
  flex-direction: column;
  gap: 28px;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.field-label {
  font-size: 8px;
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: rgba(26,18,8,0.5);
}
.select-wrap {
  position: relative;
}
.select-arrow {
  position: absolute;
  right: 2px;
  top: 50%;
  transform: translateY(-50%);
  width: 0;
  height: 0;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-top: 5px solid var(--cafe-l);
  pointer-events: none;
}
.field-select, .field-input {
  width: 100%;
  background: transparent;
  border: none;
  border-bottom: 1px solid rgba(26,18,8,0.15);
  padding: 12px 0;
  color: var(--dark);
  font-family: var(--mono);
  font-size: 12.5px;
  outline: none;
  transition: border-color 0.25s;
  appearance: none;
  -webkit-appearance: none;
}
.field-select:focus,
.field-input:focus {
  border-bottom-color: var(--cafe);
}
.field-select option {
  background: #ffffff;
  color: var(--dark);
}
.field-input::placeholder {
  color: rgba(26,18,8,0.3);
}
input[type="date"]::-webkit-calendar-picker-indicator {
  opacity: 0.6;
  cursor: pointer;
}

/* Service card preview */
.service-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border: 1px solid var(--border);
  padding: 14px 18px;
  background: #fbfaf9;
}
.service-card-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.service-card-name {
  font-family: var(--serif);
  font-size: 16px;
  font-style: italic;
  font-weight: 300;
  color: var(--dark);
}
.service-card-duration {
  font-size: 9px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: rgba(107,66,38,0.8);
}
.service-card-price {
  font-family: var(--serif);
  font-size: 22px;
  font-weight: 300;
  font-style: italic;
  color: var(--cafe);
}

/* Slots */
.slots {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
.slot {
  padding: 11px 6px;
  border: 1px solid var(--border);
  text-align: center;
  font-family: var(--mono);
  font-size: 11px;
  cursor: pointer;
  transition: border-color 0.2s, background 0.2s, color 0.2s;
  color: rgba(26,18,8,0.6);
  background: transparent;
  letter-spacing: 0.05em;
}
.slot:not(.off):not(.sel):hover {
  border-color: var(--cafe);
  color: var(--dark);
}
.slot.sel {
  border-color: var(--cafe);
  background: var(--cafe);
  color: #fff;
}
.slot.off {
  opacity: 0.3;
  cursor: not-allowed;
  text-decoration: line-through;
}

/* Recap */
.recap {
  border: 1px solid var(--border);
  padding: 20px 22px;
  background: #fbfaf9;
}
.recap-label {
  font-size: 8px;
  letter-spacing: 0.3em;
  text-transform: uppercase;
  color: rgba(107,66,38,0.8);
  margin: 0 0 16px;
}
.recap-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px 24px;
}
.recap-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.recap-key {
  font-size: 8px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: rgba(26,18,8,0.5);
}
.recap-val {
  font-family: var(--serif);
  font-size: 15px;
  font-style: italic;
  font-weight: 300;
  color: var(--dark);
}
.recap-val.accent {
  color: var(--cafe);
  font-size: 18px;
}

/* Nav buttons */
.step-nav {
  display: flex;
  justify-content: flex-end;
}
.step-nav.two {
  justify-content: space-between;
}
.btn-next, .btn-confirm, .btn-back, .btn-home {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  font-family: var(--mono);
  font-size: 9px;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  cursor: pointer;
  transition: gap 0.25s, background 0.25s, border-color 0.25s, color 0.25s;
  text-decoration: none;
}
.btn-next, .btn-confirm {
  border: 1px solid var(--cafe);
  padding: 14px 28px;
  color: var(--cafe);
  background: transparent;
}
.btn-next:hover:not(:disabled),
.btn-confirm:hover:not(:disabled) {
  background: var(--cafe);
  border-color: var(--cafe);
  color: #fff;
  gap: 18px;
}
.btn-next:disabled,
.btn-confirm:disabled {
  opacity: 0.3;
  border-color: var(--border);
  color: rgba(26,18,8,0.4);
  cursor: not-allowed;
}
.btn-back {
  border: none;
  padding: 14px 0;
  color: rgba(26,18,8,0.5);
  background: transparent;
}
.btn-back:hover { color: var(--dark); gap: 16px; }
.btn-arrow { font-size: 15px; transition: transform 0.25s; }
.btn-next:hover .btn-arrow,
.btn-confirm:hover .btn-arrow { transform: translateX(4px); }
.btn-back:hover .btn-arrow    { transform: translateX(-4px); }

/* Success */
.success-section {
  align-items: center;
  text-align: center;
  padding: 48px 0;
  gap: 20px;
}
.success-icon {
  width: 56px;
  height: 56px;
  border: 1px solid var(--cafe);
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--cafe);
  margin-bottom: 8px;
}
.success-title {
  font-family: var(--serif);
  font-size: 36px;
  font-style: italic;
  font-weight: 300;
  color: var(--dark);
  margin: 0;
}
.success-sub {
  font-size: 12px;
  color: rgba(26,18,8,0.7);
  line-height: 1.8;
  margin: 0;
}
.btn-home {
  border: 1px solid var(--cafe);
  padding: 13px 26px;
  color: var(--cafe);
  margin-top: 12px;
}
.btn-home:hover {
  background: var(--cafe);
  border-color: var(--cafe);
  color: #fff;
  gap: 18px;
}

/* Responsive */
@media (max-width: 768px) {
  .outer { padding: 24px 16px 60px; }
  .shell { grid-template-columns: 1fr; }
  .panel-left { padding: 36px 28px 32px; }
  .panel-title { font-size: 42px; }
  .watermark { display: none; }
  .steps { display: none; }
  .panel-right { padding: 36px 28px 40px; }
  .slots { grid-template-columns: repeat(4, 1fr); }
  .recap-grid { grid-template-columns: 1fr; }
}
@media (max-width: 400px) {
  .slots { grid-template-columns: repeat(2, 1fr); }
}
</style>
