<!-- src/components/RadioButton.vue -->
<script setup>
const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: null,
  },
  value: {
    type: [String, Number],
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue'])
</script>

<template>
  <label
    class="flex items-center justify-between rounded-lg border cursor-pointer px-4 py-3 transition w-full"
    :class="
      modelValue == value
        ? 'border-blue-500 bg-blue-50'
        : 'border-gray-300 hover:border-gray-400'
    "
  >
    <span class="text-sm">{{ label }}</span>
    <input
      type="radio"
      :name="name"
      :value="value"
      :checked="modelValue === value"
      @change="emit('update:modelValue', value)"
      class="text-blue-600 focus:ring-blue-500"
    />
  </label>
</template>
