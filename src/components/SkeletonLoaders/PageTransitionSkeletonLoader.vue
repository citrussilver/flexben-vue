<script setup></script>

<template>
  <div
    role="status"
    class="w-full h-full p-6 animate-pulse p-6 dark:bg-gray-800 rounded-lg shadow-lg p-6 flex flex-col gap-y-6"
  >
    <div
      class="flex items-center gap-x-8 border-b border-gray-200 dark:border-gray-700 pb-3"
    >
      <div class="h-5 w-32 bg-gray-300 dark:bg-gray-600 rounded-md"></div>
      <div class="h-5 w-24 bg-gray-300 dark:bg-gray-700 rounded-md"></div>
      <div class="h-5 w-28 bg-gray-300 dark:bg-gray-700 rounded-md"></div>
      <div class="h-5 w-28 bg-gray-300 dark:bg-gray-700 rounded-md"></div>
      <div class="h-5 w-28 bg-gray-300 dark:bg-gray-700 rounded-md"></div>
    </div>

    <div class="flex justify-between items-center">
      <div class="h-9 w-2/3 bg-gray-300 dark:bg-gray-700 rounded-md"></div>
      <div class="flex items-center gap-x-3">
        <div class="h-9 w-24 bg-gray-300 dark:bg-gray-700 rounded-md"></div>
        <div class="h-9 w-28 bg-gray-300 dark:bg-gray-700 rounded-md"></div>
        <div class="h-9 w-32 bg-blue-300 dark:bg-blue-800 rounded-md"></div>
      </div>
    </div>

    <div class="flex-grow space-y-4">
      <div v-for="n in 5" :key="'skeleton-' + n">
        <div class="px-4 py-2">
          <div class="pt-4 border-b-1 border-gray-100">
            <div class="flex justify-between mb-2.5">
              <div
                class="h-2 w-5 bg-gray-300 rounded-full dark:bg-gray-600"
              ></div>
              <div
                class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
              ></div>
              <div
                class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
              ></div>
              <div
                class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
              ></div>
              <div
                class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
              ></div>
              <div
                class="h-2 w-32 bg-gray-200 rounded-full dark:bg-gray-700"
              ></div>
              <div
                class="h-2 w-10 bg-gray-200 rounded-full dark:bg-gray-700"
              ></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      class="mt-auto flex justify-between items-center pt-4 border-t border-gray-200 dark:border-gray-700"
    >
      <div class="h-4 w-32 bg-gray-300 dark:bg-gray-700 rounded-full"></div>
      <div class="flex items-center gap-x-2">
        <div class="h-8 w-8 bg-gray-300 dark:bg-gray-700 rounded"></div>
        <div class="h-8 w-8 bg-gray-300 dark:bg-gray-700 rounded"></div>
        <div class="h-8 w-8 bg-gray-300 dark:bg-gray-700 rounded"></div>
      </div>
    </div>

    <span class="sr-only">Loading...</span>
  </div>
</template>
