<script setup>
import { useRouter } from 'vue-router'
import WavesLayout from '@/layouts/WavesLayout.vue'
import ComponentsLayout from '@/layouts/ComponentsLayout.vue'
const router = useRouter()

const goBack = () => {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/') // fallback to home
  }
}
</script>
<template>
  <WavesLayout>
    <div class="dark:text-white">
      <h1>404</h1>
      <p>
        Sorry, the page
        <span class="underline decoration-wavy">{{
          $route.params.notFound
        }}</span>
        you're looking for is not found.
      </p>
      <p>
        Go back to where I came
        <a class="cursor-pointer underline" @click="goBack"> from </a>
      </p>
    </div>
  </WavesLayout>
</template>
