// composables/useCurrentTimeDate.js
import { ref, onMounted, onBeforeUnmount } from 'vue'

export function useCurrentTimeDate() {
  const now = ref(new Date())

  const updateTime = () => {
    now.value = new Date()
  }

  let interval = null

  onMounted(() => {
    updateTime()
    interval = setInterval(updateTime, 1000)
  })

  onBeforeUnmount(() => {
    if (interval) {
      clearInterval(interval)
    }
  })

  return { now }
}
