<!-- 
 * Combobox.vue - An enhanced version of dropdown selector UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Aug. 21, 2025 
 * Added function to allow typing and highlighting of matched string
 * Added condition to color the borders to blue when there's input
 * Oct 23, 2025 - Toned down border color, change the text input background color to white
 -->
<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
// A simple directive to detect clicks outside the component.

const props = defineProps({
  modelValue: { type: [String, Number], required: true },
  options: { type: Array, required: true, default: () => [] },
  id: { type: String, required: true },
  name: { type: String, required: true },
  label: { type: String, default: '' },
  optionValue: { type: String, default: 'id' },
  optionLabel: { type: String, default: 'description' },
})

const emit = defineEmits(['update:modelValue'])

const isOpen = ref(false)
const searchText = ref('')
const highlightedIndex = ref(-1)

const comboboxContainer = ref(null)

// Find the full text of the currently selected item to display in the input
const getLabelFromValue = (value) => {
  const selectedOption = props.options.find(
    (opt) => opt[props.optionValue] === value
  )
  return selectedOption ? selectedOption[props.optionLabel] : ''
}

// Update the searchText, when the component loads or the modelValue changes
watch(
  () => props.modelValue,
  (newValue) => {
    searchText.value = getLabelFromValue(newValue)
  },
  { immediate: true }
)

const filteredOptions = computed(() => {
  if (!searchText.value) {
    return props.options
  }
  return props.options.filter((option) =>
    option[props.optionLabel]
      .toLowerCase()
      .includes(searchText.value.toLowerCase())
  )
})

const openDropdown = () => {
  isOpen.value = true
}
const closeDropdown = () => {
  isOpen.value = false
  highlightedIndex.value = -1
  // If the user clicks away without selecting, reset the input to the last valid selection
  searchText.value = getLabelFromValue(props.modelValue)
}

const handleInput = () => {
  isOpen.value = true
  highlightedIndex.value = -1
}

const selectOption = (option) => {
  const value = option[props.optionValue]
  emit('update:modelValue', value)
  searchText.value = option[props.optionLabel]
  closeDropdown()
}

const highlightNext = () => {
  if (highlightedIndex.value < filteredOptions.value.length - 1) {
    highlightedIndex.value++
  }
}

const highlightPrev = () => {
  if (highlightedIndex.value > 0) {
    highlightedIndex.value--
  }
}

const selectHighlighted = () => {
  const highlightedOption = filteredOptions.value[highlightedIndex.value]
  if (highlightedOption) {
    selectOption(highlightedOption)
  }
}

// This function finds the matching text and wraps it in a <strong> tag for highlighting
const highlightMatch = (text) => {
  if (!searchText.value) return text
  const regex = new RegExp(`(${searchText.value})`, 'gi')
  return text.replace(
    regex,
    '<strong class="font-bold text-blue-600">$1</strong>'
  )
}

// NEW: Manual click outside logic
const handleClickOutside = (event) => {
  if (
    comboboxContainer.value &&
    !comboboxContainer.value.contains(event.target)
  ) {
    closeDropdown()
  }
}

// NEW: Add the event listener when the component is mounted
onMounted(() => {
  document.addEventListener('mousedown', handleClickOutside)
})

// NEW: Remove the event listener before the component is unmounted to prevent memory leaks
onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleClickOutside)
})

// A computed property to determine if a real value (not the placeholder) has been selected
const hasValue = computed(() => {
  return (
    props.modelValue !== -1 &&
    props.modelValue !== '-1' &&
    props.modelValue !== null &&
    props.modelValue !== ''
  )
})
</script>

<template>
  <div class="relative w-full" ref="comboboxContainer">
    <!-- Text Input -->
    <input
      type="text"
      :id="id"
      :name="name"
      v-model="searchText"
      @focus="openDropdown"
      @input="handleInput"
      @keydown.down.prevent="highlightNext"
      @keydown.up.prevent="highlightPrev"
      @keydown.enter.prevent="selectHighlighted"
      @keydown.esc.prevent="closeDropdown"
      placeholder="&nbsp;"
      class="shadow-xs bg-white border text-gray-900 text-sm rounded-lg focus:ring-blue-600 focus:border-blue-600 block w-full responsive-control-height p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500 peer"
      :class="{
        'text-gray-900 dark:text-white': hasValue,
        'text-gray-500 dark:text-gray-400': !hasValue,
        'border-gray-300 dark:border-gray-600': !hasValue,
      }"
    />

    <!-- Floating Label -->
    <label
      :for="id"
      class="absolute text-sm duration-300 transform -translate-y-1/2 scale-75 top-[0.10rem] left-1.5 z-10 origin-[0] bg-gray-50 dark:bg-gray-700 px-1 text-blue-600 dark:text-blue-500 peer-placeholder-shown:scale-100 peer-placeholder-shown:top-1/2 peer-placeholder-shown:left-2.5 peer-placeholder-shown:bg-transparent peer-placeholder-shown:px-0 peer-placeholder-shown:text-gray-500 peer-placeholder-shown:dark:text-gray-400 peer-focus:text-blue-600 peer-focus:dark:text-blue-500"
    >
      {{ label }}
    </label>

    <!-- Dropdown Options List -->
    <ul
      v-if="isOpen && filteredOptions.length > 0"
      class="absolute z-20 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto dark:bg-gray-700 dark:border-gray-600"
    >
      <li
        v-for="(option, index) in filteredOptions"
        :key="option[optionValue]"
        @click="selectOption(option)"
        :class="{ 'bg-blue-100 dark:bg-blue-600': index === highlightedIndex }"
        class="px-4 py-2 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-600"
      >
        <!-- Use v-html directive to render the highlighted text -->
        <span v-html="highlightMatch(option[optionLabel])"></span>
      </li>
    </ul>
  </div>
</template>
<style scoped>
.responsive-control-height {
  height: 47px;
}

@media (max-height: 621px) {
  .responsive-control-height {
    height: 37px;
  }
}
</style>
