<script setup>
import appConstants from '@/constants/index.js'
const appIcon = appConstants.APP_ICON
</script>
<template>
  <div class="flex justify-center items-center">
    <span
      class="text-[2rem] tracking-tight font-semibold text-gray-800 dark:text-white whitespace-nowrap"
      >Welcome to
    </span>
    <img
      :src="appIcon"
      class="h-8 bg-transparent rounded-full px-3"
      alt="FlowBite Logo"
    />
    <span
      class="text-[2rem] font-semibold text-transparent bg-clip-text bg-gradient-to-r from-black to-blue-500"
      >FlexBen</span
    >
  </div>
  <div class="flex justify-center items-center mt-2">
    <p class="text-md text-gray-500 font-medium whitespace-nowrap">
      Sign in to manage benefits and team resources.
    </p>
  </div>
</template>
