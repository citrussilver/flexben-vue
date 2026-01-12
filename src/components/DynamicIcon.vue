<!-- src/components/DynamicIcon.vue -->
<script setup>
const props = defineProps({
  icon: { type: String, required: true },
})
</script>

<template>
  <!-- If icon looks like an SVG path -->
  <svg
    v-if="icon.startsWith('M')"
    xmlns="http://www.w3.org/2000/svg"
    class="w-6 h-6"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      :d="icon"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
    />
  </svg>

  <svg
    v-else-if="icon === 'settings'"
    xmlns="http://www.w3.org/2000/svg"
    class="w-6 h-6"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
  >
    <path
      stroke-linecap="round"
      stroke-linejoin="round"
      stroke-width="2"
      d="M12 15.5A3.5 3.5 0 1 0 12 8.5a3.5 3.5 0 0 0 0 7zm7.03-2.53a1.5 1.5 0 0 1 .34 1.65l-.59 1.36a1.5 1.5 0 0 1-1.38.91h-1.47a1.5 1.5 0 0 0-1.42.99l-.45 1.24a1.5 1.5 0 0 1-1.89.9l-1.35-.45a1.5 1.5 0 0 0-1.61.36l-1.06 1.06a1.5 1.5 0 0 1-2.12 0l-1.06-1.06a1.5 1.5 0 0 0-1.61-.36l-1.35.45a1.5 1.5 0 0 1-1.89-.9l-.45-1.24a1.5 1.5 0 0 0-1.42-.99H4.6a1.5 1.5 0 0 1-1.38-.91l-.59-1.36a1.5 1.5 0 0 1 .34-1.65l1.06-1.06a1.5 1.5 0 0 0 .36-1.61l-.45-1.35a1.5 1.5 0 0 1 .9-1.89l1.24-.45a1.5 1.5 0 0 0 .99-1.42V6.6c0-.62.36-1.18.91-1.38l1.36-.59a1.5 1.5 0 0 1 1.65.34l1.06 1.06a1.5 1.5 0 0 0 1.61.36l1.35-.45a1.5 1.5 0 0 1 1.89.9l.45 1.24c.2.55.76.91 1.38.91h1.47a1.5 1.5 0 0 1 1.38.91l.59 1.36a1.5 1.5 0 0 1-.34 1.65l-1.06 1.06a1.5 1.5 0 0 0-.36 1.61l.45 1.35z"
    />
  </svg>

  <!-- Fallback -->
  <span v-else class="text-gray-400">?</span>
</template>
