<script setup>
import { ref, reactive, computed, watch, onMounted, nextTick } from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import SearchInput from '@/components/SearchInput.vue'
import DataTable from '@/components/DataTable.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import AddUpdatePointLimitsModal from '@/components/FormModals/BenefitGroup/AddUpdatePointLimitsModal.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useFlexbenPointsStore } from '@/stores/flexbenPointsStore.js'
const flexbenPointsStore = useFlexbenPointsStore()

import { useFlexbenSubPointsStore } from '@/stores/flexbenSubPointsStore.js'
const flexbenSubPointsStore = useFlexbenSubPointsStore()

const { flexbenSubPoints } = storeToRefs(flexbenSubPointsStore)

import { useBenefitsGroupsStore } from '@/stores/benefitsGroupsStore.js'
const benefitsGroupStore = useBenefitsGroupsStore()
const { isCalculateBenefitGroupPointsLoading } = storeToRefs(benefitsGroupStore)

import { useFlexbenPointsLimitsStore } from '@/stores/flexbenPointsLimitsStore.js'
const flexbenPointsLimitsStore = useFlexbenPointsLimitsStore()
const { flexbenPointsLimitsLookupMapped, isReadAllFlexbenPointsLimitsLoading } =
  storeToRefs(flexbenPointsLimitsStore)

import { useTableColumnsV2 } from '@/composables/useTableColsV2.js'
const { generateColumnsV2 } = useTableColumnsV2()

const props = defineProps({
  flexbenPointsData: {
    type: Object,
    default: {},
  },
})

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

// To track unsaved changes
const initialFormState = ref(null)

const updateFlexbenPointForm = ref({})

const pointLimitationsForm = ref([])

const emit = defineEmits(['close', 'create-successful'])

const close = () => {
  emit('close')
}

const searchQuery = ref('')

const pointsLimitsCols = [
  {
    label: 'MBL',
    key: 'benefits_group_id',
    sortable: false,
    class: 'min-w-[5px] whitespace-nowrap',
  },
  {
    label: 'Points',
    key: 'flexben_points_id',
    sortable: false,
    class: 'whitespace-nowrap',
  },
]

const formattedSubPoints = computed(() => {
  // Return an empty array if the store data is not available yet
  if (!flexbenSubPoints.value) return []

  // This does the same mapping your handleDataParser did
  return flexbenSubPoints.value.map((item) => ({
    flexben_sub_points_id: item.flexben_sub_points_id,
    no_of_dependents: item.no_of_dependents,
    points: item.points,
  }))
})

// const handleSubPointSuccess = async () => {
//   await flexbenSubPointsStore.fetchFlexbenSubPointsByFlexbenPointsId(
//     updateFlexbenPointForm.value.flexben_points_id
//   )

//   isTemporarilyHidden.value = false
// }

const pointsRef = ref(0)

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
    !updateFlexbenPointForm.value.amount ||
    parseFloat(updateFlexbenPointForm.value.amount) === 0
  ) {
    pointsRef.value = 0 // Reset points if amount is cleared
    return
  }

  const payload = {
    amount: parseFloat(updateFlexbenPointForm.value.amount),
    benefit_type_id: parseInt(props.flexbenPointsData.benefit_type_id),
  }
  const res = await benefitsGroupStore.calculateBenefitGroupPoints(payload)

  if (res.success) {
    pointsRef.value = res.data.points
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

const isParsedFlexbenPointLoading = ref(false)
const parsedFlexbenPointData = ref(null)

const handleDataParser = (data, newId) => {
  // parsedFlexbenPointData.value = data

  // include also the sub_points_id
  flexbenSubPointsData.value = data.map((item) => ({
    flexben_sub_points_id: item.flexben_sub_points_id,
    no_of_dependents: item.no_of_dependents,
    points: item.points,
  }))
}

const flexbenSubPointsDataList = ref([])
const dynamicColumns = ref([])

watch(
  () => props.flexbenPointsData,
  async (newObject) => {
    if (!newObject) return // Guard clause

    // handle the textboxes controls on the upper part of the form

    // is_required_dependent is now properly passed from the parent component
    // No need to convert from string to boolean as it's already handled in the parent
    updateFlexbenPointForm.value = { ...newObject }

    updateFlexbenPointForm.value.is_default =
      updateFlexbenPointForm.value.is_default == '1' ? true : false

    pointsRef.value = updateFlexbenPointForm.value.points

    if (updateFlexbenPointForm.value.is_required_dependent) {
      await flexbenSubPointsStore.fetchFlexbenSubPointsByFlexbenPointsId(
        updateFlexbenPointForm.value.flexben_points_id
      )
    }

    handleComputePoints()

    // flexbenSubPointsDataList.value = res.data

    // if (res.success && res.data) {
    //   handleDataParser(res.data, updateFlexbenPointForm.value.flexben_points_id)
    // }

    // Capture a deep copy of the initial state for dirty checking AFTER data is set
    initialFormState.value = {
      form: JSON.parse(JSON.stringify(updateFlexbenPointForm.value)),
      setAsDefault: updateFlexbenPointForm.value.is_default,
    }

    // handling of point limits DataTable

    const res = await flexbenPointsLimitsStore.fetchFlexbenPointsLimitsLookup({
      lu_benefits_group_id: updateFlexbenPointForm.value.benefits_group_id,
      lu_flexben_points_id: updateFlexbenPointForm.value.flexben_points_id,
    })

    if (res.success && res.data) {
      dynamicColumns.value = generateColumnsV2(
        flexbenPointsLimitsLookupMapped.value,
        {
          include: ['benefits_group', 'flexben_points_description', 'points'],
          labels: {
            benefits_group: 'Benefits Group',
            flexben_points_description: 'Flexben Points Description',
            points: 'Points',
          },
        }
      )
    }
  },
  { immediate: true, deep: true }
)

const flexbenSubPointsData = ref([])

const descriptionValid = computed(
  () => (updateFlexbenPointForm.value.description?.trim() ?? '') !== ''
)
const amountValid = computed(() => {
  // Test if the amount is a valid positive number (integer or decimal)
  const regex = /^\d*\.?\d+$/
  return regex.test(String(updateFlexbenPointForm.value.amount))
  // Client uses zero points so we're now allowing zero points
  // && parseFloat(updateFlexbenPointForm.value.amount) > 0
})

// Overall form validition check
const isFormValid = computed(
  () =>
    // group together here all your validation variables
    descriptionValid.value && amountValid
)

const isModalOpenAddPointLimits = ref(false)
const isEditPointLimits = ref(false)
const selectedRowData = ref(null)

const openAddUpdatePointLimitsModal = () => {
  isEditPointLimits.value = false
  selectedRowData.value = null
  isModalOpenAddPointLimits.value = true
  isTemporarilyHidden.value = true
}

const closeAddUpdatePointLimitsModal = () => {
  isModalOpenAddPointLimits.value = false
  isTemporarilyHidden.value = false
  selectedRowData.value = null
}

const handleCreatePointLimitSuccess = async () => {
  // Refresh the lookup data to show the updated table

  await reloadFetchFlexbenPointsLimitsList()

  isModalOpenAddPointLimits.value = false // Close the modal
  isTemporarilyHidden.value = false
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
    '<span class="font-semibold text-sm">Are you sure you want to modify this Point Limit?<br>This action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    try {
      // Store the original state before making the API call
      const originalIsDefault = props.flexbenPointsData.is_default === '1'

      // your payload here
      const payload = {
        benefits_group_id: updateFlexbenPointForm.value.benefits_group_id,
        description: updateFlexbenPointForm.value.description,
        amount: updateFlexbenPointForm.value.amount,
        is_default: updateFlexbenPointForm.value.is_default,
      }

      // api function call here
      const res = await flexbenPointsStore.updateFlexbenPoints(
        updateFlexbenPointForm.value.flexben_points_id,
        payload
      )

      if (res.success) {
        emit('update-successful')
        await showModal(
          '<span class="text-sm font-semibold">Flexben point Updated Successfully!</span>',
          '',
          'success',
          false,
          2000
        )

        // Reset initialFormState to current form state so isFormDirty evaluates to false
        initialFormState.value = {
          form: JSON.parse(JSON.stringify(updateFlexbenPointForm.value)),
          setAsDefault: updateFlexbenPointForm.value.is_default,
        }

        isTemporarilyHidden.value = false
      } else {
        updateFlexbenPointForm.value.is_default = originalIsDefault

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
      updateFlexbenPointForm.value.is_default = originalIsDefault
    } finally {
    }
  } else {
    // show again the modal
    isTemporarilyHidden.value = false
  }
}

const handleUpdatePointLimit = (row) => {
  // Store the row data for editing
  selectedRowData.value = { ...row }

  isEditPointLimits.value = true
  isModalOpenAddPointLimits.value = true
  isTemporarilyHidden.value = true
}

const handleDeletePointLimit = async (row) => {
  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to delete this Sub point?<br>This action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const res = await flexbenPointsLimitsStore.removeFlexbenPointsLimits(
      row.flexben_points_limitation_id
    )

    if (res.success) {
      await showModal(
        '<span class="text-sm font-semibold">Point limit deleted Successfully!</span>',
        '',
        'success',
        false,
        2000
      )
      reloadFetchFlexbenPointsLimitsList()
      isTemporarilyHidden.value = false
    } else {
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
    // show again the modal
    isTemporarilyHidden.value = false
  }
}

const reloadFetchFlexbenPointsList = async () => {
  const res = await flexbenPointsStore.fetchFlexbenPointsById(
    updateFlexbenPointForm.value.flexben_points_id
  )

  if (res.success && res.data) {
    handleDataParser(res.data)
  }

  await flexbenSubPointsStore.fetchFlexbenSubPointsByFlexbenPointsId(
    updateFlexbenPointForm.value.flexben_points_id
  )

  handleDataParser(
    flexbenSubPointsDataList.value,
    updateFlexbenPointForm.value.flexben_points_id
  )
}

const reloadFetchFlexbenPointsLimitsList = async () => {
  const res = await flexbenPointsLimitsStore.fetchFlexbenPointsLimitsLookup({
    lu_benefits_group_id: updateFlexbenPointForm.value.benefits_group_id,
    lu_flexben_points_id: updateFlexbenPointForm.value.flexben_points_id,
  })

  if (res.success && res.data) {
    // RegeneratE columns with new data
    dynamicColumns.value = generateColumnsV2(
      flexbenPointsLimitsLookupMapped.value,
      {
        include: ['benefits_group', 'flexben_points_description', 'points'],
        labels: {
          benefits_group: 'Benefits Group',
          flexben_points_description: 'Flexben Points Description',
          points: 'Points',
        },
      }
    )
  } else {
  }
}

const isModalOpenAddPointsToLimits = ref(false)
const isEditPointsLimit = ref(false)

const openAddPointToLimit = () => {
  isEditPointsLimit.value = false
  isModalOpenAddPointsToLimits.value = true
  isTemporarilyHidden.value = true
}

const handleCreateSubPointSuccess = async () => {
  const res =
    await flexbenSubPointsStore.fetchFlexbenSubPointsByFlexbenPointsId(
      updateFlexbenPointForm.value.flexben_points_id
    )

  if (res.success && res.data) {
    // Update the local 'flexbenSubPointsData' ref by calling your parser
    handleDataParser(res.data)
  }

  await flexbenPointsStore.fetchFlexbenPointsById(
    updateFlexbenPointForm.value.flexben_points_id
  )

  isTemporarilyHidden.value = false
}

const isFormDirty = computed(() => {
  if (!initialFormState.value) {
    return false // Form hasn't loaded yet
  }

  const formChanged =
    JSON.stringify(updateFlexbenPointForm.value) !==
    JSON.stringify(initialFormState.value.form)

  const toggleChanged =
    updateFlexbenPointForm.value.is_default !==
    initialFormState.value.setAsDefault

  return formChanged || toggleChanged
})

const cancel = async () => {
  // If the form has no changes, just close it.
  if (!isFormDirty.value) {
    close()
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    `<span class="font-semibold text-sm">Are you sure you want to stop updating this flexben year?<br>Your information will not be saved.</span>`,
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

// Log when component is mounted to verify event listener setup
onMounted(() => {})
</script>

<template>
  <div class="fixed inset-0 z-50 flex items-center justify-center">
    <!-- adjust the size here w-[<number-in-pixels-here>px] -->
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 flex flex-col w-[80vw] max-w-[80vw] max-h-[90vh]"
    >
      <div
        id="point-limits-header"
        class="flex justify-between items-center mb-2"
      >
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-md">
            Points to Limits
          </div>
          <div class="text-gray-600 dark:text-white text-xs">
            Review and update point limits
          </div>
        </div>
        <div v-else class="flex items-center mt-4">
          <svg
            class="w-10 h-10 me-3 text-gray-200 dark:text-gray-700"
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              d="M10 0a10 10 0 1 0 10 10A10.011 10.011 0 0 0 10 0Zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm0 13a8.949 8.949 0 0 1-4.951-1.488A3.987 3.987 0 0 1 9 13h2a3.987 3.987 0 0 1 3.951 3.512A8.949 8.949 0 0 1 10 18Z"
            />
          </svg>
          <div>
            <div
              class="h-2.5 bg-gray-200 rounded-full dark:bg-gray-700 w-32 mb-2"
            ></div>
            <div
              class="w-48 h-2 bg-gray-200 rounded-full dark:bg-gray-700"
            ></div>
          </div>
        </div>
        <span class="sr-only">Skeleton Loading...</span>

        <button
          type="button"
          class="text-gray-400 hover:text-gray-600 dark:hover:text-white transition-colors transition-transform duration-200 ease-in-out active:translate-y-1"
          @click="cancel"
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

      <div
        id="point-limits-form-content"
        class="flex flex-col gap-3 flex-1 min-h-0"
      >
        <div class="flex gap-3">
          <CheckToggleAndLabel
            class="mt-3"
            v-model="updateFlexbenPointForm.is_default"
            :toggle="true"
            :labelDetail="'Set as default point'"
          />
          <InputWithFloatingLabel
            ref="descriptionInputRef"
            class="mt-3 flex-1"
            v-model="updateFlexbenPointForm.description"
            :fieldLabel="'Description'"
            :fieldValidation="descriptionValid"
          />
          <InputWithFloatingLabel
            class="mt-3 flex-1"
            v-model="updateFlexbenPointForm.amount"
            :fieldLabel="'Amount'"
            :fieldValidation="amountValid"
            :isCurrency="true"
            @input="onAmountInput"
          />
          <InputWithFloatingLabel
            class="mt-3 flex-1"
            v-model="pointsRef"
            :fieldLabel="'Points'"
            :disabled="true"
          />
        </div>
        <div
          class="mb-4 px-3 py-3 border border-gray-300 rounded-lg dark:border-gray-700 flex flex-col flex-1 min-h-0"
        >
          <div class="flex gap-2">
            <SearchInput
              class="flex-1"
              v-model="searchQuery"
              placeholder="Search"
            />
            <AnimatedFormButton
              class="!ml-auto"
              :bgColor="'bg-blue-500'"
              :textColor="'text-white'"
              :label="'Add'"
              @click="openAddUpdatePointLimitsModal"
            />
          </div>
          <div class="overflow-y-auto flex-1">
            <DataTable
              :rows="flexbenPointsLimitsLookupMapped"
              :cols="dynamicColumns"
              :search="searchQuery"
              :hasActions="true"
              :actions="['edit', 'delete']"
              @edit-row="handleUpdatePointLimit"
              @delete-row="handleDeletePointLimit"
            />
          </div>
        </div>
      </div>

      <div id="update-flexben-points-buttons-group" class="mt-2">
        <div class="flex gap-2 justify-end">
          <AnimatedFormButton
            :bgColor="'bg-transparent'"
            :label="'Cancel'"
            :textColor="'text-gray-600'"
            @click="cancel"
          />
          <AnimatedFormButton
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="'Update'"
            @click="handleUpdatePoints"
            :disabled="!isFormValid"
          />
        </div>
      </div>
    </div>

    <Teleport to="body">
      <AddUpdatePointLimitsModal
        v-if="isModalOpenAddPointLimits"
        :flexbenPointsData="flexbenPointsData"
        :selectedRowData="selectedRowData"
        @close="closeAddUpdatePointLimitsModal"
        @create-successful="
          () => {
            handleCreatePointLimitSuccess()
          }
        "
        :isEdit="isEditPointLimits"
      />
    </Teleport>
  </div>
</template>
