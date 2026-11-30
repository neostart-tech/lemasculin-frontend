<script setup lang="ts">
import type { ArticleInline } from '~/utils/articles'

defineProps<{ parts: ArticleInline[] }>()
</script>

<template>
  <template v-for="(part, index) in parts" :key="index">
    <strong v-if="part.bold">{{ part.text }}</strong>
    <template v-else>{{ part.text }}</template>
  </template>
</template>
