<script setup lang="ts">
// Les abonnements (forfaits de séances) affichés sur le site : ceux que le gérant choisit dans l'admin (aucune limite de nombre).
// Sans forfait à afficher, la section n'apparaît pas : le site n'invente ni forfait ni prix.
const { packages } = usePublicPackages()
const { whatsappUrl } = useSiteInfo()

function requestLink(name: string): string {
  const message = `Bonjour, je souhaite souscrire à l’abonnement « ${name} ». Pouvez-vous m’indiquer comment faire ?`
  return `${whatsappUrl.value}?text=${encodeURIComponent(message)}`
}
</script>

<template>
  <section v-if="packages.length" id="abonnements" class="sx-section sx-packs" aria-labelledby="sx-packs-title">
    <div class="container">
      <div class="sx-head">
        <p class="eyebrow">Nos abonnements</p>
        <h2 id="sx-packs-title">Plusieurs séances, <em>à votre rythme.</em></h2>
        <p>Réservez vos séances en une fois et profitez-en pendant toute la durée de validité de l’abonnement.</p>
      </div>

      <ul class="sx-packs-list" :class="{ 'is-single': packages.length === 1, 'is-four': packages.length === 4 }">
        <li v-for="item in packages" :key="item.id" class="sx-pack">
          <p class="sx-pack-meta">{{ sessionsCountLabel(item.sessions) }} · valable {{ validityLabel(item.validity_days) }}</p>
          <h3>{{ item.name }}</h3>
          <p v-if="item.description" class="sx-pack-text">{{ item.description }}</p>

          <ul v-if="item.services.length" class="sx-pack-services" aria-label="Soins compris">
            <li v-for="service in item.services" :key="service">{{ service }}</li>
          </ul>

          <p class="sx-pack-price">
            <template v-if="item.price">{{ formatFcfa(item.price) }}</template>
            <template v-else>Prix : nous contacter</template>
          </p>

          <a
            v-if="whatsappUrl"
            class="button button-primary button-animated"
            :href="requestLink(item.name)"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span>Demander cet abonnement</span>
            <span aria-hidden="true">→</span>
          </a>
          <NuxtLink v-else to="/contact" class="button button-primary button-animated">
            <span>Nous contacter</span>
            <span aria-hidden="true">→</span>
          </NuxtLink>
        </li>
      </ul>
    </div>
  </section>
</template>
