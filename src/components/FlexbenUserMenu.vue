<script setup>
import { onMounted, onUnmounted, ref, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { initFlowbite } from 'flowbite'
import { useLogout } from '@/composables/useLogout'

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()

import UserInfoViewModal from '@/components/FormModals/UserInfo/UserInfoViewModal.vue'

const { handleLogout } = useLogout()

// Modal state
const showUserInfoModal = ref(false)

// Profile image and initial state
const imagePreview = ref(null)
const nameInitial = ref('')
const isUserDataLoading = ref(false)
const isWaitingForUserData = ref(true)
const pollingInterval = ref(null)

// Function to update name initial
const updateNameInitial = (name) => {
  if (name && name.trim().length > 0) {
    nameInitial.value = name.trim().charAt(0).toUpperCase()
  } else {
    nameInitial.value = ''
  }
}

const userData = ref({})

// Function to fetch and update user data
const fetchUserData = async () => {
  // Try to get user_id from either oLogin or user
  const userId = authStore.oLogin?.user_id || authStore.user?.user_id

  if (userId) {
    isUserDataLoading.value = true
    try {
      const res = await userStore.fetchUserById(userId)

      if (res.success && res.data.user) {
        userData.value = res?.data?.user

        // Set image preview
        if (userData.value.profile_photo) {
          const imageUrl = `${import.meta.env.VITE_API_URL}/writable/uploads/${userData.value.profile_photo}`
          imagePreview.value = imageUrl
        } else {
          imagePreview.value = null
        }

        // Update name initial
        if (userData.value.first_name) {
          updateNameInitial(userData.value.first_name)
        }
      }
    } catch (error) {
      // Error fetching user data
    } finally {
      isUserDataLoading.value = false
    }
  }
}

// Watch for changes in oLogin to fetch user data
watch(
  () => authStore.oLogin,
  (newLogin) => {
    if (newLogin?.user_id) {
      fetchUserData()
    }
  },
  { immediate: true }
)

// Watch for user data to be loaded
watch(
  () => authStore.user,
  (newUser) => {
    if (newUser) {
      isWaitingForUserData.value = false
      // Update image and initial from authStore data
      if (newUser.profile_photo) {
        const imageUrl = `${import.meta.env.VITE_API_URL}/writable/uploads/${newUser.profile_photo}`
        imagePreview.value = imageUrl
      }
      if (newUser.first_name) {
        updateNameInitial(newUser.first_name)
      }
    }
  },
  { immediate: true, deep: true }
)

// Watch for isUserLoaded to become true
watch(
  () => authStore.isUserLoaded,
  (isLoaded) => {
    if (isLoaded) {
      isWaitingForUserData.value = false

      // Check if we have profile data in authStore.user
      if (authStore.user?.profile_photo || authStore.user?.first_name) {
        if (authStore.user?.profile_photo) {
          const imageUrl = `${import.meta.env.VITE_API_URL}/writable/uploads/${authStore.user.profile_photo}`
          imagePreview.value = imageUrl
        }
        if (authStore.user?.first_name) {
          updateNameInitial(authStore.user.first_name)
        }
      } else {
        // Try to fetch more detailed user data
        const userId = authStore.oLogin?.user_id || authStore.user?.user_id
        if (userId) {
          fetchUserData()
        }
      }
    }
  },
  { immediate: true }
)

// Listen for session switching events to update user data
const handleSessionSwitch = () => {
  // Refresh user data after session switch
  const userId = authStore.oLogin?.user_id || authStore.user?.user_id
  if (userId) {
    fetchUserData()
  }
}

const handleUserClick = () => {
  showUserInfoModal.value = true
}

const closeUserInfoModal = () => {
  showUserInfoModal.value = false
}

// Polling function to check for user data
const startPollingForUserData = () => {
  let pollCount = 0
  pollingInterval.value = setInterval(() => {
    pollCount++

    if (authStore.isUserLoaded && authStore.user) {
      // Update from authStore data
      if (authStore.user?.profile_photo) {
        const fallbackImageUrl = `${import.meta.env.VITE_API_URL}/writable/uploads/${authStore.user.profile_photo}`
        imagePreview.value = fallbackImageUrl
        isWaitingForUserData.value = false
      }
      if (authStore.user?.first_name) {
        updateNameInitial(authStore.user.first_name)
        isWaitingForUserData.value = false
      }

      const userId = authStore.oLogin?.user_id || authStore.user?.user_id
      if (userId) {
        fetchUserData()
      }

      // Stop polling once we have data
      if (pollingInterval.value) {
        clearInterval(pollingInterval.value)
        pollingInterval.value = null
      }
    } else if (pollCount > 50) {
      // Stop polling after 10 seconds (50 * 200ms)
      if (pollingInterval.value) {
        clearInterval(pollingInterval.value)
        pollingInterval.value = null
      }
    }
  }, 200) // Check every 200ms
}

onMounted(() => {
  // need to initialize to make the clicking of menu work
  initFlowbite()

  // Listen for session switching events
  window.addEventListener('sessionSwitched', handleSessionSwitch)

  // Immediate check
  if (authStore.isUserLoaded && authStore.user) {
    // User data already available, check if we need to fetch detailed data
    if (!authStore.user?.profile_photo && !authStore.user?.first_name) {
      const userId = authStore.oLogin?.user_id || authStore.user?.user_id
      if (userId) {
        fetchUserData()
      }
    }
  } else {
    // Wait a bit for router guard to complete, then check again
    setTimeout(() => {
      if (authStore.isUserLoaded && authStore.user) {
        // User data loaded after timeout
        if (!authStore.user?.profile_photo && !authStore.user?.first_name) {
          const userId = authStore.oLogin?.user_id || authStore.user?.user_id
          if (userId) {
            fetchUserData()
          }
        }
      } else {
        // Start polling for user data
        startPollingForUserData()
      }
    }, 100) // Small delay to let router guard complete
  }
})

// Cleanup on unmount
onUnmounted(() => {
  // Cleanup polling interval
  if (pollingInterval.value) {
    clearInterval(pollingInterval.value)
    pollingInterval.value = null
  }

  // Remove event listener
  window.removeEventListener('sessionSwitched', handleSessionSwitch)
})
</script>
<template>
  <!-- User Menu -->
  <div class="flex items-center">
    <div class="flex items-center">
      <div class="flex justify-center items-center">
        <div
          class="flex justify-center items-center cursor-pointer"
          @click="handleUserClick"
        >
          <div class="relative">
            <!-- Waiting for user data -->
            <div
              v-if="isWaitingForUserData"
              class="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse"
            ></div>
            <!-- Loading state -->
            <div
              v-else-if="isUserDataLoading"
              class="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse"
            ></div>
            <!-- Profile image -->
            <img
              v-else-if="imagePreview && imagePreview.trim().length > 0"
              class="w-8 h-8 rounded-full object-cover border-2 border-gray-50 dark:border-gray-50"
              :src="imagePreview"
              alt="user photo"
            />
            <!-- Name Initial -->
            <div v-else class="relative">
              <div
                class="flex items-center justify-center w-8 h-8 rounded-full bg-blue-100 text-sm font-semibold text-blue-800 dark:bg-blue-900 dark:text-blue-200"
              >
                {{
                  nameInitial ||
                  authStore.user?.first_name?.charAt(0)?.toUpperCase() ||
                  'U'
                }}
              </div>
            </div>
          </div>
          <span class="ml-2 dark:text-white">{{
            userData.first_name
              ? `${userData.first_name} ${userData.last_name}`
              : authStore.user.role_name
          }}</span>
        </div>
        <!-- <button type="button" class="ml-6 flex text-sm rounded-full focus:ring-4 focus:ring-gray-300 dark:focus:ring-gray-600" aria-expanded="false" data-dropdown-toggle="dropdown-user">
                    <svg 
                      class="w-[20px] h-[20px] bg-transparent dark:text-white" 
                      viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg"
                    >
                        <path d="M10 10.8333C10.4603 10.8333 10.8334 10.4602 10.8334 10C10.8334 9.53976 10.4603 9.16667 10 9.16667C9.5398 9.16667 9.16671 9.53976 9.16671 10C9.16671 10.4602 9.5398 10.8333 10 10.8333Z" fill="currentColor"/>
                        <path d="M15.8334 10.8333C16.2936 10.8333 16.6667 10.4602 16.6667 10C16.6667 9.53976 16.2936 9.16667 15.8334 9.16667C15.3731 9.16667 15 9.53976 15 10C15 10.4602 15.3731 10.8333 15.8334 10.8333Z" fill="currentColor"/>
                        <path d="M4.16671 10.8333C4.62694 10.8333 5.00004 10.4602 5.00004 10C5.00004 9.53976 4.62694 9.16667 4.16671 9.16667C3.70647 9.16667 3.33337 9.53976 3.33337 10C3.33337 10.4602 3.70647 10.8333 4.16671 10.8333Z" fill="currentColor"/>
                    </svg>
                    <span class="sr-only">Open user menu</span>
                </button> -->
      </div>
      <div
        class="z-50 hidden my-4 text-base list-none bg-white divide-y divide-gray-100 rounded-sm shadow-sm dark:bg-gray-700 dark:divide-gray-600"
        id="dropdown-user"
      >
        <div class="px-4 py-3" role="none">
          <p class="text-sm text-gray-900 dark:text-white" role="none">
            {{ authStore.user.role_name }}
          </p>
          <p
            class="text-sm font-medium text-gray-900 truncate dark:text-gray-300"
            role="none"
          >
            @bbspimvc
          </p>
        </div>
        <!-- <ul class="py-1" role="none">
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
        </ul> -->
      </div>
    </div>
  </div>

  <!-- User Info View Modal -->
  <UserInfoViewModal
    v-if="showUserInfoModal"
    :user-id="authStore.user?.user_id || authStore.user?.id"
    :is-edit-mode="false"
    :hide-buttons="true"
    @close="closeUserInfoModal"
  />
</template>
