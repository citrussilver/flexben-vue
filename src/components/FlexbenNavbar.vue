<script setup>
import { storeToRefs } from 'pinia'
import { handleLogout } from '@/utils/auth.js'
import { useRouter } from 'vue-router'

import { useLayoutStore } from '@/stores/layoutStore.js'
import { computed, onMounted } from 'vue'
import { initFlowbite } from 'flowbite'

import appConstants from '@/constants/index.js'
import FlexbenUserMenu from './FlexbenUserMenu.vue'
import ThemeSwitcher from '@/components/ThemeSwitcher.vue'

const router = useRouter()

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()

const layoutStore = useLayoutStore()

const handleSignout = () => {
  handleLogout()
}

// Add this computed property
const navBarClasses = computed(() => {
  // bg-white border-b border-olivine-500/50
  const baseClasses = 'fixed top-0 z-50 dark:bg-gray-800 dark:border-gray-700'

  // On mobile, the navbar should be full width
  if (layoutStore.isMobile) {
    return `${baseClasses} w-full`
  }

  // On desktop, adjust based on the sidebar's state
  if (layoutStore.isSidebarCollapsed) {
    return `${baseClasses} left-[80px] right-0`
  } else {
    return `${baseClasses} left-[160px] right-0`
  }
})

onMounted(() => {
  // need to initialize to make the clicking of menu work
  initFlowbite()
})
</script>
<template>
  <nav :class="navBarClasses">
    <div class="px-3 py-3 lg:px-5 lg:pl-3 bg-white dark:bg-gray-900">
      <!-- Top-level flex container -->
      <div class="flex justify-between items-center">
        <!-- Left: Logo + Burger Buttons -->
        <div class="flex items-center space-x-2">
          <!-- Mobile hamburger: opens drawer -->
          <button
            v-if="layoutStore.isMobile"
            type="button"
            class="inline-flex items-center p-2 text-sm text-gray-500 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:text-gray-400 dark:hover:bg-gray-700 dark:focus:ring-gray-600"
            aria-controls="logo-sidebar"
            aria-expanded="false"
            @click="
              layoutStore.isMobileSidebarOpen = !layoutStore.isMobileSidebarOpen
            "
          >
            <span class="sr-only">Open sidebar</span>
            <svg
              class="w-6 h-6"
              aria-hidden="true"
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                clip-rule="evenodd"
                fill-rule="evenodd"
                d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm1 4a1 1 0 100 2h12a1 1 0 100-2H4z"
              ></path>
            </svg>
          </button>

          <!-- Desktop collapse toggle -->
          <button
            v-else
            type="button"
            class="inline-flex items-center p-2 text-sm text-gray-500 rounded-lg hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:text-gray-400 dark:hover:bg-gray-700 dark:focus:ring-gray-600"
            :aria-label="
              layoutStore.isSidebarCollapsed
                ? 'Expand sidebar'
                : 'Collapse sidebar'
            "
            @click="
              layoutStore.isSidebarCollapsed = !layoutStore.isSidebarCollapsed
            "
          >
            <svg
              v-if="layoutStore.isSidebarCollapsed"
              class="w-6 h-6"
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fill-rule="evenodd"
                d="M7.293 14.707a1 1 0 010-1.414L9.586 11 7.293 8.707a1 1 0 111.414-1.414l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414 0z"
                clip-rule="evenodd"
              ></path>
            </svg>
            <svg
              v-else
              class="w-6 h-6"
              fill="currentColor"
              viewBox="0 0 20 20"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                fill-rule="evenodd"
                d="M12.707 5.293a1 1 0 010 1.414L10.414 9l2.293 2.293a1 1 0 01-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0z"
                clip-rule="evenodd"
              ></path>
            </svg>
          </button>
        </div>

        <!-- Right: Theme Switcher & User Menu -->
        <div class="flex items-center space-x-4">
          <!-- <ThemeSwitcher /> -->
          <FlexbenUserMenu v-if="authStore.isLoggedIn" />
        </div>
      </div>
    </div>
  </nav>
</template>
