<script setup>
import appConstants from '@/constants/index.js'

const appIcon = appConstants.APP_ICON

const props = defineProps({
  processText: { type: String, default: '' },
  screenReaderText: { type: String, default: '' },
})
</script>
<template>
  <div class="flex flex-col items-center justify-center gap-[1rem]">
    <img
      :src="appIcon"
      class="h-8 me-3 bg-white rounded-full"
      alt="Company Logo"
    />
    <p class="animate-pulse">{{ processText }}...</p>
    <span class="sr-only">{{ screenReaderText }} page</span>
  </div>
</template>

<style></style>
