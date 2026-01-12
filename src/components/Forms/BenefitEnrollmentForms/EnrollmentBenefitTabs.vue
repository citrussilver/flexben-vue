<!-- 
 * EnrollmentBenefitTabs.vue - Specialized Tabs with Vue Transitions UI reusable component
 * Made stoic by Lan Nachor 😹 
 * Oct. 8, 2025 - 
 * Dec. 2, 2025 - Added miscBadge to show a badge on the last tab
 -->
<script setup>
import { ref, watch, computed } from 'vue'

const props = defineProps({
  tabItems: {
    type: Array,
    required: true,
  },
  // Use v-model to allow the parent to control/react to the active tab
  modelValue: {
    type: String,
    required: true,
  },
  // separates general or form tab active tab styling
  generalTab: {
    type: Boolean,
    default: true,
  },
  showMiscBadge: {
    type: Boolean,
    default: false,
  },
  miscBadge: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue'])

// Local state for the active tab ID
const activeTabId = ref(props.modelValue)

// Watch for changes from the parent component
watch(
  () => props.modelValue,
  (newValue) => {
    activeTabId.value = newValue
  }
)

const selectTab = (id) => {
  activeTabId.value = id
  emit('update:modelValue', id) // Inform the parent of the change
}

// Check if a tab is the last one
const isLastTab = (index) => {
  return index === props.tabItems.length - 1
}
</script>

<template>
  <div class="dark:bg-gray-700">
    <div class="dark:border-gray-700 dark:bg-gray-700">
      <ul
        class="tabs-scroll flex flex-nowrap overflow-x-auto overflow-y-hidden whitespace-nowrap text-sm font-medium text-center gap-2 px-1 pb-2"
        role="tablist"
      >
        <li
          v-for="(tab, index) in tabItems"
          :key="tab.id"
          :class="[
            'dark:text-white shrink-0',
            isLastTab(index) && miscBadge.length > 0 ? 'relative' : '',
          ]"
          role="presentation"
        >
          <button
            @click="selectTab(tab.id)"
            :class="[
              'group relative inline-flex items-center justify-center px-4 py-3 border-b-2 rounded-t-lg focus:outline-none',
              tab.id === 'medical-benefits' ? 'medical-benefits-tab' : '',
              !generalTab && activeTabId === tab.id
                ? 'text-blue-600 !border-blue-600 dark:text-blue-500 dark:border-blue-500 hover:border-white'
                : 'border-transparent hover:text-gray-600 hover:border-gray-300 dark:hover:text-gray-300',
              generalTab && activeTabId === tab.id
                ? 'bg-blue-500 text-white border-blue-500 dark:text-white dark:border-blue-500'
                : 'border-transparent hover:text-gray-600 hover:border-gray-300 dark:hover:text-gray-300',
              isLastTab(index) && miscBadge.length > 0 ? 'has-misc-badge' : '',
            ]"
            :style="
              isLastTab(index) && miscBadge.length > 0
                ? { '--misc-badge-content': `'${miscBadge}'` }
                : {}
            "
            type="button"
            role="tab"
            :aria-selected="activeTabId === tab.id"
          >
            <span>{{ tab.label }}</span>
            <!-- Underline indicator: grows on hover, stays when active -->
            <span
              class="absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-0.5 w-full rounded bg-current opacity-70 transform origin-center scale-x-0 transition-transform duration-200 ease-out group-hover:scale-x-100 group-hover:opacity-100"
              :class="activeTabId === tab.id ? 'scale-x-100 opacity-100' : ''"
            ></span>
          </button>
        </li>
      </ul>
    </div>

    <div id="tabContent">
      <Transition name="page-swap" mode="out-in">
        <div :key="activeTabId" class="rounded-lg dark:bg-gray-800">
          <slot :name="activeTabId"></slot>
        </div>
      </Transition>
    </div>
  </div>
</template>

<style scoped>
/* Encapsulate transition styles within the component */
.page-swap-enter-active,
.page-swap-leave-active {
  transition: all 0.3s ease-in-out;
}

.page-swap-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.page-swap-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

/* Horizontal tabs scrollbar styling */
.tabs-scroll {
  scrollbar-width: thin; /* Firefox */
  scrollbar-color: #cbd5e1 transparent; /* thumb, track */
}

.tabs-scroll::-webkit-scrollbar {
  height: 6px;
}

.tabs-scroll::-webkit-scrollbar-track {
  background: transparent;
}

.tabs-scroll::-webkit-scrollbar-thumb {
  background-color: #cbd5e1; /* slate-300 */
  border-radius: 9999px;
}

.tabs-scroll::-webkit-scrollbar-thumb:hover {
  background-color: #94a3b8; /* slate-400 */
}

/* Misc badge on last tab using :after pseudo-element */
.has-misc-badge::after {
  content: var(--misc-badge-content);
  position: absolute;
  left: 100%;
  top: 50%;
  transform: translateY(-50%);
  margin-left: 0.5rem;
  padding: 0.125rem 0.375rem;
  font-size: 0.75rem;
  line-height: 1;
  background-color: #91f7bb; /* bg-green-50 */
  color: #374151; /* gray-700 */
  border-radius: 0.375rem;
  font-weight: 500;
  white-space: nowrap;
  z-index: 10;
}

.dark .has-misc-badge::after {
  background-color: #4b5563; /* gray-600 */
  color: #f3f4f6; /* gray-100 */
}
</style>
