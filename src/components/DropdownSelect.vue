<!-- 
  * DropdownSelect.vue - Dropdown selector UI reusable component
  * Made stoic by Lan Nachor 😹  
  * Aug. 22, 2025 
  * Added condition to color the borders to blue when there's input
  -->
<script setup>
import { ref, watch, computed } from 'vue'

// Define the component's props
const props = defineProps({
  modelValue: {
    // Allow 'null' so the placeholder can have a non-interfering value.
    type: [String, Number, null],
    required: true,
    default: '',
  },
  options: {
    type: Array,
    required: true,
    default: () => [],
  },
  valueAsString: {
    type: Boolean,
    default: false,
  },
  label: {
    type: String,
    default: '',
  },
  placeholder: {
    type: String,
    default: '-- Please select --',
  },
  optionValue: {
    type: String,
    default: 'id',
  },
  optionLabel: {
    type: String,
    default: 'description',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  fieldValidation: {
    type: Boolean,
    default: true,
  },
  isRequired: {
    type: Boolean,
    default: true,
  },
  isSelectLabelBold: {
    type: Boolean,
    default: false,
  },
})

// Define the emits for v-model. No changes needed here.
const emit = defineEmits([
  'update:modelValue',
  'update:fieldValidation',
  'change',
])

const isFocused = ref(false)

// This computed property is the ONLY thing needed to make v-model work.
// No changes needed here, it was already correct.
const selectedValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
    // We can also emit the generic 'change' event from here for consistency.
    emit('change', value)
  },
})

// Correctly check if a meaningful value has been selected.
const hasValue = computed(() => {
  // Simplified this check to be more robust.
  return props.modelValue !== null && props.modelValue !== ''
})

const isInvalid = computed(() => {
  return !props.fieldValidation && !hasValue.value
})

const isDefault = computed(() => !isFocused.value && !hasValue.value)

// Show placeholder only when the user is interacting with the dropdown.
const showPlaceholder = computed(() => {
  return props.placeholder && isFocused.value
})
</script>

<template>
  <div class="relative flex-1">
    <select
      v-model="selectedValue"
      @focus="isFocused = true"
      @blur="isFocused = false"
      class="shadow-xs border text-gray-900 text-sm rounded-lg focus:ring-blue-600 focus:border-blue-600 block w-full responsive-control-height dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
      :class="{
        'border-red-500 focus:ring-red-500 focus:border-red-500 dark:border-red-500':
          isInvalid && !disabled,
        'border-blue-500': hasValue && !isInvalid && !disabled,
        'border-gray-300 dark:border-gray-600':
          !hasValue && !isInvalid && !disabled,
        'bg-gray-100 border-gray-300 text-gray-400 cursor-not-allowed dark:bg-gray-800':
          disabled,
        'font-semibold': isSelectLabelBold,
      }"
      :disabled="disabled"
    >
      <option v-if="showPlaceholder" :value="null" disabled>
        {{ placeholder }}
      </option>

      <option
        v-for="option in options"
        :key="option[optionValue]"
        :value="valueAsString ? option[optionLabel] : option[optionValue]"
      >
        {{ option[optionLabel] }}
      </option>
    </select>

    <!-- 
      The floating label.
      - When floated, it moves to the top border and gets a background color to simulate a "cutout".
      - The dynamic class binding handles the color and position change.
      - `pointer-events-none` ensures you can click "through" the label onto the select box.
    -->
    <label
      :class="[
        isFocused || hasValue
          ? 'top-0 -translate-y-1/2 scale-75 bg-gray-50 dark:bg-gray-700 px-1'
          : '',
        (isFocused || hasValue) && !disabled
          ? 'text-blue-600 dark:text-blue-500'
          : '',
        (isFocused || hasValue) && disabled ? 'text-gray-400' : '',
        isDefault
          ? 'top-1/2 -translate-y-1/2 text-gray-500 dark:text-gray-400'
          : '',
        !isFocused && !hasValue && disabled
          ? 'top-1/2 -translate-y-1/2 text-gray-400'
          : '',
      ]"
      class="absolute left-[1rem] duration-300 transform origin-[0] pointer-events-none z-10 text-sm rounded-lg"
    >
      {{ label }}
      <span
        class="text-red-500"
        v-if="!selectedValue && !disabled && isRequired"
        >*</span
      >
    </label>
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
