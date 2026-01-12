import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { useLayoutStore } from '@/stores/layoutStore.js'

export function useLogout() {
  const router = useRouter()
  const authStore = useAuthStore()
  const isLoading = ref(false)
  const layoutStore = useLayoutStore()

  const handleLogout = async () => {
    isLoading.value = true
    try {
      // THE FIX: We pass the router instance directly to the store's
      // handleLogout function. The store is now responsible for the
      // API call, clearing state, AND redirecting. The composable's
      // only job is to start the process.
      layoutStore.isMobileSidebarOpen = false // <-- The Fix
      await authStore.handleLogout(router)
    } catch (error) {
      // Even if the API call fails, you might still want to force a redirect
      // to ensure the user is logged out on the frontend.
      router.push({ name: 'signin' })
    } finally {
      isLoading.value = false
    }
  }

  // Expose the state and function to be used by components
  return {
    isLoading,
    handleLogout,
  }
}
