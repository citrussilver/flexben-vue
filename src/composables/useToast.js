// composables/useToast.js
import { reactive, ref, computed } from 'vue'

const displayToast = ref(false)
const toastType = ref('')
const raToast = reactive({
  toastText: '',
  toastSubtext: '',
  toastType: '',
  toastClass: '',
})

const toastWrapperClasses = computed(() => {
  // If a custom class is provided (like for bottom-left), use it directly.
  if (raToast.toastClass) {
    return raToast.toastClass
  }
  // Otherwise, fall back to the default top-center positioning.
  return 'fixed top-[5rem] left-1/2 -translate-x-1/2 z-70 w-11/12 sm:w-auto md:w-auto'
})

let toastTimeoutId = null

function handleShowToast(
  message,
  subtext,
  type,
  duration = 3000,
  toastClass = ''
) {
  if (toastTimeoutId) {
    clearTimeout(toastTimeoutId)
  }

  displayToast.value = true
  raToast.toastText = message
  raToast.toastSubtext = subtext
  raToast.toastType = type
  raToast.toastClass = toastClass

  toastTimeoutId = setTimeout(() => {
    displayToast.value = false
    raToast.toastClass = ''
    toastTimeoutId = null
    raToast.toastSubtext = ''
  }, duration)
}

function hideToast() {
  raToast.show = false
}

export function useToast() {
  return {
    raToast,
    hideToast,
    displayToast,
    handleShowToast,
    toastWrapperClasses,
  }
}
