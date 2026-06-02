---
inclusion: manual
---

# 🎯 Steering - Dashboard Admin Le Masculin

## 📌 Contexte

Ce steering guide le développement et la maintenance du dashboard administrateur pour **Le Masculin** - une barbershop premium avec e-commerce.

## 🏗️ Architecture

### Structure des Fichiers
```
app/
├── components/dashboard/
│   ├── Sidebar.vue          # Menu latéral
│   ├── Topbar.vue           # Barre supérieure
│   ├── StatCard.vue         # Cartes de statistiques
│   └── Toast.vue            # Notifications
├── composables/
│   └── useNotification.ts   # Gestion des notifications
├── layouts/
│   └── dashboard.vue        # Layout principal
└── pages/
    ├── dashboard.vue        # Redirection
    └── admin/
        ├── index.vue        # Tableau de bord
        ├── commandes.vue    # Commandes
        ├── clients.vue      # Clients
        ├── produits.vue     # Produits
        ├── services.vue     # Services
        ├── reservations.vue # Réservations
        ├── categories.vue   # Catégories
        ├── temoignages.vue  # Témoignages
        ├── pages.vue        # Pages
        ├── utilisateurs.vue # Utilisateurs
        └── parametres.vue   # Paramètres
```

## 🎨 Design System

### Couleurs
- **Primary:** Brown (#8b5a2b)
- **Secondary:** Brown 400 (#a67c52)
- **Background:** Deep Black (#0A0A0A)
- **Text:** Off White (#F5F5F5)
- **Border:** Brown 900 (#3b2f2f)

### Typographie
- **Titres:** Playfair Display (serif)
- **Texte:** Montserrat (sans-serif)

### Composants
- Cartes avec gradient
- Tableaux avec hover
- Modales avec backdrop blur
- Transitions fluides

## 📋 Conventions

### Imports
```javascript
// ✅ Correct - Chemins relatifs
import Sidebar from '../components/dashboard/Sidebar.vue'

// ❌ Incorrect - Alias ~ dans layouts
import Sidebar from '~/components/dashboard/Sidebar.vue'
```

### Nommage
- Fichiers: PascalCase (Sidebar.vue)
- Composants: PascalCase (StatCard)
- Fonctions: camelCase (useNotification)
- Variables: camelCase (isSidebarOpen)

### Structure des Pages
```vue
<template>
  <div class="space-y-8">
    <!-- Header -->
    <div>
      <h1 class="text-4xl font-title font-bold text-offWhite mb-2">Titre</h1>
      <p class="text-offWhite/60">Description</p>
    </div>

    <!-- Contenu -->
    <div>...</div>
  </div>
</template>

<script setup>
definePageMeta({
  layout: 'dashboard'
})

// Logique
</script>
```

## 🔄 Patterns Courants

### Formulaires
```vue
<form @submit.prevent="addItem">
  <input v-model="form.name" type="text" required />
  <button type="submit">Ajouter</button>
</form>
```

### Modales
```vue
<Teleport to="body">
  <Transition name="fade">
    <div v-if="showModal" class="fixed inset-0 bg-black/80">
      <!-- Contenu -->
    </div>
  </Transition>
</Teleport>
```

### Tableaux
```vue
<table class="w-full">
  <thead>
    <tr class="border-b border-brown-900/30">
      <th class="px-6 py-4 text-left text-sm font-bold text-offWhite/70">
        Colonne
      </th>
    </tr>
  </thead>
  <tbody>
    <tr v-for="item in items" :key="item.id" class="border-b border-brown-900/20 hover:bg-brown-900/20">
      <td class="px-6 py-4">{{ item.name }}</td>
    </tr>
  </tbody>
</table>
```

## 🚀 Développement

### Ajouter une Nouvelle Page

1. Créer le fichier: `app/pages/admin/nouvelle-page.vue`
2. Ajouter le layout: `definePageMeta({ layout: 'dashboard' })`
3. Ajouter le lien dans Sidebar.vue
4. Implémenter la logique

### Ajouter un Composant

1. Créer: `app/components/dashboard/NouveauComposant.vue`
2. Importer dans le layout ou la page
3. Utiliser avec les props appropriées

### Ajouter une Notification

```javascript
import { useNotification } from '~/composables/useNotification'

const { success, error } = useNotification()

success('Opération réussie')
error('Une erreur est survenue')
```

## 🧪 Tests

### Vérifier le Responsive
- F12 → Toggle device toolbar
- Tester: Mobile, Tablet, Desktop

### Vérifier les Modales
- Ouvrir/Fermer
- Tester Échap
- Tester le backdrop

### Vérifier la Navigation
- Cliquer sur tous les liens
- Vérifier les pages se chargent
- Vérifier le breadcrumb

## 📊 Données

### Format des Données
```javascript
// Commandes
{
  id: 'CMD001',
  customer: 'Jean Dupont',
  email: 'jean@example.com',
  date: '2026-04-20',
  amount: '89,99€',
  status: 'Livré'
}

// Produits
{
  id: 1,
  name: 'Shampooing Premium',
  category: 'Shampooings',
  price: 24.99,
  stock: 45,
  sales: 128
}
```

## 🔐 Sécurité

### À Implémenter
- [ ] Authentification JWT
- [ ] Autorisation par rôle
- [ ] Validation des données
- [ ] Protection CSRF
- [ ] Rate limiting
- [ ] Logs d'audit

## 📚 Documentation

- `ADMIN_DASHBOARD.md` - Documentation complète
- `QUICK_START_ADMIN.md` - Guide rapide
- `DASHBOARD_SUMMARY.md` - Résumé technique
- `INSTALLATION_COMPLETE.md` - Installation
- `FIX_SUMMARY.md` - Corrections appliquées

## 🎯 Checklist de Qualité

- [ ] Code formaté correctement
- [ ] Pas d'erreurs console
- [ ] Responsive sur tous les appareils
- [ ] Modales fonctionnelles
- [ ] Formulaires validés
- [ ] Données affichées correctement
- [ ] Navigation fluide
- [ ] Animations lisses

## 🔗 Ressources

- [Nuxt 4 Documentation](https://nuxt.com)
- [Vue 3 Documentation](https://vuejs.org)
- [Tailwind CSS](https://tailwindcss.com)
- [Lucide Icons](https://lucide.dev)

---

**Dernière mise à jour:** Avril 2026
**Version:** 1.0.0
