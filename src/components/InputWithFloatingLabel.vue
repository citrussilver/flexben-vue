<!-- 
 * InputWithFloatingLabel.vue - Textbox with floating label UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Aug. 21, 2025 
 * Added isCurrency prop to accomodate currency inputs
 * Added numberFormatter 
 * Added handleKeyDown for restricting input of currency to numbers only
 * Added condition to color the borders to blue when there's input
 * Sept 18, 2025 - Added fieldId to fix behavior of floating label - should go up when it is clicked while resting on the textfield space
 * Nov 7, 2025 - Added a clear button and made sure it has a good practice to prevent non-prop attributes from being automatically applied to the root <div> of component
 * Nov 24, 2025 - Added function for applying small font for labels 38 characters and above
 -->
<script setup>
import { ref, watch, computed, nextTick, onMounted } from 'vue'

const props = defineProps({
  fieldValidation: {
    type: Boolean,
    default: true,
  },
  fieldLabel: {
    type: String,
    default: '',
  },
  formField: {
    type: String,
    default: '',
  },
  isCurrency: {
    type: Boolean,
    default: false,
  },
  isEmail: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  isRequired: {
    type: Boolean,
    default: true,
  },
  showCommas: {
    type: Boolean,
    default: false,
  },
  forceBorder: {
    type: String,
    default: '',
  },
  isAge: {
    type: Boolean,
    default: false,
  },
  showClearButton: {
    type: Boolean,
    default: false,
  },
  encloseParenthesis: {
    type: Boolean,
    default: false,
  },
})

const model = defineModel({
  type: [String, Number],
  default: '',
})

const emit = defineEmits(['update:fieldValidation', 'blur'])
const input = ref(null)

// watch(props.fieldValidation, (newValue) => {
// });

const fieldId = computed(() => `textbox-${props.formField || Math.random()}`)

const isFocused = ref(false)

const isLongLabel = computed(() => {
  const length = props.fieldLabel ? props.fieldLabel.length : 0
  return length >= 38 // Apply small font for labels 38 characters and above
})

const numberFormatter = computed(() => {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: props.showCommas,
  })
})

const hasValue = computed(() => {
  const value = model.value
  return value !== null && value !== undefined && String(value) !== ''
})

function handleKeyDown(event) {
  try {
    // If it's not a currency field, do nothing.
    if (!props.isCurrency) {
      return
    }

    // Safety check: ensure event and event.target exist
    if (!event || !event.target) {
      return
    }

    // Safety check: ensure event.key exists
    const key = event.key
    if (!key || typeof key !== 'string') {
      return
    }

    // Safely get currentValue, defaulting to empty string if undefined/null
    const currentValue = String(event.target.value || '')

    // Allow essential control keys (Backspace, Tab, arrows, etc.)
    const isControlKey = [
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
    ].includes(key)

    // Allow clipboard shortcuts (Ctrl/Cmd + A, C, V, X)
    const isClipboardShortcut =
      (event.ctrlKey || event.metaKey) &&
      typeof key.toLowerCase === 'function' &&
      ['a', 'c', 'v', 'x'].includes(key.toLowerCase())

    if (isControlKey || isClipboardShortcut) {
      return
    }

    // Prevent a second decimal point
    if (key === '.' && currentValue.includes('.')) {
      event.preventDefault()
    }

    // Allow numbers and a single decimal point, but block everything else
    const isNumberOrDot = /^[0-9.]$/.test(key)
    if (!isNumberOrDot) {
      event.preventDefault()
    }
  } catch (error) {
    // Silently handle any errors from autofill or unexpected event structures
    console.warn('Error in handleKeyDown:', error)
    return
  }
}

const validateEmail = (email) => {
  return String(email)
    .toLowerCase()
    .match(
      /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|.(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/
    )
}

// const displayValue = computed({
//     // The 'get' function determines what to show.
//     get() {
//         // If the component is disabled (View Mode)...
//         if (props.disabled) {
//             // ...show 'Not set' for null/empty values, otherwise show the real value.
//             return model.value || '(Not set)';
//         }

//         if (!props.isCurrency) {
//             return model.value;
//         }

//         if(props.isEmail) {
//             const test = validateEmail(model.value)
//         }

//         // parse the model.value and apply formatting
//         const number = parseFloat(model.value);
//         return isNaN(number) ? '' : numberFormatter.format(number);
//     },
//     // The 'set' function updates the model when the user types (only in Edit Mode).
//     set(newValue) {

//         // Update the model directly as is, if it's not a currency
//         if (!props.isCurrency) {
//             model.value = newValue;
//             return;
//         }

//         // For currency fields, strip out everything that isn't a digit or a dot.
//         const sanitizedValue = newValue.replace(/[^0-9.]/g, '');

//         // Update the actual model with the clean, raw number string.
//         model.value = sanitizedValue;
//     }
// });

const displayValue = computed(() => {
  const currentValue = String(model.value ?? '') // Safely convert model to a string

  // If the user is typing, show the raw, unformatted model value.
  if (isFocused.value) {
    return currentValue
  }

  // If not focused, format if it's a currency or if commas are requested.
  if ((props.isCurrency || props.showCommas) && currentValue !== '') {
    const number = parseFloat(currentValue)
    if (isNaN(number)) {
      return ''
    }

    const formattedNumber = numberFormatter.value.format(number)
    if (props.encloseParenthesis) {
      return `(${formattedNumber})`
    }
    return formattedNumber
  }

  if (props.isAge && currentValue !== '') {
    return currentValue + ' years old'
  }

  return currentValue
})

const handleInput = (event) => {
  if (!props.isCurrency) {
    model.value = event.target.value
    return
  }

  // Just sanitize the input and update the model. That's it!
  const sanitizedValue = event.target.value.replace(/[^0-9.]/g, '')
  model.value = sanitizedValue
}

watch(
  () => model.value,
  (newValue) => {
    if (props.isEmail) {
      const isValid = !!validateEmail(newValue)
      emit('update:fieldValidation', isValid)
    }
  },
  { immediate: true }
)

onMounted(() => {
  if (input.value && input.value.hasAttribute('autofocus')) {
    input.value.focus()
  }
})

defineExpose({ focus: () => input.value.focus() })

const handleBlur = (event) => {
  isFocused.value = false
  emit('blur', event) // Keep emitting for the parent
}

const handleFocus = () => {
  isFocused.value = true
}
</script>
<script>
export default {
  inheritAttrs: false,
}
</script>
<template>
  <div class="relative flex gap-2" v-bind="$attrs">
    <label
      :for="fieldId"
      :class="[
        'absolute px-1 text-sm transition-all duration-200 ease-in-out',
        isLongLabel
          ? 'truncate max-w-[85%] small-font-label'
          : 'whitespace-nowrap',
        {
          // --- Positioning Classes ---
          // MOVED UP: When the input is focused OR has a value.
          '-top-[0.5rem] left-[0.57rem] bg-white rounded-full dark:bg-gray-800':
            isFocused || hasValue,
          // Apply text-xs only if NOT a long label
          'text-xs': (isFocused || hasValue) && !isLongLabel,

          // PLACEHOLDER: When not focused AND has no value.
          'top-[0.85rem]': !isFocused && !hasValue,
          'responsive-label-top': !isFocused && !hasValue,
          'left-[0.75rem]': !isFocused && !hasValue && !isCurrency,
          'left-12': !isFocused && !hasValue && isCurrency,

          // --- Color Classes (No changes needed here) ---
          'text-gray-600': disabled || !hasValue,
          'text-blue-500': !disabled && hasValue && fieldValidation,
          'text-red-500': !disabled && hasValue && !fieldValidation,
        },
      ]"
    >
      {{ fieldLabel }}
      <span class="text-red-500" v-if="!hasValue && !disabled && isRequired"
        >*</span
      >
    </label>

    <!-- currency symbol -->
    <div
      v-if="isCurrency"
      class="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
    >
      <span class="text-xs text-gray-800 dark:text-white">PHP</span>
    </div>

    <input
      :id="fieldId"
      type="text"
      placeholder=" "
      :value="displayValue"
      @input="handleInput"
      @keydown="handleKeyDown"
      @blur="handleBlur"
      @focus="handleFocus"
      class="bg-white peer bg-gray-50 border text-gray-900 text-sm rounded-lg block w-full p-2.5 focus:ring-blue-500 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:disabled:bg-gray-800"
      :class="{
        [forceBorder]: !!forceBorder,
        'pr-10': hasValue && !disabled, // Add padding for the clear button
        'responsive-input-height': true,
        'pl-12': isCurrency,
        'text-blue-400 dark:text-gray-500': disabled && !hasValue,

        // IF INVALID: Border is red, and stays red on focus.
        'border-red-500': !forceBorder && !disabled && !fieldValidation,
        // IF VALID & FILLED: Border is your chosen blue, and stays that color on focus.
        'border-blue-500':
          !forceBorder && !disabled && hasValue && fieldValidation,
        // IF EMPTY: Border is gray, but turns a standard blue on focus.
        // works as intended for UserInfoViewModal
        'border-gray-300 focus:border-blue-500':
          (!hasValue || disabled) && !forceBorder,
      }"
      :disabled="disabled"
      ref="input"
    />

    <button
      v-if="props.showClearButton && hasValue && !disabled"
      @click="model = ''"
      type="button"
      class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-200"
      aria-label="Clear input"
    >
      <svg
        class="w-4 h-4"
        fill="currentColor"
        viewBox="0 0 20 20"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          fill-rule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
          clip-rule="evenodd"
        ></path>
      </svg>
    </button>

    <slot></slot>
  </div>
</template>
<style scoped>
.responsive-input-height {
  height: 44px;
}

@media (max-height: 621px) {
  .responsive-input-height {
    height: 35px;
  }
  .responsive-label-top {
    top: 0.5rem;
  }
}

/* Apply 9px font-size for long labels (38+ characters) */
.small-font-label {
  font-size: 9px;
}

/* Apply 9px font-size when viewport is 1280px x 631px */
@media (width: 1280px) and (height: 631px) {
  label {
    font-size: 9px;
  }
}
</style>
