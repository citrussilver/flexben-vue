<!-- 
 * AutoCompleteSearch.vue - Enhanced version of Eli's search input with tag chips reusable component
 * Made stoic by Lan Nachor 😹 
 * Aug. 28, 2025 
 * 
 -->
<script setup>
import { ref, computed } from 'vue'

// use props and emits for v-model compatibility and customization
const props = defineProps({
  modelValue: { type: Array, required: true }, // v-model for selected items
  items: { type: Array, required: true }, // The full list of items to search from
  placeholder: { type: String, default: 'Search...' },
})
const emit = defineEmits(['update:modelValue'])

const searchQuery = ref('')
const showSuggestions = ref(false)

// Filter suggestions based on the search query
const suggestions = computed(() => {
  if (!searchQuery.value.trim()) return []

  const query = searchQuery.value.toLowerCase()
  const selectedIds = new Set(props.modelValue.map((u) => u.user_id))

  return props.items

    .filter((item) => {
      // properly handle null values before searching
      const fullName = (item.full_name ?? '').toLowerCase()
      const employeeNum = (item.employee_num ?? '').toString() // Safely convert to string
      const username = (item.username ?? '').toLowerCase()

      return (
        !selectedIds.has(item.user_id) &&
        (fullName.includes(query) ||
          employeeNum.includes(query) ||
          username.includes(query))
      )
    })
    .slice(0, 5) // Limit to 5 suggestions for performance
})

// Add a selected suggestion to the modelValue
const selectSuggestion = (user) => {
  // Emit an event to update the parent's v-model
  emit('update:modelValue', [...props.modelValue, user])
  searchQuery.value = ''
  showSuggestions.value = false
}

// Remove a chip
const removeSelected = (userId) => {
  emit(
    'update:modelValue',
    props.modelValue.filter((u) => u.user_id !== userId)
  )
}

// Hide suggestions when the input loses focus
// A small delay allows clicks on suggestions to register first
const handleBlur = () => {
  setTimeout(() => {
    showSuggestions.value = false
  }, 200)
}
</script>

<template>
  <div class="relative flex-1">
    <div
      class="flex items-center gap-2 border border-gray-300 dark:border-gray-600 rounded-md px-3 py-1.5 focus-within:ring-1 focus-within:ring-blue-500"
    >
      <div>
        <svg
          width="16"
          height="17"
          viewBox="0 0 16 17"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M14 14.5L10.0001 10.5M11.3333 7.16667C11.3333 9.744 9.244 11.8333 6.66667 11.8333C4.08934 11.8333 2 9.744 2 7.16667C2 4.58934 4.08934 2.5 6.66667 2.5C9.244 2.5 11.3333 4.58934 11.3333 7.16667Z"
            stroke="#1A1A1A"
            stroke-width="1.33333"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </div>

      <div
        class="flex flex-1 items-center flex-wrap gap-2 max-h-[56px] overflow-y-auto"
      >
        <span
          v-for="user in modelValue"
          :key="user.user_id"
          class="flex items-center bg-blue-500 dark:bg-blue-900 text-white dark:text-blue-200 px-2 py-0.5 rounded-full text-xs font-medium"
        >
          {{ user.full_name }}
          <button
            @click="removeSelected(user.user_id)"
            class="ml-1.5 -mr-0.5 text-white hover:text-red-500"
          >
            <svg
              class="h-3 w-3"
              stroke="currentColor"
              viewBox="0 0 14 15"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M10.5 4L3.5 11M3.5 4L10.5 11"
                stroke-width="1.16667"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </button>
        </span>

        <input
          v-model="searchQuery"
          @focus="showSuggestions = true"
          @blur="handleBlur"
          type="text"
          :placeholder="modelValue.length ? '' : placeholder"
          class="flex-1 min-w-[100px] border-0 focus:ring-0 outline-none text-sm bg-transparent"
        />
      </div>

      <button
        v-if="modelValue.length > 0"
        type="button"
        @click="emit('update:modelValue', [])"
        class="ml-auto px-3 py-1 text-xs bg-red-500 text-white rounded-md hover:bg-red-600"
      >
        Clear selection
      </button>
    </div>

    <ul
      v-if="showSuggestions && suggestions.length"
      class="absolute mt-1 w-full bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg shadow-lg z-90 max-h-60 overflow-y-auto"
    >
      <li
        v-for="s in suggestions"
        :key="s.user_id"
        @click="selectSuggestion(s)"
        class="px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600 cursor-pointer flex justify-between items-center"
      >
        <div>
          <div class="font-semibold text-gray-800 dark:text-gray-200">
            {{ s.full_name }}
          </div>
          <div class="text-xs text-gray-500 dark:text-gray-400">
            {{ s.username }}
          </div>
        </div>
        <div class="text-xs text-gray-500 dark:text-gray-400">
          #{{ s.employee_num }}
        </div>
      </li>
    </ul>
  </div>
</template>
