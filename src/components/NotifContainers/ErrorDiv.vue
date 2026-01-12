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
  <div class="bg-red-50 p-4 rounded-lg">
    <p class="text-red-700 text-[0.88rem] font-semibold">{{ content.title }}</p>
    <p class="mt-1 text-[0.85rem] leading-4.5" v-html="content.detail"></p>
    <!-- <span class="mt-1 text-[0.85rem] leading-4.5" v-html="errorMsgArray[2].detail"></span> -->
  </div>
</template>
