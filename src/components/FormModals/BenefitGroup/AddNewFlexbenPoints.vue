<script setup>
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useFlexbenPointsStore } from '@/stores/flexbenPointsStore.js'
const flexbenPointsStore = useFlexbenPointsStore()

import { useBenefitsGroupsStore } from '@/stores/benefitsGroupsStore.js'
const benefitsGroupStore = useBenefitsGroupsStore()
const { isCalculateBenefitGroupPointsLoading } = storeToRefs(benefitsGroupStore)

const props = defineProps({
  benefitGroupId: {
    type: [Number, String],
    default: null,
  },
  benefitGroupData: {
    type: Object,
    default: {},
  },
  isEditMode: {
    type: Boolean,
    default: false, // Default to false (disabled)
  },
})

const emit = defineEmits(['close', 'create-successful'])

const close = () => {
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

const addFlexbenPointForm = reactive({
  description: '',
  amount: '',
  is_default: false,
})

// const points = computed(() => {
//     return addFlexbenPointForm.amount > 0 ? (addFlexbenPointForm.amount / 1000) : 0
// })

const points = ref(0)

const descriptionValid = computed(
  () => (addFlexbenPointForm.description?.trim() ?? '') !== ''
)
const amountValid = computed(() => {
  // Test if the amount is a valid positive number (integer or decimal)
  const regex = /^\d*\.?\d+$/
  return (
    regex.test(String(addFlexbenPointForm.amount)) &&
    parseFloat(addFlexbenPointForm.amount) > 0
  )
})

// Overall form validition check
const isFormValid = computed(() => descriptionValid.value && amountValid)

// const addFlexbenPointForm = ref({})

watch(
  () => props.benefitGroupData,
  async (newObject) => {},
  { immediate: true }
)

const debounceTimer = ref(null)
const descriptionInputRef = ref(null)

onMounted(async () => {
  // Focus on description input when modal opens
  await nextTick()
  if (descriptionInputRef.value?.focus) {
    descriptionInputRef.value.focus()
  }
})

const handleComputePoints = async () => {
  // Prevent API call if amount is 0 or empty
  if (
    !addFlexbenPointForm.amount ||
    parseFloat(addFlexbenPointForm.amount) === 0
  ) {
    points.value = 0 // Reset points if amount is cleared
    return
  }

  const payload = {
    amount: addFlexbenPointForm.amount,
    benefit_type_id: props.benefitGroupData.benefit_type_id,
  }

  const res = await benefitsGroupStore.calculateBenefitGroupPoints(payload)
  if (res.success) {
    points.value = res.data.points
  }
}

// debouncing function
const onAmountInput = () => {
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
    `<span class="text-sm font-semibold">Are you sure you'd like to add this Flexben Point?</span>`,
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    try {
      const payload = {
        benefits_group_id: props.benefitGroupData.benefits_group_id,
        description: addFlexbenPointForm.description,
        amount: addFlexbenPointForm.amount,
        is_default: addFlexbenPointForm.is_default,
      }

      // api function call here
      const res = await flexbenPointsStore.createFlexbenPoints(payload)

      if (res.success) {
        emit('create-successful')
        await showModal(
          '<span class="text-sm font-semibold">FlexBen points successfully added</span>',
          '',
          'success',
          false,
          2000
        )
      } else {
        // close()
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

// for CheckToggleAndLabel change border blue when there's an API call
const isDefaultFieldInteracted = ref(false)
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <!-- adjust the size here w-[<number-in-pixels-here>px] -->
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[416px]"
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
            <div class="text-sm font-semibold dark:text-white">
              Add New FlexBen Points
            </div>
            <div class="text-xs text-gray-600 dark:text-white">
              Fill in the required details to proceed.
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
          <CheckToggleAndLabel
            v-model="addFlexbenPointForm.is_default"
            :toggle="true"
            :labelDetail="'Set as default point'"
            :modelInteracted="isDefaultFieldInteracted"
            @interacted="isDefaultFieldInteracted = true"
          />
          <InputWithFloatingLabel
            ref="descriptionInputRef"
            class="mt-3"
            v-model="addFlexbenPointForm.description"
            :fieldLabel="'Description'"
          />
          <InputWithFloatingLabel
            class="mt-3"
            v-model="addFlexbenPointForm.amount"
            :fieldLabel="'Amount'"
            :isCurrency="true"
            @input="onAmountInput"
          />
          <InputWithFloatingLabel
            class="mt-3"
            v-model="points"
            :fieldLabel="'Points'"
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
