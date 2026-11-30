<script setup lang="ts">
import { readLoginIdentifier } from '~/utils/account'
import { defaultLanding, safeInternalRedirect } from '~/utils/safeRedirect'

// Page de connexion, pour les clients (/connexion) et pour l'équipe (/admin/connexion) : même formulaire, même route d'API (POST /auth/login).
// Un seul champ pour l'identifiant : adresse e-mail OU numéro de téléphone (un « @ » = e-mail, sinon numéro).
// C'est le rôle renvoyé par le serveur qui décide de la page d'arrivée ; la page « équipe » ne fait que le dire clairement et ne propose pas de créer un compte.
const props = defineProps<{ team?: boolean }>()

const route = useRoute()
const router = useRouter()

const {
  user,
  loading,
  errorMessage,
  isAuthenticated,
  isStaff,
  needsSalonChoice,
  salons,
  initialize,
  login,
  logout,
  chooseSalon
} = useAuth()
const config = useRuntimeConfig()

const form = reactive({
  identifier: '',
  password: ''
})
const identifierError = ref('')
const passwordError = ref('')

watch(() => form.identifier, () => { identifierError.value = '' })
watch(() => form.password, () => { passwordError.value = '' })

// Page demandée avant la connexion (ex. /panier, ou /admin/rendez-vous pour l'équipe) ; sinon la page d'accueil de son rôle.
// Sur la page « équipe », seule une page de l'administration est acceptée.
const requestedPath = computed(() => {
  const path = safeInternalRedirect(route.query.redirect)
  return props.team && !(path === '/admin' || path.startsWith('/admin/')) ? '' : path
})
const linkQuery = computed(() => (requestedPath.value && !props.team ? { redirect: requestedPath.value } : {}))

// Page où l'on arrive après la connexion : celle demandée, sinon l'accueil de son rôle (jamais une page de connexion, pour ne pas tourner en rond).
const loginPaths = ['/connexion', '/admin/connexion']
const landing = computed(() => {
  const wanted = requestedPath.value.split(/[?#]/)[0] ?? ''
  return requestedPath.value && !loginPaths.includes(wanted) ? requestedPath.value : defaultLanding(user.value?.role)
})

// Entre la connexion réussie et l'arrivée sur la nouvelle page, on garde le formulaire à l'écran (bouton « Connexion en cours... »)
// au lieu d'afficher une page intermédiaire avec deux boutons.
const redirecting = ref(false)

async function enter() {
  redirecting.value = true
  try {
    await router.push(landing.value)
  } finally {
    redirecting.value = false
  }
}

// Compte de client qui se connecte sur la page de l'équipe : on le lui dit, sans le déconnecter.
const notTeam = computed(() => Boolean(props.team) && isAuthenticated.value && !isStaff.value)

// Une personne de l'équipe déjà connecté n'a rien à faire ici : elle est envoyée tout de suite vers l'administration.
const session = computed(() => isAuthenticated.value && !isStaff.value && !redirecting.value)

// L'état de la session peut arriver après l'affichage de la page (avec le vrai serveur, il faut d'abord demander « qui suis-je ? ») :
// on surveille donc le changement, au lieu de regarder une seule fois.
// Un compte qui gère plusieurs salons (ex. Sab et Le Masculin) doit d'abord choisir lequel ouvrir : il reste ici, sur l'écran « Quel salon ouvrir ? ».
const choosing = computed(() => Boolean(props.team) && isAuthenticated.value && isStaff.value && needsSalonChoice.value)

watch(
  () => import.meta.client && isAuthenticated.value && isStaff.value && !needsSalonChoice.value,
  (ready) => {
    if (ready && !redirecting.value) void enter()
  },
  { immediate: true }
)

onMounted(() => {
  errorMessage.value = ''
  void initialize()
})

async function submit() {
  if (loading.value) return
  errorMessage.value = ''

  const { identifier, error } = readLoginIdentifier(form.identifier)
  identifierError.value = error
  passwordError.value = form.password ? '' : 'Écrivez votre mot de passe.'
  if (!identifier || passwordError.value) return

  // Dès l'envoi : le formulaire reste à l'écran jusqu'à l'arrivée sur la nouvelle page (sinon la page « Bonjour » apparaît un instant).
  redirecting.value = true
  const success = await login(identifier, form.password)

  if (success && props.team && isStaff.value && needsSalonChoice.value) {
    // Plusieurs salons : on affiche les cartes (le choix fait entrer dans l'administration, voir la surveillance plus haut).
    redirecting.value = false
  } else if (success && (!props.team || isStaff.value)) {
    await enter()
  } else {
    redirecting.value = false
  }
}

async function disconnect() {
  await logout()
}

const title = computed(() => {
  if (choosing.value) return 'Quel salon ouvrir ?'
  if (session.value) return `Bonjour ${user.value?.name ?? ''}`.trim()
  return props.team ? 'Espace équipe' : 'Se connecter'
})

const eyebrow = computed(() => (props.team ? 'Administration' : 'Espace client'))

const points = computed(() => (choosing.value
  ? []
  : props.team
    ? ['Les rendez-vous et le planning', 'Les clients et leurs passages', 'Le stock des produits']
    : undefined))
</script>

<template>
  <AuthStage
    :title="title"
    :eyebrow="eyebrow"
    :points="points"
    :note="team ? 'Espace réservé à l’équipe du salon.' : undefined"
    :large="team"
  >
    <template #lead>
      <template v-if="choosing">
        Votre compte gère plusieurs salons. Ouvrez celui que vous voulez ; vous pourrez en changer à tout moment depuis le menu de l’administration, sans vous reconnecter.
      </template>
      <template v-else-if="notTeam">
        Ce compte est celui d’un client : il n’ouvre pas l’administration. Vous pouvez retrouver vos rendez-vous et vos factures dans votre espace.
      </template>
      <template v-else-if="session">
        Vous êtes connecté. Retrouvez vos rendez-vous, vos factures et vos avantages dans votre espace.
      </template>
      <template v-else-if="team">
        Réservé au gérant et aux employés du salon. Connectez-vous avec l’adresse e-mail ou le numéro de téléphone de votre compte.
      </template>
      <template v-else>
        Connectez-vous avec votre e-mail ou votre numéro pour suivre vos rendez-vous, retrouver vos factures et commander dans la boutique.
      </template>
    </template>

    <div v-if="choosing" class="sc-wrap">
      <AccountSalonChooser
        :salons="salons"
        :current-slug="String(config.public.salonSlug)"
        @enter="chooseSalon"
      />
    </div>

    <div v-else-if="session" class="login-actions">
      <NuxtLink
        to="/mon-espace"
        class="button button-primary login-primary-action"
      >
        Aller à Mon espace
      </NuxtLink>

      <button
        type="button"
        class="button button-secondary"
        :disabled="loading"
        @click="disconnect"
      >
        {{ loading ? 'Déconnexion...' : 'Se déconnecter' }}
      </button>
    </div>

    <form
      v-else
      class="login-form"
      novalidate
      @submit.prevent="submit"
    >
      <AccountField
        id="login-identifier"
        v-model="form.identifier"
        label="Adresse e-mail ou numéro de téléphone"
        name="username"
        autocomplete="username"
        autocapitalize="none"
        :spellcheck="false"
        :error="identifierError"
      />

      <AccountField
        id="login-password"
        v-model="form.password"
        label="Mot de passe"
        name="password"
        type="password"
        autocomplete="current-password"
        :error="passwordError"
      />

      <p
        v-if="errorMessage"
        class="form-message error-message"
        role="alert"
      >
        {{ errorMessage }}
      </p>

      <button
        type="submit"
        class="login-submit-button"
        :disabled="loading || redirecting"
      >
        <span>
          {{ loading || redirecting ? 'Connexion en cours...' : 'Se connecter' }}
        </span>
      </button>

      <p class="login-links">
        <NuxtLink :to="{ path: '/mot-de-passe-oublie', query: linkQuery }" class="login-link">Mot de passe oublié ?</NuxtLink>
        <NuxtLink v-if="!team" :to="{ path: '/inscription', query: linkQuery }" class="login-link">Créer un compte</NuxtLink>
      </p>
    </form>
  </AuthStage>
</template>
