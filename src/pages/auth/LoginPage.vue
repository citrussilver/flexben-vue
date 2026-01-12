<script setup>
import GuestLayout from '@/layouts/GuestLayout.vue'

import SubmitButton from '@/components/Buttons/SubmitButton.vue'
import { ref, reactive, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { initFlowbite } from 'flowbite'

import { useToast } from '@/composables/useToast'
const { handleShowToast } = useToast()

const router = useRouter()
const route = useRoute()
const store = useAuthStore()

defineProps({
  status: {
    type: String,
  },
})

// TODO: feed data from backend - pam login
const form = reactive({
  email: '',
  password: '',
})

const loginType = ref('manual') // 'manual' or 'paths'

const handleLogin = () => {
  // remove && loginType.value !== 'admin' when PATHs login is finished
  if ((!email.value || !password.value) && loginType.value === 'manual') {
    handleShowToast('Please fill in all fields!', 'error')
    return
  }

  if (loginType.value === 'manual') {
    handleManualLogin()
  } else if (loginType.value === 'paths') {
    handlePathsLogin()
  }
}

const handleManualLogin = async () => {
  const res = await store.handleLogin(form)

  if (res.status == 200) {
    // await store.handleModules()

    handleShowToast(res.data.message, 'success')
    // displayToast.value = true

    setTimeout(() => {
      // Redirect based on user role
      const landingPage = store.getLandingPage()
      router.push(landingPage)
    }, '500')
  } else if (res.status == 401) {
    // showError(res.messages.error)
    handleShowToast(res.messages.error, 'error')
  }
}

const showPassword = ref(false)

const togglePasswordVisibility = () => {
  showPassword.value = !showPassword.value
}

const handleGoogleLogin = () => {
  const redirectUri = encodeURIComponent(
    `${import.meta.env.FE_URL}/google-callback`
  )
  const backendRedirectUrl = `${import.meta.env.VITE_API_URL}/api/auth/google/redirect?redirect_uri=${redirectUri}`
  window.location.href = backendRedirectUrl
}

const handlePathsLogin = () => {
  handleShowToast('PATHS Login - under development', 'error')
}

onMounted(() => {
  initFlowbite()
  if (route.query.loggedOut === 'true') {
    handleShowToast('Logged out successfully.', 'success')

    // Remove the query param without reloading
    router.replace({ query: {} })
  }
})
</script>
<template>
  <GuestLayout class="relative">
    <!-- class="bg-white dark:bg-gray-800 shadow-md overflow-hidden rounded-lg sm:p-8" -->
    <form @submit.prevent="handleLogin" novalidate>
      <div class="relative">
        <label
          for="email"
          class="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
          >Email address</label
        >
        <input
          type="email"
          id="email"
          v-model="form.email"
          class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
          placeholder="flexben_user@company.com"
          autocomplete="current-email"
          required
        />
        <div class="absolute top-9 right-2">
          <button
            class="bg-gray-400 dark:text-white rounded-xl px-1 opacity-[0.20] hover:opacity-75"
            @click="form.email = ''"
          >
            ✕
          </button>
        </div>

        <!--<InputError class="mt-2" :message="form.errors.email" />-->
      </div>

      <div class="relative">
        <div class="mt-4">
          <label
            for="password"
            class="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
            >Password</label
          >
          <input
            :type="showPassword ? 'text' : 'password'"
            id="password"
            v-model="form.password"
            class="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            placeholder="•••••••••"
            autocomplete="current-password"
            required
          />
        </div>
        <div class="absolute top-9 right-2">
          <button
            class="text-vampire-black dark:text-white hover:text-black-700 dark:hover:text-white rounded-xl px-[0.5] opacity-[0.20] hover:opacity-75"
            @click="togglePasswordVisibility"
          >
            <svg
              v-if="showPassword"
              class="w-6 h-6"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3.933 13.909A4.357 4.357 0 0 1 3 12c0-1 4-6 9-6m7.6 3.8A5.068 5.068 0 0 1 21 12c0 1-4 6-9 6-.314 0-.62-.014-.918-.04M5 19 19 5m-4 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
              />
            </svg>
            <svg
              v-else
              class="w-6 h-6"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                stroke="currentColor"
                stroke-width="2"
                d="M21 12c0 1.2-4.03 6-9 6s-9-4.8-9-6c0-1.2 4.03-6 9-6s9 4.8 9 6Z"
              />
              <path
                stroke="currentColor"
                stroke-width="2"
                d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
              />
            </svg>
            <span class="sr-only">Toggle password visibility</span>
          </button>
        </div>
      </div>

      <!-- <div class="mt-4 block">
                <label class="flex items-center">
                    <Checkbox name="remember" v-model:checked="form.remember" />
                    <span class="ms-2 text-sm text-gray-600 dark:text-gray-400"
                        >Remember me</span
                    >
                </label>
            </div> -->

      <div class="mt-4 flex items-center justify-end">
        <p
          class="rounded-md text-sm text-gray-600 underline sm:whitespace-nowrap hover:text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:text-gray-400 dark:hover:text-gray-100 dark:focus:ring-offset-gray-800"
        >
          Forgot your password?
        </p>

        <!-- <button type="submit" class="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm w-full sm:w-auto px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800">Submit</button> -->

        <SubmitButton
          class="ms-4 whitespace-nowrap"
          @click="loginType = 'manual'"
        >
          Log In
        </SubmitButton>
        <SubmitButton
          class="ms-4 whitespace-nowrap"
          @click="loginType = 'paths'"
        >
          Log In (PATHS)
        </SubmitButton>
        <!-- <SubmitButton class="ms-4" @click="handleGoogleLogin">
                    <img
                        src="https://www.svgrepo.com/show/355037/google.svg"
                        alt="Google"
                        width="18"
                        className="me-2"
                    />
                    Google
                </SubmitButton> -->
      </div>
    </form>
  </GuestLayout>
</template>
<style scoped>
/* Vue's default transition animation */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
