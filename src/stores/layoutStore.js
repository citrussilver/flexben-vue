import { defineStore } from 'pinia'
import { ref, onMounted, onUnmounted } from 'vue'

export const useLayoutStore = defineStore('layout', () => {
  const isSidebarCollapsed = ref(false)
  const isMobileSidebarOpen = ref(false)
  const isMobile = ref(window.innerWidth <= 768)
  const isTablet = ref(window.innerWidth > 768 && window.innerWidth <= 1024)
  const isDesktop = ref(window.innerWidth > 1024)

  function updateIsMobile() {
    const width = window.innerWidth
    // More precise breakpoints for better device detection
    isMobile.value = width <= 768
    isTablet.value = width > 768 && width <= 1024
    isDesktop.value = width > 1024

    // Auto-collapse sidebar on tablet for better UX
    if (isTablet.value) {
      isSidebarCollapsed.value = false
    }

    // Close mobile sidebar by default when switching to mobile
    if (isMobile.value) {
      isMobileSidebarOpen.value = false
    }
  }

  onMounted(() => {
    updateIsMobile()
    window.addEventListener('resize', updateIsMobile)
  })

  onUnmounted(() => {
    window.removeEventListener('resize', updateIsMobile)
  })

  return {
    isSidebarCollapsed,
    isMobileSidebarOpen,
    isMobile,
    isTablet,
    isDesktop,
  }
})
