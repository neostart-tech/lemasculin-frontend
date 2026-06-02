<template>
  <Teleport to="body">
    <Transition name="slide">
      <div 
        v-if="visible"
        :class="['fixed bottom-6 right-6 px-6 py-4 rounded-lg text-offWhite font-medium flex items-center gap-3 z-50 shadow-lg', typeClass]"
      >
        <Icon :name="icon" class="w-5 h-5" />
        <span>{{ message }}</span>
        <button @click="close" class="ml-4 hover:opacity-70 transition-opacity">
          <Icon name="lucide:x" class="w-4 h-4" />
        </button>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch } from 'vue'

const props = defineProps({
  message: String,
  type: {
    type: String,
    default: 'success'
  },
  duration: {
    type: Number,
    default: 3000
  }
})

const visible = ref(false)
let timeout

const typeClass = computed(() => {
  const classes = {
    success: 'bg-green-500/20 border border-green-500/30',
    error: 'bg-red-500/20 border border-red-500/30',
    warning: 'bg-yellow-500/20 border border-yellow-500/30',
    info: 'bg-blue-500/20 border border-blue-500/30'
  }
  return classes[props.type] || classes.success
})

const icon = computed(() => {
  const icons = {
    success: 'lucide:check-circle',
    error: 'lucide:alert-circle',
    warning: 'lucide:alert-triangle',
    info: 'lucide:info'
  }
  return icons[props.type] || icons.success
})

const show = () => {
  visible.value = true
  clearTimeout(timeout)
  timeout = setTimeout(() => {
    visible.value = false
  }, props.duration)
}

const close = () => {
  visible.value = false
  clearTimeout(timeout)
}

watch(() => props.message, () => {
  if (props.message) {
    show()
  }
})

defineExpose({ show, close })
</script>

<style scoped>
.slide-enter-active, .slide-leave-active {
  transition: all 0.3s ease;
}
.slide-enter-from {
  transform: translateX(400px);
  opacity: 0;
}
.slide-leave-to {
  transform: translateX(400px);
  opacity: 0;
}
</style>
