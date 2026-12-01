<script setup lang="ts">
import { parseArticleBody } from '~/utils/articles'

const props = defineProps<{ body: string }>()

// Le texte est lu bloc par bloc (titres, listes, paragraphes) et affiché comme du texte simple : jamais interprété comme du HTML.
const blocks = computed(() => parseArticleBody(props.body))
</script>

<template>
  <div class="article-body">
    <template v-for="(block, index) in blocks" :key="index">
      <h2 v-if="block.type === 'h2'"><ArticleInlines :parts="block.inlines" /></h2>
      <h3 v-else-if="block.type === 'h3'"><ArticleInlines :parts="block.inlines" /></h3>
      <p v-else-if="block.type === 'p'"><ArticleInlines :parts="block.inlines" /></p>
      <ul v-else-if="block.type === 'ul'">
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex"><ArticleInlines :parts="item" /></li>
      </ul>
      <ol v-else-if="block.type === 'ol'">
        <li v-for="(item, itemIndex) in block.items" :key="itemIndex"><ArticleInlines :parts="item" /></li>
      </ol>
    </template>
  </div>
</template>
