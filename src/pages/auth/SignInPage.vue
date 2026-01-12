<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'

import { initFlowbite } from 'flowbite'
import { useToast } from '@/composables/useToast'
const { handleShowToast } = useToast()

import SignInLayout from '@/components/SignIn/SignInLayout.vue'
import SignInHeading from '@/components/SignIn/SignInHeading.vue'
import SubmitButton from '@/components/Buttons/SubmitButton.vue'
import SignInFields from '@/components/SignIn/SignInFields.vue'
import ErrorDiv from '@/components/NotifContainers/ErrorDiv.vue'

const router = useRouter()
const route = useRoute()

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()
const { isFirstLogin } = storeToRefs(authStore)

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { globalSysSettings } = storeToRefs(sysStore)

defineProps({
  status: {
    type: String,
  },
})

const form = reactive({
  email: '',
  password: '',
  isPam: 0,
})

const emit = defineEmits(['update:email', 'update:password'])

const loginType = ref('manual') // 'manual' or 'paths'

const errorNotif = ref(false)

const errorMsgArray = ref([
  {
    title: 'Missing credentials',
    detail: 'You must provide your login details to continue.',
  },
  {
    title: 'Invalid credentials',
    detail: "We couldn't find a match for that username and password.",
  },
  {
    title: 'Maximum attempt reached',
    detail:
      'Too many failed attempts. Please try again later or <span class="font-semibold">contact support</span> for assistance.',
  },
])

const errorNotifMessage = ref({})

const handleLogin = () => {
  // Trim and validate inputs
  const email = form.email?.trim()
  const passwordTrimmed = form.password?.trim()

  // remove && loginType.value !== 'admin' when PATHs login is finished
  if ((!email || !passwordTrimmed) && loginType.value === 'manual') {
    errorNotifMessage.value = errorMsgArray.value[0]
    errorNotif.value = true
    // handleShowToast('Please fill in all fields!', 'error')
    return
  }

  switch (loginType.value) {
    case 'manual':
      handleManualLogin()
      break
    case 'paths':
      handlePathsLogin()
      break
    default:
      break
  }
}

const handleManualLogin = async () => {
  const res = await authStore.handleLogin(form)

  if (res.success) {
    // await authStore.handleModules()
    await sysStore.fetchSysSettings()

    // If this is a first login, clear privacy statement sessionStorage keys
    // This ensures isFirstLogin is the single source of truth
    // The privacy statement and tour will show again for first-time users
    // Check both the response data and the store value (store is set after fetchUser completes)
    const PRIVACY_STATEMENT_SEEN_KEY = 'privacy_statement_seen'
    const PRIVACY_HANDLED_FLAG = 'privacy_statement_handled_in_session'

    const isFirstLoginFromResponse = res.data.isFirstLogin == 1
    const isFirstLoginFromStore = isFirstLogin.value

    // Clear keys if either source indicates first login
    if (isFirstLoginFromResponse || isFirstLoginFromStore) {
      // Clear both keys to reset the privacy statement state for first-time users
      sessionStorage.removeItem(PRIVACY_STATEMENT_SEEN_KEY)
      sessionStorage.removeItem(PRIVACY_HANDLED_FLAG)
    }

    // res.data.message,
    handleShowToast('Sign in success', '', 'success', 500, '')

    // Redirect based on user role
    const landingPage = authStore.getLandingPage()
    router.push(landingPage)

    // setTimeout(() => {
    //  router.push({ name: 'dashboard' })
    // }, "1000");
  } else {
    errorNotifMessage.value = {
      title: 'Error encountered',
      detail: res.error.message,
    }

    if (res.error.message == 'Username must be containing "@".') {
      errorNotifMessage.value.detail = `${errorNotifMessage.value.detail.replace('"@".', '@')}${subdomain.value}`
    }

    errorNotif.value = true
    // if (res.error.status == 401) {
    //     // showError(res.messages.error)
    //     // handleShowToast(res.messages.error, 'error')
    //     errorNotifMessage.value = errorMsgArray.value[1]
    //     errorNotif.value = true
    // } else if (res.error.status == 400) {
    //     const errorMessage = res.error.message.toLowerCase()
    //     // Check if the error message string contains "maximum attempts"
    //     if (errorMessage.includes('maximum attempts')) {
    //         errorNotifMessage.value = errorMsgArray.value[2]
    //         errorNotif.value = true
    //     } else {
    //         // For all other 400 errors (like "Subdomain not found"),
    //         // show the "Invalid credentials" message
    //         errorNotifMessage.value = errorMsgArray.value[1]
    //         errorNotif.value = true
    //     }
    // }

    // retain the redirection due to there's a password expiry duration found on Other Settings page
    if (
      res.error.message == 'Password has expired. Please Update your password.'
    ) {
      router.push({
        name: 'reset-password',
      })
    }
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

const isPathsSignInLoading = ref(false)

// Extract subdomain from current URL
const subdomain = ref('')
const pamUrl = ref('')

const getSubdomain = () => {
  const hostname = window.location.hostname
  const parts = hostname.split('.')

  // For example, aaspi-flexben-uat.companyinc.com
  // parts[0] would be 'aaspi-flexben-uat'
  // We need to extract just 'aaspi' from the first part
  const firstPart = parts[0]
  const subdomainValue = firstPart.split('-')[0] // Gets 'aaspi' from 'aaspi-flexben-uat'

  return subdomainValue
}

const handlePathsLogin = () => {
  isPathsSignInLoading.value = true

  setTimeout(() => {
    window.location.href = pamUrl.value
  }, '2000')
}

// keep the error in control in higher level (component hierarchy)
watch(
  () => form.email,
  () => {
    errorNotif.value = false
  }
)
watch(
  () => form.password,
  () => {
    errorNotif.value = false
  }
)

onMounted(async () => {
  initFlowbite()

  const sysStoreRes = await sysStore.fetchSysSettings()

  // Extract subdomain from current URL
  subdomain.value = getSubdomain()

  const payload = {
    subdomain: `${subdomain.value}`,
  }

  const res = await sysStore.fetchPamUrl(payload)

  if (res.success && res.data?.pam_url) {
    pamUrl.value = `${res.data.pam_url}`
  } else {
    // await showModal(
    //   `<span class="text-md font-semibold">${res.error.message}</span>`,
    //   '',
    //   'error',
    //   false,
    //   2000
    // )
  }

  // Check for query params on mount for better UX
  if (route.query.loggedOut === 'true') {
    handleShowToast('Signed out successfully.', '', 'success', 1000, '')
    router.replace({ query: {} }) // Remove the query param without reloading
  }
  if (route.query.sessionExpired === 'true') {
    handleShowToast(
      'Your session has expired. Please sign in again.',
      'warning'
    )
    router.replace({ query: {} }) // Clean up the URL
  }
})
</script>
<template>
  <SignInLayout class="relative" v-if="!authStore.isLoggedIn">
    <form @submit.prevent="handleLogin" novalidate>
      <SignInHeading />

      <ErrorDiv v-if="errorNotif" class="mt-15" :content="errorNotifMessage" />

      <SignInFields
        class="mt-[3.5rem] sm:mt-[3.5rem] short:mt-[3.5rem]"
        v-model:email="form.email"
        v-model:password="form.password"
        :hasError="errorNotif"
      />

      <div class="mt-4 short:mt-2">
        <div class="flex justify-end">
          <router-link
            :to="{ name: 'reset-password' }"
            class="rounded-md text-sm font-bold text-flexben-blue sm:whitespace-nowrap hover:text-gray-900 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:text-gray-400 dark:hover:text-gray-100 dark:focus:ring-offset-gray-800"
          >
            Forgot password?
          </router-link>
        </div>

        <!-- <button type="submit" class="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm w-full sm:w-auto px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800">Submit</button> -->
        <div class="mt-[2.5rem] short:mt-[1rem]">
          <SubmitButton
            bgColor="bg-flexben-blue"
            textColor="text-white"
            hoverTextColor="hover:text-white"
            :loading="authStore.isLoginLoading"
            loadingText="Signing In"
            @click="loginType = 'manual'"
            tabindex="3"
          >
            <span class="text-[1rem] short:text-[0.9rem]">Sign In</span>
          </SubmitButton>
        </div>

        <div v-if="globalSysSettings.is_allow_paths_login == '1'">
          <!-- Divider -->
          <div class="my-4">
            <p class="w-full or-line">
              <span class="dark:text-white">or</span>
            </p>
          </div>

          <!-- Secondary button -->
          <div class="mt-2 short:mt-1">
            <SubmitButton
              bgColor="bg-dark-blue-800"
              textColor="text-flexben-blue"
              hoverTextColor="hover:text-white"
              :loading="isPathsSignInLoading"
              loadingText="Signing In Via"
              svgIcon=""
              @click="loginType = 'paths'"
            >
              <div
                class="flex items-center justify-center text-[1rem] short:text-[0.9rem]"
              >
                <span>Sign In Via</span>
              </div>
            </SubmitButton>
          </div>
        </div>
      </div>
    </form>
  </SignInLayout>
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

p.or-line {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  width: 100%;
}

p.or-line::before,
p.or-line::after {
  content: '';
  display: block;
  width: 11rem;
  height: 1.5px;
  background-color: rgba(0, 0, 0, 0.1); /* Solid black line */
  margin: 0 10px;
  /* flex-grow: 1; This makes the lines stretch to fill available space */
  flex-grow: 0; /* prevent overriding width */
  flex-shrink: 0; /* prevent shrinking */
}

p.or-line span {
  padding: 0 5px;
}

/* Custom utility for short screens */
@media (max-height: 430px) {
  .short\:mt-\[1rem\] {
    margin-top: 1rem !important;
  }
  .short\:mt-2 {
    margin-top: 0.5rem !important;
  }
  .short\:my-2 {
    margin-top: 0.5rem !important;
    margin-bottom: 0.5rem !important;
  }
  .short\:h-\[44px\] {
    height: 44px !important;
  }
  .short\:text-\[0\.9rem\] {
    font-size: 0.9rem !important;
  }
}
</style>
