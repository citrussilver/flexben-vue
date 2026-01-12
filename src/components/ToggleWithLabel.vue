<!-- 
 * ToggleWithLabel.vue - Toggle with Label UI reusable component
 * Made specific for AllowanceGroup.vue and MedicalBenefits.vue components
 * Made stoic by Lan Nachor 😹  
 * Oct. 09, 2025 
 -->
<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: {
    type: [Boolean, String, Number],
    default: false,
  },
  label: {
    type: String,
    default: '',
  },
  labelDetail: {
    type: String,
    default: '',
  },
  //   toggle: {
  //     type: Boolean,
  //     default: false,
  //   },
  borderOn: {
    type: Boolean,
    default: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  /**
   * If true, the component will not automatically toggle its state on click.
   * Instead, it will only emit a 'click' event. The parent component is then
   * responsible for updating the modelValue prop to change the state.
   */
  preventUpdate: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'click'])

const handleClick = (event) => {
  if (props.disabled) {
    return
  }

  // If preventUpdate is true, just emit a click event and let the parent handle the state change.
  if (props.preventUpdate) {
    emit('click', event)
    return
  }

  // Default behavior: emit update:modelValue to support v-model.
  emit('update:modelValue', !props.modelValue)
}

const containerClasses = computed(() => [
  'flex items-center p-3 rounded-lg cursor-pointer',
  {
    'border border-gray-200 dark:border-gray-700': props.borderOn,
    'cursor-not-allowed opacity-50': props.disabled,
  },
])

const toggleContainerClasses = computed(() => [
  "relative w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600",
])
</script>

<template>
  <div :class="containerClasses" @click="handleClick">
    <input type="checkbox" :checked="modelValue" class="sr-only peer" />
    <!-- Toggle Switch -->
    <div :class="toggleContainerClasses"></div>

    <!-- Checkbox -->
    <!-- <div v-else class="flex items-center justify-center w-5 h-5 border rounded-md" :class="[modelValue ? 'bg-blue-500 border-blue-500' : 'border-gray-400']">
      <svg v-if="modelValue" class="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path>
      </svg>
    </div> -->

    <!-- Label -->
    <div class="ml-3 text-sm">
      <label
        v-if="label"
        class="font-medium text-gray-900 dark:text-gray-300"
        >{{ label }}</label
      >
      <p
        v-if="labelDetail"
        class="text-xs font-normal text-gray-500 dark:text-gray-400"
      >
        {{ labelDetail }}
      </p>
    </div>
  </div>
</template>
