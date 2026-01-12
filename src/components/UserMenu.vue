<script setup>
import { onMounted } from 'vue'
import { initFlowbite } from 'flowbite'

import { useLogout } from '@/composables/useLogout'
const { isLoading, handleLogout } = useLogout()

onMounted(() => {
  // need to initialize to make the clicking of menu work
  initFlowbite()
})
</script>
<template>
  <!-- User Menu -->
  <div class="flex items-center">
    <div class="flex items-center ms-3">
      <div>
        <button
          type="button"
          class="flex text-sm bg-gray-800 rounded-full focus:ring-4 focus:ring-gray-300 dark:focus:ring-gray-600"
          aria-expanded="false"
          data-dropdown-toggle="dropdown-user"
        >
          <span class="sr-only">Open user menu</span>
          <img
            class="w-8 h-8 rounded-full"
            src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
            alt="user photo"
          />
        </button>
      </div>
      <div
        class="z-50 hidden my-4 text-base list-none bg-white divide-y divide-gray-100 rounded-sm shadow-sm dark:bg-gray-700 dark:divide-gray-600"
        id="dropdown-user"
      >
        <div class="px-4 py-3" role="none">
          <p class="text-sm text-gray-900 dark:text-white" role="none">
            Albert Wesker
          </p>
          <p
            class="text-sm font-medium text-gray-900 truncate dark:text-gray-300"
            role="none"
          >
            albert.wesker@stars.rpd.com
          </p>
        </div>
        <ul class="py-1" role="none">
          <li>
            <a
              href="#"
              class="block px-4 py-2 text-sm text-gray-700 hover:bg-lite-steel-blue dark:text-gray-300 dark:hover:bg-gray-600 dark:hover:text-white"
              role="menuitem"
              >Profile</a
            >
          </li>
          <li>
            <a
              href="#"
              class="block px-4 py-2 text-sm text-gray-700 hover:bg-lite-steel-blue dark:text-gray-300 dark:hover:bg-gray-600 dark:hover:text-white"
              role="menuitem"
              >Settings</a
            >
          </li>
          <li>
            <p
              class="cursor-pointer block px-4 py-2 text-sm text-gray-700 hover:bg-lite-steel-blue dark:text-gray-300 dark:hover:bg-gray-600 dark:hover:text-white"
              role="menuitem"
              @click="handleLogout"
            >
              Log out
            </p>
          </li>
        </ul>
      </div>
    </div>
  </div>
</template>
