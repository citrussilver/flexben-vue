<!-- 
 * Accordion.vue - Custom Accordion UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Sept. 12, 2025
 * Sept. 19, 2025 - 
 -->
<script setup>
import { ref, watch } from 'vue'

// use to accept 'defaultOpen' state from the parent
const props = defineProps({
  defaultOpen: {
    type: Boolean,
    default: false,
  },
})

// watch 'defaultOpen' prop. If the parent tells it to open or close,
// it will update its own 'isOpen' state to match.
watch(
  () => props.defaultOpen,
  (newValue) => {
    isOpen.value = newValue
  }
)

// A reactive variable to track the open/closed state.
// It will be true if 'defaultOpen' is true, otherwise false.
const isOpen = ref(props.defaultOpen)

// A simple function to toggle the state.
function toggleAccordion() {
  isOpen.value = !isOpen.value
}
</script>

<template>
  <div
    class="border border-gray-200 rounded-lg shadow-sm bg-white dark:bg-gray-800 dark:border-gray-700"
  >
    <button
      type="button"
      @click="toggleAccordion"
      class="flex items-center justify-between w-full p-4 text-left font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 dark:focus:ring-blue-800 dark:bg-gray-800"
      :class="{ 'rounded-t-lg': true, 'rounded-b-lg': !isOpen }"
      aria-expanded="isOpen"
    >
      <slot name="header"></slot>

      <svg
        class="w-3 h-3 shrink-0 text-gray-500 dark:text-gray-400 transition-transform duration-200"
        :class="{ 'rotate-180': isOpen }"
        aria-hidden="true"
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 10 6"
      >
        <path
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="M9 5 5 1 1 5"
        />
      </svg>
    </button>

    <div v-show="isOpen" class="border-t border-gray-200 dark:border-gray-700">
      <div class="p-4">
        <slot></slot>
      </div>
    </div>
  </div>
</template>
