<script setup>
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useFlexbenSubPointsStore } from '@/stores/flexbenSubPointsStore.js'
const flexbenSubPointsStore = useFlexbenSubPointsStore()

import { useBenefitsGroupsStore } from '@/stores/benefitsGroupsStore.js'
const benefitsGroupStore = useBenefitsGroupsStore()
const { isCalculateBenefitGroupPointsLoading } = storeToRefs(benefitsGroupStore)

const props = defineProps({
  flexbenPointsData: {
    type: Object,
    default: {},
  },
  isEdit: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'create-successful'])

const close = () => {
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

const subPointForm = reactive({
  no_of_dependents: null,
})

// const points = computed(() => {
//     return subPointForm.amount > 0 ? (subPointForm.amount / 1000) : 0
// })

const points = ref(0)

// const descriptionValid = computed(() => (subPointForm.description?.trim() ?? '') !== '')
const numberOfDependentsValid = computed(() => {
  // Test if the numberOfDependentsValid is a valid positive number (integer or decimal)
  const regex = /^\d*\.?\d+$/
  return (
    regex.test(String(subPointForm.no_of_dependents)) &&
    parseFloat(subPointForm.no_of_dependents) > 0
  )
})

const pointsValid = computed(() => {
  // Test if the numberOfDependentsValid is a valid positive number (integer or decimal)
  const regex = /^\d*\.?\d+$/
  return (
    regex.test(String(subPointForm.no_of_dependents)) &&
    parseFloat(subPointForm.no_of_dependents) > 0
  )
})

// Overall form validition check
const isFormValid = computed(() => numberOfDependentsValid.value && pointsValid)

watch(
  () => props.flexbenPointsData,
  async (newObject) => {
    if (newObject.isEdit) {
      subPointForm.no_of_dependents = newObject.subPoint.no_of_dependents
      points.value = newObject.subPoint.points
    }
  },
  { immediate: true }
)

const debounceTimer = ref(null)
const noOfDependentsInputRef = ref(null)

onMounted(async () => {
  // Focus on number of dependents input when modal opens
  await nextTick()
  if (noOfDependentsInputRef.value?.focus) {
    noOfDependentsInputRef.value.focus()
  }
})

const handleComputePoints = async () => {
  // Prevent API call if amount is 0 or empty
  if (
    !subPointForm.no_of_dependents ||
    parseFloat(subPointForm.no_of_dependents) === 0
  ) {
    points.value = 0 // Reset points if amount is cleared
    return
  }

  // specific computation for no. of dependents
  points.value =
    subPointForm.no_of_dependents * parseFloat(props.flexbenPointsData.points)
}

// debouncing function
const onNoOfDependentInput = () => {
  // Clear the existing timer on each new keystroke
  clearTimeout(debounceTimer.value)

  // Set a new timer
  debounceTimer.value = setTimeout(() => {
    handleComputePoints()
  }, 500) // Wait for 500ms of inactivity before calling the API
}

const handleAddPoints = async () => {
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

  const confirmed = await showModal(
    `<span class="text-sm font-semibold">Are you sure you'd like to add this sub point?</span>`,
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    try {
      const payload = {
        benefits_group_id: props.flexbenPointsData.benefits_group_id,
        flexben_points_id: props.flexbenPointsData.flexben_points_id,
        points: points.value,
        no_of_dependents: subPointForm.no_of_dependents,
      }

      // api function call here
      const res = await flexbenSubPointsStore.createFlexbenSubPoints(payload)

      if (res.success) {
        emit('create-successful')
        await showModal(
          '<span class="text-sm font-semibold">Sub Point is successfully added!</span>',
          '',
          'success',
          false,
          2000
        )
      } else {
        close()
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
      '<span class="font-semibold text-sm">Are you sure you want to stop adding this FlexBen<br>Point? Your information will not be saved.</span>',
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

const handleUpdatePoints = async () => {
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

  const confirmed = await showModal(
    "Are you sure you'd like to update this sub point?",
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const payload = {
      flexben_points_id: props.flexbenPointsData.flexben_points_id,
      description: '',
      points: points.value,
      no_of_dependents: subPointForm.no_of_dependents,
    }

    const res = await flexbenSubPointsStore.updateFlexbenSubPoints(
      props.flexbenPointsData.subPoint.flexben_sub_points_id,
      payload
    )

    if (res.success) {
      emit('update-successful')
      await showModal(
        '<span class="text-sm font-semibold">Sub point updated successfully!</span>',
        '',
        'success',
        false,
        2000
      )
    } else {
      close()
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
  } else {
    const confirmed = await showModal(
      '<span class="font-semibold text-sm">Are you sure you want to stop updating this FlexBen SubPoint?<br>Your information will not be saved.</span>',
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
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <!-- adjust the size here w-[<number-in-pixels-here>px] -->
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[416px] my-[64px]"
    >
      <div
        v-if="isCalculateBenefitGroupPointsLoading"
        role="status"
        class="max-w-sm animate-pulse"
      >
        <div
          class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-48 mb-4"
        ></div>
        <div
          class="h-2 bg-gray-200 rounded-full dark:bg-gray-700 max-w-[360px] mb-2.5"
        ></div>
        <br />
        <div
          class="h-8 bg-gray-200 rounded-lg dark:bg-gray-700 max-w-[360px] mb-2.5"
        ></div>
        <div
          class="h-8 bg-gray-200 rounded-lg dark:bg-gray-700 max-w-[360px] mb-2.5"
        ></div>
        <div
          class="h-8 bg-gray-200 rounded-lg dark:bg-gray-700 max-w-[360px] mb-2.5"
        ></div>
        <span class="sr-only">Loading...</span>
      </div>
      <div v-else>
        <div
          id="add-flexben-points-header"
          class="flex justify-between items-center mb-2"
        >
          <div class="flex flex-col">
            <div class="font-semibold dark:text-white">
              {{ isEdit ? 'Update' : 'Add' }} Sub Points
            </div>
            <div class="text-sm text-gray-600 dark:text-white">
              {{
                isEdit
                  ? 'Review the information and ensure it’s up to date.'
                  : 'Fill in the required details to proceed.'
              }}
            </div>
          </div>
          <!-- <div v-else class="flex items-center mt-4">
                    <svg class="w-10 h-10 me-3 text-gray-200 dark:text-gray-700" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10 0a10 10 0 1 0 10 10A10.011 10.011 0 0 0 10 0Zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm0 13a8.949 8.949 0 0 1-4.951-1.488A3.987 3.987 0 0 1 9 13h2a3.987 3.987 0 0 1 3.951 3.512A8.949 8.949 0 0 1 10 18Z"/>
                    </svg>
                    <div>
                        <div class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-32 mb-2"></div>
                        <div class="w-48 h-2 bg-gray-200 rounded-full dark:bg-gray-700"></div>
                    </div>
                </div>
                <span class="sr-only">Skeleton Loading...</span> -->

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

        <div id="add-flexben-points-form-content" class="mt-8">
          <InputWithFloatingLabel
            ref="noOfDependentsInputRef"
            class="mt-3"
            v-model="subPointForm.no_of_dependents"
            :fieldLabel="'Number of Dependents'"
            @input="onNoOfDependentInput"
          />
          <InputWithFloatingLabel
            class="mt-3"
            v-model="points"
            :modelValue="String(points)"
            :fieldLabel="'Points'"
            :fieldValidation="pointsValid"
            :disabled="true"
          />
        </div>

        <div id="add-benefit-buttons-group" class="mt-4">
          <div class="flex gap-2 justify-end">
            <AnimatedFormButton
              :bgColor="'bg-transparent'"
              :label="'Cancel'"
              :textColor="'text-gray-600'"
              @click="close"
            />
            <AnimatedFormButton
              v-if="isEdit"
              :bgColor="'bg-blue-500'"
              :textColor="'text-white'"
              :label="'Update'"
              @click="handleUpdatePoints"
              :disabled="!isFormValid"
            />
            <AnimatedFormButton
              v-else
              :bgColor="'bg-blue-500'"
              :textColor="'text-white'"
              :label="'Add'"
              @click="handleAddPoints"
              :disabled="!isFormValid"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
