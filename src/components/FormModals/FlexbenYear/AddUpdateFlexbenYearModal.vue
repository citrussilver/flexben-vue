<script setup>
import {
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onUnmounted,
  nextTick,
} from 'vue'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import DatePicker from '@/components/DatePicker.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import Accordion from '@/components/Accordion.vue'
import ErrorOnelineDiv from '@/components/NotifContainers/ErrorOnelineDiv.vue'
import YearPicker from '@/components/YearPicker.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

const props = defineProps({
  flexbenYearData: {
    type: Object,
    default: {},
  },
  isEdit: {
    type: Boolean,
    default: false, // Default to false (disabled)
  },
})

const emit = defineEmits([
  'close',
  'create-successful',
  'update-successful',
  'navigate-to-tab',
])

const close = () => {
  emit('close')
}

import { useFlexbenYearsStore } from '@/stores/flexbenYearsStore.js'
const flexbenYearsStore = useFlexbenYearsStore()

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

// To track unsaved changes
const initialFormState = ref(null)

// const flexbenYearForm = ref({})
const flexbenYearForm = reactive({
  year: '',
  is_active: false,
  filing_start_date: '',
  filing_end_date: '',
  reminder: '',
  flexben_year_id: null,
})

const enableEnrollmentCutOff = ref(false)

const shouldAccordionBeOpen = computed(() => {
  // Safely access the reminder string, default to '' if it's null or undefined
  const reminderMessage = flexbenYearForm?.reminder || ''
  // Return true ONLY if isEdit is true AND the message has content
  return props.isEdit && reminderMessage.trim().length > 0
})

watch(
  () => props.flexbenYearData,
  async (newObject) => {
    // Reset form to its default state for "Add" mode
    Object.assign(flexbenYearForm, {
      year: '',
      is_active: false,
      filing_start_date: '',
      filing_end_date: '',
      reminder: '',
      flexben_year_id: null,
    })
    enableEnrollmentCutOff.value = false

    // If in "Edit" mode, populate the form with the provided data
    if (props.isEdit && newObject) {
      // Assign all properties from newObject to flexbenYearForm
      Object.assign(flexbenYearForm, newObject)
      // Explicitly convert is_active to a boolean for the toggle component
      flexbenYearForm.is_active = [true, 'true', 1, '1'].includes(
        newObject.is_active
      )
      // Convert 'N/A' to empty string for filing_end_date
      if (flexbenYearForm.filing_end_date === 'N/A') {
        flexbenYearForm.filing_end_date = ''
      }
      enableEnrollmentCutOff.value = flexbenYearForm.filing_end_date
        ? true
        : false
    }

    // Capture a deep copy of the initial state for dirty checking AFTER data is set
    initialFormState.value = {
      form: JSON.parse(JSON.stringify(flexbenYearForm)),
      enableCutOff: enableEnrollmentCutOff.value,
    }
  },
  { immediate: true }
)

watch(
  () => flexbenYearForm.is_active,
  (newIsActiveStatus) => {},
  { immediate: true }
)

const flexbenYearValid = computed(
  () => (flexbenYearForm.year?.trim() ?? '') !== ''
)
const enrollmentCutOffDateValid = computed(
  () =>
    enableEnrollmentCutOff.value &&
    (flexbenYearForm.filing_end_date?.trim() ?? '') !== ''
)

const isFormValid = computed(() => flexbenYearValid.value)

const isActiveChanged = computed(() => {
  if (!initialFormState.value) {
    return false
  }
  return flexbenYearForm.is_active !== initialFormState.value.form.is_active
})

const isFormDirty = computed(() => {
  if (!initialFormState.value) {
    return false // Form hasn't loaded yet
  }

  // Compare the rest of the form fields
  const formChanged =
    JSON.stringify(flexbenYearForm) !==
    JSON.stringify(initialFormState.value.form)

  const toggleChanged =
    enableEnrollmentCutOff.value !== initialFormState.value.enableCutOff

  return formChanged || toggleChanged || isActiveChanged.value
})

const handleAddNewFlexbenYear = async () => {
  if (!flexbenYearValid.value) {
    // isTemporarilyHidden.value = true

    errorNotifMessage.value = errorMsgArray[0].detail
    errorNotif.value = true

    // await showModal(
    //     'Invalid Input',
    //     'Please fill out all required fields before updating.',
    //     'error',
    //     false,
    //     2000
    // )
    // isTemporarilyHidden.value = false
    return
  }

  if (
    enableEnrollmentCutOff.value &&
    !flexbenYearForm.filing_end_date?.trim()
  ) {
    // This code will run if filing_end_date is:
    // - null
    // - undefined
    // - '' (an empty string)
    // - '   ' (a string with only spaces)

    errorNotifMessage.value = errorMsgArray[2].detail
    errorNotif.value = true

    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    `<span class="text-sm font-semibold">Are you sure you'd like to add this Flexben Year?</span>`,
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    try {
      const payload = {
        year: flexbenYearForm.year,
        is_active: flexbenYearForm.is_active ?? 0,
        filing_start_date: flexbenYearForm.filing_start_date,
        filing_end_date:
          flexbenYearForm.filing_end_date &&
          flexbenYearForm.filing_end_date !== 'N/A'
            ? flexbenYearForm.filing_end_date
            : '',
        reminder: flexbenYearForm.reminder ?? '',
      }

      // api function call here
      const res = await flexbenYearsStore.createFlexbenYear(payload)

      if (res.success) {
        emit('create-successful')
        await showModal(
          '<span class="text-sm font-semibold">FlexBen Year Added successfully</span>',
          '',
          'success',
          false,
          2000
        )
      } else {
        close()
        // "Unable to add FlexBen Year.<br>Please check your connection and try again.",
        await showModal(
          `<span class="text-sm font-semibold">${res.error.message}</span>`,
          '',
          'error',
          false,
          2000
        )
        // show again the modal
        isTemporarilyHidden.value = false
      }
    } catch (error) {
      // An unexpected error occurred during sync
    } finally {
    }
  } else {
    const confirmed = await showModal(
      '<span class="font-semibold text-sm">Are you sure you want to stop adding this FlexBen Year?<br>Your information will not be saved.</span>',
      '',
      'warning',
      true,
      2000
    )
    if (confirmed) {
      // show again the modal
      isTemporarilyHidden.value = false
    }
  }
}

const handleUpdateFlexbenYear = async () => {
  if (
    enableEnrollmentCutOff.value &&
    !flexbenYearForm.filing_end_date?.trim()
  ) {
    // This code will run if filing_end_date is:
    // - null
    // - undefined
    // - '' (an empty string)
    // - '   ' (a string with only spaces)

    isTemporarilyHidden.value = true

    errorNotifMessage.value = errorMsgArray[2].detail
    errorNotif.value = true

    isTemporarilyHidden.value = false

    return
  }

  if (!isFormValid.value) {
    isTemporarilyHidden.value = true
    await showModal(
      'Invalid Input',
      'Please fill out all required fields before updating.',
      'error',
      false,
      2000
    )
    isTemporarilyHidden.value = false
    return
  }

  isTemporarilyHidden.value = true

  // api
  // enrolled-employees-count
  let confirmMessage = isActiveChanged.value
    ? flexbenYearForm.is_active
      ? '<span class="text-sm font-semibold">You are about to reactivate this enrollment year.<br>Once reactivated, the enrollment form will become accessible to all employees.</span>'
      : '<span class="text-sm font-semibold">Deactivate this FlexBen year?<br/>* employees are currently enrolled. Once deactivated, no edits or new enrollments can be made.</span>'
    : "Are you sure you'd like to update this flexben year?"

  const confirmed = await showModal(confirmMessage, '', 'warning', true, 2000)

  if (confirmed) {
    const payload = {
      year: flexbenYearForm.year,
      filing_start_date: flexbenYearForm.filing_start_date,
      filing_end_date:
        flexbenYearForm.filing_end_date &&
        flexbenYearForm.filing_end_date !== 'N/A'
          ? flexbenYearForm.filing_end_date
          : '',
      reminder: flexbenYearForm.reminder,
      is_active: flexbenYearForm.is_active,
    }

    const res = await flexbenYearsStore.updateFlexbenYear(
      flexbenYearForm.flexben_year_id,
      payload
    )

    if (res.success) {
      emit('update-successful')
      await showModal(
        '<span class="text-sm font-semibold">FlexBen Year Updated successfully</span>',
        '',
        'success',
        false,
        2000
      )
    } else {
      close()
      await showModal(
        'Something Went Wrong!',
        'Unable to update FlexBen Year.<br>Please check your connection and try again.',
        'error',
        false,
        2000
      )
      // show again the modal
      isTemporarilyHidden.value = false
    }
  } else {
    const confirmed = await showModal(
      '<span class="font-semibold text-sm">Are you sure you want to stop updating this FlexBen Year?<br>Information will not be saved.</span>',
      '',
      'warning',
      true,
      2000
    )
    if (confirmed) {
      close()
    } else {
      // show again the modal
      isTemporarilyHidden.value = false
    }
  }
}

const errorNotif = ref(false)

const errorNotifMessage = ref('')

const errorMsgArray = [
  {
    errorId: 1,
    detail: 'Please add a FlexBen Year',
  },
  {
    errorId: 2,
    detail: 'FlexBen Year Already Exists!',
  },
  {
    errorId: 3,
    detail: 'Please include enrollment cut-off date',
  },
  {
    errorId: 4,
    detail:
      'Please select a cut-off date that is later than the enrollment filling start date.',
  },
]

const handleRedirectToDefaultPoints = async () => {
  emit('navigate-to-tab', 'default-points')
}

const handleRedirectToUploadPoints = async () => {
  emit('navigate-to-tab', 'uploading-of-points')
}

watch(
  () => flexbenYearForm.year,
  (newYear) => {
    if (!newYear) return
    errorNotif.value = false

    // If a new year is selected, preserve the existing month and day
    // from the old dates, but replace the year with the new year.
    // If the old date doesn't exist, default to January 1st for start date
    // and December 31st for end date.
    const oldStartDate = flexbenYearForm.filing_start_date
    const oldEndDate = flexbenYearForm.filing_end_date

    if (oldStartDate) {
      // Extract month and day from old date (format: YYYY-MM-DD)
      const [, month, day] = oldStartDate.split('-')
      flexbenYearForm.filing_start_date = `${newYear}-${month}-${day}`
    } else {
      flexbenYearForm.filing_start_date = `${newYear}-01-01`
    }

    if (oldEndDate) {
      // Extract month and day from old date (format: YYYY-MM-DD)
      const [, month, day] = oldEndDate.split('-')
      flexbenYearForm.filing_end_date = `${newYear}-${month}-${day}`
    } else {
      flexbenYearForm.filing_end_date = `${newYear}-12-31`
    }
  },
  // We don't need immediate: true here, as the year is set
  // by the YearPicker component, not an initial prop.
  { immediate: false }
)

const handleInvalidYearClick = () => {
  showModal(
    '<span class="text-md font-semibold">Invalid Year</span>',
    '<span class="text-sm">Years before current year cannot be selected.</span>',
    'error',
    false,
    2000
  )
  flexbenYearForm.year = ''
  flexbenYearForm.filing_start_date = ''
}

const yearPickerRef = ref(null)

onMounted(async () => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'

  // Focus on year picker input when modal opens
  await nextTick()
  if (yearPickerRef.value) {
    // YearPicker uses a datepicker library, try to focus the input element
    const inputElement = yearPickerRef.value?.querySelector?.('input')
    if (inputElement) {
      inputElement.focus()
    }
  }
})

onUnmounted(() => {
  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
})

const cancel = async () => {
  // If the form has no changes, just close it.
  if (!isFormDirty.value) {
    close()
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    `<span class="font-semibold text-sm">Are you sure you want to stop ${props.isEdit ? 'updating' : 'adding'} this flexben year?<br>Your information will not be saved.</span>`,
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
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[416px]"
    >
      <div>
        <div
          id="add-flexben-year-header"
          class="flex justify-between items-center mb-2"
        >
          <div class="flex flex-col">
            <div class="font-semibold dark:text-white text-sm">
              {{ isEdit ? 'Update' : 'Add new' }} FlexBen Year
            </div>
            <div class="text-gray-600 text-sm dark:text-white text-xs">
              {{
                isEdit
                  ? 'Review the information and ensure it’s up to date.'
                  : 'Fill out the required information to proceed.'
              }}
            </div>
          </div>
          <button
            type="button"
            class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors transition-transform duration-200 ease-in-out active:translate-y-1"
            @click="close"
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

        <div id="add-flexben-year-form-content" class="mt-3">
          <ErrorOnelineDiv
            v-if="errorNotif"
            class="mt-2"
            :errorMessage="errorNotifMessage"
          />
          <YearPicker
            ref="yearPickerRef"
            class="mt-2"
            v-model="flexbenYearForm.year"
            label="FlexBen Year"
            @invalidClick="handleInvalidYearClick"
          />
          <CheckToggleAndLabel
            class="mt-2"
            v-model="flexbenYearForm.is_active"
            :toggle="true"
            :labelDetail="'Activate FlexBen Year'"
          />
          <div class="mt-3">
            <p class="w-full or-line">
              <span class="text-gray-600 text-sm dark:text-white"
                >Enrollment Filling</span
              >
            </p>
          </div>
          <div class="mt-2 bg-blue-50 dark:bg-gray-900 p-3 rounded-lg">
            <div class="text-gray-800 dark:text-white text-sm">
              Ensure that your default points are all set before enrollment
              filling starts!
            </div>
            <div class="mt-1 flex gap-1">
              <a
                @click="handleRedirectToDefaultPoints"
                class="cursor-pointer rounded-md text-sm text-blue-500 sm:whitespace-nowrap focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:text-gray-400 dark:hover:text-gray-100 dark:focus:ring-offset-gray-800"
              >
                Check default points
              </a>
              <span class="text-sm dark:text-white">or</span>
              <a
                @click="handleRedirectToUploadPoints"
                class="cursor-pointer rounded-md text-sm text-blue-500 sm:whitespace-nowrap focus:outline-hidden focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 dark:text-gray-400 dark:hover:text-gray-100 dark:focus:ring-offset-gray-800"
              >
                Upload new points
              </a>
            </div>
          </div>
          <DatePicker
            class="mt-3"
            v-model="flexbenYearForm.filing_start_date"
            label="Enrollment Filling Start Date"
          />
          <CheckToggleAndLabel
            class="mt-3"
            v-model="enableEnrollmentCutOff"
            :toggle="true"
            :labelDetail="'Enable Enrollment Cut-off'"
            @change="flexbenYearForm.filing_end_date = ''"
          />
          <DatePicker
            v-if="enableEnrollmentCutOff"
            class="mt-3"
            v-model="flexbenYearForm.filing_end_date"
            label="Enrollment Cut-off Date"
          />
          <div class="mt-3">
            <Accordion :defaultOpen="shouldAccordionBeOpen">
              <template #header>
                <div class="flex flex-col">
                  <h3
                    class="text-sm font-semibold text-gray-600 dark:text-white"
                  >
                    Set Reminder
                  </h3>
                  <p
                    class="text-xs font-normal text-gray-600 dark:text-gray-400"
                  >
                    Send timely reminders and updates to employees.
                  </p>
                </div>
              </template>

              <div class="space-y-4">
                <InputWithFloatingLabel
                  v-model="flexbenYearForm.reminder"
                  :fieldLabel="'Message'"
                  :isRequired="false"
                />
              </div>
            </Accordion>
          </div>
        </div>

        <div id="add-flexben-year-buttons" class="mt-4 flex gap-2">
          <AnimatedFormButton
            class="w-full"
            :bgColor="'bg-transparent'"
            :textColor="'text-gray-600'"
            :label="'Cancel'"
            @click="cancel"
          />

          <AnimatedFormButton
            v-if="isEdit"
            class="w-full"
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="'Update'"
            @click="handleUpdateFlexbenYear"
          />

          <AnimatedFormButton
            v-else
            class="w-full"
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="'Add'"
            @click="handleAddNewFlexbenYear"
          />
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
p.or-line {
  display: flex;
  align-items: center;
  position: relative;
  width: 100%;
}

p.or-line::after {
  content: '';
  display: block;
  width: 11rem;
  height: 1.5px;
  background-color: rgba(0, 0, 0, 0.1); /* Solid black line */
  margin: 0 1rem;
  flex-grow: 1; /*This makes the lines stretch to fill available space*/
  /*flex-grow: 0;  prevent overriding width */
  flex-shrink: 0; /* prevent shrinking */
}

p.or-line span {
  padding: 0 5px;
}
</style>
