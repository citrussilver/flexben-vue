<!-- 
 * SearchInput.vue
 * OG Author: Elijah Zacarias
 * Made stoic by Lan Nachor 😹 
 * Sept. 05, 2025 
 * 
 -->
<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Search...' },
  debounce: { type: Number, default: 0 },
  fullWidth: { type: Boolean, default: false }, // <-- your new prop
})

const emit = defineEmits(['update:modelValue', 'search'])
const localValue = ref(props.modelValue)
const inputRef = ref(null)

let timeoutId

watch(
  () => props.modelValue,
  (val) => (localValue.value = val)
)

const updateValue = (val) => {
  if (props.debounce > 0) {
    clearTimeout(timeoutId)
    timeoutId = setTimeout(() => emit('update:modelValue', val), props.debounce)
  } else {
    emit('update:modelValue', val)
  }
}

const triggerSearch = () => emit('search', localValue.value)

defineExpose({ focus: () => inputRef.value?.focus() })
</script>

<template>
  <div class="flex items-center w-full">
    <input
      ref="inputRef"
      type="text"
      :placeholder="placeholder"
      v-model="localValue"
      @input="updateValue($event.target.value)"
      :class="[
        // Replace width classes with flex-1 to make the input grow
        'flex-1 w-full text-xs sm:text-sm border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 p-2 sm:p-2.5 bg-gray-50 text-gray-900 dark:bg-gray-700 dark:border-gray-600 dark:text-white',
      ]"
    />

    <button
      type="button"
      @click="triggerSearch"
      class="p-2 sm:p-2.5 ml-2 text-xs sm:text-sm font-medium text-white bg-flexben-skyblue rounded-lg border hover:bg-blue-800 focus:ring-4 focus:outline-none responsive-search-button"
    >
      <svg class="w-3 h-3 sm:w-4 sm:h-4" fill="none" viewBox="0 0 20 20">
        <path
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          d="m19 19-4-4m0-7A7 7 0 1 1 1 8a7 7 0 0 1 14 0Z"
        />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.responsive-search-button {
  min-width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
}

@media (min-width: 640px) {
  .responsive-search-button {
    min-width: 44px;
    height: 44px;
  }
}
</style>
