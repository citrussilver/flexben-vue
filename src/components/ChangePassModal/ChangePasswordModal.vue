<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/authStore.js'
import { useProfileStore } from '@/stores/profileStore.js'
import { useSysStore } from '@/stores/systemStore'
import { useToast } from '@/composables/useToast'
import PasswordReminder from '@/components/ChangePassModal/PasswordReminder.vue'
import ErrorDiv from '@/components/NotifContainers/ErrorDiv.vue'

const { handleShowToast } = useToast()

import { useModal } from '@/composables/useModal.js'

// Define a ref to hold the modal content or show confirmation message
const { showModal } = useModal()

// Props or global control
const isOpen = ref(false)

const authStore = useAuthStore()
const profileStore = useProfileStore()
const sysStore = useSysStore()

const isPam = ref(false)
const { globalSysSettings } = storeToRefs(sysStore)

// to track changes in the store, use a computed property
// const isPam = computed(() => authStore.isPam);

// It will be `false` initially and update automatically when the store is hydrated.
const isRequiredOldPassword = computed(() => {
  // Optional chaining (?.) prevents errors if `data` doesn't exist yet.
  return globalSysSettings.value?.data?.is_required_old_password === true
})

// Form fields

const form = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const show = reactive({
  old: false,
  newPass: false,
  confirmPass: false,
})

const togglePasswordVisibility = (field) => {
  show[field] = !show[field]
}

const isUpdatingInProgres = ref(false)

// Validation states for the new password
const isUpperCaseValid = computed(() => /[A-Z]/.test(form.newPassword))
const isLowerCaseValid = computed(() => /[a-z]/.test(form.newPassword))
const isSpecialCharValid = computed(() =>
  /[!@#$%^&*(),.?":{}|<>]/.test(form.newPassword)
)
const isLengthValid = computed(() => form.newPassword.length >= 8)

const oldPasswordValid = ref(true)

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
  if (!isLengthValid.value)
    failed.push(`At least ${globalSysSettings.data.minimum_length} characters`)

  return failed
})

const errorNotif = ref(false)

const errorMsgArray = ref([
  {
    title: 'Passwords did not match',
    detail: 'Please make sure both password fields are identical.',
  },
  {
    title: 'Incorrect old password',
    detail: "Make sure you've typed your current password correctly.",
  },
  {
    title: 'Unknown error occured.',
    detail: 'Please contact your IT administrator.',
  },
])

const errorNotifMessage = ref({})

const handleUpdatePassword = async () => {
  const payload = {
    new_password: form.newPassword,
    confirm_password: form.confirmPassword,
  }

  if (isRequiredOldPassword.value) {
    payload.old_password = form.oldPassword
  }

  const res = await profileStore.updatePassword(payload)

  if (res.status == 200) {
    close()

    showModal(
      '<span class="text-md font-semibold">Password successfully updated</span>',
      '<span class="text-sm">You can now sign in using your updated password</span>', // modalMiscMsg
      'success',
      false, // confirmation flag,
      2000 // Auto-close after 2 seconds
    )

    // clear the form contents
    form.oldPassword = ''
    form.newPassword = ''
    form.confirmPassword = ''
  } else if (res.status == 400) {
    // explicitly make the passwordValid value to false
    oldPasswordValid.value = false
    errorNotifMessage.value = errorMsgArray.value[1]
    errorNotif.value = true
  } else {
    // fallback error
    errorNotifMessage.value = errorMsgArray.value[2]
    errorNotif.value = true
  }
}

const handleSubmit = () => {
  if (passwordValid.value) {
    if (form.newPassword !== form.confirmPassword) {
      // handleShowToast('Passwords do not match!', 'error');
      errorNotifMessage.value = errorMsgArray.value[0]
      errorNotif.value = true
    } else {
      handleUpdatePassword()
    }
  } else {
    // Show the failed criteria
    handleShowToast(
      `Password is invalid. Please make sure it meets the following criteria:\n\n- ${failedCriteria.value.join('\n- ')}`,
      'error'
    )
  }
}

const oldPasswordInputRef = ref(null)
const newPasswordInputRef = ref(null)

// Methods
const open = async () => {
  isOpen.value = true
  // Prevent background scrolling
  document.body.style.overflow = 'hidden'

  // Focus on the first password input when modal opens
  await nextTick()
  if (isRequiredOldPassword.value && oldPasswordInputRef.value) {
    oldPasswordInputRef.value.focus()
  } else if (newPasswordInputRef.value) {
    newPasswordInputRef.value.focus()
  }
}
const close = () => {
  form.oldPassword = ''
  form.newPassword = ''
  form.confirmPassword = ''

  oldPasswordValid.value = true
  errorNotifMessage.value = errorNotif.value = false

  // Restore background scrolling when modal closes
  document.body.style.overflow = ''

  isOpen.value = false
}

// Expose open method for external calls
// NOTE: this should always COME AFTER the open and close declaration
defineExpose({ open, close })

onMounted(() => {
  isPam.value = computed(() => authStore.isPam)

  // This console log will now show the fully hydrated object
  // console.log(`ChangePassModal >> OnMounted output->sysStore.globalSysSettings`, sysStore.globalSysSettings)
})
</script>
<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <div class="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[438px]">
      <h2 class="dark:text-white text-lg font-bold mb-4 text-center">
        Change account password
      </h2>
      <p class="text-gray-600 text-[14px]">
        For your security, please set a new password to continue.
      </p>

      <PasswordReminder />

      <ErrorDiv v-if="errorNotif" class="mt-4" :content="errorNotifMessage" />

      <form class="mt-7" @submit.prevent="handleSubmit">
        <div class="relative password-wrapper" v-if="isRequiredOldPassword">
          <label
            for="password"
            :class="[
              'absolute px-1 text-sm transition-all duration-200 ease-in-out',
              form.oldPassword.length > 0
                ? oldPasswordValid
                  ? '-top-[0.45rem] left-[0.57rem] text-xs text-blue-500 bg-white rounded-full dark:bg-gray-800'
                  : '-top-[0.45rem] left-[0.57rem] text-xs text-red-500 bg-white rounded-full dark:bg-gray-800 border-red-500 focus:border-red-500 focus:ring-red-500'
                : 'top-[0.65rem] left-[1.75rem] text-gray-400',
            ]"
          >
            Old Password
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
            ref="oldPasswordInputRef"
            id="oldPassword"
            :type="show.old ? 'text' : 'password'"
            v-model="form.oldPassword"
            autocomplete="current-old-password"
            @input="validatePassword"
            placeholder=" "
            class="password-input bg-white peer pl-8 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            :class="{
              'border-red-500':
                !oldPasswordValid && form.oldPassword.length > 0,
              'border-gray-300':
                oldPasswordValid && form.oldPassword.length > 0,
            }"
          />

          <div class="absolute top-[0.75rem] right-3" v-if="form.oldPassword">
            <button
              type="button"
              class="text-vampire-black dark:text-white hover:text-black-700 dark:hover:text-white rounded-xl px-[0.5]"
              @click="togglePasswordVisibility('old')"
            >
              <svg
                v-if="show.old"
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
            New Password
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
            ref="newPasswordInputRef"
            id="newPassword"
            :type="show.newPass ? 'text' : 'password'"
            v-model="form.newPassword"
            autocomplete="current-new-password"
            @input="validatePassword"
            placeholder=" "
            class="password-input bg-white peer pl-8 bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:focus:ring-blue-500 dark:focus:border-blue-500"
            :class="{
              'border-red-500':
                (!passwordValid && form.newPassword.length > 0) ||
                passwordsMismatch,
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
              'border-red-500': passwordsMismatch,
            }"
            required
          />

          <div
            class="absolute top-[0.75rem] right-3"
            v-if="form.confirmPassword"
          >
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

        <button
          type="submit"
          class="mt-4 w-full whitespace-nowrap items-center rounded-md border-2 border-flexben-blue px-4 h-[44px] font-medium uppercase tracking-widest transition duration-150 ease-in-out focus:outline-hidden focus:ring-2 focus:ring-offset-2 dark:text-white border-flexben-blue bg-flexben-blue text-white"
          :disabled="isUpdatingInProgres"
        >
          <div class="mr-1">
            <svg
              v-if="isUpdatingInProgres"
              viewBox="0 0 24 24"
              class="inline w-[20px] h-[20px] animate-spin"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2V6M12 18V22M6 12H2M22 12H18M19.0784 19.0784L16.25 16.25M19.0784 4.99994L16.25 7.82837M4.92157 19.0784L7.75 16.25M4.92157 4.99994L7.75 7.82837"
                fill="#fff"
                stroke="white"
              />
            </svg>
          </div>
          UPDATE PASSWORD
        </button>

        <button
          type="button"
          class="mt-2 w-full whitespace-nowrap cursor-pointer items-center border-0 px-4 h-[44px] font-medium tracking-widest transition duration-150 ease-in-out focus:outline-hidden dark:text-gray-800 focus:ring-2 focus:ring-offset-2 text-flexben-blue"
          :disabled="isUpdatingInProgres"
          @click="close"
        >
          <div class="mr-1">
            <svg
              v-if="isUpdatingInProgres"
              viewBox="0 0 24 24"
              class="inline w-[20px] h-[20px] animate-spin"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 2V6M12 18V22M6 12H2M22 12H18M19.0784 19.0784L16.25 16.25M19.0784 4.99994L16.25 7.82837M4.92157 19.0784L7.75 16.25M4.92157 4.99994L7.75 7.82837"
                fill="#fff"
                stroke="white"
              />
            </svg>
          </div>
          Skip password update
        </button>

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
          <!-- <span class="mt-1 text-[0.85rem] leading-4.5" v-html="errorMsgArray[2].detail"></span> -->
        </div>
      </form>
    </div>
  </div>
</template>
<style scoped>
/* 🔽 Added compact mode for landscape iPhone screens */
@media (max-height: 430px) {
  /* Move icon closer to edge */
  .change-pass-fields .absolute.left-\[0\.6rem\],
  .change-pass-fields .absolute.left-\[0\.5rem\] {
    left: 0.4rem !important; /* was ~0.5-0.6rem */
    top: 0.5rem !important;
  }

  /* 🔽 Adjust label position for compact screens */
  .change-pass-fields label {
    /* Inactive position (placeholder state) */
    top: 0.45rem !important; /* was 0.6rem */

    /* Floating position (active state) */
  }
  .change-pass-fields label.-top-\[0\.65rem\] {
    top: -0.5rem !important; /* was -0.65rem */
  }

  .change-pass-fields label[class*='-top-[0.45rem]'] {
    top: -0.5rem !important;
    left: 0.35rem !important;
  }

  /* Adjust input padding so text aligns after icon */
  .change-pass-fields input {
    padding-left: 2rem !important; /* was pl-8 (~2rem), now slightly less to match new icon position */
  }

  .change-pass-fields {
    gap: 0.5rem; /* ⬅ Reduce vertical gap between inputs */
  }
  .change-pass-fields input {
    padding: 0.3rem 0.5rem; /* ⬅ Shorter inputs to save height */
    font-size: 0.85rem; /* ⬅ Slightly smaller text inside */
  }
  .change-pass-fields label {
    font-size: 0.75rem; /* ⬅ Smaller floating labels */
    left: 1.5rem; /* ⬅ Pull labels closer to input */
  }
  .password-wrapper {
    margin-top: 0.5rem; /* ⬅ Reduce space before password field */
  }

  /* 🔽 Shift right-side action buttons slightly up */
  .change-pass-fields .absolute.top-\[0\.75rem\].right-2,
  .change-pass-fields .absolute.top-\[0\.75rem\].right-3 {
    top: 0.45rem !important; /* was 0.75rem */
  }
}
</style>
