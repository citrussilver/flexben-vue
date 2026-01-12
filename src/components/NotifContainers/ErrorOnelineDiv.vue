<script setup>
const props = defineProps({
  errorMessage: {
    type: String,
    default: '',
  },
})
</script>
<template>
  <div class="bg-red-50 dark:bg-red-300 px-3 py-2 rounded-lg">
    <p class="text-xs leading-4.5 text-gray-800">
      {{ errorMessage }}
    </p>
  </div>
</template>
