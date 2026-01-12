<script setup>
import { ref, reactive, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import { initFlowbite } from 'flowbite'
import ErrorOnelineDiv from '@/components/NotifContainers/ErrorOnelineDiv.vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import PasswordInputWithFloatingLabel from '@/components/PasswordInputWithFloatingLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import Combobox from '@/components/Combobox.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import DatePicker from '@/components/DatePicker.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useToast } from '@/composables/useToast'
const { handleShowToast } = useToast()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { globalSysSettings, civilStatuses } = storeToRefs(sysStore)

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()

import { useFlexbenCategoryStore } from '@/stores/flexbenCategoryStore.js'
const flexbenCategoryStore = useFlexbenCategoryStore()
const { activeFlexbenCategories } = storeToRefs(flexbenCategoryStore)

const emit = defineEmits(['close', 'create-success'])

const currentModalPageName = ref('personal')

const isModalOpen = ref(false)
const employeeNumberInputRef = ref(null)

const open = () => {
  isModalOpen.value = true
  document.body.style.overflow = 'hidden'
}

const close = () => {
  imagePreview.value = null
  isModalOpen.value = false

  currentModalPageName.value = 'personal'

  Object.assign(personalDetailsForm, getInitialPersonalDetailsFormState())
  Object.assign(employmentDetailsForm, getInitialEmploymentDetailsFormState())
  Object.assign(accountCredsForm, getInitialAccountCredsFormState())

  emit('close')
}

defineExpose({
  open,
  close,
})

const employeeStatuses = ref([])
const jobPositions = ref([])
const jobGrades = ref([])

const modalPages = [
  { name: 'personal', title: 'Personal details' },
  { name: 'employment', title: 'Employment details' },
  { name: 'account', title: 'Account credentials' },
]

// A computed property to find the full object of the current page
const currentModalPage = computed(() => {
  return modalPages.find((p) => p.name === currentModalPageName.value)
})

// A computed property to easily find the current index (useful for navigation)
const currentModalPageIndex = computed(() => {
  return modalPages.findIndex((p) => p.name === currentModalPageName.value)
})

const isTemporarilyHidden = ref(false)

const getInitialPersonalDetailsFormState = () => ({
  employeeNumber: '',
  lastName: '',
  firstName: '',
  middleName: '',
  birthdate: '',
  gender: '',
  civilStatus: '',
  companyEmail: '',
})

const personalDetailsForm = reactive(getInitialPersonalDetailsFormState())

const isApiValidated = ref(true)

const employeeNumberValid = computed(() => {
  const isNotEmpty = personalDetailsForm.employeeNumber.trim() !== ''
  // return isNotEmpty && isApiValidated.value
  return isNotEmpty
})

// watch(() => personalDetailsForm.employeeNumber, (newVal) => {
//     if (!isApiValidated.value) {
//         isApiValidated.value = true;
//     }
// });

const lastNameValid = computed(() => personalDetailsForm.lastName.trim() !== '')
const firstNameValid = computed(
  () => personalDetailsForm.firstName.trim() !== ''
)
const middleNameValid = computed(
  () => personalDetailsForm.middleName.trim() !== ''
)
const birthdateValid = computed(
  () => personalDetailsForm.birthdate.trim() !== ''
)
const genderValid = computed(() => personalDetailsForm.gender.trim() !== '')
const civilStatusValid = computed(
  () => personalDetailsForm.civilStatus.trim() !== ''
)
const companyEmailValid = computed(
  () => personalDetailsForm.companyEmail.trim() !== ''
)

const getInitialEmploymentDetailsFormState = () => ({
  jobTitlePosition: '',
  employeeStatus: {
    id: null,
    description: '',
  },
  jobGrade: '',
  basicIncome: '',
  costCenter: '',
  jobPostCategory: {
    id: null,
    description: '',
  },
  isActiveFlexbenUser: 'false',
  coverageType: '',
  flexBenefitsReference: '',
  exemptMealAllowance: 'false',
})

const employmentDetailsForm = reactive(getInitialEmploymentDetailsFormState())

const basicIncomeValid = computed(
  () => employmentDetailsForm.basicIncome.trim() !== ''
)
const costCenterValid = computed(
  () => employmentDetailsForm.costCenter.trim() !== ''
)

const getInitialAccountCredsFormState = () => ({
  username: '',
  password: '',
  confirmPassword: '',
})

const accountCredsForm = reactive(getInitialAccountCredsFormState())

const usernameValid = computed(() => accountCredsForm.username.trim() !== '')

const confirmPasswordValid = computed(
  () => accountCredsForm.confirmPassword.trim() !== ''
)

// An overall form validity check can also be a computed property
const isFormValid = computed(() => {
  // return employeeNumberValid.value && lastNameValid.value && firstNameValid.value;
  // && usernameValid.value
  return employeeNumberValid.value
})

const errorNotif = ref(false)

const errorNotifMessage = ref('')

const errorMsgArray = [
  {
    errorCode: 0,
    detail: 'You must input an employee number before syncing.',
  },
  {
    errorCode: 404,
    detail:
      'No matching user records detected. Check the employee number and try again.',
  },
  {
    errorCode: 500,
    detail: 'Please contact your IT administrator.',
  },
]

// TODO: remove after confirmed from backend
const genders = [
  { id: 1, description: 'Male' },
  { id: 2, description: 'Female' },
]
// TODO: remove after confirmed from backend
const coverageTypes = [
  { id: 1, description: 'With dependent' },
  { id: 2, description: 'Without dependent' },
]

// image upload variables

const selectedFile = ref(null)
const imagePreview = ref(null)
const isUploading = ref(false)

/**
 * A helper function to process the file from either click or drop,
 * then immediately trigger the upload.
 * @param {File} file - The file to process.
 */
const processFile = (file) => {
  if (!file || !file.type.startsWith('image/')) {
    alert('Please select a valid image file.')
    return
  }

  // Set reactive state for preview
  selectedFile.value = file
  imagePreview.value = URL.createObjectURL(file)

  // *** This is the key change: start the upload immediately ***
  uploadFile(file)
}

/**
 * Handles the file input change event (when a file is selected via the dialog).
 * @param {Event} event - The input change event.
 */
const handleFileChange = (event) => {
  const file = event.target.files[0]
  processFile(file)
}

/**
 * Handles the drop event for drag-and-drop.
 * @param {DragEvent} event - The drop event.
 */
const handleDrop = (event) => {
  const file = event.dataTransfer.files[0]
  processFile(file)
}

// watchEffect(() => {
//   // The .trim() removes whitespace from the beginning and end
//   employeeNumberValid.value = personalDetailsForm.employeeNumber.trim() !== '';
// });

// Validation states for the new password
const isUpperCaseValid = computed(() => /[A-Z]/.test(accountCredsForm.password))
const isLowerCaseValid = computed(() => /[a-z]/.test(accountCredsForm.password))
const isSpecialCharValid = computed(() =>
  /[!@#$%^&*(),.?":{}|<>]/.test(accountCredsForm.password)
)
const isLengthValid = computed(() => accountCredsForm.password.length >= 8)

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
    accountCredsForm.confirmPassword.length > 0 &&
    accountCredsForm.password !== accountCredsForm.confirmPassword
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

// watch(employmentDetailsForm, (newValue, oldValue) => {
//   // To see which specific key changed, you would need to compare the properties
//   // manually if required, or watch a specific key instead.
// });

const addElement = (arrayRef, targetDescription) => {
  // const descriptionExists = arrayRef.some(status => status.description === param);

  // 1. Find the highest current ID
  const maxId = Math.max(...arrayRef.map((item) => item.id))

  // 2. Create the new object with the next ID
  const newObject = {
    id: maxId + 1,
    description: targetDescription,
  }

  // 3. Add (push) the new object to the end of the array
  arrayRef.push(newObject)

  return newObject.id
}

const findId = (arrayRef, targetDescription, targetField = 'description') => {
  const foundObject = arrayRef.find(
    (item) => item[targetField] === targetDescription
  )
  // Using optional chaining (?.) is a modern, clean way to prevent errors.
  // const id = foundObject?.id;

  if (foundObject) {
    return foundObject.id
  } else {
    return addElement(arrayRef, targetDescription)
  }
}

const { isIndividualManualSyncLoading } = storeToRefs(userStore)
const syncProgress = ref(0)

const handleSync = async () => {
  if (!personalDetailsForm.employeeNumber) {
    // Handle validation error
    isApiValidated.value = false
    errorNotifMessage.value = errorMsgArray[0].detail
    errorNotif.value = true
    return // Exit the function early
  }

  syncProgress.value = 0

  const progressInterval = setInterval(() => {
    if (syncProgress.value < 90) {
      syncProgress.value += 15
    } else {
      clearInterval(progressInterval)
    }
  }, 100)

  try {
    const payload = personalDetailsForm.employeeNumber
    const res = await userStore.individualManualSyncByEmployeeId(payload)

    if (res.success) {
      personalDetailsForm.lastName = res.data.lastname
      personalDetailsForm.firstName = res.data.firstname
      personalDetailsForm.middleName = res.data.middlename
      personalDetailsForm.birthdate = res.data.birthdate
      personalDetailsForm.gender = findId(genders, res.data.gender)

      personalDetailsForm.civilStatus = res.data.civil_status_id
      personalDetailsForm.companyEmail = res.data.email

      employmentDetailsForm.employeeStatus.id = findId(
        employeeStatuses.value,
        res.data.employee_status
      )

      employmentDetailsForm.jobGrade = res.data.job_grade_id

      employmentDetailsForm.basicIncome = res.data.salary

      employmentDetailsForm.costCenter = res.data.cost_center

      accountCredsForm.username = res.data.username

      isApiValidated.value = true
    } else {
      if (res.error.raw.status == 404) {
        // isApiValidated.value = false;

        errorNotifMessage.value = errorMsgArray[1].detail

        errorNotif.value = true
      }
      // isApiValidated.value = false;
    }
  } catch (error) {
    // Optional: catch any unexpected errors from the action
    isApiValidated.value = false
  } finally {
    // This block runs whether the API call succeeded or failed
    clearInterval(progressInterval) // Ensure interval is cleared
    syncProgress.value = 100 // Jump to 100%

    // Hide the overlay after a short delay to show completion
    // setTimeout(() => {
    //   // The store has already set this to false, but this ensures
    //   // the overlay stays visible until the 100% animation is seen.
    //   // In this pattern, the store controls the *start* of loading,
    //   // and the component controls the *end* of the visual effect.
    // }, 500);
  }
}

const handleBack = () => {
  // currentModalPage.value = currentModalPage.value > 0 ? currentModalPage.value-1 : currentModalPage.value
  const prevPageIndex = currentModalPageIndex.value - 1
  if (prevPageIndex >= 0) {
    currentModalPageName.value = modalPages[prevPageIndex].name
  }
}

const handleSkip = () => {
  const nextPageIndex = currentModalPageIndex.value + 1
  if (nextPageIndex < modalPages.length) {
    currentModalPageName.value = modalPages[nextPageIndex].name
  }
}

const handleNext = () => {
  // if (!isFormValid.value) {
  //   // Optionally show an error message to the user
  //   return;
  // }

  // currentModalPage.value = currentModalPage.value < modalPages.value.length ? currentModalPage.value += 1 : currentModalPage.value

  const nextPageIndex = currentModalPageIndex.value + 1
  if (nextPageIndex < modalPages.length) {
    currentModalPageName.value = modalPages[nextPageIndex].name
  }
}

const handleSubmit = async () => {
  isTemporarilyHidden.value = true

  // Prevent submission if passwords are provided but do not match.
  if (accountCredsForm.password !== accountCredsForm.confirmPassword) {
    await showModal(
      '<span class="font-semibold text-sm">Passwords do not match.</span>',
      '<span class="text-sm">Please make sure the password and confirm password fields are identical before proceeding.</span>',
      'error',
      false,
      3000
    )
    // Switch to the account tab to show the user the error
    currentModalPageName.value = 'account'
    isTemporarilyHidden.value = false
    return // Stop the submission
  }

  if (personalDetailsForm.employeeNumber) {
    const formData = new FormData()

    formData.append('profile_photo', selectedFile.value)
    formData.append('employee_num', personalDetailsForm.employeeNumber)
    formData.append('ipin', personalDetailsForm.ipin)
    formData.append('last_name', personalDetailsForm.lastName)
    formData.append('first_name', personalDetailsForm.firstName)
    formData.append('middle_name', personalDetailsForm.middleName)
    formData.append('birthdate', personalDetailsForm.birthdate)
    formData.append('gender', personalDetailsForm.gender)
    formData.append('civil_status_id', personalDetailsForm.civilStatus)
    formData.append('email', personalDetailsForm.companyEmail)
    formData.append('position_id', employmentDetailsForm.jobTitlePosition)
    formData.append('job_grade_id', employmentDetailsForm.jobGrade)
    formData.append(
      'employee_status',
      employmentDetailsForm.employeeStatus.description
    )
    formData.append('coverage_type', employmentDetailsForm.coverageType)
    formData.append('salary', employmentDetailsForm.basicIncome)
    formData.append('cost_center', employmentDetailsForm.costCenter)
    formData.append(
      'flexben_category_id',
      employmentDetailsForm.jobPostCategory.id
    )
    formData.append(
      'flexible_benefits_reference',
      employmentDetailsForm.flexBenefitsReference
    )
    formData.append(
      'flexible_benefits_meal_allowance',
      employmentDetailsForm.exemptMealAllowance
    )

    formData.append('username', accountCredsForm.username)
    formData.append('password', accountCredsForm.password)
    formData.append('confirm_password', accountCredsForm.confirmPassword)
    // employee for now
    formData.append('user_group_id', '')

    const res = await userStore.createUser(formData)

    if (res.success) {
      close()
      showModal(
        '<span class="text-sm font-semibold">User added successfully</span>',
        '',
        'success',
        false,
        2000
      )
      emit('create-success', res.data.user_id)
    } else {
      isTemporarilyHidden.value = true
      // "There was a problem saving the changes.<br>Check your connection or try again shortly.",
      await showModal(
        `<span class="text-sm font-semibold">${res.error.message}</span>`,
        '',
        'error',
        false,
        3000
      )
      open()
      isTemporarilyHidden.value = false
    }
  }
}

onMounted(async () => {
  document.documentElement.style.overflow = 'hidden'

  // need to initialize to make the clicking of menu work
  initFlowbite()

  await sysStore.fetchCivilStatuses()

  // show active civil status only
  civilStatuses.value = civilStatuses.value.filter(
    (status) => status.is_active == '1'
  )

  const employeeStatusesRes = await sysStore.fetchEmployeeStatuses()

  employeeStatuses.value = employeeStatusesRes.data

  const jobPositionsRes = await sysStore.fetchJobPositions()

  jobPositions.value = jobPositionsRes.data

  const jobGradesRes = await sysStore.fetchJobGrades()

  jobGrades.value = jobGradesRes.data

  // Load active flexben categories for Job Position Category dropdown
  await flexbenCategoryStore.fetchActiveFlexbenCategory()

  // Focus on employee number input when modal opens
  await nextTick()
  if (employeeNumberInputRef.value?.focus) {
    employeeNumberInputRef.value.focus()
  }
})

// onBeforeUnmount(() => {
//   window.removeEventListener('resize', handleResize);
// });

onUnmounted(() => {
  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
})

const cancel = async () => {
  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to stop adding this user?<br>Your information will not be saved.</span>',
    '',
    'warning',
    true,
    2000
  )
  if (confirmed) {
    isTemporarilyHidden.value = true
    close()
  } else {
    isTemporarilyHidden.value = false
  }
}
</script>
<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg p-6 w-[438px] my-auto flex flex-col max-h-[95vh]"
    >
      <div class="flex-shrink-0 flex justify-between items-center mb-2">
        <Transition name="page-swap" mode="out-in">
          <div :key="currentModalPageName">
            <div class="flex flex-col">
              <h2
                class="text-sm font-semibold text-gray-900 dark:text-white text-xs-1250x621"
              >
                {{ currentModalPage.title }}
              </h2>
              <p
                class="text-sm text-gray-500 dark:text-gray-400 text-xs-1250x621"
                v-if="currentModalPageName !== 'account'"
              >
                Fill out the required information to add a user.
              </p>
              <p
                class="text-sm text-gray-500 dark:text-gray-400 text-xs-1250x621"
                v-if="currentModalPageName === 'account'"
              >
                Complete the form below to finalize the user setup.
              </p>
            </div>
          </div>
        </Transition>

        <button
          @click="cancel"
          type="button"
          class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M5 5L15 15M5 15L15 5L5 15Z"
              stroke="#1A1A1A"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <form class="mt-3 flex flex-col flex-1 min-h-0" @submit.prevent="">
        <Transition name="page-swap" mode="out-in">
          <div :key="currentModalPageName" class="flex flex-col flex-1 min-h-0">
            <div class="flex-1 overflow-y-auto pr-2">
              <div v-if="currentModalPageName === 'personal'">
                <!-- photo image icon -->
                <div class="">
                  <div
                    v-if="isUploading"
                    class="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-lg"
                  >
                    <svg
                      class="animate-spin -ml-1 mr-3 h-10 w-10 text-white"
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
                    <span class="text-white text-lg font-medium"
                      >Uploading...</span
                    >
                  </div>
                  <div>
                    <label
                      for="dropzone-file"
                      class="flex flex-col items-center justify-center relative"
                      @dragover.prevent
                      @dragleave.prevent
                      @drop.prevent="handleDrop"
                    >
                      <div>
                        <svg
                          class="absolute w-[28px] h-[27px] bottom-5 right-38"
                          viewBox="0 0 28 27"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <circle
                            cx="14.0013"
                            cy="13.6693"
                            r="13.3333"
                            fill="#1D4ED8"
                          />
                          <path
                            d="M6.21036 9.58238C5.86307 9.92967 5.66797 10.4007 5.66797 10.8918V19.2252C5.66797 19.7163 5.86307 20.1873 6.21036 20.5346C6.55765 20.8819 7.02868 21.077 7.51982 21.077H20.4828C20.9739 21.077 21.4449 20.8819 21.7922 20.5346C22.1395 20.1873 22.3346 19.7163 22.3346 19.2252V10.8918C22.3346 10.4007 22.1395 9.92967 21.7922 9.58238C21.4449 9.23509 20.9739 9.03998 20.4828 9.03998H19.6217C19.3169 9.04003 19.0168 8.96484 18.748 8.82109C18.4792 8.67733 18.2501 8.46946 18.0809 8.21591L17.3291 7.08628C17.1599 6.83273 16.9308 6.62486 16.662 6.48111C16.3932 6.33735 16.0931 6.26216 15.7883 6.26221H12.2143C11.9095 6.26216 11.6094 6.33735 11.3406 6.48111C11.0718 6.62486 10.8427 6.83273 10.6735 7.08628L9.92167 8.21591C9.75251 8.46946 9.52337 8.67733 9.2546 8.82109C8.98583 8.96484 8.68573 9.04003 8.38093 9.03998H7.51982C7.02868 9.03998 6.55765 9.23509 6.21036 9.58238Z"
                            stroke="white"
                            stroke-width="1.11111"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                          <path
                            d="M15.9654 16.5598C16.4863 16.0389 16.7789 15.3324 16.7789 14.5956C16.7789 13.8589 16.4863 13.1524 15.9654 12.6315C15.4444 12.1105 14.7379 11.8179 14.0012 11.8179C13.2645 11.8179 12.5579 12.1105 12.037 12.6315C11.516 13.1524 11.2234 13.8589 11.2234 14.5956C11.2234 15.3324 11.516 16.0389 12.037 16.5598C12.5579 17.0808 13.2645 17.3734 14.0012 17.3734C14.7379 17.3734 15.4444 17.0808 15.9654 16.5598Z"
                            stroke="white"
                            stroke-width="1.11111"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                          />
                        </svg>
                        <img
                          class="w-[80px] h-[80px] object-cover border-2 border-gray-50 rounded-full dark:border-gray-50"
                          v-if="imagePreview"
                          :src="imagePreview"
                          alt="Image preview"
                        />
                        <div
                          v-else
                          class="w-[73px] h-[73px] bg-gray-50 rounded-full"
                        >
                          <svg
                            class="absolute top-[40%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[32px] h-[32px]"
                            viewBox="0 0 32 32"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M4.64062 26.623C7.6685 23.4115 11.7793 21.4378 16.3073 21.4378C20.8352 21.4378 24.9461 23.4115 27.974 26.623M22.1406 10.4193C22.1406 13.6409 19.5289 16.2526 16.3073 16.2526C13.0856 16.2526 10.474 13.6409 10.474 10.4193C10.474 7.19761 13.0856 4.58594 16.3073 4.58594C19.5289 4.58594 22.1406 7.19761 22.1406 10.4193Z"
                              stroke="#1A1A1A"
                              stroke-width="2.59259"
                              stroke-linecap="round"
                              stroke-linejoin="round"
                            />
                          </svg>
                        </div>
                      </div>
                      <div
                        class="mt-1 text-gray-600 text-[0.75rem] text-xs-1250x621"
                      >
                        Upload a PNG, JPEG, JPG, or BMP file under 2 MB.
                      </div>
                    </label>
                    <input
                      id="dropzone-file"
                      type="file"
                      class="hidden"
                      accept="image/png, image/jpeg, image/gif"
                      @change="handleFileChange"
                    />
                  </div>
                </div>

                <ErrorOnelineDiv
                  v-if="errorNotif"
                  class="mt-6"
                  :errorMessage="errorNotifMessage"
                />

                <div class="mt-4">
                  <InputWithFloatingLabel
                    ref="employeeNumberInputRef"
                    v-model="personalDetailsForm.employeeNumber"
                    :fieldLabel="'Employee number'"
                  >
                    <AnimatedFormButton
                      :bgColor="'bg-blue-500'"
                      :textColor="'text-white'"
                      :label="'Sync'"
                      @click="handleSync"
                    />
                  </InputWithFloatingLabel>

                  <p
                    class="text-gray-600 text-[0.8rem] mt-2 text-xs-1250x621"
                    :class="{
                      'border-red-500': !employeeNumberValid,
                    }"
                  >
                    Must be unique and alphanumeric, typically 5 to 16
                    characters with no strict length limit.
                  </p>

                  <InputWithFloatingLabel
                    class="mt-3"
                    v-model="personalDetailsForm.ipin"
                    :fieldLabel="'IPIN'"
                    autofocus
                  />

                  <InputWithFloatingLabel
                    class="mt-3"
                    v-model="personalDetailsForm.lastName"
                    :fieldLabel="'Last name'"
                    autofocus
                  />
                  <!-- :fieldValidation="lastNameValid"  -->

                  <InputWithFloatingLabel
                    class="mt-3"
                    v-model="personalDetailsForm.firstName"
                    :fieldLabel="'First name'"
                    autofocus
                  />

                  <InputWithFloatingLabel
                    class="mt-3"
                    v-model="personalDetailsForm.middleName"
                    :fieldLabel="'Middle name'"
                    autofocus
                  />

                  <DatePicker
                    class="mt-3"
                    v-model="personalDetailsForm.birthdate"
                    label="Birthdate"
                  />

                  <div class="mt-3 flex gap-2">
                    <DropdownSelect
                      label="Gender"
                      v-model="personalDetailsForm.gender"
                      :options="genders"
                    />

                    <DropdownSelect
                      label="Civil Status"
                      v-model="personalDetailsForm.civilStatus"
                      :options="civilStatuses"
                      :optionLabel="'civil_status'"
                    />
                  </div>

                  <InputWithFloatingLabel
                    class="mt-2"
                    :isEmail="true"
                    v-model="personalDetailsForm.companyEmail"
                    :fieldLabel="'Company email'"
                    autofocus
                  />
                </div>
              </div>

              <div v-if="currentModalPageName === 'employment'">
                <Combobox
                  label="Job title / position"
                  id="job_title_post_id"
                  name="job_title_post_id"
                  v-model="employmentDetailsForm.jobTitlePosition"
                  :options="jobPositions"
                  :optionLabel="'position_code'"
                />
                <DropdownSelect
                  class="mt-3"
                  label="Job Position Category"
                  v-model="employmentDetailsForm.jobPostCategory.id"
                  :options="activeFlexbenCategories"
                  :optionValue="'flexben_category_id'"
                  @change="
                    (newId) =>
                      handleDropdownChange(
                        activeFlexbenCategories,
                        newId,
                        'flexben_category'
                      )
                  "
                />
                <div class="flex gap-2 mt-3">
                  <DropdownSelect
                    class="w-full"
                    label="Employee status"
                    v-model="employmentDetailsForm.employeeStatus.id"
                    :options="employeeStatuses"
                  />

                  <DropdownSelect
                    class="w-full"
                    label="Job grade"
                    v-model="employmentDetailsForm.jobGrade"
                    :options="jobGrades"
                  />
                </div>
                <InputWithFloatingLabel
                  class="mt-3"
                  v-model="employmentDetailsForm.basicIncome"
                  :isCurrency="true"
                  :fieldLabel="'Basic income'"
                />
                <InputWithFloatingLabel
                  class="mt-3"
                  v-model="employmentDetailsForm.costCenter"
                  :fieldLabel="'Cost center'"
                />

                <CheckToggleAndLabel
                  class="mt-3"
                  v-model="employmentDetailsForm.isActiveFlexbenUser"
                  :checkBox="true"
                  :labelDetail="'Check if an active FlexBen user'"
                />

                <DropdownSelect
                  class="mt-3"
                  label="Coverage type"
                  v-model="employmentDetailsForm.coverageType"
                  :valueAsString="true"
                  :options="coverageTypes"
                />
                <InputWithFloatingLabel
                  class="mt-3"
                  v-model="employmentDetailsForm.flexBenefitsReference"
                  :fieldLabel="'Flex benefits reference'"
                />

                <CheckToggleAndLabel
                  class="mt-3"
                  v-model="employmentDetailsForm.exemptMealAllowance"
                  :toggle="true"
                  :labelDetail="'Flexible Benefits Exempt Meal Allowance'"
                />
              </div>

              <div v-if="currentModalPageName === 'account'">
                <InputWithFloatingLabel
                  class="mt-3"
                  v-model="accountCredsForm.username"
                  :fieldLabel="'Username'"
                  :fieldValidation="usernameValid"
                  autofocus
                />
                <div class="mt-1 text-gray-600 text-[0.85rem] text-xs-1250x621">
                  Must be a unique combination of lowercase letters and numbers,
                  with no spaces or special characters.
                </div>
                <PasswordInputWithFloatingLabel
                  class="mt-2"
                  v-model="accountCredsForm.password"
                  :fieldLabel="'Password'"
                  :fieldValidation="passwordValid"
                  :passwordsMismatch="passwordsMismatch"
                  :autocompleteString="'current-password'"
                  autofocus
                />
                <PasswordInputWithFloatingLabel
                  class="mt-2"
                  v-model="accountCredsForm.confirmPassword"
                  :fieldLabel="'Confirm Password'"
                  :fieldValidation="confirmPasswordValid"
                  :passwordsMismatch="passwordsMismatch"
                  :autocompleteString="'current-confirm-password'"
                  autofocus
                />

                <div class="bg-gray-50 dark:bg-gray-900 p-4 rounded-lg mt-5">
                  <div class="">
                    <p
                      class="text-gray-800 dark:text-white text-md text-sm-1250x621"
                    >
                      Your password must include
                    </p>
                    <ul class="ml-7">
                      <li class="list-disc">
                        <div class="flex items-center justify-between">
                          <div
                            :class="{
                              'text-green-500':
                                isLengthValid &&
                                accountCredsForm.password.length > 0,
                              'text-red-500':
                                !isLengthValid &&
                                accountCredsForm.password.length > 0,
                            }"
                            class="text-sm-1250x621"
                          >
                            At least
                            {{ globalSysSettings?.data?.minimum_length || '8' }}
                            characters
                          </div>
                          <div v-if="accountCredsForm.password.length > 0">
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
                                isUpperCaseValid &&
                                accountCredsForm.password.length > 0,
                              'text-red-500':
                                !isUpperCaseValid &&
                                accountCredsForm.password.length > 0,
                            }"
                            class="text-sm-1250x621"
                          >
                            Contains at least 1 uppercase
                          </div>
                          <div v-if="accountCredsForm.password.length > 0">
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
                                isLowerCaseValid &&
                                accountCredsForm.password.length > 0,
                              'text-red-500':
                                !isLowerCaseValid &&
                                accountCredsForm.password.length > 0,
                            }"
                            class="text-sm-1250x621"
                          >
                            Contains at least 1 lowercase
                          </div>
                          <div v-if="accountCredsForm.password.length > 0">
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
                                isSpecialCharValid &&
                                accountCredsForm.password.length > 0,
                              'text-red-500':
                                !isSpecialCharValid &&
                                accountCredsForm.password.length > 0,
                            }"
                            class="text-sm-1250x621"
                          >
                            Contains at least 1 special character
                          </div>
                          <div v-if="accountCredsForm.password.length > 0">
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
              </div>
            </div>
          </div>
        </Transition>
        <div id="add-new-user-buttons-group" class="mt-2 flex-shrink-0">
          <AnimatedFormButton
            v-if="currentModalPageIndex > 0"
            class="w-full"
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="'Sync with PATHS'"
            @click="handleSync"
          />

          <div id="add-new-user-bottom-buttons-group" class="mt-2">
            <div class="flex gap-2">
              <AnimatedFormButton
                v-if="currentModalPageIndex > 0"
                class="w-full"
                :bgColor="'bg-transparent'"
                :textColor="'text-gray-600'"
                :label="'Go back'"
                @click="handleBack"
              />

              <AnimatedFormButton
                class="w-full"
                :bgColor="'bg-transparent'"
                :textColor="'text-gray-600'"
                :label="'Skip'"
                @click="handleSkip"
              />

              <AnimatedFormButton
                v-if="currentModalPageName != 'account'"
                class="w-full"
                :bgColor="'bg-blue-500'"
                :textColor="'text-white'"
                :label="'Next'"
                @click="handleNext"
              />

              <AnimatedFormButton
                v-if="currentModalPageName == 'account'"
                class="w-full"
                :bgColor="'bg-blue-500'"
                :textColor="'text-white'"
                :label="'Add user'"
                :disabled="!isFormValid"
                @click="handleSubmit"
              />
            </div>
          </div>
        </div>
      </form>
      <div
        v-if="userStore.isIndividualManualSyncLoading"
        class="absolute inset-0 z-50 flex flex-col items-center justify-center rounded-lg bg-white/80 dark:bg-gray-700/80"
      >
        <div class="w-3/4 text-center">
          <p class="mb-2 font-semibold text-gray-700 dark:text-gray-200">
            Syncing data, please wait...
          </p>

          <div class="w-full rounded-full bg-gray-200 dark:bg-gray-600">
            <div
              class="rounded-full bg-blue-600 p-0.5 text-center text-xs font-medium leading-none text-blue-100"
              :style="{ width: syncProgress + '%' }"
            >
              {{ syncProgress }}%
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
/* Define the duration and easing for both entering and leaving animations.
*/
.page-swap-enter-active,
.page-swap-leave-active {
  transition: all 0.3s ease-in-out;
}

/* Define the starting state for the NEW page (entering).
  It starts invisible and slightly to the right.
*/
.page-swap-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

/* Define the ending state for the OLD page (leaving).
  It ends up invisible and slightly to the left.
*/
.page-swap-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

/* Force smaller text for specific small viewport threshold */
@media (max-width: 1250px) and (max-height: 621px) {
  .text-xs-1250x621 {
    font-size: 0.75rem !important;
  }
  .text-sm-1250x621 {
    font-size: 0.875rem !important;
  }
}
</style>
