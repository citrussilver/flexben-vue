<template>
  <div
    v-if="isVisible"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
    @click="handleBackdropClick"
  >
    <div
      ref="modalContent"
      data-modal-content
      :class="modalClasses"
      @click.stop
    >
      <slot />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  isVisible: {
    type: Boolean,
    default: false,
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) =>
      ['sm', 'md', 'lg', 'xl', '2xl', 'full'].includes(value),
  },
  closeOnBackdrop: {
    type: Boolean,
    default: true,
  },
  preventScroll: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['close', 'update:isVisible'])

const modalContent = ref(null)
let scrollPosition = 0
let preventScrollHandler = null

const modalClasses = computed(() => {
  const baseClasses =
    'relative bg-white dark:bg-gray-800 rounded-lg shadow-lg overflow-hidden'

  const sizeClasses = {
    sm: 'w-full max-w-sm mx-4 my-8',
    md: 'w-full max-w-md mx-4 my-8',
    lg: 'w-full max-w-lg mx-4 my-8',
    xl: 'w-full max-w-xl mx-4 my-8',
    '2xl': 'w-full max-w-2xl mx-4 my-8',
    full: 'w-full max-w-4xl mx-4 my-8',
  }

  return `${baseClasses} ${sizeClasses[props.size]}`
})

const handleBackdropClick = () => {
  if (props.closeOnBackdrop) {
    close()
  }
}

const close = () => {
  emit('close')
  emit('update:isVisible', false)
}

const enableScrollPrevention = () => {
  if (!props.preventScroll) return

  // Store current scroll position
  scrollPosition = window.pageYOffset || document.documentElement.scrollTop

  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'
  document.body.style.overflow = 'hidden'

  // Fix the page at current scroll position
  document.body.style.position = 'fixed'
  document.body.style.top = `-${scrollPosition}px`
  document.body.style.width = '100%'

  // Prevent scroll with touch events (mobile)
  preventScrollHandler = (e) => {
    // Allow scrolling within the modal content
    const target = e.target
    const modal = target.closest('[data-modal-content]')

    if (!modal) {
      e.preventDefault()
    }
  }

  // Add event listeners to prevent scrolling
  document.addEventListener('touchmove', preventScrollHandler, {
    passive: false,
  })
  document.addEventListener('wheel', preventScrollHandler, { passive: false })

  // Prevent keyboard scrolling
  const preventKeyboardScroll = (e) => {
    const scrollKeys = [32, 33, 34, 35, 36, 37, 38, 39, 40] // Space, Page Up/Down, Home, End, Arrow keys
    if (scrollKeys.includes(e.keyCode)) {
      e.preventDefault()
    }
  }

  document.addEventListener('keydown', preventKeyboardScroll)
}

const disableScrollPrevention = () => {
  if (!props.preventScroll) return

  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
  document.body.style.overflow = ''
  document.body.style.position = ''
  document.body.style.top = ''
  document.body.style.width = ''

  // Remove event listeners
  if (preventScrollHandler) {
    document.removeEventListener('touchmove', preventScrollHandler)
    document.removeEventListener('wheel', preventScrollHandler)
  }

  // Remove keyboard scroll prevention
  const preventKeyboardScroll = (e) => {
    const scrollKeys = [32, 33, 34, 35, 36, 37, 38, 39, 40]
    if (scrollKeys.includes(e.keyCode)) {
      e.preventDefault()
    }
  }
  document.removeEventListener('keydown', preventKeyboardScroll)

  // Restore scroll position
  window.scrollTo(0, scrollPosition)
}

// Watch for visibility changes
watch(
  () => props.isVisible,
  (newValue) => {
    if (newValue) {
      enableScrollPrevention()
    } else {
      disableScrollPrevention()
    }
  }
)

onMounted(() => {
  if (props.isVisible) {
    enableScrollPrevention()
  }
})

onUnmounted(() => {
  disableScrollPrevention()
})
</script>
