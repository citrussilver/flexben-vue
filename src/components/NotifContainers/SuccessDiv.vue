<script setup>
const props = defineProps({
  content: {
    type: Object,
    default: {
      title: '',
      detail: '',
    },
  },
})
</script>
<template>
  <div class="bg-emerald-50 p-4 rounded-lg">
    <p class="text-green-700 text-[0.88rem] font-semibold">
      {{ content.title }}
    </p>
    <p class="mt-1 text-[0.85rem] leading-4.5" v-html="content.detail"></p>
  </div>
</template>
