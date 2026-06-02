<template>
  <div class="min-h-screen bg-gradient-to-br from-deepBlack via-[#0f0f0f] to-deepBlack flex items-center justify-center p-4">
    <div class="text-center">
      <h1 class="text-5xl font-title font-bold text-offWhite mb-4">Redirection...</h1>
      <p class="text-offWhite/60 mb-8">Accès au tableau de bord administrateur</p>
    </div>
  </div>
</template>

<script setup>
// Redirection automatique vers le dashboard admin
navigateTo('/admin')
</script>
