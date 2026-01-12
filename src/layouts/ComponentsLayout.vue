<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import PageTransitionSkeletonLoader from '@/components/SkeletonLoaders/PageTransitionSkeletonLoader.vue'
// import Breadcrumb from "@/components/Breadcrumb.vue";

const authStore = useAuthStore()

const isComponentLoading = ref(true)
const route = useRoute()

onMounted(() => {
  setTimeout(() => {
    isComponentLoading.value = false
  }, 600)
})
</script>
<template>
  <div>
    <div class="py-12">
      <div class="p-4 sm:p-5 md:p-6 lg:p-7">
        <div class="shadow-xs sm:rounded-lg dark:bg-gray-800 pb-8">
          <!-- use to test simulate fetching data -->
          <PageTransitionSkeletonLoader v-if="isComponentLoading" />
          <!-- authStore.isfetchSysModulesLoading -->

          <div
            v-else
            class="text-zinc bg-white dark:bg-gray-800 rounded-lg dark:text-white p-2"
          >
            <slot />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
