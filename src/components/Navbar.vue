<script setup>
import { handleLogout } from '@/utils/auth.js'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { useLayoutStore } from '@/stores/layoutStore.js'
import { ref, computed } from 'vue'
import appConstants from '@/constants/index.js'
import UserMenu from '@/components/UserMenu.vue'
import ThemeSwitcher from '@/components/ThemeSwitcher.vue'
import TourDropdown from '@/components/UserGuide/TourDropdown.vue'

const router = useRouter()
const userStore = useAuthStore()
const layoutStore = useLayoutStore()

const appName = appConstants.APP_NAME
const appIcon = appConstants.APP_ICON

const handleSignout = () => {
  handleLogout()
}

const handleStartTour = (tourId) => {
  // Emit event to parent component or handle tour start
  // You can emit this to the parent component or use a global event bus
}

const isIphone12 = computed(
  () => window.innerWidth === 390 && window.innerHeight === 844
)
</script>
<template>
  <nav
    class="fixed top-0 z-50 w-full bg-white border-b border-olivine-500/50 dark:bg-gray-800 dark:border-gray-700"
  >
    <div class="px-3 py-3 lg:px-5 lg:pl-3">
      <!-- Top-level flex container -->
      <div class="flex justify-between items-center">
        <!-- Left: Logo + Burger Buttons -->
        <div class="flex items-center space-x-2">
          <router-link :to="{ name: 'dashboard' }" class="flex items-center">
            <img
              :src="appIcon"
              class="h-8 me-3 bg-white rounded-full"
              alt="Company Logo"
            />
            <span
              class="self-center text-xl font-semibold sm:text-2xl whitespace-nowrap dark:text-white"
            >
              {{ appName }}
            </span>
          </router-link>

          <!-- Collapse Button (desktop only) -->
          <button
            v-if="!layoutStore.isMobile && userStore.isLoggedIn"
            @click="
              layoutStore.isSidebarCollapsed = !layoutStore.isSidebarCollapsed
            "
            type="button"
            class="inline-flex items-center p-2 text-sm text-gray-500 rounded-lg hover:bg-lite-steel-blue focus:outline-none focus:ring-2 focus:ring-gray-200 dark:text-gray-400 dark:hover:bg-gray-700 dark:focus:ring-gray-600"
          >
            <span class="sr-only">Collapse sidebar</span>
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
                d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 10.5a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5a.75.75 0 01-.75-.75zM2 10a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 10z"
              ></path>
            </svg>
          </button>

          <!-- Toggle sidebar (mobile only) -->
          <button
            v-if="userStore.isLoggedIn"
            @click="
              layoutStore.isMobileSidebarOpen = !layoutStore.isMobileSidebarOpen
            "
            type="button"
            class="inline-flex items-center p-2 text-sm text-gray-500 rounded-lg sm:hidden hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-gray-200 dark:text-gray-400 dark:hover:bg-gray-700 dark:focus:ring-gray-600"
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
                d="M2 4.75A.75.75 0 012.75 4h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 4.75zm0 10.5a.75.75 0 01.75-.75h7.5a.75.75 0 010 1.5h-7.5a.75.75 0 01-.75-.75zM2 10a.75.75 0 01.75-.75h14.5a.75.75 0 010 1.5H2.75A.75.75 0 012 10z"
              ></path>
            </svg>
          </button>
        </div>

        <!-- Right: Tour Dropdown, Theme Switcher & User Menu -->
        <div class="flex items-center space-x-4">
          <TourDropdown
            v-if="userStore.isLoggedIn"
            @start-tour="handleStartTour"
          />
          <ThemeSwitcher />
          <UserMenu v-if="userStore.isLoggedIn" />
        </div>
      </div>

      <!-- Optional: Hamburger Dropdown for iPhone 12 -->
      <div
        v-if="isIphone12"
        class="iphone-12:block sm:hidden mt-4"
        id="navbar-hamburger"
      >
        <ul
          class="flex flex-col font-medium rounded-lg bg-gray-50 dark:bg-gray-800 dark:border-gray-700"
        >
          <li>
            <a
              href="#"
              class="block py-2 px-3 text-white bg-blue-700 rounded-sm dark:bg-blue-600"
              aria-current="page"
              >Home</a
            >
          </li>
          <li>
            <a
              href="#"
              class="block py-2 px-3 text-gray-900 rounded-sm hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
              >Services</a
            >
          </li>
          <li>
            <a
              href="#"
              class="block py-2 px-3 text-gray-900 rounded-sm hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
              >Pricing</a
            >
          </li>
          <li>
            <a
              href="#"
              class="block py-2 px-3 text-gray-900 rounded-sm hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white"
              >Contact</a
            >
          </li>
        </ul>
      </div>
    </div>
  </nav>
</template>
