<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import { formatNumber } from '@/utils/helpers.js'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useFlexbenSubPointsStore } from '@/stores/flexbenSubPointsStore.js'
const flexbenSubPointsStore = useFlexbenSubPointsStore()

import { useBenefitsGroupsStore } from '@/stores/benefitsGroupsStore.js'
const benefitsGroupStore = useBenefitsGroupsStore()
const { benefitGroups, isCalculateBenefitGroupPointsLoading } =
  storeToRefs(benefitsGroupStore)

import { useFlexbenPointsLimitsStore } from '@/stores/flexbenPointsLimitsStore.js'
const flexbenPointsLimitsStore = useFlexbenPointsLimitsStore()
const { isReadAllFlexbenPointsLimitsLoading } = storeToRefs(
  flexbenPointsLimitsStore
)

const props = defineProps({
  flexbenPointsData: {
    type: Object,
    default: {},
  },
  selectedRowData: {
    type: Object,
    default: null,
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

const form = reactive({
  benefits_group_id: 0,
  flexben_points_id: 0,
})

const filteredBenefitGroups = ref([])

watch(
  () => [props.flexbenPointsData, props.selectedRowData, props.isEdit],
  async ([newObject, rowData, isEdit]) => {
    await benefitsGroupStore.fetchAllBenefitsGroups()

    filteredBenefitGroups.value = benefitGroups.value.filter(
      (item) =>
        item.is_required_dependent == '1' &&
        item.is_deleted == '0' &&
        item.is_active == '1'
    )

    // If editing, use the selected row data to populate the form
    if (isEdit && rowData) {
      form.benefits_group_id = rowData.benefits_group_id
      form.flexben_points_id = rowData.flexben_points_id

      // Fetch the points for the selected benefit group
      const res = await benefitsGroupStore.fetchBenefitGroupById(
        rowData.benefits_group_id
      )
      if (res.success) {
        parsedPoints.value = res.data.flexben_points || []
      }
    } else {
      // Reset form when adding new
      form.benefits_group_id = 0
      form.flexben_points_id = 0
      parsedPoints.value = []
    }
  },
  { immediate: true }
)

const debounceTimer = ref(null)

const parsedPoints = ref([])

// Format points to show as "xxxMBL"
const formattedPoints = computed(() => {
  return parsedPoints.value.map((item) => ({
    ...item,
    formatted_description: `${item.description} (${formatNumber(item.points)})`,
  }))
})

const handleDropdownChange = async (
  arrayRef,
  newId,
  subkey,
  optionValue = 'id',
  optionLabel = 'description'
) => {
  let resultObj = {}

  if (subkey == 'benefits_group_id') {
    form.benefits_group_id = newId
    // Reset points selection when benefit group changes
    form.flexben_points_id = 0
    parsedPoints.value = []

    const res = await benefitsGroupStore.fetchBenefitGroupById(newId)

    if (res.success) {
      parsedPoints.value = res.data.flexben_points || []
    }
  }

  if (subkey == 'points') {
    form.flexben_points_id = newId
  }
}

// Overall form validition check
const isFormValid = computed(
  () => form.benefits_group_id && form.flexben_points_id
)

// To track unsaved changes
const initialFormState = ref(null)

const isFormDirty = computed(() => {
  if (!initialFormState.value) {
    return false // Form hasn't loaded yet
  }

  const formChanged =
    JSON.stringify(form) !== JSON.stringify(initialFormState.value.form)

  return formChanged
})

const handleAddPointLimits = async () => {
  if (!isFormValid.value) {
    isTemporarilyHidden.value = true
    close()
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to add this point limit?</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const payload = {
      lu_benefits_group_id: props.flexbenPointsData.benefits_group_id,
      lu_flexben_points_id: props.flexbenPointsData.flexben_points_id,
      benefits_group_id: form.benefits_group_id,
      flexben_points_id: form.flexben_points_id,
    }

    const res =
      await flexbenPointsLimitsStore.createFlexbenPointsLimits(payload)

    if (res.success) {
      await showModal(
        '<span class="text-sm font-semibold">Point limit added successfully!</span>',
        '',
        'success',
        false,
        2000
      )
      emit('create-successful')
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

const handleUpdatePointLimits = async () => {
  if (!isFormValid.value) {
    isTemporarilyHidden.value = true
    close()
    return
  }

  if (
    !props.selectedRowData ||
    !props.selectedRowData.flexben_points_limitation_id
  ) {
    await showModal(
      '<span class="text-sm font-semibold">Error: Missing record ID for update.</span>',
      '',
      'error',
      false,
      2000
    )
    isTemporarilyHidden.value = false
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to update this point limit?</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const payload = {
      lu_benefits_group_id: props.flexbenPointsData.benefits_group_id,
      lu_flexben_points_id: props.flexbenPointsData.flexben_points_id,
      benefits_group_id: form.benefits_group_id,
      flexben_points_id: form.flexben_points_id,
    }

    const res = await flexbenPointsLimitsStore.updateFlexbenPointsLimits(
      props.selectedRowData.flexben_points_limitation_id,
      payload
    )

    if (res.success) {
      await showModal(
        '<span class="text-sm font-semibold">Point limit updated successfully!</span>',
        '',
        'success',
        false,
        2000
      )

      emit('create-successful')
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
</script>

<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <!-- adjust the size here w-[<number-in-pixels-here>px] -->
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg p-6 w-[640px] my-[64px]"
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
              {{ isEdit ? 'Update' : 'Add' }} Point Limits
            </div>
            <div class="text-sm text-gray-600 dark:text-white">
              {{
                isEdit
                  ? 'Review the information and ensure it’s up to date.'
                  : 'Choose what points to allow for specific benefit group.'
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
          <DropdownSelect
            class="flex-1"
            label="Benefit Groups"
            v-model="form.benefits_group_id"
            @change="
              (newId) =>
                handleDropdownChange(
                  filteredBenefitGroups,
                  newId,
                  'benefits_group_id',
                  'benefits_group_id',
                  'benefits_group'
                )
            "
            :options="filteredBenefitGroups"
            :optionValue="'benefits_group_id'"
            :optionLabel="'benefits_group'"
          />
          <DropdownSelect
            class="mt-4 w-2/4"
            label="Points"
            v-model="form.flexben_points_id"
            @change="
              (newId) =>
                handleDropdownChange(
                  formattedPoints,
                  newId,
                  'points',
                  'flexben_points_id',
                  'formatted_description'
                )
            "
            :options="formattedPoints"
            :optionValue="'flexben_points_id'"
            :optionLabel="'formatted_description'"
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
              @click="handleUpdatePointLimits"
              :disabled="!isFormValid"
            />
            <AnimatedFormButton
              v-else
              :bgColor="'bg-blue-500'"
              :textColor="'text-white'"
              :label="'Add'"
              @click="handleAddPointLimits"
              :disabled="!isFormValid"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
