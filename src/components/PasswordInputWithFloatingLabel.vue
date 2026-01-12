<!-- 
 * PasswordInputWithFloatingLabel.vue - Password exclusive ver. of InputWithFloatingLabel
 * UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Aug. 21, 2025 
 * Added condition to color the borders to blue when there's input
 -->
<script setup>
import { ref, computed, onMounted } from 'vue'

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
  isPassword: {
    type: Boolean,
    default: false,
  },
  passwordsMismatch: {
    type: Boolean,
    default: false,
  },
  autocompleteString: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const model = defineModel({
  type: String,
  required: true,
})

// Computed property to safely handle model value
const modelValue = computed(() => model.value || '')

const input = ref(null)

const fieldId = computed(() => `textbox-${props.formField || Math.random()}`)

// watch(props.fieldValidation, (newValue) => {
// });

const isFocused = ref(false)

const showPassword = ref(false)

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

onMounted(() => {
  if (input.value.hasAttribute('autofocus')) {
    input.value.focus()
  }
})

defineExpose({ focus: () => input.value.focus() })
</script>
<template>
  <div class="relative flex gap-2">
    <label
      :for="fieldId"
      :class="[
        'absolute px-1 text-sm transition-all duration-200 ease-in-out pointer-events-none',
        {
          // Floated state
          '-top-[0.45rem] left-[0.57rem] text-xs bg-white rounded-full dark:bg-gray-800 label-top-sm-hasvalue':
            isFocused || modelValue.length > 0,
          // Placeholder state
          'top-[0.85rem] left-[0.75rem] text-gray-400 label-top-sm-empty':
            !isFocused && modelValue.length === 0,

          // Color states
          'text-blue-500': isFocused && fieldValidation && !passwordsMismatch,
          'text-red-500': isFocused && (!fieldValidation || passwordsMismatch),
          'text-gray-400': !isFocused && modelValue.length === 0,
          // Color when not focused but has value
          'text-blue-500':
            !isFocused &&
            modelValue.length > 0 &&
            fieldValidation &&
            !passwordsMismatch,
          'text-red-500':
            !isFocused &&
            modelValue.length > 0 &&
            (!fieldValidation || passwordsMismatch),
        },
      ]"
    >
      {{ fieldLabel }}
      <span class="text-red-500" v-if="modelValue.length === 0">*</span>
    </label>

    <input
      :id="fieldId"
      :type="showPassword ? 'text' : 'password'"
      v-model="model"
      placeholder=" "
      autocomplete="autocompleteString"
      :disabled="disabled"
      @focus="isFocused = true"
      @blur="isFocused = false"
      class="bg-white peer bg-gray-50 border text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full h-[47px] p-2.5 h-32-1250x621 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
      :class="{
        'border-blue-500': modelValue.length > 0,
        'border-gray-300': modelValue.length === 0,
        'border-red-500': !fieldValidation || passwordsMismatch,
      }"
      ref="input"
    />

    <div class="absolute top-[0.75rem] right-3 icon-top-sm">
      <button
        type="button"
        class="text-vampire-black dark:text-white hover:text-black-700 dark:hover:text-white rounded-xl px-[0.5]"
        :disabled="disabled"
        @click="togglePasswordVisibility"
      >
        <svg
          v-if="showPassword"
          class="w-[16px] h-[16px]"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M10.7429 5.09232C11.1494 5.03223 11.5686 5 12.0004 5C17.1054 5 20.4553 9.50484 21.5807 11.2868C21.7169 11.5025 21.785 11.6103 21.8231 11.7767C21.8518 11.9016 21.8517 12.0987 21.8231 12.2236C21.7849 12.3899 21.7164 12.4985 21.5792 12.7156C21.2793 13.1901 20.8222 13.8571 20.2165 14.5805M6.72432 6.71504C4.56225 8.1817 3.09445 10.2194 2.42111 11.2853C2.28428 11.5019 2.21587 11.6102 2.17774 11.7765C2.1491 11.9014 2.14909 12.0984 2.17771 12.2234C2.21583 12.3897 2.28393 12.4975 2.42013 12.7132C3.54554 14.4952 6.89541 19 12.0004 19C14.0588 19 15.8319 18.2676 17.2888 17.2766M3.00042 3L21.0004 21M9.8791 9.87868C9.3362 10.4216 9.00042 11.1716 9.00042 12C9.00042 13.6569 10.3436 15 12.0004 15C12.8288 15 13.5788 14.6642 14.1217 14.1213"
            stroke="black"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <svg
          v-else
          class="w-[16px] h-[16px]"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M2.42012 12.7132C2.28394 12.4975 2.21584 12.3897 2.17772 12.2234C2.14909 12.0985 2.14909 11.9015 2.17772 11.7766C2.21584 11.6103 2.28394 11.5025 2.42012 11.2868C3.54553 9.50484 6.8954 5 12.0004 5C17.1054 5 20.4553 9.50484 21.5807 11.2868C21.7169 11.5025 21.785 11.6103 21.8231 11.7766C21.8517 11.9015 21.8517 12.0985 21.8231 12.2234C21.785 12.3897 21.7169 12.4975 21.5807 12.7132C20.4553 14.4952 17.1054 19 12.0004 19C6.8954 19 3.54553 14.4952 2.42012 12.7132Z"
            stroke="black"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M12.0004 15C13.6573 15 15.0004 13.6569 15.0004 12C15.0004 10.3431 13.6573 9 12.0004 9C10.3435 9 9.0004 10.3431 9.0004 12C9.0004 13.6569 10.3435 15 12.0004 15Z"
            stroke="black"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span class="sr-only">Toggle password visibility</span>
      </button>
    </div>

    <slot></slot>
  </div>
</template>
<style scoped>
@media (max-width: 1250px) and (max-height: 621px) {
  .h-32-1250x621 {
    height: 32px !important;
  }
  /* Slightly reduce label top offsets on small viewport */
  .label-top-sm-hasvalue {
    top: -0.35rem !important;
  }
  .label-top-sm-empty {
    top: 0.45rem !important;
  }
  /* Adjust icon container top offset on small viewport */
  .icon-top-sm {
    top: 0.4rem !important;
  }
}
</style>
