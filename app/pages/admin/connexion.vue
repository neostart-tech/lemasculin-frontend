<script setup lang="ts">
// Connexion de l'équipe (gérant et employés). Elle n'utilise pas la mise en page de l'administration (pas de menu latéral : on n'est pas encore connecté)
// et elle est exemptée de la protection des pages /admin (middleware admin.global.ts), sinon elle se renverrait vers elle-même.
definePageMeta({ layout: 'default' })

useSeoMeta({
  title: 'Espace équipe',
  description: 'Connexion de l’équipe du Masculin.',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <AccountLogin team />
</template>
