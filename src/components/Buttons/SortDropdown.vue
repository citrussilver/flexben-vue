<!-- 
 * SortDropdown.vue
 * Author: Elijah Zacarias
 * Made stoic by Lan Nachor 😹  
 * Sep. 06, 2025 
 * Oct. 2, 2025 - made responsive for smaller viewport screens
 * Nov. 20, 2025 - added unique IDs for each component instance, removed button animation
 -->
<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { initFlowbite } from 'flowbite'

const props = defineProps({
  columns: { type: Array, required: true },
})
const emit = defineEmits(['sort'])

const selectedSort = ref({})
const openSubmenu = ref(null)

// Generate unique IDs for each component instance
const uniqueId = Math.random().toString(36).substring(2, 11)
const dropdownId = ref(`dropdown-${uniqueId}`)
const buttonId = ref(`dropdown-button-${uniqueId}`)

const handleSort = (field, order) => {
  selectedSort.value[field] = order
  emit('sort', { field, order })
}

const toggleSubmenu = (key) => {
  openSubmenu.value = openSubmenu.value === key ? null : key
}

// ✅ Set default ASC for each column when component mounts
onMounted(async () => {
  props.columns.forEach((col) => {
    selectedSort.value[col.key] = 'asc' // default ASC
    emit('sort', { field: col.key, order: 'asc' }) // optional: emit immediately
  })
  // Wait for DOM to be ready before initializing Flowbite
  await nextTick()
  initFlowbite()
})
</script>

<template>
  <div class="relative">
    <!-- transition-transform duration-200 ease-in-out active:translate-y-1  -->
    <button
      :id="buttonId"
      :data-dropdown-toggle="dropdownId"
      data-dropdown-placement="left"
      type="button"
      class="me-2 md:mb-0 px-3 sm:px-5 py-2.5 rounded-lg cursor-pointer bg-flexben-sorting text-white focus:ring-4 focus:outline-none focus:bg-flexben-inform hover:bg-blue-100 responsive-control-height"
    >
      <svg
        class="w-4 h-4 sm:w-5 sm:h-5"
        viewBox="0 0 20 21"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M5 10.5H15M2.5 5.5H17.5M7.5 15.5H12.5"
          stroke="#1A1A1A"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>

    <!-- Dropdown Menu -->
    <div
      :id="dropdownId"
      class="z-10 hidden bg-white rounded-lg shadow-sm w-48 sm:w-52 dark:bg-gray-700"
    >
      <ul class="py-2 text-sm text-gray-700 dark:text-gray-200">
        <li v-for="col in columns" :key="col.key" class="relative">
          <div
            class="flex justify-between items-center px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer"
            @click="toggleSubmenu(col.key)"
          >
            <span>{{ col.label }}</span>
            <!-- Caret icon -->
            <svg
              class="w-4 h-4 text-gray-500"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M9 5l7 7-7 7"
              />
            </svg>
          </div>

          <!-- Nested submenu -->
          <ul
            class="absolute left-full top-0 bg-white dark:bg-gray-700 rounded-lg shadow-lg w-48 sm:w-56 py-2"
            v-show="openSubmenu === col.key"
          >
            <li class="px-4 py-1">
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  :name="'sort-' + col.key"
                  value="asc"
                  class="cursor-pointer"
                  :checked="selectedSort[col.key] === 'asc'"
                  @change="handleSort(col.key, 'asc')"
                />
                <span class="whitespace-nowrap">(A-Z)</span>
              </label>
            </li>
            <li class="px-4 py-1">
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  :name="'sort-' + col.key"
                  value="desc"
                  class="cursor-pointer"
                  :checked="selectedSort[col.key] === 'desc'"
                  @change="handleSort(col.key, 'desc')"
                />
                <span class="whitespace-nowrap">(Z-A)</span>
              </label>
            </li>
          </ul>
        </li>
      </ul>
    </div>
  </div>
</template>
<style scoped>
.responsive-control-height {
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

@media (max-height: 672px) {
  .responsive-control-height {
    height: 32px;
    padding-top: 0.25rem; /* reduce vertical padding on short viewports */
    padding-bottom: 0.25rem;
  }
}

@media (max-width: 640px) {
  .responsive-control-height {
    height: 40px;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }
}
</style>
