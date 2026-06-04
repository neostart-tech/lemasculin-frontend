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
          <Transition name="step" mode="out-in">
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
                  <Select 
                    id="service" 
                    v-model="form.service" 
                    :options="services" 
                    optionLabel="label" 
                    optionValue="id" 
                    placeholder="Choisir une prestation…" 
                    class="w-full"
                  />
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
                  <DatePicker 
                    id="date" 
                    v-model="form.date" 
                    :minDate="minDate" 
                    dateFormat="dd/mm/yy" 
                    showIcon 
                    fluid 
                    placeholder="Sélectionnez une date" 
                  />
                </div>

                <div class="field">
                  <p class="field-label">Créneau horaire</p>
                  <div class="slots" v-if="!isLoadingSlots && slots.length > 0">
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
                  <div v-else-if="isLoadingSlots" class="text-[10px] uppercase tracking-widest text-gray-400 py-4">
                    Recherche des disponibilités...
                  </div>
                  <div v-else-if="!isLoadingSlots && form.date" class="text-[10px] uppercase tracking-widest text-[#6b4226] py-4">
                    Aucun créneau disponible pour cette date.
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
          <Transition name="step" mode="out-in">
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
                  <InputText 
                    id="nom" 
                    v-model="form.nom" 
                    placeholder="Jean Dupont" 
                    class="w-full" 
                  />
                </div>
                <div class="field">
                  <label class="field-label" for="tel">Téléphone</label>
                  <InputText 
                    id="tel" 
                    v-model="form.tel" 
                    placeholder="+228 90 00 00 00" 
                    class="w-full" 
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
                  :disabled="!form.nom || !form.tel || isSubmitting"
                >
                  <span v-if="isSubmitting">Enregistrement...</span>
                  <span v-else>Confirmer ma session</span>
                  <span v-if="!isSubmitting" class="btn-arrow">→</span>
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
                Veuillez télécharger votre reçu et le présenter à la caisse.
              </p>
              
              <div class="flex flex-col sm:flex-row gap-4 justify-center mt-8">
                <button @click="downloadReceipt" class="px-6 py-3 bg-[#1a1208] text-white uppercase tracking-widest text-[10px] font-bold hover:bg-[#9a6642] transition-colors flex items-center justify-center gap-2">
                  <Icon name="lucide:download" class="w-4 h-4" /> Télécharger mon Reçu
                </button>
                <NuxtLink to="/" class="px-6 py-3 border border-[#1a1208] text-[#1a1208] uppercase tracking-widest text-[10px] font-bold hover:bg-[#faf8f5] transition-colors flex items-center justify-center gap-2">
                  <span>Retour à l'accueil</span>
                </NuxtLink>
              </div>
            </section>
          </Transition>

        </div>
      </div>
    </div>

    <!-- Le modèle de reçu caché (hors écran) -->
    <div style="display:none;">
      <div ref="receiptTemplate" class="p-8 bg-white text-[#1a1208] font-montserrat w-[400px]">
        <div class="text-center border-b border-[#e8ddd4] pb-6 mb-6">
          <h1 class="font-serif italic font-bold text-3xl mb-2">Le Masculin</h1>
          <p class="text-xs uppercase tracking-widest text-[#9a6642] font-bold">Reçu de Réservation</p>
        </div>
        
        <div class="space-y-4 mb-8">
          <p class="text-sm"><strong>Réf :</strong> RES-{{ savedReservation?.id || 'XXX' }}</p>
          <p class="text-sm"><strong>Client :</strong> {{ form.nom }}</p>
          <p class="text-sm"><strong>Téléphone :</strong> {{ form.tel }}</p>
          <p class="text-sm"><strong>Prestation :</strong> {{ selectedService?.label || '' }}</p>
          <p class="text-sm"><strong>Date :</strong> {{ formatDate(form.date) }}</p>
          <p class="text-sm"><strong>Heure :</strong> {{ form.slot }}</p>
        </div>
        
        <div class="flex justify-center border-t border-[#e8ddd4] pt-6">
          <img v-if="savedReservation" :src="`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=RES-${savedReservation.id}`" alt="QR Code" class="w-32 h-32" />
        </div>
        <p class="text-center text-[10px] text-gray-500 mt-4 italic">Veuillez présenter ce code à la caisse.</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import Breadcrumb from '@/components/layout/Breadcrumb.vue'
import { useServiceStore } from '~/stores/service'
import { useNuxtApp } from '#app'

/* ── Steps ── */
const steps = ['Prestation', 'Date & Créneau', 'Coordonnées']
const currentStep = ref(0)
const isSubmitting = ref(false)
const savedReservation = ref(null)
const receiptTemplate = ref(null)

const nextStep = () => { if (currentStep.value < 3) currentStep.value++ }
const prevStep = () => { if (currentStep.value > 0) currentStep.value-- }

const submit = async () => { 
  if (isSubmitting.value) return;
  isSubmitting.value = true;
  try {
    const { $axios } = useNuxtApp();
    
    let formattedDate = '';
    if (form.value.date) {
      const d = new Date(form.value.date);
      formattedDate = d.toLocaleDateString('en-CA');
    }

    const res = await $axios.post('/public/reservations', {
      service_id: form.value.service,
      date: formattedDate,
      time: form.value.slot,
      nom: form.value.nom,
      tel: form.value.tel
    });
    savedReservation.value = res.data;
    currentStep.value = 3; // Success page
  } catch(e) {
    console.error(e);
    if (import.meta.client) {
      const toastr = (await import('toastr')).default;
      const errorMsg = e.response?.data?.message || "Une erreur est survenue lors de l'enregistrement de votre réservation.";
      toastr.error(errorMsg, "Erreur");
    }
  } finally {
    isSubmitting.value = false;
  }
}

const downloadReceipt = async () => {
  if (!import.meta.client) return;
  
  if (!window.html2pdf) {
    await new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
      script.onload = resolve;
      document.head.appendChild(script);
    });
  }
  
  const element = receiptTemplate.value;
  element.parentElement.style.display = 'block';
  
  const opt = {
    margin:       10,
    filename:     `recu-reservation-RES-${savedReservation.value?.id || 'ref'}.pdf`,
    image:        { type: 'jpeg', quality: 0.98 },
    html2canvas:  { scale: 2 },
    jsPDF:        { unit: 'mm', format: 'a6', orientation: 'portrait' }
  };
  
  window.html2pdf().from(element).set(opt).save().then(() => {
    element.parentElement.style.display = 'none';
  });
};

/* ── Services ── */
const serviceStore = useServiceStore()

onMounted(() => {
  if (serviceStore.services.length === 0) {
    serviceStore.fetchServices()
  }
})

const defaultServices = [
  { id: 'coupe-sig',    label: 'Coupe Signature',       price: '15.000 FCFA', duration: '1 h' },
  { id: 'barbe-imp',    label: 'Barbe Impériale',       price: '12.000 FCFA', duration: '45 min' }
];

const services = computed(() => {
  const list = serviceStore.services.filter(s => s.is_active !== false);
  if (list.length === 0 && !serviceStore.loading) {
    return defaultServices;
  }
  return list.map(s => ({
    id: s.id,
    label: s.name,
    price: s.price + ' FCFA',
    duration: s.duration_minutes ? `${s.duration_minutes} min` : '45 min'
  }))
})

/* ── Form state ── */
const form = ref({ service: '', date: null, slot: '', nom: '', tel: '' })

const selectedService = computed(() =>
  services.value.find(s => s.id === form.value.service) || null
)

/* ── Date ── */
const minDate = new Date()

const formatDate = (d) => {
  if (!d) return ''
  const dt = new Date(d)
  return dt.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

/* ── Slots ── */
const slots = ref([])
const isLoadingSlots = ref(false)

const fetchSlots = async () => {
  if (!form.value.service || !form.value.date) return;
  isLoadingSlots.value = true;
  form.value.slot = ''; // Reset selection
  try {
    const { $axios } = useNuxtApp();
    const res = await $axios.get('/public/slots', {
      params: {
        date: form.value.date,
        service_id: form.value.service
      }
    });
    slots.value = res.data;
  } catch (err) {
    console.error('Erreur chargement créneaux', err);
    slots.value = [];
  } finally {
    isLoadingSlots.value = false;
  }
}

watch(() => form.value.date, () => {
  fetchSlots();
});
watch(() => form.value.service, () => {
  fetchSlots();
});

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
