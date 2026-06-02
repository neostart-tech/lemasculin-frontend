<template>
  <div class="bg-white dark:bg-[#1a1410] border border-[#e8ddd4] dark:border-[#9a6642]/20 rounded-xl p-6 group hover:border-[#9a6642]/50 dark:hover:border-[#9a6642]/50 hover:shadow-lg transition-all duration-300 font-montserrat">
    <div class="flex items-start justify-between mb-4">
      <div>
        <p class="text-[#1a1208]/60 dark:text-[#faf8f5]/60 text-[10px] uppercase tracking-widest font-bold mb-2">{{ title }}</p>
        <p class="text-3xl font-serif font-bold text-[#1a1208] dark:text-[#faf8f5] italic">{{ value }}</p>
      </div>
      <div :class="['w-12 h-12 rounded-lg flex items-center justify-center border transition-colors duration-300', colorClass]">
        <Icon :name="icon" class="w-5 h-5" />
      </div>
    </div>
    <div class="flex items-center gap-2">
      <Icon :name="changePositive ? 'lucide:trending-up' : 'lucide:trending-down'" :class="['w-4 h-4', changePositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400']" />
      <span :class="['text-[11px] font-bold tracking-wide', changePositive ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400']">
        {{ change }}
      </span>
      <span class="text-[#1a1208]/40 dark:text-[#faf8f5]/40 text-[10px] uppercase tracking-wider">vs mois dernier</span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  title: String,
  value: String,
  change: String,
  icon: String,
  color: {
    type: String,
    default: 'brown'
  }
})

const colorClass = computed(() => {
  const colors = {
    blue: 'bg-blue-50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-800/30 text-blue-600 dark:text-blue-400 group-hover:bg-blue-100 dark:group-hover:bg-blue-900/40',
    green: 'bg-green-50 dark:bg-green-900/20 border-green-100 dark:border-green-800/30 text-green-600 dark:text-green-400 group-hover:bg-green-100 dark:group-hover:bg-green-900/40',
    purple: 'bg-purple-50 dark:bg-purple-900/20 border-purple-100 dark:border-purple-800/30 text-purple-600 dark:text-purple-400 group-hover:bg-purple-100 dark:group-hover:bg-purple-900/40',
    brown: 'bg-[#faf8f5] dark:bg-[#0a0a0a] border-[#e8ddd4] dark:border-[#9a6642]/20 text-[#9a6642] group-hover:bg-[#f0e6dd] dark:group-hover:bg-[#1a1410]'
  }
  return colors[props.color] || colors.brown
})

const changePositive = computed(() => {
  return !props.change.startsWith('-')
})
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;1,300;1,600&family=Montserrat:wght@300;400;500;600;700&display=swap');
.font-serif {
  font-family: 'Cormorant Garamond', Georgia, serif;
}
.font-montserrat {
  font-family: 'Montserrat', sans-serif;
}
</style>
