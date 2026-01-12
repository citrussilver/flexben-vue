<!-- src\components\Sidebar.vue -->

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { useLayoutStore } from '@/stores/layoutStore.js'
import appConstants from '@/constants/index.js'
import { initFlowbite } from 'flowbite'
import { useMenu } from '@/composables/useMenu.js'

const authStore = useAuthStore()
const layoutStore = useLayoutStore()

const updatedModules = ref([])
const isHovered = ref(false) //
const isLongPressed = ref(false) // New state for long press
const longPressTimer = ref(null) // Timer for long press detection

// const props = defineProps({
//     userMenus: Array,
//     required: true
// })

const handleResize = () => {
  const width = window.innerWidth
  isMobile.value = width < 640
  // Auto-collapse sidebar on mobile/tablet for better UX
  if (isMobile.value || layoutStore.isTablet) {
    layoutStore.isSidebarCollapsed = false
  }
}

const handleParseMenu = async () => {
  // parang pinaka mount point ng menus
  if (authStore.isLoggedIn) {
    await authStore.handleModules()
  }

  const { updatedModules: modules } = useMenu(
    appConstants.SIDEBAR_MENU_ICONS,
    authStore.userPermittedMenus
  )
  updatedModules.value = modules
}

// watch(
//   () => updatedModules.value,
//   (newValue) => {
//   }
// );

// Prevent body scroll when mobile/tablet sidebar is open
watch(
  () => layoutStore.isMobileSidebarOpen,
  (isOpen) => {
    if ((isMobile.value || layoutStore.isTablet) && isOpen) {
      document.body.classList.add('sidebar-open')
    } else {
      document.body.classList.remove('sidebar-open')
    }
  },
  { immediate: true }
)

onMounted(() => {
  initFlowbite()
  handleResize()
  handleParseMenu()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  // Clean up body scroll when component unmounts
  document.body.classList.remove('sidebar-open')
})

const isMobile = ref(window.innerWidth < 648)

const sideBarClasses = computed(() => {
  const base =
    'fixed top-0 left-0 z-40 h-screen pt-20 transition-all duration-300 ease-in-out bg-white border-r border-olivine-500/50 dark:bg-gray-800 dark:border-gray-700'

  // Enhanced width rules for different screen sizes
  const width = isMobile.value
    ? 'w-64' // Mobile: full width
    : layoutStore.isTablet
      ? layoutStore.isSidebarCollapsed
        ? 'w-[50px]' // Tablet collapsed: compact
        : 'w-56' // Tablet expanded: medium width
      : layoutStore.isSidebarCollapsed
        ? 'sm:w-[40px] w-[40px]' // Desktop collapsed
        : 'sm:w-64 w-64' // Desktop expanded

  // Visibility / translate-x control
  const translate =
    isMobile.value || layoutStore.isTablet
      ? layoutStore.isMobileSidebarOpen
        ? 'translate-x-0'
        : '-translate-x-full'
      : 'translate-x-0'

  return [base, width, translate]
})

const isRouteExists = (routeName) => {
  const router = useRouter()
  const routes = router.getRoutes() // Get all routes
  return routes.some((route) => route.name === routeName) // Check if route with the same name exists
}

// Long press handlers
const handleTouchStart = (event) => {
  if (!isMobile.value && !layoutStore.isTablet) return

  // Clear any existing timer
  if (longPressTimer.value) {
    clearTimeout(longPressTimer.value)
  }

  // Start long press timer (500ms)
  longPressTimer.value = setTimeout(() => {
    isLongPressed.value = true
  }, 500)
}

const handleTouchEnd = () => {
  if (!isMobile.value && !layoutStore.isTablet) return

  // Clear the timer
  if (longPressTimer.value) {
    clearTimeout(longPressTimer.value)
    longPressTimer.value = null
  }

  // Reset long press state after a delay to allow user to see the text
  setTimeout(() => {
    isLongPressed.value = false
  }, 2000)
}

const handleTouchMove = () => {
  if (!isMobile.value && !layoutStore.isTablet) return

  // Cancel long press if user moves finger
  if (longPressTimer.value) {
    clearTimeout(longPressTimer.value)
    longPressTimer.value = null
  }
}
</script>
<template>
  <aside
    id="logo-sidebar"
    :class="sideBarClasses"
    aria-label="Sidebar"
    v-if="authStore.isLoggedIn"
  >
    <div
      class="h-full px-3 pb-4 bg-white dark:bg-gray-800"
      :class="
        isMobile || layoutStore.isTablet
          ? 'overflow-hidden'
          : 'overflow-y-auto no-scrollbar'
      "
    >
      <ul
        class="flex flex-col justify-evenly h-full font-medium"
        v-if="authStore.isLoggedIn"
      >
        <li
          v-for="sidebarMenuItem in updatedModules.value"
          :key="sidebarMenuItem.module_category_id"
          :class="
            sidebarMenuItem.isLast
              ? 'mt-6 border-t pt-4 border-olivine-500/50 dark:border-gray-700'
              : ''
          "
        >
          <!-- Check if route exists -->
          <template v-if="isRouteExists(sidebarMenuItem.path)">
            <router-link
              :to="{ name: sidebarMenuItem.path }"
              class="sidebar-menu-item flex items-center p-2 text-gray-900 rounded-lg dark:text-white hover:bg-lite-steel-blue dark:hover:bg-gray-700 group"
            >
              <span
                v-html="sidebarMenuItem.icon || 'default-icon'"
                class="shrink-0"
              ></span>

              <div
                class="ms-3 inline-block whitespace-nowrap overflow-hidden transition-all duration-300"
                :class="[
                  // ✅ Show text when sidebar expanded or hovered
                  layoutStore.isSidebarCollapsed &&
                  !isMobile &&
                  !layoutStore.isTablet &&
                  !isHovered
                    ? 'opacity-0 w-0'
                    : 'opacity-100 w-auto',
                ]"
              >
                <span class="sidebar-text whitespace-nowrap">{{
                  sidebarMenuItem.module || 'No Module Name'
                }}</span>
              </div>
            </router-link>
          </template>

          <template v-else>
            <div
              class="mt-2 ms-3 inline-block whitespace-nowrap overflow-hidden transition-all duration-300"
              :class="
                layoutStore.isSidebarCollapsed &&
                !isMobile &&
                !layoutStore.isTablet
                  ? 'opacity-0 w-0'
                  : 'opacity-100 w-auto'
              "
            >
              <span class="sidebar-text whitespace-nowrap dark:text-white">{{
                sidebarMenuItem.module || 'No Module Name'
              }}</span>
            </div>
          </template>
        </li>
      </ul>
    </div>
  </aside>
</template>
