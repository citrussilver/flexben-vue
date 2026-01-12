<!-- 
 * AnimatedFormButton.vue - Buttons for forms that animates UI reusable component
 * Made stoic by Lan Nachor 😹  
 * Aug. 22, 2025 
 * 
 -->
<script setup>
import { computed } from 'vue'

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
})

// computed property to better handle the classes dynamically
const buttonClasses = computed(() => {
  return [
    'whitespace-nowrap px-3 sm:px-5 py-2.5 rounded-lg focus:outline-none responsive-control-height text-xs sm:text-sm',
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
  <button :class="buttonClasses" @click="$emit('click')" :disabled="disabled">
    <span v-if="label !== ''" class="text-xs sm:text-sm">{{ label }}</span>
    <slot v-else> </slot>
  </button>
</template>
<style scoped>
.responsive-control-height {
  height: 47px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

@media (max-height: 672px) {
  .responsive-control-height {
    height: 32px;
    padding-top: 0.25rem; /* reduce vertical padding on short viewports */
    padding-bottom: 0.25rem;
  }
}

@media (max-width: 640px) {
  .responsive-control-height {
    height: 40px;
    padding-left: 0.5rem;
    padding-right: 0.5rem;
  }
}
</style>
