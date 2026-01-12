<script setup>
import BottomOnlyWaveLayout from '@/layouts/BottomOnlyWaveLayout.vue'
</script>
<template>
  <BottomOnlyWaveLayout>
    <div
      class="isolated-card w-full max-w-md rounded-lg px-6 py-4 dark:bg-gray-800 transition-all"
    >
      <slot />
    </div>
  </BottomOnlyWaveLayout>
</template>
<style scoped>
/* Tight mode for short screens (landscape phones) */
@media (max-height: 430px) {
  .isolated-card {
    padding: 0.5rem 1rem; /* reduce padding */
  }
  .isolated-card h1,
  .isolated-card h2,
  .isolated-card h3 {
    font-size: 1.1rem; /* slightly smaller title */
    margin-bottom: 0.5rem;
  }
  .isolated-card input {
    padding-top: 0.4rem;
    padding-bottom: 0.4rem;
  }
  .isolated-card button {
    padding-top: 0.5rem;
    padding-bottom: 0.5rem;
  }
}
</style>
