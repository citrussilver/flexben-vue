<template>
  <div
    v-if="showWarning"
    class="fixed top-4 right-4 z-50 bg-yellow-100 border-l-4 border-yellow-500 text-yellow-700 p-4 rounded-md shadow-lg max-w-sm"
  >
    <div class="flex items-center">
      <div class="flex-shrink-0">
        <svg
          class="h-5 w-5 text-yellow-400"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fill-rule="evenodd"
            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
            clip-rule="evenodd"
          />
        </svg>
      </div>
      <div class="ml-3">
        <p class="text-sm font-medium">
          Session will expire in {{ timeRemaining }} minutes
        </p>
        <div class="mt-2">
          <button
            @click="extendSession"
            class="bg-yellow-500 hover:bg-yellow-600 text-white text-xs font-medium py-1 px-2 rounded mr-2"
          >
            Extend Session
          </button>
          <button
            @click="dismissWarning"
            class="text-yellow-600 hover:text-yellow-800 text-xs font-medium"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useAuthStore } from '@/stores/authStore'

const authStore = useAuthStore()
const showWarning = ref(false)
const timeRemaining = ref(0)
let warningTimer = null
let countdownTimer = null

const SESSION_TIMEOUT = 60 * 60 * 1000 // 60 minutes (1 hour) - matches refresh token expiry
const WARNING_TIME = 10 * 60 * 1000 // Show warning 10 minutes before expiry

const checkSessionExpiry = () => {
  const lastActivity = sessionStorage.getItem('lastActivity')
  if (!lastActivity) return

  const timeSinceLastActivity = Date.now() - parseInt(lastActivity)
  const timeUntilExpiry = SESSION_TIMEOUT - timeSinceLastActivity

  // Show warning when 10 minutes or less remain (50 minutes into the 60-minute session)
  if (timeUntilExpiry <= WARNING_TIME && timeUntilExpiry > 0) {
    showWarning.value = true
    timeRemaining.value = Math.ceil(timeUntilExpiry / (60 * 1000))

    // Start countdown
    countdownTimer = setInterval(() => {
      const currentTimeSinceLastActivity = Date.now() - parseInt(lastActivity)
      const currentTimeUntilExpiry =
        SESSION_TIMEOUT - currentTimeSinceLastActivity

      if (currentTimeUntilExpiry <= 0) {
        showWarning.value = false
        clearInterval(countdownTimer)
        // Session will be handled by the auth store
      } else {
        timeRemaining.value = Math.ceil(currentTimeUntilExpiry / (60 * 1000))
      }
    }, 1000)
  } else if (timeUntilExpiry <= 0) {
    showWarning.value = false
    clearInterval(countdownTimer)
  }
}

const extendSession = () => {
  authStore.updateLastActivity()
  showWarning.value = false
  clearInterval(countdownTimer)
}

const dismissWarning = () => {
  showWarning.value = false
  clearInterval(countdownTimer)
}

onMounted(() => {
  // Check every 30 seconds for more responsive warning updates
  warningTimer = setInterval(checkSessionExpiry, 30 * 1000)
  // Initial check
  checkSessionExpiry()
})

onUnmounted(() => {
  if (warningTimer) clearInterval(warningTimer)
  if (countdownTimer) clearInterval(countdownTimer)
})
</script>
