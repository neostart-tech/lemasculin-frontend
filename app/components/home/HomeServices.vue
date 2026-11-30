<script setup lang="ts">
import type { Service } from '~/types/service'

const { services } = useServiceCatalog()

// Six soins au plus, comme sur le site actuel : trois à gauche, trois à droite de la photo (une seule colonne sur téléphone).
const shown = computed<Service[]>(() => services.value.filter((service: Service) => service.isActive).slice(0, 6))
const left = computed(() => shown.value.slice(0, 3))
const right = computed(() => shown.value.slice(3, 6))

function number(service: Service) {
  return String(shown.value.indexOf(service) + 1).padStart(2, '0')
}
</script>

<template>
  <section v-if="shown.length" id="soins" class="sx-section mh-services">
    <div class="container">
      <div class="sx-head mh-head-center">
        <p class="eyebrow">Savoir-faire et excellence</p>
        <h2>Nos <em>services</em></h2>
        <p>L’art du grooming masculin d’exception. Découvrez nos rituels de soins sur-mesure conçus pour l’homme moderne.</p>
      </div>

      <div class="mh-services-grid">
        <ul class="mh-service-col mh-service-col--left">
          <li v-for="service in left" :key="service.slug">
            <NuxtLink :to="{ path: '/reservation', query: { service: service.slug } }">
              <span class="mh-service-num" aria-hidden="true">{{ number(service) }}</span>
              <strong>{{ service.name }}</strong>
              <span>{{ service.description }}</span>
            </NuxtLink>
          </li>
        </ul>

        <div class="mh-service-photo">
          <img
            src="/images/masculin/fauteuils-1320.webp"
            width="1320"
            height="486"
            alt="Postes de coiffure du salon Le Masculin"
            loading="lazy"
          >
        </div>

        <ul class="mh-service-col mh-service-col--right">
          <li v-for="service in right" :key="service.slug">
            <NuxtLink :to="{ path: '/reservation', query: { service: service.slug } }">
              <span class="mh-service-num" aria-hidden="true">{{ number(service) }}</span>
              <strong>{{ service.name }}</strong>
              <span>{{ service.description }}</span>
            </NuxtLink>
          </li>
        </ul>
      </div>

      <p class="mh-services-more">
        <NuxtLink to="/services" class="text-link">Voir tous les services</NuxtLink>
      </p>
    </div>
  </section>
</template>
