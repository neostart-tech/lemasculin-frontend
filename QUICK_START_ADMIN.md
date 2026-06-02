# 🚀 Guide Rapide - Dashboard Admin Le Masculin

## Démarrage Rapide

### 1. Accéder au Dashboard
```
http://localhost:3000/admin
```

### 2. Navigation Principale

#### Sidebar (Menu Gauche)
- **Logo:** Cliquez pour revenir au tableau de bord
- **Sections:** Organisées par catégorie
- **Badges:** Indicateurs de notifications

#### Topbar (Barre Supérieure)
- **Menu Mobile:** Toggle sur petits écrans
- **Recherche:** Recherche globale
- **Notifications:** Alertes système
- **Profil:** Paramètres utilisateur

---

## 📊 Tableau de Bord

### Statistiques Clés
- **Commandes:** Nombre total et tendance
- **Revenus:** Total et évolution
- **Clients:** Base de données
- **Produits:** Catalogue

### Graphiques
- Revenus sur 7 jours
- Produits populaires
- Commandes récentes

### Actions Rapides
- Ajouter un produit
- Traiter les commandes
- Gérer les services
- Voir les réservations

---

## 🛒 Gestion des Commandes

### Voir les Commandes
1. Cliquez sur **Commandes** dans le sidebar
2. Utilisez la barre de recherche pour trouver une commande
3. Filtrez par statut

### Modifier le Statut
1. Cliquez sur le dropdown du statut
2. Sélectionnez le nouveau statut
3. Le changement est automatique

### Voir les Détails
1. Cliquez sur l'icône **Voir** (👁️)
2. Une modale affiche tous les détails
3. Informations client et articles

---

## 👥 Gestion des Clients

### Ajouter un Client
1. Cliquez sur **Ajouter un Client**
2. Remplissez le formulaire
3. Cliquez sur **Ajouter**

### Rechercher un Client
1. Utilisez la barre de recherche
2. Tapez le nom ou l'email
3. Les résultats s'affichent en temps réel

### Informations Affichées
- Nom et contact
- Nombre de commandes
- Total dépensé
- Actions (Éditer/Supprimer)

---

## 📦 Gestion des Produits

### Ajouter un Produit
1. Cliquez sur **Ajouter un Produit**
2. Remplissez les informations:
   - Nom
   - Catégorie
   - Prix
   - Stock
   - Description
3. Cliquez sur **Ajouter**

### Gérer le Stock
- Colonne **Stock** affiche la quantité
- Rouge si < 10 unités
- Vert si > 10 unités

### Suivi des Ventes
- Colonne **Ventes** affiche le nombre de ventes
- Utile pour identifier les produits populaires

---

## ✂️ Gestion des Services

### Ajouter un Service
1. Cliquez sur **Ajouter un Service**
2. Remplissez:
   - Nom du service
   - Prix
   - Durée (en minutes)
   - Description
   - Disponibilité
3. Cliquez sur **Ajouter**

### Services Disponibles
- Coupe Classique
- Coupe Dégradée
- Rasage Traditionnel
- Soin Barbe
- Coloration
- Massage Cuir Chevelu

---

## 📅 Gestion des Réservations

### Voir les Réservations
1. Cliquez sur **Réservations**
2. Consultez le calendrier
3. Statuts: Confirmée, En attente, Annulée

### Actions
- ✅ Confirmer une réservation
- ❌ Annuler une réservation

---

## 🏷️ Gestion des Catégories

### Catégories Disponibles
- Shampooings
- Gels
- Huiles
- Savons
- Baumes
- Accessoires

### Ajouter une Catégorie
1. Cliquez sur **Ajouter**
2. Entrez le nom
3. Confirmez

---

## ⭐ Gestion des Témoignages

### Modérer les Avis
1. Cliquez sur **Témoignages**
2. Consultez les avis clients
3. Actions:
   - ✅ Approuver
   - ❌ Rejeter

### Informations Affichées
- Auteur
- Note (1-5 étoiles)
- Contenu de l'avis

---

## 📄 Gestion des Pages

### Pages Disponibles
- Accueil
- Services
- À Propos
- Contact
- Mentions Légales

### Statuts
- **Publié:** Visible sur le site
- **Brouillon:** Non visible

### Éditer une Page
1. Cliquez sur l'icône **Éditer**
2. Modifiez le contenu
3. Publiez ou sauvegardez en brouillon

---

## 👤 Gestion des Utilisateurs

### Rôles Disponibles
- **Admin:** Accès complet
- **Manager:** Gestion des commandes et produits
- **Modérateur:** Modération des avis

### Ajouter un Utilisateur
1. Cliquez sur **Ajouter**
2. Entrez les informations
3. Sélectionnez le rôle
4. Confirmez

---

## ⚙️ Paramètres

### Informations Générales
- Nom du site
- Email de contact
- Téléphone
- Adresse

### Livraison
- Frais de livraison
- Délai de livraison

### Paiement
- Méthodes acceptées
- Configurations

### Sauvegarder
Cliquez sur **Enregistrer les Paramètres** après modifications

---

## 🎨 Conseils de Design

### Couleurs
- **Brown:** Couleur principale (#8b5a2b)
- **Vert:** Succès/Disponible
- **Rouge:** Erreur/Critique
- **Bleu:** Information
- **Jaune:** Attention

### Icônes
- 👁️ Voir/Afficher
- ✏️ Éditer
- 🗑️ Supprimer
- ✅ Confirmer
- ❌ Annuler

---

## 🔍 Recherche et Filtrage

### Recherche Globale
- Barre en haut à droite
- Recherche en temps réel
- Tous les champs

### Filtres Spécifiques
- Commandes: Par statut
- Produits: Par catégorie
- Clients: Par nom/email

---

## 📱 Mobile

### Navigation Mobile
- Menu hamburger en haut à gauche
- Cliquez pour ouvrir/fermer
- Cliquez en dehors pour fermer

### Responsive
- Tous les tableaux s'adaptent
- Modales optimisées
- Formulaires mobiles

---

## ⌨️ Raccourcis Clavier

- **Échap:** Fermer les modales
- **Ctrl+K:** Recherche globale (à implémenter)
- **Ctrl+S:** Sauvegarder (à implémenter)

---

## 🆘 Dépannage

### La page ne charge pas
- Vérifiez l'URL: `http://localhost:3000/admin`
- Rafraîchissez la page
- Vérifiez la console (F12)

### Les données ne s'affichent pas
- Vérifiez la connexion
- Vérifiez les permissions
- Consultez les logs

### Les modales ne s'ouvrent pas
- Vérifiez JavaScript est activé
- Rafraîchissez la page
- Essayez un autre navigateur

---

## 📞 Support

Pour toute question ou problème:
- Email: admin@lemasculin.fr
- Téléphone: 01 23 45 67 89

---

**Dernière mise à jour:** Avril 2026
**Version:** 1.0.0
