<!-- 
 * AnimatedButton.vue - DataTable with action buttons UI reusable component
 * Made stoic by Lan Nachor 😹  
 * July. 23, 2025 
 * Nov. 14, 2025 - Add tooltip props to support tooltip
 * Nov. 14, 2025 - Disable automatic attribute inheritance in favor of root nodes
 -->
<script setup>
import { ref, nextTick } from 'vue'

// Disable automatic attribute inheritance since we have multiple root nodes
defineOptions({
  inheritAttrs: false,
})

const props = defineProps({
  type: {
    type: String,
    default: 'button',
  },
  hoverColor: {
    type: String,
    default: '',
  },
  color: {
    type: String,
    default: '',
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  tooltip: {
    type: String,
    default: '',
  },
})

const buttonRef = ref(null)
const showTooltip = ref(false)
const tooltipTop = ref(0)
const tooltipLeft = ref(0)

const updateTooltipPos = async () => {
  if (!buttonRef.value) return
  await nextTick()
  const buttonRect = buttonRef.value.getBoundingClientRect()
  tooltipTop.value = buttonRect.bottom + 8 // 8px margin below the button (viewport-relative)
  tooltipLeft.value = buttonRect.left + buttonRect.width / 2 // Centered horizontally (viewport-relative)
}

const onMouseEnter = () => {
  if (props.tooltip) {
    showTooltip.value = true
    updateTooltipPos()
  }
}

const onMouseLeave = () => {
  showTooltip.value = false
}
</script>
<template>
  <button
    ref="buttonRef"
    v-bind="$attrs"
    :type="type"
    :disabled="disabled"
    :class="[
      'h-[40px] text-white text-sm px-2 rounded border border-transparent transition duration-100 ease-in-out flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-110',
      // If 'color' prop is provided, use `bg-${color}`. Otherwise, use `bg-transparent`.
      color ? `bg-${color}` : 'bg-transparent',
      hoverColor ? `hover:${hoverColor}` : '',
      'dark:text-white',
    ]"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <slot />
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
