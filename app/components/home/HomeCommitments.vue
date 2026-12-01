<script setup lang="ts">
import { siteContent } from '~/data/site'

const commitments = siteContent.commitments
</script>

<template>
  <section class="sx-section sx-commitments">
    <div class="container">
      <div class="sx-head">
        <p class="eyebrow">Notre engagement</p>
        <h2>L’excellence <em>au quotidien.</em></h2>
      </div>

      <ol class="sx-commit-list">
        <li v-for="(item, index) in commitments" :key="`${index}-${item.title}`">
          <span class="sx-commit-number" aria-hidden="true">0{{ index + 1 }}</span>
          <h3>{{ item.title }}</h3>
          <p>{{ item.text }}</p>
          <NuxtLink v-if="item.to" :to="item.to" class="sx-commit-link">
            En savoir plus <span aria-hidden="true">→</span>
          </NuxtLink>
        </li>
      </ol>
    </div>
  </section>
</template>
