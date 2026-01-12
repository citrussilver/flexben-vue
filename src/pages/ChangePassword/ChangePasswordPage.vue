<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'

import ChangePasswordLayout from './ChangePasswordLayout.vue'
import SubmitButton from '@/components/Buttons/SubmitButton.vue'
import ErrorDiv from '@/components/NotifContainers/ErrorDiv.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

const route = useRoute()
const router = useRouter()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { globalSysSettings } = storeToRefs(sysStore)

import { useProfileStore } from '@/stores/profileStore'
const profileStore = useProfileStore()

const { isUpdatePasswordViaTokenLoading } = storeToRefs(profileStore)

// watch(isUpdatePasswordViaTokenLoading, (newValue) => {
// });

import { useToast } from '@/composables/useToast'
const { handleShowToast } = useToast()

const submitted = ref(false)

// use route.params when passed from a vue page

const { subdomain, token } = route.params

// Form fields

const form = reactive({
  newPassword: '',
  confirmPassword: '',
})

const show = reactive({
  newPass: false,
  confirmPass: false,
})

const togglePasswordVisibility = (field) => {
  show[field] = !show[field]
}

// Validation states for the new password
const isUpperCaseValid = computed(() => /[A-Z]/.test(form.newPassword))
const isLowerCaseValid = computed(() => /[a-z]/.test(form.newPassword))
const isSpecialCharValid = computed(() =>
  /[!@#$%^&*(),.?":{}|<>]/.test(form.newPassword)
)
const isLengthValid = computed(() => form.newPassword.length >= 8)

// Final validation to check if the password is valid
const passwordValid = computed(
  () =>
    isUpperCaseValid.value &&
    isLowerCaseValid.value &&
    isSpecialCharValid.value &&
    isLengthValid.value
)

const passwordsMismatch = computed(() => {
  // Only return true if confirmPassword has content and doesn't match newPassword
  return (
    form.confirmPassword.length > 0 && form.newPassword !== form.confirmPassword
  )
})

const failedCriteria = computed(() => {
  const failed = []

  if (!isUpperCaseValid.value) failed.push('At least 1 uppercase letter')
  if (!isLowerCaseValid.value) failed.push('At least 1 lowercase letter')
  if (!isSpecialCharValid.value) failed.push('At least 1 special character')
  if (!isLengthValid.value) failed.push('At least 8 characters')

  return failed
})

const errorNotif = ref(false)

const errorMsgArray = ref([
  {
    title: 'Passwords did not match',
    detail: 'Please make sure both password fields are identical.',
  },
  {
    title: 'New password required',
    detail: 'You need to set a new password to proceed',
  },
  {
    title: 'Unknown error occured.',
    detail: 'Please contact your IT administrator.',
  },
])

const errorNotifMessage = ref('')

const handleUpdatePassword = async () => {
  const payload = {
    subdomain: subdomain,
    token: token,
    new_password: form.newPassword,
    confirm_password: form.confirmPassword,
  }

  const res = await profileStore.updatePasswordViaToken(payload)

  if (res.success) {
    // clear the form contents
    form.newPassword = ''
    form.confirmPassword = ''

    showModal(
      'Password successfully updated',
      'You can now sign in using your updated password', // modalMiscMsg
      'success',
      false, // confirmation flag,
      2000 // Auto-close after 2 seconds
    )

    router.push({ name: 'signin' })
  } else {
    errorNotifMessage.value = {
      title: 'Error',
      detail: res.error.message,
    }
    errorNotif.value = true
  }
}

const handleSubmit = () => {
  submitted.value = true

  if (passwordValid.value) {
    if (form.newPassword !== form.confirmPassword) {
      // handleShowToast('Passwords do not match!', 'error');
      errorNotifMessage.value = errorMsgArray.value[0]
      errorNotif.value = true
    } else {
      errorNotifMessage.value = ''
      errorNotif.value = false
      handleUpdatePassword()
    }
  } else {
    if (!form.newPassword && !form.confirmPassword) {
      errorNotifMessage.value = errorMsgArray.value[1]
      errorNotif.value = true
    }
    // Show the failed criteria
    // handleShowToast(`Password is invalid. Please make sure it meets the following criteria:\n\n- ${failedCriteria.value.join("\n- ")}`, 'error');
  }
}
</script>
<template>
  <ChangePasswordLayout class="relative">
    <form @submit.prevent="handleSubmit" novalidate>
      <div class="flex justify-center">
        <svg
          width="64"
          height="63"
          viewBox="0 0 64 63"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <circle cx="33.5239" cy="32.0004" r="30.476" fill="#CDDDEE" />
          <circle cx="30.476" cy="30.476" r="30.476" fill="white" />
          <g clip-path="url(#clip0_71_4669)">
            <path
              d="M28.7915 9.06249H32.3203C32.7213 9.06249 33.0421 8.74169 33.0421 8.34069C33.0421 7.93969 32.7213 7.61889 32.3203 7.61889H28.7915V9.06249ZM28.7915 12.4309H32.4005C32.8817 12.4309 33.2025 12.1101 33.2025 11.6289C33.2025 11.1477 32.8817 10.8269 32.4005 10.8269H28.7915V12.4309ZM34.4857 9.86449C34.9669 10.3457 35.2877 10.9873 35.2877 11.7091C35.2877 13.1527 34.1649 14.2755 32.7213 14.2755H26.8667V5.85449H32.6411C34.0045 5.85449 35.1273 6.97729 35.1273 8.34069C35.0471 8.90209 34.8065 9.46349 34.4857 9.86449ZM35.8491 24.3005H33.6837L33.0421 22.8569H28.3103L27.6687 24.3005H25.5033L29.6737 15.8795H31.5985L35.8491 24.3005ZM30.6361 18.0449L29.1925 21.0925H32.0797L30.6361 18.0449ZM33.5233 26.1451H35.9293L31.6787 31.5987V34.5661H29.6737V31.5987L25.4231 26.1451H27.8291L30.7163 29.9947L33.5233 26.1451ZM44.6711 26.1451V27.9897H39.0571V29.4333H44.5107V31.2779H39.0571V32.8819H44.6711V34.7265H37.0521V26.1451H44.6711ZM50.8465 31.3581H49.3227V34.5661H47.3177V26.1451H52.4505C53.8941 26.1451 55.0169 27.3481 55.0169 28.7917C55.0169 29.9947 54.2149 30.9571 53.1723 31.2779L55.6585 34.5661H53.2525L50.8465 31.3581ZM52.2901 27.9095H49.4029V29.5135H52.2901C52.7713 29.5135 53.0921 29.1125 53.0921 28.7115C53.0921 28.3105 52.6911 27.9095 52.2901 27.9095ZM26.3053 34.5661H24.1399L23.4983 33.1225H18.7665L18.1249 34.5661H15.9595L20.2101 26.1451H22.1349L26.3053 34.5661ZM21.0923 28.3105L19.6487 31.3581H22.6161L21.0923 28.3105ZM8.34045 29.3531H11.8693C12.2703 29.3531 12.5911 29.0323 12.5911 28.6313C12.5911 28.2303 12.2703 27.9095 11.8693 27.9095H8.34045V29.3531ZM8.34045 32.7215H11.9495C12.4307 32.7215 12.7515 32.4007 12.7515 31.9195C12.7515 31.4383 12.4307 31.1175 11.9495 31.1175H8.34045V32.7215ZM14.0347 30.1551C14.5159 30.6363 14.8367 31.2779 14.8367 31.9997C14.8367 33.4433 13.7139 34.5661 12.2703 34.5661H6.33545V26.1451H12.1099C13.4733 26.1451 14.5961 27.2679 14.5961 28.6313C14.5961 29.1927 14.3555 29.7541 14.0347 30.1551ZM34.4857 36.3305V38.1751H28.8717V39.6187H34.3253V41.4633H28.8717V43.0673H34.4857V44.9119H26.8667V36.3305H34.4857ZM33.0421 49.4031C33.0421 48.9219 32.7213 48.6011 32.2401 48.6011H28.7915V50.2051H32.2401C32.7213 50.2051 33.0421 49.8843 33.0421 49.4031ZM26.7865 55.2577V46.8367H32.4005C33.8441 46.8367 34.9669 48.0397 34.9669 49.4833C34.9669 50.6061 34.3253 51.4883 33.3629 51.8893L35.9293 55.2577H33.5233L31.1173 52.0497H28.7915V55.2577H26.7865Z"
              fill="#10384F"
            />
            <path
              d="M61.0311 28.5512C60.0687 12.6716 46.8357 0 30.6353 0C14.4349 0 1.2019 12.6716 0.239502 28.5512C0.239502 29.1928 0.319702 29.8344 0.399902 30.476C1.0415 35.7692 3.0465 40.6614 6.0941 44.7516C11.6279 52.2904 20.5301 57.1826 30.6353 57.1826C16.5201 57.1826 4.9713 46.1952 4.0089 32.4008C3.9287 31.7592 3.9287 31.1176 3.9287 30.476C3.9287 29.8344 3.9287 29.1928 4.0089 28.5512C4.9713 14.7568 16.5201 3.7694 30.6353 3.7694C40.7405 3.7694 49.6427 8.6616 55.1765 16.2004C58.2241 20.2906 60.2291 25.1828 60.8707 30.476C60.9509 31.1176 61.0311 31.7592 61.0311 32.3206C61.0311 31.679 61.1113 31.0374 61.1113 30.3958C61.1113 29.8344 61.1113 29.1928 61.0311 28.5512Z"
              fill="#89D329"
            />
            <path
              d="M0.240112 32.4009C1.20251 48.2806 14.4355 60.9522 30.6359 60.9522C46.8363 60.9522 60.0693 48.2806 61.0317 32.4009C61.0317 31.7593 60.9515 31.1177 60.8713 30.4761C60.2297 25.1829 58.2247 20.2907 55.1771 16.2005C49.6433 8.66173 40.7411 3.76953 30.6359 3.76953C44.7511 3.76953 56.2999 14.7569 57.2623 28.5513C57.3425 29.1929 57.3425 29.8345 57.3425 30.4761C57.3425 31.1177 57.3425 31.7593 57.2623 32.4009C56.2999 46.2755 44.7511 57.1828 30.6359 57.1828C20.5307 57.1828 11.6285 52.2906 6.09471 44.7517C3.04711 40.6615 1.04211 35.7693 0.400512 30.4761C0.320312 29.8345 0.240112 29.1929 0.240112 28.6315C0.240112 29.2731 0.159912 29.9147 0.159912 30.5563C0.159912 31.1177 0.159912 31.7593 0.240112 32.4009Z"
              fill="#00BCFF"
            />
          </g>
          <defs>
            <clipPath id="clip0_71_4669">
              <rect width="60.952" height="60.952" fill="white" />
            </clipPath>
          </defs>
        </svg>
      </div>
      <h2 class="dark:text-white text-lg font-bold mt-4 text-center">
        Change account password
      </h2>

      <ErrorDiv v-if="errorNotif" class="mt-15" :content="errorNotifMessage" />

      <div class="relative mt-8 password-wrapper">
        <label
          for="newPassword"
          :class="[
            'absolute px-1 text-sm transition-all duration-200 ease-in-out',
            form.newPassword.length > 0
              ? passwordValid && !passwordsMismatch
                ? '-top-[0.45rem] left-[0.57rem] text-xs text-blue-500 bg-white rounded-full dark:bg-gray-800'
                : '-top-[0.45rem] left-[0.57rem] text-xs text-red-500 bg-white rounded-full dark:bg-gray-800 border-red-500 focus:border-red-500 focus:ring-red-500'
              : 'top-[0.65rem] left-[1.75rem] text-gray-400',
          ]"
        >
          Password
        </label>

        <!-- Left Icon -->
        <div class="absolute top-[0.8rem] left-[0.5rem] h-[1rem] w-[1rem]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M7.10102 10H7V8C7 5.23858 9.23858 3 12 3C14.7614 3 17 5.23858 17 8V10H16.899M12 14V16M19 15C19 18.866 15.866 22 12 22C8.13401 22 5 18.866 5 15C5 11.134 8.13401 8 12 8C15.866 8 19 11.134 19 15Z"
              stroke="gray"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>

        <input
          id="newPassword"
          :type="show.newPass ? 'text' : 'password'"
          v-model="form.newPassword"
          autocomplete="current-new-password"
          @input="validatePassword"
          placeholder=" "
          class="password-input bg-white peer pl-8 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
          :class="{
            'border-red-500':
              (!passwordValid && submitted) || passwordsMismatch,
            'border-gray-300':
              passwordValid &&
              form.newPassword.length > 0 &&
              !passwordsMismatch,
          }"
          required
        />

        <div class="absolute top-[0.75rem] right-3" v-if="form.newPassword">
          <button
            type="button"
            class="text-vampire-black dark:text-white hover:text-black-700 dark:hover:text-white rounded-xl px-[0.5]"
            @click="togglePasswordVisibility('newPass')"
          >
            <svg
              v-if="show.newPass"
              class="w-[16px] h-[16px]"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M10.7429 5.09232C11.1494 5.03223 11.5686 5 12.0004 5C17.1054 5 20.4553 9.50484 21.5807 11.2868C21.7169 11.5025 21.785 11.6103 21.8231 11.7767C21.8518 11.9016 21.8517 12.0987 21.8231 12.2236C21.7849 12.3899 21.7164 12.4985 21.5792 12.7156C21.2793 13.1901 20.8222 13.8571 20.2165 14.5805M6.72432 6.71504C4.56225 8.1817 3.09445 10.2194 2.42111 11.2853C2.28428 11.5019 2.21587 11.6102 2.17774 11.7765C2.1491 11.9014 2.14909 12.0984 2.17771 12.2234C2.21583 12.3897 2.28393 12.4975 2.42013 12.7132C3.54554 14.4952 6.89541 19 12.0004 19C14.0588 19 15.8319 18.2676 17.2888 17.2766M3.00042 3L21.0004 21M9.8791 9.87868C9.3362 10.4216 9.00042 11.1716 9.00042 12C9.00042 13.6569 10.3436 15 12.0004 15C12.8288 15 13.5788 14.6642 14.1217 14.1213"
                stroke="black"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <svg
              v-else
              class="w-[16px] h-[16px]"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M2.42012 12.7132C2.28394 12.4975 2.21584 12.3897 2.17772 12.2234C2.14909 12.0985 2.14909 11.9015 2.17772 11.7766C2.21584 11.6103 2.28394 11.5025 2.42012 11.2868C3.54553 9.50484 6.8954 5 12.0004 5C17.1054 5 20.4553 9.50484 21.5807 11.2868C21.7169 11.5025 21.785 11.6103 21.8231 11.7766C21.8517 11.9015 21.8517 12.0985 21.8231 12.2234C21.785 12.3897 21.7169 12.4975 21.5807 12.7132C20.4553 14.4952 17.1054 19 12.0004 19C6.8954 19 3.54553 14.4952 2.42012 12.7132Z"
                stroke="black"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M12.0004 15C13.6573 15 15.0004 13.6569 15.0004 12C15.0004 10.3431 13.6573 9 12.0004 9C10.3435 9 9.0004 10.3431 9.0004 12C9.0004 13.6569 10.3435 15 12.0004 15Z"
                stroke="black"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span class="sr-only">Toggle password visibility</span>
          </button>
        </div>
      </div>

      <div class="relative mt-2 password-wrapper">
        <label
          for="confirmPassword"
          :class="[
            'absolute px-1 text-sm transition-all duration-200 ease-in-out',
            form.confirmPassword.length > 0
              ? passwordsMismatch
                ? '-top-[0.45rem] left-[0.57rem] text-xs text-red-500 bg-white dark:bg-gray-800'
                : '-top-[0.45rem] left-[0.57rem] text-xs text-blue-500 bg-white dark:bg-gray-800'
              : 'top-[0.65rem] left-[1.75rem] text-gray-400',
          ]"
        >
          Confirm Password
        </label>

        <!-- Left Icon -->
        <div class="absolute top-[0.8rem] left-[0.5rem] h-[1rem] w-[1rem]">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M7.10102 10H7V8C7 5.23858 9.23858 3 12 3C14.7614 3 17 5.23858 17 8V10H16.899M12 14V16M19 15C19 18.866 15.866 22 12 22C8.13401 22 5 18.866 5 15C5 11.134 8.13401 8 12 8C15.866 8 19 11.134 19 15Z"
              stroke="gray"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>

        <input
          id="confirmPassword"
          :type="show.confirmPass ? 'text' : 'password'"
          v-model="form.confirmPassword"
          autocomplete="current-new-password"
          placeholder=" "
          class="bg-white peer pl-8 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
          :class="{
            'border-red-500':
              passwordsMismatch || (submitted && !form.confirmPassword),
          }"
          required
        />

        <div class="absolute top-[0.75rem] right-3" v-if="form.confirmPassword">
          <button
            type="button"
            class="text-vampire-black dark:text-white hover:text-black-700 dark:hover:text-white rounded-xl px-[0.5]"
            @click="togglePasswordVisibility('confirmPass')"
          >
            <svg
              v-if="show.confirmPass"
              class="w-[16px] h-[16px]"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M10.7429 5.09232C11.1494 5.03223 11.5686 5 12.0004 5C17.1054 5 20.4553 9.50484 21.5807 11.2868C21.7169 11.5025 21.785 11.6103 21.8231 11.7767C21.8518 11.9016 21.8517 12.0987 21.8231 12.2236C21.7849 12.3899 21.7164 12.4985 21.5792 12.7156C21.2793 13.1901 20.8222 13.8571 20.2165 14.5805M6.72432 6.71504C4.56225 8.1817 3.09445 10.2194 2.42111 11.2853C2.28428 11.5019 2.21587 11.6102 2.17774 11.7765C2.1491 11.9014 2.14909 12.0984 2.17771 12.2234C2.21583 12.3897 2.28393 12.4975 2.42013 12.7132C3.54554 14.4952 6.89541 19 12.0004 19C14.0588 19 15.8319 18.2676 17.2888 17.2766M3.00042 3L21.0004 21M9.8791 9.87868C9.3362 10.4216 9.00042 11.1716 9.00042 12C9.00042 13.6569 10.3436 15 12.0004 15C12.8288 15 13.5788 14.6642 14.1217 14.1213"
                stroke="black"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <svg
              v-else
              class="w-[16px] h-[16px]"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M2.42012 12.7132C2.28394 12.4975 2.21584 12.3897 2.17772 12.2234C2.14909 12.0985 2.14909 11.9015 2.17772 11.7766C2.21584 11.6103 2.28394 11.5025 2.42012 11.2868C3.54553 9.50484 6.8954 5 12.0004 5C17.1054 5 20.4553 9.50484 21.5807 11.2868C21.7169 11.5025 21.785 11.6103 21.8231 11.7766C21.8517 11.9015 21.8517 12.0985 21.8231 12.2234C21.785 12.3897 21.7169 12.4975 21.5807 12.7132C20.4553 14.4952 17.1054 19 12.0004 19C6.8954 19 3.54553 14.4952 2.42012 12.7132Z"
                stroke="black"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                d="M12.0004 15C13.6573 15 15.0004 13.6569 15.0004 12C15.0004 10.3431 13.6573 9 12.0004 9C10.3435 9 9.0004 10.3431 9.0004 12C9.0004 13.6569 10.3435 15 12.0004 15Z"
                stroke="black"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <span class="sr-only">Toggle password visibility</span>
          </button>
        </div>
      </div>

      <div class="bg-gray-50 p-4 rounded-lg mt-5">
        <div class="">
          <p class="text-gray-800 text-md">Your password must include</p>
          <ul class="ml-7">
            <li class="list-disc">
              <div class="flex items-center justify-between">
                <div
                  :class="{
                    'text-green-500':
                      isLengthValid && form.newPassword.length > 0,
                    'text-red-500':
                      !isLengthValid && form.newPassword.length > 0,
                  }"
                >
                  At least
                  {{ globalSysSettings?.data?.minimum_length }} characters
                </div>
                <div v-if="form.newPassword.length > 0">
                  <svg
                    v-if="isLengthValid"
                    width="19"
                    height="18"
                    viewBox="0 0 19 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M15.5 4.5L7.25 12.75L3.5 9"
                      stroke="#047857"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <svg
                    v-else
                    width="19"
                    height="18"
                    viewBox="0 0 19 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13.25 5.25L5.75 12.75M5.75 5.25L13.25 12.75"
                      stroke="#B91C1C"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </li>
            <li class="list-disc">
              <div class="flex items-center justify-between">
                <div
                  :class="{
                    'text-green-500':
                      isUpperCaseValid && form.newPassword.length > 0,
                    'text-red-500':
                      !isUpperCaseValid && form.newPassword.length > 0,
                  }"
                >
                  Contains at least 1 uppercase
                </div>
                <div v-if="form.newPassword.length > 0">
                  <svg
                    v-if="isUpperCaseValid"
                    width="19"
                    height="18"
                    viewBox="0 0 19 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M15.5 4.5L7.25 12.75L3.5 9"
                      stroke="#047857"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <svg
                    v-else
                    width="19"
                    height="18"
                    viewBox="0 0 19 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13.25 5.25L5.75 12.75M5.75 5.25L13.25 12.75"
                      stroke="#B91C1C"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </li>
            <li class="list-disc">
              <div class="flex items-center justify-between">
                <div
                  :class="{
                    'text-green-500':
                      isLowerCaseValid && form.newPassword.length > 0,
                    'text-red-500':
                      !isLowerCaseValid && form.newPassword.length > 0,
                  }"
                >
                  Contains at least 1 lowercase
                </div>
                <div v-if="form.newPassword.length > 0">
                  <svg
                    v-if="isLowerCaseValid"
                    width="19"
                    height="18"
                    viewBox="0 0 19 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M15.5 4.5L7.25 12.75L3.5 9"
                      stroke="#047857"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <svg
                    v-else
                    width="19"
                    height="18"
                    viewBox="0 0 19 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13.25 5.25L5.75 12.75M5.75 5.25L13.25 12.75"
                      stroke="#B91C1C"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </li>
            <li class="list-disc">
              <div class="flex items-center justify-between">
                <div
                  :class="{
                    'text-green-500':
                      isSpecialCharValid && form.newPassword.length > 0,
                    'text-red-500':
                      !isSpecialCharValid && form.newPassword.length > 0,
                  }"
                >
                  Contains at least 1 special character
                </div>
                <div v-if="form.newPassword.length > 0">
                  <svg
                    v-if="isSpecialCharValid"
                    width="19"
                    height="18"
                    viewBox="0 0 19 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M15.5 4.5L7.25 12.75L3.5 9"
                      stroke="#047857"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                  <svg
                    v-else
                    width="19"
                    height="18"
                    viewBox="0 0 19 18"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13.25 5.25L5.75 12.75M5.75 5.25L13.25 12.75"
                      stroke="#B91C1C"
                      stroke-width="1.75"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                    />
                  </svg>
                </div>
              </div>
            </li>
          </ul>
        </div>
      </div>

      <SubmitButton
        class="mt-4"
        bgColor="bg-slate-700"
        textColor="text-white"
        hoverTextColor="hover:text-white"
        :loading="isUpdatePasswordViaTokenLoading"
        loadingText="UPDATING PASSWORD"
        @click="handleSubmit"
      >
        <span class="text-sm short:text-[0.9rem]">UPDATE PASSWORD</span>
      </SubmitButton>
    </form>
  </ChangePasswordLayout>
</template>
