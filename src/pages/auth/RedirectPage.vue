<script setup>
import { onMounted, ref } from 'vue'
import WavesLayout from '@/layouts/WavesLayout.vue'
import appConstants from '@/constants/index.js'

const appIcon = appConstants.APP_ICON
</script>
<template>
  <WavesLayout>
    <div class="flex flex-col justify-center items-center">
      <div>
        <img
          :src="appIcon"
          class="h-8 me-3 bg-white rounded-full"
          alt="Company Logo"
        />
      </div>
      <div class="mt-4 font-semibold">
        <p>Logging In</p>
      </div>
      <span class="sr-only">Universal Redirect page</span>
    </div>
  </WavesLayout>
</template>
