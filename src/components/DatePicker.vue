<!-- 
 * DatePicker.vue - Enhanced Flowbite DatePicker UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Aug. 21, 2025 
 * Sept. 12, 2025 - Added pickerType prop, to control the picker mode
 * Sept. 23, 2025 - Removed pickerType for year, in favor of YearPicker.vue
 -->
<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { Datepicker } from 'flowbite'

// --- PROPS & EMITS ---
const props = defineProps({
  modelValue: {
    type: String,
    default: '',
  },
  label: {
    type: String,
    default: 'Date',
  },
  isValid: {
    type: Boolean,
    default: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  isRequired: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

// --- REFS ---
const datepickerEl = ref(null)
const datepickerInstance = ref(null)

const displayValue = computed(() => {
  // Show "Not set" only if disabled and the modelValue is null or empty.
  if (props.disabled && !props.modelValue) {
    return 'Not set'
  }
  // Otherwise, show the actual modelValue.
  return props.modelValue
})

// Computed property for label classes to avoid complex template expressions
const labelClasses = computed(() => {
  const hasValue =
    props.modelValue || (props.disabled && displayValue.value === 'Not set')
  const isInCenter =
    !props.modelValue && !(props.disabled && displayValue.value === 'Not set')

  return {
    // Base classes
    'absolute px-1 text-sm transition-all duration-200 ease-in-out pointer-events-none': true,

    // Position classes
    '-top-2 left-2 text-xs bg-white dark:bg-gray-800': hasValue,
    'top-3.5 left-10': isInCenter,
    'responsive-date-label-top': isInCenter,

    // Color classes
    'text-gray-400': props.disabled || !props.modelValue,
    'text-blue-500': !props.disabled && props.isValid && props.modelValue,
    'text-red-500': !props.disabled && !props.isValid && props.modelValue,
  }
})

// --- HELPER FUNCTIONS ---
// Handle input to allow only digits and hyphens (but preserve datepicker formatting)
const handleInput = (event) => {
  const value = event.target.value
  // If the value matches a date format (yyyy-mm-dd), allow it (datepicker formatted it)
  // Otherwise, remove non-digit and non-hyphen characters from manual typing
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const sanitized = value.replace(/[^\d-]/g, '')
    if (value !== sanitized) {
      event.target.value = sanitized
      // Trigger input event to update the datepicker
      event.target.dispatchEvent(new Event('input', { bubbles: true }))
    }
  }
}

// Handle keydown to prevent non-digit and non-hyphen characters
const handleKeydown = (event) => {
  // Allow: backspace, delete, tab, escape, enter, arrow keys, home, end
  if (
    [
      'Backspace',
      'Delete',
      'Tab',
      'Escape',
      'Enter',
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Home',
      'End',
    ].includes(event.key)
  ) {
    return
  }

  // Allow Ctrl/Cmd combinations (Ctrl+A, Ctrl+C, Ctrl+V, etc.)
  if (event.ctrlKey || event.metaKey) {
    return
  }

  // Allow digits (0-9) and hyphen (-)
  if (!/^[\d-]$/.test(event.key)) {
    event.preventDefault()
  }
}

// Handle paste to sanitize pasted content (allow digits and hyphens)
const handlePaste = (event) => {
  event.preventDefault()
  const pastedText = (event.clipboardData || window.clipboardData).getData(
    'text'
  )
  const sanitized = pastedText.replace(/[^\d-]/g, '')
  if (sanitized) {
    const input = event.target
    const start = input.selectionStart
    const end = input.selectionEnd
    const currentValue = input.value || ''
    const newValue =
      currentValue.substring(0, start) + sanitized + currentValue.substring(end)
    input.value = newValue.replace(/[^\d-]/g, '')
    // Trigger input event to update the datepicker
    input.dispatchEvent(new Event('input', { bubbles: true }))
    // Set cursor position
    const newCursorPos = start + sanitized.length
    input.setSelectionRange(newCursorPos, newCursorPos)
  }
}

const initializeDatepicker = () => {
  if (datepickerEl.value && !datepickerInstance.value) {
    // Only init if it doesn't exist
    let datepickerOptions = {
      autohide: true,
      todayHighlight: true,
    }

    datepickerOptions.format = 'yyyy-mm-dd'

    datepickerInstance.value = new Datepicker(
      datepickerEl.value,
      datepickerOptions
    )

    if (props.modelValue) {
      datepickerInstance.value.setDate(props.modelValue)
    }

    datepickerEl.value.addEventListener('changeDate', () => {
      const formattedDate = datepickerEl.value.value
      emit('update:modelValue', formattedDate)
      emit('change', formattedDate)
    })

    // Handle input changes that result in valid dates (for typing)
    handleInputChangeRef = (event) => {
      const value = event.target.value
      // Check if the value is a valid date format (yyyy-mm-dd)
      if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        // Validate that it's a real date
        const date = new Date(value)
        if (!isNaN(date.getTime())) {
          emit('change', value)
        }
      }
    }

    // Add input validation event listeners
    datepickerEl.value.addEventListener('input', handleInput)
    datepickerEl.value.addEventListener('input', handleInputChangeRef)
    datepickerEl.value.addEventListener('keydown', handleKeydown)
    datepickerEl.value.addEventListener('paste', handlePaste)
  }
}

// Store handleInputChange reference for cleanup
let handleInputChangeRef = null

const destroyDatepicker = () => {
  if (datepickerInstance.value) {
    // Remove input validation event listeners
    if (datepickerEl.value) {
      datepickerEl.value.removeEventListener('input', handleInput)
      if (handleInputChangeRef) {
        datepickerEl.value.removeEventListener('input', handleInputChangeRef)
        handleInputChangeRef = null
      }
      datepickerEl.value.removeEventListener('keydown', handleKeydown)
      datepickerEl.value.removeEventListener('paste', handlePaste)
    }
    datepickerInstance.value.destroy()
    datepickerInstance.value = null
  }
}

onMounted(() => {
  // Only create the datepicker if it's not disabled initially
  if (!props.disabled) {
    initializeDatepicker()
  }
})

onUnmounted(() => {
  // Standard cleanup
  destroyDatepicker()
})

// --- WATCHERS ---
watch(
  () => props.modelValue,
  (newValue) => {
    if (datepickerInstance.value) {
      datepickerInstance.value.setDate(newValue)
    }
  }
)

// Watch for changes to the disabled prop to create or destroy the instance
watch(
  () => props.disabled,
  (isDisabled) => {
    if (isDisabled) {
      destroyDatepicker()
    } else {
      initializeDatepicker()
    }
  }
)
</script>

<template>
  <div class="relative w-full">
    <!-- Floating Label -->
    <label :for="label" :class="labelClasses">
      {{ label }}
      <span
        class="text-red-500"
        v-if="
          !modelValue && !disabled && isRequired && displayValue !== 'Not set'
        "
        >*</span
      >
    </label>

    <!-- Calendar Icon -->
    <div
      class="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none"
    >
      <svg
        width="16"
        height="17"
        viewBox="0 0 16 17"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M14 7.16732H2M10.6667 1.83398V4.50065M5.33333 1.83398V4.50065M5.2 15.1673H10.8C11.9201 15.1673 12.4802 15.1673 12.908 14.9493C13.2843 14.7576 13.5903 14.4516 13.782 14.0753C14 13.6475 14 13.0874 14 11.9673V6.36732C14 5.24721 14 4.68716 13.782 4.25934C13.5903 3.88301 13.2843 3.57705 12.908 3.3853C12.4802 3.16732 11.9201 3.16732 10.8 3.16732H5.2C4.0799 3.16732 3.51984 3.16732 3.09202 3.3853C2.71569 3.57705 2.40973 3.88301 2.21799 4.25934C2 4.68716 2 5.24721 2 6.36732V11.9673C2 13.0874 2 13.6475 2.21799 14.0753C2.40973 14.4516 2.71569 14.7576 3.09202 14.9493C3.51984 15.1673 4.0799 15.1673 5.2 15.1673Z"
          stroke="#666666"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </div>

    <input
      :id="label"
      ref="datepickerEl"
      type="text"
      :value="displayValue"
      placeholder=" "
      autocomplete="off"
      class="peer pl-10 border text-gray-800 text-sm rounded-lg block w-full p-2.5 dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-500 dark:focus:border-blue-500 disabled:cursor-not-allowed"
      :class="{
        'responsive-control-height': true,
        'border-gray-300 dark:border-gray-500': disabled,
        'border-red-500 dark:border-red-600': !disabled && !isValid,
        'border-blue-500 dark:border-blue-500':
          !disabled && isValid && modelValue,
        'border-gray-300 dark:border-gray-600':
          !disabled && isValid && !modelValue,
      }"
      :disabled="disabled"
    />
  </div>
</template>
<style scoped>
.responsive-control-height {
  height: 47px;
}

@media (max-height: 621px) {
  .responsive-control-height {
    height: 32px;
    padding-top: 0.25rem;
    padding-bottom: 0.25rem;
  }
  .responsive-date-label-top {
    top: 0.5rem;
  }
}
</style>
