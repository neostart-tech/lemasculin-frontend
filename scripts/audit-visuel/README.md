# Contrôle visuel de toutes les pages

Un seul script qui passe sur **toutes** les pages du site public et de l'admin, à plusieurs largeurs
(ordinateur, portable 1280 px, téléphone 390 px) et vérifie les mêmes règles partout :

| Règle | Ce qui est vérifié |
|---|---|
| Titres h1 | une seule taille par largeur d'écran |
| Titres h2 | site : 2 tailles au plus (section / carte) ; admin : une taille pour les cartes, une pour les messages |
| Polices | uniquement Bodoni Moda et Jost |
| Débordement | aucune page ne déborde sur le côté |
| Console | aucune erreur JavaScript |
| Champs côte à côte | même hauteur, alignés en haut |
| Boutons des formulaires | jamais collés entre eux ni au bloc du dessus |
| Bords des cadres | aucun champ ou bouton à moins de 8 px du bord de son cadre |

## Lancer

```bash
pip install playwright && playwright install chromium
NUXT_PUBLIC_ADMIN_MOCK=true npx nuxt build
PORT=3061 NUXT_PUBLIC_ADMIN_MOCK=true node .output/server/index.mjs &
python3 scripts/audit-visuel/audit_visuel.py
```

Une ligne `OK` ou `ÉCHEC` par règle, puis les pages en cause. Code de sortie 1 s'il y a un échec.
Variables facultatives : `MASC_URL` (autre adresse du site), `CHROME` (chemin d'un Chrome déjà installé).

## Contrôle de la grille invisible

`audit_grille.py` vérifie que les cadres du site public tombent bien sur la grille de 12 colonnes
(`app/assets/css/grid.css`) : chaque cadre doit occuper des colonnes entières.

```bash
python3 scripts/audit-visuel/audit_grille.py          # 1440 px
python3 scripts/audit-visuel/audit_grille.py 1024     # autre largeur
SAB_MAX=30 python3 scripts/audit-visuel/audit_grille.py   # liste plus de cadres fautifs
```

Dernier résultat (v6, 29 nov.) : 40 cadres sur 40 alignés à 390, 768 et 1440 px.

## Pages des commandes (v6 / v22)

Le script parcourt aussi `/mon-espace/commandes`, `/mon-espace/commandes/1` et `/3`, `/paiement/2`,
`<admin>/commandes` et `<admin>/commandes/1` (`<admin>` = `NUXT_PUBLIC_ADMIN_PATH`, par défaut `/masculin/administrateur` ; les scripts le lisent dans la variable `ADMIN_BASE`). Les commandes d'exemple viennent de `seed_client.py`
(`orders_data`, `orders_init_script`) ; la page `/paiement/…` n'existe qu'en mode démonstration.

## Page Club et commandes de l'équipe (v7 / v23)

Le script parcourt aussi `/club` (page commune aux deux sites). Les commandes d'exemple de `seed_client.py` portent maintenant `staff_id` et `staff_name`
(une commande attribuée, une payée sans personne) pour essayer la vue de l'employé. Le parcours fonctionnel de ce lot est `/tmp/test_v7.py` (53 contrôles ; non livré dans le zip).

## Limites

- Les pages « modifier » (`<admin>/soins/12`…) et les états vides ne sont pas toutes parcourues : ajouter les adresses dans `ADMIN` si besoin.
- Il contrôle la mise en page, pas le contenu ni les couleurs (voir `contrast.py` côté tests si besoin).
- Il ne remplace pas un coup d'œil sur un vrai téléphone (iPhone/Safari) ni sur le vrai serveur.
