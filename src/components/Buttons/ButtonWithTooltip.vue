<!-- 
 * ButtonWithTooltip.vue - Button that shows tooltip
 * Made stoic by Lan Nachor 😹  
 * Oct. 02, 2025 
 -->
<script setup>
import { ref, computed, nextTick } from 'vue'

defineOptions({ inheritAttrs: false })

const emit = defineEmits(['click'])

const props = defineProps({
  label: {
    type: String,
    default: '',
  },
  bgColor: {
    type: String,
    default: 'bg-flexben-skyblue',
  },
  textColor: {
    type: String,
    default: 'text-white',
  },
  hoverBgColor: {
    type: String,
    default: '',
  },
  hoverTextColor: {
    type: String,
    default: '',
  },
  buttonSize: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  applyBorder: {
    type: Boolean,
    default: true,
  },
  tooltip: {
    type: String,
    default: '',
  },
})

// Tooltip to support Teleport tag
const buttonRef = ref(null) // A template ref to get the button element
const showTooltip = ref(false)
const tooltipTop = ref(0)
const tooltipLeft = ref(0)

// Function to calculate and set the tooltip's position
const updateTooltipPos = async () => {
  if (!buttonRef.value) return
  // Wait for the DOM to update
  await nextTick()
  const buttonRect = buttonRef.value.getBoundingClientRect()
  // Position the tooltip below the button and centered horizontally
  tooltipTop.value = buttonRect.bottom + window.scrollY + 8 // 8px margin
  tooltipLeft.value = buttonRect.left + window.scrollX + buttonRect.width / 2
}

const onMouseEnter = () => {
  if (props.tooltip) {
    showTooltip.value = true
    updateTooltipPos() // Calculate position when showing
  }
}

const onMouseLeave = () => {
  showTooltip.value = false
}

// computed property to better handle the classes dynamically
const buttonClasses = computed(() => {
  return [
    'whitespace-nowrap px-5 py-2.5 me-2 rounded-lg focus:outline-none responsive-control-height ',
    // 'transition-colors transition-transform duration-200 ease-in-out',
    props.bgColor,
    props.textColor,
    props.hoverBgColor,
    props.hoverTextColor,
    props.buttonSize,
    {
      border: props.applyBorder,
      'focus:ring-1': props.applyBorder,
      // For transparent bg, show a subtle gray border
      'border-gray-300':
        props.bgColor === 'bg-transparent' && props.applyBorder,
      // For non-transparent, start with transparent border, only color on hover
      'border-transparent':
        props.bgColor !== 'bg-transparent' && props.applyBorder,
      'opacity-60 cursor-not-allowed': props.disabled,
      'cursor-pointer': !props.disabled,
      // 'active:translate-y-1': !props.disabled
    },
  ]
})
</script>
<template>
  <button
    ref="buttonRef"
    v-bind="$attrs"
    :class="buttonClasses"
    @click="$emit('click')"
    :disabled="disabled"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <span v-if="label !== ''" class="text-sm sm:text-base">{{ label }}</span>
    <slot v-else> </slot>
  </button>

  <Teleport to="body">
    <div
      v-if="showTooltip && tooltip"
      :style="{ top: `${tooltipTop}px`, left: `${tooltipLeft}px` }"
      class="fixed -translate-x-1/2 z-50 w-max max-w-xs p-2 rounded-md shadow-lg bg-slate-100 text-slate-700 text-sm ring-1 ring-slate-300 transition-opacity duration-200 pointer-events-none"
    >
      {{ tooltip }}
    </div>
  </Teleport>
</template>
<style scoped>
.responsive-control-height {
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

@media (max-height: 621px) {
  .responsive-control-height {
    height: 32px;
    padding-top: 0.25rem; /* reduce vertical padding on short viewports */
    padding-bottom: 0.25rem;
  }
}
</style>
