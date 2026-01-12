<!-- 
 * CheckToggleAndLabel.vue - Checkbox and Toggle with Label UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Aug. 22, 2025 
 * Sept. 12, 2025 - added state, isTouched to manage change of border color to blue based
 * on API call interaction
 * emit 'interacted' to interact with parent, that initiates the API call
 -->
<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  checkBox: {
    type: Boolean,
    default: false,
  },
  toggle: {
    type: Boolean,
    default: false,
  },
  labelDetail: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  // optional. If it's not provided, the component manages its own state.
  // renamed to 'modelInteracted' for clarity to avoid confusion with v-model.
  modelInteracted: {
    type: Boolean,
    default: undefined,
  },
  borderOn: {
    type: Boolean,
    default: true,
  },
})

const model = defineModel({
  type: Boolean,
  required: false,
})

const emit = defineEmits(['interacted'])

// This state tracks if the user has interacted with the component.
const isTouched = ref(false)

const isCurrentlyInteracted = computed(() => {
  // If the parent is controlling the state (prop is not undefined), use the prop.
  if (props.modelInteracted !== undefined) {
    return props.modelInteracted
  }
  // Otherwise, use the component's internal state.
  return isTouched.value
})

const handleInteraction = () => {
  if (!isTouched.value) {
    isTouched.value = true
  }
  emit('interacted')
}

// Computed property for dynamic classes
const containerClasses = computed(() => {
  const baseClasses =
    'flex items-center px-3 py-3 transition-colors duration-200 responsive-input-height'

  if (props.borderOn) {
    // Show border with conditional coloring
    const borderClasses =
      isCurrentlyInteracted.value && !props.disabled
        ? 'border border-blue-500 dark:border-blue-500 rounded-lg'
        : 'border border-gray-300 dark:border-gray-700 rounded-lg'
    return `${baseClasses} ${borderClasses}`
  } else {
    // No border
    return baseClasses
  }
})
</script>
<template>
  <div :class="containerClasses">
    <div v-if="checkBox">
      <input
        id="default-checkbox"
        type="checkbox"
        v-model="model"
        @change="handleInteraction"
        class="w-[24px] h-[24px] text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600 disabled:bg-gray-200 disabled:border-gray-300 disabled:text-blue-300 disabled:cursor-not-allowed dark:disabled:bg-gray-600 dark:disabled:border-gray-500"
        :disabled="disabled"
      />
    </div>
    <div v-if="toggle" class="flex items-center">
      <label class="inline-flex items-center cursor-pointer">
        <input
          type="checkbox"
          v-model="model"
          class="sr-only peer"
          :disabled="disabled"
          @change="handleInteraction"
        />
        <div
          class="relative w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-4 peer-focus:ring-blue-300 dark:peer-focus:ring-blue-800 dark:bg-gray-700 peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-blue-600 dark:peer-checked:bg-blue-600"
        ></div>
      </label>
    </div>
    <div class="ml-3 text-gray-600 dark:text-white text-xs md:text-sm">
      <label>{{ labelDetail }}</label>
    </div>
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
