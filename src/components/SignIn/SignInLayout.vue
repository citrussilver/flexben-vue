<script setup>
import WavesLayout from '@/layouts/WavesLayout.vue'
</script>

<template>
  <WavesLayout>
    <div
      class="login-card w-full max-w-md rounded-lg px-6 py-4 dark:bg-gray-800 transition-all"
    >
      <slot />
    </div>
  </WavesLayout>
</template>
<style scoped>
/* Tight mode for short screens (landscape phones) */
@media (max-height: 430px) {
  .login-card {
    padding: 0.5rem 1rem; /* reduce padding */
  }
  .login-card h1,
  .login-card h2,
  .login-card h3 {
    font-size: 1.1rem; /* slightly smaller title */
    margin-bottom: 0.5rem;
  }
  .login-card input {
    padding-top: 0.4rem;
    padding-bottom: 0.4rem;
  }
  .login-card button {
    padding-top: 0.5rem;
    padding-bottom: 0.5rem;
  }
}
</style>
