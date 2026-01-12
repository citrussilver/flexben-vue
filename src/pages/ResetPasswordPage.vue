<script setup>
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import BottomOnlyWaveLayout from '@/layouts/BottomOnlyWaveLayout.vue'
import ResetPasswordHeading from '@/components/ResetPassword/ResetPasswordHeading.vue'
import SuccessDiv from '@/components/NotifContainers/SuccessDiv.vue'
import SubmitButton from '@/components/Buttons/SubmitButton.vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore.js'
import { useProfileStore } from '@/stores/profileStore'

const router = useRouter()
const authStore = useAuthStore()

const returnToSignIn = () => {
  successNotif.value = false
  router.push({ name: 'signin' })
}

const form = reactive({
  email: '',
})

const profileStore = useProfileStore()
const { isResetPasswordLoading } = storeToRefs(profileStore)

// watch(isResetPasswordLoading, (newValue) => {
// });

const isUpdatingInProgres = ref(false)

const hasError = ref(false)
const errorNotif = ref(false)
const errorMsgArray = [
  'Your username is required to proceed',
  'Invalid username. Please try again.',
  'Please verify that you are not a robot',
]

const errorNotifMessage = ref('')

const emailValid = ref(true)

const recaptchaStatus = ref('')
const recaptchaToken = ref(null)
const recaptchaWidgetId = ref(null)

// 2. Create a template ref to get access to the div
const recaptchaContainer = ref(null)

// Your Site Key from environment variables
const VITE_RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY

const renderRecaptcha = () => {
  if (!recaptchaContainer.value) {
    return
  }

  recaptchaWidgetId.value = window.grecaptcha.render(recaptchaContainer.value, {
    sitekey: VITE_RECAPTCHA_SITE_KEY,
    callback: (token) => {
      recaptchaToken.value = token
    },
    'expired-callback': () => {
      recaptchaToken.value = null
    },
  })
}

const successNotif = ref(false)

// since there's only one
const successMsgObj = ref({
  title: 'We’ve received your request',
  detail:
    'Check your email for a password reset link. If you don’t receive it within a few minutes, please click the button below or contact our <span class="font-semibold">support team.</span>',
})

// Send Password Reset Link Button Timer State
const isCooldownActive = ref(false)
const countdown = ref(60) // Cooldown period in seconds
const timerId = ref(null)

const startTimer = () => {
  isCooldownActive.value = true
  timerId.value = setInterval(() => {
    countdown.value -= 1
    if (countdown.value === 0) {
      clearInterval(timerId.value) // Stop the timer
      isCooldownActive.value = false // Re-enable the button
      countdown.value = 30 // Reset for the next click
    }
  }, 1000) // Run every 1 second
}

const buttonText = computed(() => {
  if (isCooldownActive.value) {
    return `RESEND IN ${countdown.value}s`
  }
  return 'SEND PASSWORD RESET LINK'
})

// const subdomain = 'bbspimvc';
// const usernameRegex = new RegExp(`^[\\w.-]+@${subdomain}$`);

const handleResetPassword = async () => {
  if (!form.email) {
    errorNotifMessage.value = errorMsgArray[0]
    hasError.value = true
  }

  if (!recaptchaToken.value) {
    recaptchaStatus.value = 'Please verify that you are not a robot.'
    return
  }

  // && usernameRegex.test(form.email)
  if (recaptchaToken.value) {
    let payload = {
      username: form.email,
    }

    const res = await profileStore.resetPassword(payload)

    if (res.success) {
      successNotif.value = true
      startTimer()
    } else {
      hasError.value = true
      errorNotifMessage.value = res.error.message
    }
  }

  // ... proceed with form submission logic
}

const clearErrorOnInput = () => {
  if (hasError.value) {
    hasError.value = false
    errorNotifMessage.value = ''
  }
}

onMounted(() => {
  // Check if the reCAPTCHA script is loaded
  if (window.grecaptcha && window.grecaptcha.render) {
    renderRecaptcha()
  } else {
    // If not, you might need a more advanced script loading checker,
    // but the 'async defer' script tag usually handles this.
  }
})

onUnmounted(() => {
  if (timerId.value) {
    clearInterval(timerId.value)
  }
})
</script>

<template>
  <BottomOnlyWaveLayout>
    <div class="w-[384px]">
      <form @submit.prevent="handleResetPassword">
        <ResetPasswordHeading :isResetPassSuccess="successNotif" />

        <SuccessDiv v-if="successNotif" class="mt-4" :content="successMsgObj" />

        <div class="signin-fields mt-3">
          <div class="relative">
            <label
              for="email"
              :class="[
                'absolute px-1 text-sm transition-all duration-200 ease-in-out',
                form.email.length > 0
                  ? emailValid
                    ? '-top-[0.45rem] left-[0.57rem] text-xs text-blue-500 bg-white rounded-full dark:bg-gray-800'
                    : '-top-[0.45rem] left-[0.57rem] text-xs text-red-500 bg-white rounded-full dark:bg-gray-800 border-red-500 focus:border-red-500 focus:ring-red-500'
                  : 'top-[0.65rem] left-[1.75rem] text-gray-400',
              ]"
            >
              Username
            </label>

            <!-- Left Icon -->
            <div class="absolute top-[0.8rem] left-[0.6rem] h-[1rem] w-[1rem]">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3 20C5.33579 17.5226 8.50702 16 12 16C15.493 16 18.6642 17.5226 21 20M16.5 7.5C16.5 9.98528 14.4853 12 12 12C9.51472 12 7.5 9.98528 7.5 7.5C7.5 5.01472 9.51472 3 12 3C14.4853 3 16.5 5.01472 16.5 7.5Z"
                  stroke="gray"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z"
                />
              </svg>
            </div>

            <div class="mb-3">
              <input
                id="email"
                type="text"
                v-model="form.email"
                autocomplete="current-email"
                @input="clearErrorOnInput"
                placeholder=" "
                class="bg-white peer pl-8 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
                :class="
                  hasError
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500'
                    : 'border-gray-300'
                "
              />
              <span v-if="hasError" class="text-red-700 text-[0.85rem]">{{
                errorNotifMessage
              }}</span>
            </div>

            <div class="absolute top-[0.75rem] right-2">
              <button
                type="button"
                class="dark:text-white px-1 hover:opacity-75"
                @click="form.email = ''"
              >
                <svg
                  class="w-[16px] h-[16px]"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M6 6L18 18M6 18L18 6L6 18Z"
                    stroke="#3F3F46"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
                <span class="sr-only">clear texts button</span>
              </button>
            </div>
          </div>
        </div>

        <!-- recaptcha -->
        <div class="flex flex-col items-center justify-center w-[384px]">
          <div ref="recaptchaContainer"></div>
          <span v-if="!recaptchaToken" class="text-red-700 text-[0.75rem]">{{
            recaptchaStatus
          }}</span>
        </div>

        <SubmitButton
          class="mt-4"
          bgColor="bg-slate-700"
          textColor="text-white"
          hoverTextColor="hover:text-white"
          :loading="isResetPasswordLoading"
          loadingText="SENDING"
          :disabled="isCooldownActive"
        >
          <span class="text-[1rem] short:text-[0.9rem]">{{ buttonText }}</span>
        </SubmitButton>

        <button
          type="button"
          class="mt-2 w-full whitespace-nowrap cursor-pointer rounded-md items-center border-0 px-4 h-[44px] font-medium tracking-widest transition duration-150 ease-in-out focus:outline-hidden dark:text-gray-800 focus:ring-2 focus:ring-offset-2 text-slate-700"
          :disabled="isUpdatingInProgres"
          @click="returnToSignIn"
        >
          Return to sign In
        </button>
      </form>
      <!-- <p class="text-center font-bold p-2 my-2 rounded" :class="isResetPasswordLoading ? 'bg-green-300 text-black' : 'bg-red-300 text-white'">
                DEBUG VIEW: isResetPasswordLoading is {{ isResetPasswordLoading }}
            </p> -->
    </div>
  </BottomOnlyWaveLayout>
</template>
