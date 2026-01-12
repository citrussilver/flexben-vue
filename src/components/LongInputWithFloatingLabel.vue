<!-- 
* LongInputWithFloatingLabel.vue - A simplified, display-only version of the input component.
* Tailored for the "User group" field in the User Info view.
* Made stoic by Lan Nachor 😹  
* Oct 10, 2025
 -->
<script setup>
import { computed } from 'vue'

const props = defineProps({
  fieldLabel: {
    type: String,
    default: '',
  },
  formField: {
    type: String,
    default: '',
  },
  forceBorder: {
    type: String,
    default: '',
  },
})

const model = defineModel()

const fieldId = computed(() => `textbox-${props.formField || Math.random()}`)

const hasValue = computed(() => {
  const value = model.value
  return value !== null && value !== undefined && String(value) !== ''
})
</script>
<template>
  <div class="relative flex gap-2">
    <label
      :for="fieldId"
      :class="[
        'absolute px-1 text-sm transition-all duration-200 ease-in-out',
        {
          // Always position the label up since the input is disabled and has a value
          '-top-[0.5rem] left-[0.57rem] text-xs bg-white rounded-full dark:bg-gray-800': true,
          // Color the label based on the border color
          'text-gray-600': !forceBorder,
          'text-red-500': forceBorder === 'border-red-500',
        },
      ]"
    >
      {{ fieldLabel }}
    </label>

    <input
      :id="fieldId"
      type="text"
      placeholder=" "
      :value="model"
      class="bg-white peer bg-gray-50 border border-blue-500 text-gray-900 text-xs rounded-lg block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:disabled:bg-gray-800 text-blue-400 dark:text-gray-500"
      :class="[
        'responsive-input-height',
        forceBorder ? forceBorder : 'border-gray-300',
        // { 'text-red-500 dark:text-red-500': forceBorder } // - makes the text red when forceBorder is on too
      ]"
      disabled
    />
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
</style>
