<script setup>
import { watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useSysStore } from '@/stores/systemStore'

const sysStore = useSysStore()
const {
  isBatchSyncModalVisible,
  batchSyncProgress,
  batchNumberofCompletedEmployees,
  batchTotalNumberofEmployees,
} = storeToRefs(sysStore)

// Debug watchers
// watch(isBatchSyncModalVisible, (newVal) => {
// })

// watch(batchTotalNumberofEmployees, (newVal) => {
// })

// watch(batchNumberofCompletedEmployees, (newVal) => {
// })
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isBatchSyncModalVisible"
      class="fixed bottom-4 left-4 z-[9999] bg-white dark:bg-gray-800 rounded-lg shadow-2xl p-4 w-[350px] border border-gray-200 dark:border-gray-700"
      style="z-index: 9999 !important"
    >
      <div class="flex items-center justify-between mb-2">
        <h3 class="text-sm font-semibold text-blue-500 dark:text-white">
          Syncing in progress
        </h3>

        <!-- Grouped percentage and icon for better visual cohesion -->
        <div class="flex items-center gap-2">
          <div class="text-sm font-medium text-gray-600 dark:text-gray-300">
            {{ batchSyncProgress }}%
          </div>
          <div
            class="flex items-center justify-center w-6 h-6 rounded-full"
            :class="{
              'bg-blue-100 dark:bg-blue-900': batchSyncProgress < 100,
              'bg-green-100 dark:bg-green-900': batchSyncProgress === 100,
            }"
          >
            <svg
              v-if="batchSyncProgress < 100"
              class="w-4 h-4 text-blue-500 animate-spin"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              ></circle>
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            <svg
              v-else
              class="w-4 h-4 text-green-500"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fill-rule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clip-rule="evenodd"
              ></path>
            </svg>
          </div>
        </div>
      </div>

      <!-- <p class="text-xs text-gray-500 dark:text-gray-400 mb-3">
        {{ batchSyncStatusMessage }}
      </p> -->

      <div class="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
        <div
          class="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
          :style="{ width: `${batchSyncProgress}%` }"
        ></div>
      </div>
      <div
        v-if="batchTotalNumberofEmployees > 0"
        class="text-xs font-medium text-gray-600 dark:text-gray-300 mt-2"
      >
        {{ batchNumberofCompletedEmployees }} out of
        {{ batchTotalNumberofEmployees }} employees are successfully synced
      </div>

      <!-- Debug info -->
      <!-- <div class="text-xs text-red-500 mt-2">
        Debug: Visible={{ isBatchSyncModalVisible }}, Total={{ batchTotalNumberofEmployees }}, Completed={{ batchNumberofCompletedEmployees }}
      </div> -->
    </div>
  </Teleport>
</template>
