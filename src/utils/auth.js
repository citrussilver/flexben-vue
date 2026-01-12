import { ref } from 'vue'
import { useAuthStore } from '@/stores/authStore.js'
import { useRouter } from 'vue-router'

export const handleLogout = async () => {
  const userStore = useAuthStore()
  const router = useRouter()

  const isLoading = ref(false)

  try {
    const res = await userStore.handleLogout()
    if (res.status == 200) {
      setTimeout(() => {
        isLoading.value = true
      }, '900')
      router.push({ name: 'login' })
    }
  } catch (error) {
    // Logout error
  } finally {
    isLoading.value = false // Always reset loading state
  }
}
