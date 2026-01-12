<!-- 
 * AllowanceGroup.vue - Custom renderer of various allowances UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Sept. 19, 2025
 * Nov. 25, 2025 - Added MODA logic
 -->
<script setup>
import { computed, watch, ref } from 'vue'
import ToggleWithLabel from '@/components/ToggleWithLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import { formatNumber } from '@/utils/helpers.js'

// Use defineModel for easy v-model integration
const selectedOptionKey = defineModel({ type: String, default: 'none' })

const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  options: {
    type: Array,
    required: true,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  isUserAdmin: {
    type: Boolean,
    default: false,
  },
  is_moda: {
    type: String,
    default: '0',
  },
  default_points_id: {
    type: [String, Number],
    default: null,
  },
})

const emit = defineEmits(['update:options', 'before-select'])

// Calculate used points for this specific group
const usedPoints = computed(() => {
  if (!props.options) return '0.00'
  const selectedOption = props.options.find(
    (opt) => opt.id === selectedOptionKey.value
  )
  return selectedOption
    ? formatNumber(selectedOption.points.toFixed(2))
    : '0.00'
})

// Find the option matching default_points_id (for MODA logic)
const defaultPointsOption = computed(() => {
  if (!props.options || props.is_moda !== '1' || !props.default_points_id)
    return null
  return props.options.find((opt) => opt.id == props.default_points_id) || null
})

// Store the initial default points value when component loads
const initialDefaultPoints = ref(null)

// Watch for when options are loaded and store the initial default points value
watch(
  () => [props.options, props.is_moda, props.default_points_id],
  ([options, is_moda, default_points_id]) => {
    // Only store initial value once when component loads and is_moda is '1'
    if (
      is_moda === '1' &&
      options &&
      Array.isArray(options) &&
      default_points_id &&
      initialDefaultPoints.value === null
    ) {
      const defaultOption = options.find((opt) => opt.id == default_points_id)
      if (defaultOption) {
        initialDefaultPoints.value = Number(defaultOption.points)
      }
    }
  },
  { immediate: true }
)

// Check if an option should be disabled based on MODA rules
const isOptionDisabled = (option) => {
  // If not MODA, use default disabled logic
  if (props.is_moda !== '1') {
    return props.disabled || props.isUserAdmin
  }

  // For MODA: use the initial default points value (stored on load) as baseline
  // This ensures the original default selection remains selectable even if user changes to lower points
  if (initialDefaultPoints.value !== null) {
    const optionPoints = Number(option.points)
    if (optionPoints > initialDefaultPoints.value) {
      return true
    }
  }

  // Otherwise, use default disabled logic
  return props.disabled || props.isUserAdmin
}

// When a toggle is clicked, emit an event to the parent for validation before changing state.
const handleSelect = (optionKey) => {
  const option = props.options.find((opt) => opt.id === optionKey)

  // Check if option is disabled (including MODA rules)
  if (isOptionDisabled(option)) return

  emit('before-select', {
    option: option,
  })
}
</script>

<template>
  <div class="mt-2">
    <div
      class="flex justify-between bg-gray-100 dark:bg-gray-700 p-5 border-gray-100 rounded-t-md"
    >
      <div class="font-semibold text-xs">{{ title }}</div>
      <div class="text-xs">Used Points: {{ usedPoints }}</div>
    </div>
    <div
      class="border-gray-100 dark:border-gray-700 border-r border-l border-b rounded-b-md"
    >
      <div
        class="flex justify-between items-center"
        v-for="option in options"
        :key="option.id"
      >
        <ToggleWithLabel
          class="flex-1 whitespace-nowrap"
          :modelValue="selectedOptionKey === option.id"
          @click="() => handleSelect(option.id)"
          :preventUpdate="true"
          :labelDetail="option.description"
          :borderOn="false"
          :disabled="isOptionDisabled(option)"
        />
        <div class="flex-1 p-3 text-right">
          <span class="pr-3 text-xs md:text-sm">{{
            Number(option.points).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })
          }}</span>
        </div>
      </div>
    </div>
  </div>
</template>
