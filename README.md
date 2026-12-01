# Le Masculin — site public + administration (frontend)

Nuxt 4 / Vue 3 / TypeScript strict. **Frontend seulement** : le back est fait par un collègue, les contrats d'API sont des propositions à valider (mêmes routes que le Brief back de Sab : `/public/…`, `/me/…`, `/admin/…`).

Ce projet reprend le code et les fonctionnalités de Sab Esthétique avec l'habillage du Masculin (charte commune : polices Bodoni Moda + Jost, boutons arrondis, mêmes tailles, espacements et grille ; couleurs noir, brun et bronze).

## Démarrer

```powershell
npm install
Copy-Item .env.demo .env -Force      # mode démonstration, sans back (Mac / Linux : cp .env.demo .env)
npm run dev
```

Puis http://localhost:3000 (site) et http://localhost:3000/masculin/administrateur (connexion de l'équipe : voir `LISEZMOI-ADMIN.md`).
Avec le vrai serveur : partir de `.env.example` (mode démonstration coupé) et renseigner `NUXT_PUBLIC_API_BASE_URL`.

## Contrôles

```bash
npx nuxt typecheck
NUXT_PUBLIC_ADMIN_MOCK=true npx nuxt build
```

Aucune coordonnée (adresse, téléphone, WhatsApp, e-mail, réseaux) n'est écrite dans le code : le gérant les saisit dans « Infos du site ».
