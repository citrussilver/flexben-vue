<template>
  <div class="relative" ref="dropdownRef">
    <!-- Toggle Button -->
    <button
      @click="toggleDropdown"
      class="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-blue-500/50"
      aria-haspopup="true"
      :aria-expanded="isOpen"
    >
      <svg
        class="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
        />
      </svg>
      Dashboard Tour
      <svg
        class="w-4 h-4 transition-transform duration-200"
        :class="{ 'rotate-180': isOpen }"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M19 9l-7 7-7-7"
        />
      </svg>
    </button>

    <!-- Dropdown Menu -->
    <Transition name="dropdown">
      <div
        v-if="isOpen"
        class="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 z-50"
      >
        <div class="p-2">
          <!-- Header -->
          <div class="px-3 py-2 border-b border-gray-200 dark:border-gray-700">
            <h3 class="text-sm font-semibold text-gray-900 dark:text-white">
              Available Tours
            </h3>
            <p class="text-xs text-gray-500 dark:text-gray-400">
              Choose a tour to get started
            </p>
          </div>

          <!-- Tour Options -->
          <div class="py-2">
            <button
              v-for="tour in availableTours"
              :key="tour.id"
              @click="startTour(tour.id)"
              class="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-700 dark:hover:text-blue-300 rounded-lg transition-colors duration-200"
            >
              <div
                class="flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center"
                :class="tour.colorClass"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    :d="tour.icon"
                  />
                </svg>
              </div>
              <div class="flex-1 text-left">
                <div class="font-medium">{{ tour.name }}</div>
                <div class="text-xs text-gray-500 dark:text-gray-400">
                  {{ tour.description }}
                </div>
              </div>
            </button>
          </div>

          <!-- Footer -->
          <div class="px-3 py-2 border-t border-gray-200 dark:border-gray-700">
            <button
              @click="startUserGuide"
              class="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-white bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 rounded-lg transition-all duration-300 shadow-sm hover:shadow-md"
            >
              <svg
                class="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Start User Guide
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useUserGuideStore } from '@/stores/userGuideStore'
import { getAllTours } from '@/config/tours'

const emit = defineEmits(['start-tour'])

const userGuideStore = useUserGuideStore()
const isOpen = ref(false)
const dropdownRef = ref(null)

const availableTours = [
  {
    id: 'dashboard-tour',
    name: 'Dashboard Tour',
    description: 'Learn about dashboard features',
    icon: 'M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z',
    colorClass:
      'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400',
  },
  {
    id: 'sidebar-tour',
    name: 'Navigation Tour',
    description: 'Understand the menu system',
    icon: 'M4 6h16M4 12h16M4 18h16',
    colorClass:
      'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400',
  },
  {
    id: 'enrollment-tour',
    name: 'Enrollment Tour',
    description: 'Guide through enrollment process',
    icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
    colorClass:
      'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  },
  {
    id: 'reports-tour',
    name: 'Reports Tour',
    description: 'Learn about reporting features',
    icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    colorClass:
      'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  },
]

const toggleDropdown = () => {
  isOpen.value = !isOpen.value
}

const startTour = (tourId) => {
  isOpen.value = false
  emit('start-tour', tourId)
}

const startUserGuide = () => {
  isOpen.value = false
  emit('start-tour', 'dashboard-tour')
}

const closeDropdown = (event) => {
  if (dropdownRef.value && !dropdownRef.value.contains(event.target)) {
    isOpen.value = false
  }
}

onMounted(() => {
  document.addEventListener('click', closeDropdown)
})

onUnmounted(() => {
  document.removeEventListener('click', closeDropdown)
})
</script>

<style scoped>
/* Dropdown animation */
.dropdown-enter-active,
.dropdown-leave-active {
  transition: all 0.2s ease;
}

.dropdown-enter-from {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

.dropdown-leave-to {
  opacity: 0;
  transform: translateY(-10px) scale(0.95);
}

/* Ensure proper z-index */
.z-50 {
  z-index: 50;
}
</style>
