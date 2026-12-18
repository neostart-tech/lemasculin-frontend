<script setup lang="ts">
import { OrderApiError, useOrderApi } from '~/services/order-api'
import { takePaymentToken } from '~/utils/paymentToken'

/**
 * Page de retour GÉNÉRIQUE de l'agrégateur de paiement (utile s'il n'accepte qu'une seule adresse de retour pour toutes les commandes).
 * L'agrégateur ajoute un jeton : /paiement/retour?token=…  La page le retire de l'adresse, le donne au serveur (qui le vérifie auprès de
 * l'agrégateur et retrouve la commande), puis ouvre la page de cette commande. Si l'agrégateur accepte une adresse par commande, on utilise
 * plutôt /mon-espace/commandes/{id}?paiement=retour, qui lit le jeton de la même façon.
 * En vrai comme en démonstration : cette page ne décide jamais qu'un paiement est réussi.
 */
definePageMeta({ middleware: 'client-area' })
useSeoMeta({ title: 'Retour de paiement', robots: 'noindex' })

const route = useRoute()
const router = useRouter()
const { verifyPayment } = useOrderApi()

const state = ref<'checking' | 'failed'>('checking')
const message = ref('')

const HELP = 'Ne payez pas une seconde fois : la confirmation arrive en général sous quelques minutes. Si votre compte a été débité, contactez le salon.'

onMounted(async () => {
  const { token, rest } = takePaymentToken(route.query)
  // Le jeton quitte l'adresse tout de suite.
  await router.replace({ path: route.path, query: rest })

  if (!token) {
    state.value = 'failed'
    message.value = `Ce lien de retour est incomplet. ${HELP}`
    return
  }

  try {
    const order = await verifyPayment({ token })
    await navigateTo({ path: `/mon-espace/commandes/${order.id}`, query: { paiement: 'retour' } }, { replace: true })
  } catch (error) {
    state.value = 'failed'
    message.value = error instanceof OrderApiError && (error.status === 422 || error.status === 404)
      ? `Ce lien de paiement n’est pas valide ou a déjà servi. ${HELP}`
      : `Nous n’avons pas pu vérifier votre paiement pour le moment. ${HELP}`
  }
})
</script>

<template>
  <section class="acc-page">
    <div class="container">
      <p v-if="state === 'checking'" class="acc-loading" role="status">Vérification de votre paiement…</p>

      <div v-else class="acc-error-card" role="alert" data-testid="pay-return-error">
        <p>{{ message }}</p>
        <NuxtLink to="/mon-espace/commandes" class="button button-primary">Voir mes commandes</NuxtLink>
      </div>
    </div>
  </section>
</template>
