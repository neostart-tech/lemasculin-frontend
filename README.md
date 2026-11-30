# Le Masculin — site public + administration (frontend)

Nuxt 4 / Vue 3 / TypeScript strict. **Frontend seulement** : le back est fait par un collègue, les contrats d'API sont des propositions à valider (mêmes routes que le Brief back de Sab : `/public/…`, `/me/…`, `/admin/…`).

Ce projet reprend le code et les fonctionnalités de Sab Esthétique avec l'habillage du Masculin (charte commune : polices Bodoni Moda + Jost, boutons arrondis, mêmes tailles, espacements et grille ; couleurs noir, brun et bronze).

## Démarrer

```bash
npm install
cp .env.example .env
NUXT_PUBLIC_ADMIN_MOCK=true npm run dev   # mode démonstration, sans back
```

Puis http://localhost:3000 (site) et http://localhost:3000/admin (connexion de l'équipe : voir `LISEZMOI-ADMIN.md`).

## Contrôles

```bash
npx nuxt typecheck
NUXT_PUBLIC_ADMIN_MOCK=true npx nuxt build
```

Aucune coordonnée (adresse, téléphone, WhatsApp, e-mail, réseaux) n'est écrite dans le code : le gérant les saisit dans « Infos du site ».
