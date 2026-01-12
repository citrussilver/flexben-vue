import axios from 'axios'
// Import the store dynamically inside the interceptor
// to avoid circular dependencies or initialization race conditions.

// put on top to prevent reimporting during execution of interceptor
import { useAuthStore } from '@/stores/authStore'

const baseURL = import.meta.env.VITE_API_URL

const api = axios.create({
  baseURL: baseURL,
  withCredentials: true,
  headers: {
    Accept: 'application/json',
  },
})

// Flag to prevent multiple simultaneous redirects
let isRedirecting = false

// Reset redirect flag after a delay to allow for new redirects
const resetRedirectFlag = () => {
  setTimeout(() => {
    isRedirecting = false
  }, 2000) // Reset after 2 seconds
}

// --- RESPONSE INTERCEPTOR ---
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      // Check if we're in the middle of switching to an employee session
      // If so, don't clear the originalAdminSession
      try {
        const authStore = useAuthStore()
        // Check if we have a stored admin session (meaning we're switching to employee)
        const hasStoredAdminSession =
          authStore.originalAdminSession ||
          (typeof localStorage !== 'undefined' &&
            localStorage.getItem('originalAdminSession'))

        // Only clear session if we're NOT switching to an employee
        // During employee switch, 401 is expected and we should preserve the admin session
        if (!hasStoredAdminSession) {
          authStore.handleSessionExpired()
        }
      } catch (storeError) {}

      // Check if we're already on the sign-in page to prevent infinite redirects
      if (window.location.pathname !== '/signin' && !isRedirecting) {
        isRedirecting = true
        resetRedirectFlag() // Reset the flag after a delay

        // Store the current path for redirect after login
        const currentPath = window.location.pathname + window.location.search
        sessionStorage.setItem('redirectAfterLogin', currentPath)

        // Use router navigation instead of hard refresh for better UX
        // This will trigger the router guard which handles the redirect properly
        try {
          // Import router dynamically to avoid circular dependencies
          const { default: router } = await import('@/router')
          await router.push({
            name: 'signin',
            query: { sessionExpired: 'true', redirect: currentPath },
          })
        } catch (routerError) {
          // Fallback to hard refresh if router navigation fails
          window.location.href = '/signin?sessionExpired=true'
        }
      } else if (window.location.pathname === '/signin') {
        // If already on signin page, just show a message or refresh the page
        // Optionally, you could show a toast notification here
      }
    }

    // Handle other authentication-related errors
    if (error.response && error.response.status === 403) {
      // You might want to show a permission denied message instead of redirecting
    }

    return Promise.reject(error)
  }
)

export default api
