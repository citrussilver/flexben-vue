<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { useLayoutStore } from '@/stores/layoutStore.js'
import { initFlowbite } from 'flowbite'
import DynamicIcon from '@/components/DynamicIcon.vue'
import { useLogout } from '@/composables/useLogout.js'
import { useModules } from '@/composables/useModules.js'
import { useModal } from '@/composables/useModal.js'
import appConstants from '@/constants/index.js'

const appIcon = appConstants.APP_ICON

const authStore = useAuthStore()
const layoutStore = useLayoutStore()

const { modules: sidebarModules, loadModules } = useModules()

const router = useRouter()
const route = useRoute()
const { showModal } = useModal()

// Temporarily hide text for the activating menu to show SVG first
const delayedLabelFor = ref(null)
const hoveredMenu = ref(null)
const longPressedMenu = ref(null)
const longPressTimer = ref(null)

const handleMenuClick = (menu) => {
  if (layoutStore.isMobile || layoutStore.isTablet) {
    layoutStore.isMobileSidebarOpen = false
  }
  delayedLabelFor.value = menu.path
  setTimeout(() => {
    if (delayedLabelFor.value === menu.path) {
      delayedLabelFor.value = null
    }
  }, 200)
}

const handleMenuHover = (menu) => {
  if (layoutStore.isMobile || layoutStore.isTablet) {
    hoveredMenu.value = menu.path
  }
}

const handleMenuLeave = () => {
  if (layoutStore.isMobile || layoutStore.isTablet) {
    hoveredMenu.value = null
  }
}

const handleTouchStart = (menu) => {
  if (layoutStore.isMobile || layoutStore.isTablet) {
    longPressTimer.value = setTimeout(() => {
      longPressedMenu.value = menu.path
    }, 500) // 500ms for long press
  }
}

const handleTouchEnd = () => {
  if (layoutStore.isMobile || layoutStore.isTablet) {
    if (longPressTimer.value) {
      clearTimeout(longPressTimer.value)
      longPressTimer.value = null
    }
    // Keep the text visible for a short time after long press ends
    if (longPressedMenu.value) {
      setTimeout(() => {
        longPressedMenu.value = null
      }, 2000) // Show for 2 seconds after long press ends
    }
  }
}

const handleLogoutHover = () => {
  if (layoutStore.isMobile || layoutStore.isTablet) {
    hoveredMenu.value = 'logout'
  }
}

const handleLogoutLeave = () => {
  if (layoutStore.isMobile || layoutStore.isTablet) {
    hoveredMenu.value = null
  }
}

const loadSidebarModules = async () => {
  try {
    // First, ensure the auth store has loaded the modules
    // If userPermittedMenus is empty, load them first
    if (
      !authStore.userPermittedMenus ||
      authStore.userPermittedMenus.length === 0
    ) {
      await authStore.handleModules()
    }

    // Use the auth store's userPermittedMenus
    let modules = authStore.userPermittedMenus || []

    // The modules should already be in the correct format from the auth store
    // But let's ensure we're working with an array
    if (typeof modules === 'object' && !Array.isArray(modules)) {
      modules = Object.values(modules)
    }
    const cleanModules = modules.filter(Boolean)

    const existingRouteNames = new Set(
      router.getRoutes().map((route) => route.name)
    )

    sidebarModules.value = cleanModules.filter((module) =>
      existingRouteNames.has(module.path)
    )
  } catch (err) {
    // Failed to load sidebar modules
  }
}

// Prevent body scroll when mobile sidebar is open
watch(
  () => layoutStore.isMobileSidebarOpen,
  (isOpen) => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
  },
  { immediate: true }
)

// Listen for session switching events
const handleSessionSwitch = () => {
  loadSidebarModules()
}

// Watch for changes in the auth store user to reload modules
watch(
  () => authStore.user,
  (newUser, oldUser) => {
    if (newUser && newUser !== oldUser) {
      loadSidebarModules()
    }
  },
  { deep: true }
)

// Watch for changes in userPermittedMenus to reload modules
watch(
  () => authStore.userPermittedMenus,
  (newMenus, oldMenus) => {
    if (newMenus && newMenus !== oldMenus) {
      loadSidebarModules()
    }
  },
  { deep: true }
)

onMounted(() => {
  initFlowbite()
  loadSidebarModules()

  // Listen for session switching events
  window.addEventListener('sessionSwitched', handleSessionSwitch)
})

onUnmounted(() => {
  // Clean up body scroll when component unmounts
  document.body.style.overflow = ''

  // Remove event listener
  window.removeEventListener('sessionSwitched', handleSessionSwitch)
})

const sideBarClasses = computed(() => {
  const base =
    'fixed left-0 z-40 transition-all duration-300 ease-in-out bg-white border-r border-olivine-500/50 dark:bg-gray-800 dark:border-gray-700'

  // Position below the fixed navbar on mobile/tablet
  const top =
    layoutStore.isMobile || layoutStore.isTablet ? 'top-[56px]' : 'top-0'
  const height =
    layoutStore.isMobile || layoutStore.isTablet
      ? 'h-[calc(100vh-56px)]'
      : 'h-screen'

  // Enhanced width handling for different screen sizes
  const width = layoutStore.isMobile
    ? 'w-44' // Mobile: compact width
    : layoutStore.isTablet
      ? layoutStore.isSidebarCollapsed
        ? 'w-[60px]' // Tablet collapsed: smaller than desktop
        : 'w-[140px]' // Tablet expanded: medium width
      : layoutStore.isSidebarCollapsed
        ? 'sm:w-[80px] w-[50px]' // Desktop collapsed
        : 'sm:w-[160px] w-[140px]' // Desktop expanded

  const translate = layoutStore.isMobile
    ? layoutStore.isMobileSidebarOpen
      ? 'translate-x-0'
      : '-translate-x-full'
    : 'translate-x-0'

  return [base, top, height, width, translate]
})

// Logout handler
const { handleLogout, isLoading: isLogoutLoading } = useLogout()

// Check if we're in test out permission mode (viewing as employee with admin session stored)
const hasAdminSessionToRestore = computed(() => {
  // Only show restore button when we have an original admin session stored
  // This means we're currently viewing as an employee (test out permission mode)
  return !!authStore.originalAdminSession
})

// Handle switching back to admin session
const handleSwitchBackToAdmin = async () => {
  try {
    const confirmed = await showModal(
      '<span class="font-semibold text-sm">Switch back to admin session?</span>',
      '<span class="text-xs">You will be restored to your original admin session.</span>',
      'warning',
      true,
      2000
    )

    if (confirmed) {
      const result = await authStore.restoreAdminSession()

      if (result.success) {
        // Navigate to admin landing page
        const landingPage = authStore.getLandingPage()
        await router.push(landingPage)

        // Show success message
        await showModal(
          '<span class="font-semibold text-sm">Session Restored Successfully!</span>',
          '<span class="text-xs">You are now back to your admin session.</span>',
          'success',
          false,
          2000
        )
      } else {
        await showModal(
          '<span class="font-semibold text-sm">Failed to Restore Session</span>',
          `<span class="text-xs">${result.message}</span>`,
          'error',
          false,
          3000
        )
      }
    }
  } catch (error) {
    await showModal(
      '<span class="font-semibold text-sm">Error</span>',
      '<span class="text-xs">An unexpected error occurred while restoring the session.</span>',
      'error',
      false,
      3000
    )
  }
}
</script>

<template>
  <aside
    v-if="authStore.isLoggedIn"
    id="logo-sidebar"
    :class="sideBarClasses"
    aria-label="Sidebar"
  >
    <!-- Logo -->
    <div class="flex flex-col justify-center h-[112px] items-center mt-1">
      <!-- insert svg logo or link  -->
       <img
        :src="appIcon"
        class="h-8 bg-transparent rounded-full px-3"
        alt="FlowBite Logo"
      />
      <span
        :class="[
          'mt-2 font-semibold text-[#10384F] dark:text-white tracking-wide',
          // Text size based on screen size and collapsed state
          layoutStore.isMobile
            ? 'text-xs' // Mobile: small
            : layoutStore.isTablet
              ? layoutStore.isSidebarCollapsed
                ? 'text-[10px]' // Tablet collapsed: very small
                : 'text-sm' // Tablet expanded: small-medium
              : layoutStore.isSidebarCollapsed
                ? 'text-xs' // Desktop collapsed: small
                : 'text-base', // Desktop expanded: normal
        ]"
      >
        {{ appConstants.APP_SHORT_NAME }}
      </span>
    </div>

    <!-- Dynamic Sidebar -->
    <div
      class="mt-4 px-3 pb-4 bg-white dark:bg-gray-800 flex flex-col"
      :class="
        layoutStore.isMobile || layoutStore.isTablet
          ? 'h-[calc(100%-112px)]'
          : 'h-[calc(100%-112px)]'
      "
    >
      <!-- Menu list - no scrolling on mobile -->
      <div
        class="flex-1"
        :class="
          layoutStore.isMobile || layoutStore.isTablet
            ? 'overflow-hidden'
            : 'overflow-y-auto no-scrollbar'
        "
      >
        <ul
          class="font-medium"
          :class="
            layoutStore.isMobile || layoutStore.isTablet
              ? 'space-y-1'
              : 'space-y-2'
          "
        >
          <li
            v-for="menu in sidebarModules"
            :key="menu.module_category_id"
            class="rounded-lg flex items-center justify-center transition-all"
            :class="[
              layoutStore.isMobile
                ? 'h-[48px]' // Mobile: compressed height
                : layoutStore.isTablet
                  ? 'h-[60px]' // Tablet: medium height
                  : 'h-[90px]', // Desktop: full height
              route.name === menu.path
                ? 'text-blue-500 dark:text-blue-500'
                : 'dark:text-white',
            ]"
          >
            <router-link
              :to="{ name: menu.path }"
              class="sidebar-menu-item flex flex-col items-center justify-center h-full w-full hover:text-blue-500 dark:hover:text-blue-500"
              :class="
                layoutStore.isMobile || layoutStore.isTablet
                  ? 'gap-[0.25rem]'
                  : 'gap-[0.5rem]'
              "
              @click="handleMenuClick(menu)"
              @mouseenter="handleMenuHover(menu)"
              @mouseleave="handleMenuLeave"
              @touchstart.passive="handleTouchStart(menu)"
              @touchend.passive="handleTouchEnd"
            >
              <span
                class="transition-transform duration-200"
                :class="[
                  // Icon scaling based on screen size and collapsed state
                  layoutStore.isMobile
                    ? 'scale-90' // Mobile: slightly smaller
                    : layoutStore.isTablet
                      ? layoutStore.isSidebarCollapsed
                        ? 'scale-75' // Tablet collapsed: smaller
                        : 'scale-85' // Tablet expanded: slightly smaller
                      : layoutStore.isSidebarCollapsed
                        ? 'scale-80' // Desktop collapsed: smaller
                        : 'scale-100', // Desktop expanded: full size
                ]"
              >
                <DynamicIcon :icon="menu.icon" />
              </span>
              <span
                :class="[
                  'sidebar-text text-center transition-opacity duration-300 whitespace-normal break-words leading-tight px-2',
                  // Font size based on screen size and collapsed state
                  layoutStore.isMobile
                    ? 'text-xs' // Mobile: small
                    : layoutStore.isTablet
                      ? layoutStore.isSidebarCollapsed
                        ? 'text-[10px]' // Tablet collapsed: very small
                        : 'text-xs' // Tablet expanded: small
                      : layoutStore.isSidebarCollapsed
                        ? 'text-xs' // Desktop collapsed: small
                        : 'text-sm', // Desktop expanded: small-medium
                  // Desktop behavior: hide when sidebar is collapsed
                  layoutStore.isSidebarCollapsed &&
                  !layoutStore.isMobile &&
                  !layoutStore.isTablet
                    ? 'opacity-0 w-0 h-0 overflow-hidden'
                    : 'w-auto h-auto',
                  // Mobile/Tablet behavior: show only active or hovered items
                  layoutStore.isMobile || layoutStore.isTablet
                    ? route.name === menu.path || hoveredMenu === menu.path
                      ? 'opacity-100'
                      : 'opacity-0 w-0 h-0 overflow-hidden'
                    : // Desktop behavior: hide during click delay
                      route.name === menu.path && delayedLabelFor === menu.path
                      ? 'opacity-0'
                      : 'opacity-100',
                ]"
              >
                {{ menu.module }}
              </span>
            </router-link>
          </li>
        </ul>

        <!-- Restore Account Button - placed after menu items -->
        <div
          v-if="hasAdminSessionToRestore"
          class="rounded-lg flex items-center justify-center transition-all mt-2"
          :class="[
            layoutStore.isMobile
              ? 'h-[48px]' // Mobile: compressed height
              : layoutStore.isTablet
                ? 'h-[60px]' // Tablet: medium height
                : 'h-[90px]', // Desktop: full height
            'dark:text-white',
          ]"
        >
          <div
            class="sidebar-menu-item hover:text-blue-500 dark:hover:text-blue-500 flex items-center justify-center dark:text-white cursor-pointer transition-all w-full h-full"
            @click="handleSwitchBackToAdmin"
            @mouseenter="hoveredMenu = 'restore'"
            @mouseleave="hoveredMenu = null"
          >
            <div
              class="flex flex-col items-center"
              :class="
                layoutStore.isMobile || layoutStore.isTablet
                  ? 'gap-[0.25rem]'
                  : 'gap-[0.5rem]'
              "
            >
              <span
                :class="[
                  // Icon scaling based on screen size and collapsed state
                  layoutStore.isMobile
                    ? 'scale-90' // Mobile: slightly smaller
                    : layoutStore.isTablet
                      ? layoutStore.isSidebarCollapsed
                        ? 'scale-75' // Tablet collapsed: smaller
                        : 'scale-85' // Tablet expanded: slightly smaller
                      : layoutStore.isSidebarCollapsed
                        ? 'scale-80' // Desktop collapsed: smaller
                        : 'scale-100', // Desktop expanded: full size
                ]"
              >
                <svg
                  class="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M10 19l-7-7m0 0l7-7m-7 7h18"
                  ></path>
                </svg>
              </span>
              <span
                :class="[
                  'sidebar-text text-center transition-opacity duration-300 whitespace-normal break-words leading-tight px-2',
                  // Font size based on screen size and collapsed state
                  layoutStore.isMobile
                    ? 'text-xs' // Mobile: small
                    : layoutStore.isTablet
                      ? layoutStore.isSidebarCollapsed
                        ? 'text-[10px]' // Tablet collapsed: very small
                        : 'text-xs' // Tablet expanded: small
                      : layoutStore.isSidebarCollapsed
                        ? 'text-xs' // Desktop collapsed: small
                        : 'text-sm', // Desktop expanded: small-medium
                  // Desktop behavior: hide when sidebar is collapsed
                  layoutStore.isSidebarCollapsed &&
                  !layoutStore.isMobile &&
                  !layoutStore.isTablet
                    ? 'opacity-0 w-0 h-0 overflow-hidden'
                    : 'w-auto h-auto',
                  // Mobile/Tablet behavior: show only when hovered
                  layoutStore.isMobile || layoutStore.isTablet
                    ? hoveredMenu === 'restore'
                      ? 'opacity-100'
                      : 'opacity-0 w-0 h-0 overflow-hidden'
                    : 'opacity-100',
                ]"
              >
                Restore Account
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Fixed bottom items -->
      <div class="pt-1 border-t border-olivine-500/50 dark:border-gray-700">
        <!-- Logout item -->
        <div
          class="sidebar-menu-item rounded-lg hover:text-blue-500 dark:hover:text-blue-500 flex items-center justify-center dark:text-white cursor-pointer transition-all"
          :class="
            layoutStore.isMobile || layoutStore.isTablet
              ? 'h-[48px]'
              : 'h-[90px]'
          "
          @click="!isLogoutLoading && handleLogout()"
          @mouseenter="handleLogoutHover"
          @mouseleave="handleLogoutLeave"
        >
          <div
            class="flex flex-col items-center"
            :class="
              layoutStore.isMobile || layoutStore.isTablet
                ? 'gap-[0.25rem]'
                : 'gap-[0.5rem]'
            "
            :aria-disabled="isLogoutLoading"
          >
            <span
              :class="[
                // Icon scaling based on screen size and collapsed state
                layoutStore.isMobile
                  ? 'scale-90' // Mobile: slightly smaller
                  : layoutStore.isTablet
                    ? layoutStore.isSidebarCollapsed
                      ? 'scale-75' // Tablet collapsed: smaller
                      : 'scale-85' // Tablet expanded: slightly smaller
                    : layoutStore.isSidebarCollapsed
                      ? 'scale-80' // Desktop collapsed: smaller
                      : 'scale-100', // Desktop expanded: full size
              ]"
            >
              <svg
                class="w-6 h-6"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M15 12H3"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M11 8L15 12L11 16"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M21 3V21"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  opacity="0.2"
                />
              </svg>
            </span>
            <span
              :class="[
                'sidebar-text text-center transition-opacity duration-300',
                // Font size based on screen size and collapsed state
                layoutStore.isMobile
                  ? 'text-xs' // Mobile: small
                  : layoutStore.isTablet
                    ? layoutStore.isSidebarCollapsed
                      ? 'text-[10px]' // Tablet collapsed: very small
                      : 'text-xs' // Tablet expanded: small
                    : layoutStore.isSidebarCollapsed
                      ? 'text-xs' // Desktop collapsed: small
                      : 'text-sm', // Desktop expanded: small-medium
                // Desktop behavior: hide when sidebar is collapsed
                layoutStore.isSidebarCollapsed &&
                !layoutStore.isMobile &&
                !layoutStore.isTablet
                  ? 'opacity-0 w-0 h-0 overflow-hidden'
                  : 'w-auto h-auto',
                // Mobile/Tablet behavior: show only when hovered
                layoutStore.isMobile || layoutStore.isTablet
                  ? hoveredMenu === 'logout'
                    ? 'opacity-100'
                    : 'opacity-0 w-0 h-0 overflow-hidden'
                  : 'opacity-100',
              ]"
            >
              Sign Out
            </span>
          </div>
        </div>
      </div>
    </div>
  </aside>
</template>
