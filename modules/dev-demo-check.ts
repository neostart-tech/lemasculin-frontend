import { defineNuxtModule, useLogger } from '@nuxt/kit'
import { resolveAdminBase } from '../app/utils/adminPath'
import { MOCK_STAFF_ACCOUNTS, MOCK_STAFF_DIRECTION, MOCK_STAFF_PASSWORD } from '../app/utils/mockStaff'

/**
 * Petit message au démarrage de `npm run dev` (jamais en production) : dit si le mode démonstration est actif,
 * donne l'adresse de l'administration et les comptes d'essai. Évite l'impasse « ça ne se connecte pas » :
 * sans serveur et sans NUXT_PUBLIC_ADMIN_MOCK=true, aucune connexion ne peut marcher.
 */
export default defineNuxtModule({
  meta: { name: 'dev-demo-check' },
  setup(_options, nuxt) {
    if (!nuxt.options.dev) return

    const logger = useLogger('démo')

    nuxt.hook('listen', (_server: unknown, listener: { url?: string }) => {
      const site = String(listener?.url || 'http://localhost:3000/').replace(/\/$/, '')
      const mock = process.env.NUXT_PUBLIC_ADMIN_MOCK === 'true'
      const base = resolveAdminBase(process.env.NUXT_PUBLIC_ADMIN_PATH)

      if (!mock) {
        logger.warn([
          'Mode démonstration INACTIF : NUXT_PUBLIC_ADMIN_MOCK n’est pas « true » dans le fichier .env.',
          '  → Sans serveur (API), la connexion, l’admin, la boutique et les messages ne peuvent pas marcher.',
          '  → Pour essayer sans serveur : copiez .env.demo en .env (PowerShell : Copy-Item .env.demo .env -Force), puis relancez npm run dev.',
          '  → Avec le vrai serveur : laissez ce réglage tel quel et renseignez NUXT_PUBLIC_API_BASE_URL.'
        ].join('\n'))
        return
      }

      const direction = MOCK_STAFF_DIRECTION.email
      const accounts = MOCK_STAFF_ACCOUNTS.map(account => `${account.email} (${account.superAdmin ? 'super admin' : account.role === 'admin' ? 'gérant' : 'employé'})`).join(' · ')

      logger.success([
        'Mode démonstration actif (aucun serveur nécessaire).',
        `  Administration : ${site}${base}`,
        `  Comptes d’essai, mot de passe ${MOCK_STAFF_PASSWORD} : ${accounts}`,
        `  Compte à plusieurs salons (écran « Quel salon ouvrir ? ») : ${direction}`,
        '  Les comptes de clients créés sur le site restent dans le navigateur de CE site (une autre adresse ou un autre port = d’autres comptes).'
      ].join('\n'))
    })
  }
})
