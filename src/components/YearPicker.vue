<!--
* YearPicker.vue 
* Made stoic by Lan Nachor 😹 - A reusable Vue 3 component based from Flowbite Datepicker, configured for single year selection.
* developed indepedent from DatePicker.vue
-->
<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { Datepicker } from 'flowbite-datepicker'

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
  isEdit: {
    type: Boolean,
    default: false,
  },
})
const emit = defineEmits(['update:modelValue', 'invalid-click'])

const yearPickerEl = ref(null)
const datepickerInstance = ref(null)

// --- HELPER FUNCTIONS ---

const initializeDatepicker = () => {
  if (yearPickerEl.value && !datepickerInstance.value) {
    const dp = new Datepicker(yearPickerEl.value, {
      pickLevel: 2,
      format: 'yyyy',
      autohide: false,
    })
    datepickerInstance.value = dp

    // *** THE FIX ***
    // After the instance is created, immediately set its date if a modelValue already exists.
    // This resolves the race condition where the watcher fires before the instance is ready.
    if (props.modelValue) {
      // Use a full date string for reliable parsing by the library.
      datepickerInstance.value.setDate(`${props.modelValue}-01-01`)
    }

    yearPickerEl.value.addEventListener('show', () => {
      setTimeout(() => {
        const currentYear = new Date().getFullYear()
        const datepickerPopup = document.querySelector('.datepicker-dropdown')
        if (!datepickerPopup) return

        const yearElements = datepickerPopup.querySelectorAll(
          '.datepicker-view .year'
        )
        yearElements.forEach((yearEl) => {
          const year = parseInt(yearEl.textContent, 10)
          if (year < currentYear) {
            yearEl.classList.add('disabled')
          }
        })

        if (!datepickerPopup.dataset.clickListenerAttached) {
          datepickerPopup.addEventListener('click', (event) => {
            // Find the closest year button, disabled or not.
            const yearButton = event.target.closest('.year')

            // If no year button was clicked at all, do nothing.
            if (!yearButton) return

            // NOW, check if the button found, has the 'disabled' class.
            if (yearButton.classList.contains('disabled')) {
              emit('invalid-click')
            } else {
              // It's a valid year, so update the model.
              const selectedYear = yearButton.textContent
              emit('update:modelValue', selectedYear)
            }

            datepickerInstance.value.hide()
          })
          datepickerPopup.dataset.clickListenerAttached = 'true'
        }
      }, 100)
    })
  }
}

const destroyDatepicker = () => {
  if (datepickerInstance.value) {
    datepickerInstance.value.destroy()
    datepickerInstance.value = null
  }
}

// --- LIFECYCLE HOOKS ---

onMounted(() => {
  if (!props.disabled) {
    initializeDatepicker()
  }
})

onUnmounted(() => {
  destroyDatepicker()
})

// --- WATCHERS ---

watch(
  () => props.modelValue,
  (newValue) => {
    if (datepickerInstance.value) {
      if (newValue) {
        datepickerInstance.value.setDate(`${newValue}-01-01`)
      } else {
        // If the modelValue is cleared, clear the datepicker's input as well.
        datepickerInstance.value.setDate(undefined)
      }
    }
  }
)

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
  <div class="relative w-full max-w-sm">
    <div class="relative">
      <label
        :for="label"
        :class="{
          'absolute px-1 text-sm transition-all duration-200 ease-in-out pointer-events-none': true,
          '-top-2 left-2 text-xs bg-white dark:bg-gray-800': modelValue,
          'top-3.5 left-10': !modelValue,
          'text-gray-400': disabled || !modelValue,
          'text-blue-500': !disabled && isValid && modelValue,
          'text-red-500': !disabled && !isValid && modelValue,
        }"
      >
        {{ label }}
        <span class="text-red-500" v-if="!modelValue && !disabled">*</span>
      </label>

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
        :value="modelValue"
        ref="yearPickerEl"
        :id="label"
        type="text"
        class="peer pl-10 border text-gray-800 text-sm rounded-lg block w-full h-[47px] p-2.5 dark:bg-gray-700 dark:text-white focus:ring-blue-500 focus:border-blue-500 dark:focus:ring-blue-500 dark:focus:border-blue-500 disabled:cursor-not-allowed"
        :class="{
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
  </div>
</template>

<style scoped>
:deep(.datepicker-view .year.disabled) {
  pointer-events: none !important;
  background-color: #f3f4f6;
  color: #9ca3af;
}
</style>
