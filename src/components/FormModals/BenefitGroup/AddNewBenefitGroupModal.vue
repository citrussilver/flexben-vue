<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { allowanceTypes, dependentTypes, benefitTypes } = storeToRefs(sysStore)

import { useBenefitsGroupsStore } from '@/stores/benefitsGroupsStore.js'
const benefitsGroupsStore = useBenefitsGroupsStore()
const { allowedRelationshipsChoices, isPopulatingRelationshipsLoading } =
  storeToRefs(benefitsGroupsStore)

import { useFlexbenCategoryStore } from '@/stores/flexbenCategoryStore.js'
const flexbenCategoryStore = useFlexbenCategoryStore()
const { activeFlexbenCategories } = storeToRefs(flexbenCategoryStore)

import { useDependentRelationshipStore } from '@/stores/dependentRelationshipStore.js'
const dependentRelationshipStore = useDependentRelationshipStore()
const { dependentRelationships } = storeToRefs(dependentRelationshipStore)

const props = defineProps({
  benefitGroupId: {
    type: [Number, String],
    default: null,
  },
  isEditMode: {
    type: Boolean,
    default: false, // Default to false (disabled)
  },
})

const emit = defineEmits(['close', 'create-successful', 'update-successful'])

const close = () => {
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

// To track unsaved changes
const initialFormState = ref(null)

// Benefit Group Category Radio buttons logic

const benefitGroupCategoryForm = reactive({
  is_clothing_allowance: '0',
  is_life_insurance: '0',
  is_meal_allowance: '0',
  is_vacation_leave: '0',
  is_accident_insurance: '0',
  is_hmo_employee: '0',
  is_hmo_primary_dependent: '0',
  is_hmo_secondary_below: '0',
  is_hmo_secondary_up: '0',
})

// A list of the benefit keys for easier management
const benefitKeys = [
  'is_clothing_allowance',
  'is_life_insurance',
  'is_meal_allowance',
  'is_vacation_leave',
  'is_accident_insurance',
  'is_hmo_employee',
  'is_hmo_primary_dependent',
  'is_hmo_secondary_below',
  'is_hmo_secondary_up',
]

const selectedBenefit = computed({
  // The 'get' function finds which key is "1" and returns it.
  // This is what sets the initially checked radio button.
  get() {
    return benefitKeys.find((key) => benefitGroupCategoryForm[key] === '1')
  },
  // The 'set' function is called when a radio button is clicked.
  // 'newlySelectedKey' will be the 'value' of the clicked radio.
  set(newlySelectedKey) {
    // 1. Reset all benefit flags to "0"
    benefitKeys.forEach((key) => {
      benefitGroupCategoryForm[key] = '0'
    })
    // 2. Set the newly selected benefit flag to "1"
    if (newlySelectedKey) {
      benefitGroupCategoryForm[newlySelectedKey] = '1'
    }
  },
})

// for v-model of Job Position Category
const selectedCategories = ref([])
// validation
const categoriesValid = computed(() => selectedCategories.value.length > 0)

const allowanceTypeIsCash = ref(false)

const shouldShowBenefitCategory = computed(() => {
  // The section should show if it's a cash allowance (which always shows options)
  // OR if the other condition for showing a radio button is met.
  return !isRequiredDependent.value
  // return allowanceTypeIsCash.value || isRequiredDependent.value;
})

const formPlacements = ref([{ id: 1, description: '1' }])

const requiredDependents = [
  { id: 1, description: 'Yes' },
  { id: 0, description: 'No' },
]

const editableBenefitGroupModal = ref({})
const isCurrentlyEditing = ref(props.isEditMode)

const getInitialBenefitGroupFormState = () => ({
  benefits_code: '',
  benefits_group: '',
  allowance_type: {
    id: null,
    description: '',
  },
  required_dependent: {
    id: null,
    description: '',
  },
  benefit_type: {
    id: null,
    description: '',
  },
  is_active: false,
  job_position_category: [],
  dependent_type: {
    id: null,
    description: '',
  },
  form_placement: {
    id: null,
    description: '1', // Default to '1' for initial display
  },
})

const addBenefitGroupForm = reactive(getInitialBenefitGroupFormState())

const findElement = (
  arrayRef,
  paramId,
  targetId = 'id',
  targetDesc = 'description'
) => {
  const foundObject = arrayRef.find((item) => item[targetId] == paramId)

  if (!foundObject) {
    // If not found, return a safe, default object.
    return { id: paramId, description: 'Not set' }
  }

  return {
    id: parseInt(foundObject.id),
    description: foundObject[targetDesc],
  }
}

const isDependentTypePrimary = ref(false)

const selectedRelationships = ref([])

const filteredRelationships = computed(() => {
  // Get the ID from the selected dependent type dropdown
  const selectedTypeId = addBenefitGroupForm?.dependent_type?.id

  // If no type is selected, return an empty list
  if (!selectedTypeId) {
    return []
  }

  // Filter the master list from the store based on the selected ID
  const filtered = allowedRelationshipsChoices.value.filter(
    (relationship) => relationship.dependent_type_id == selectedTypeId
  )

  return filtered
})

watch(
  () => addBenefitGroupForm?.dependent_type?.id,
  (newTypeId, oldTypeId) => {
    // Check if the value has actually changed to avoid clearing on initial load
    if (newTypeId !== oldTypeId) {
      selectedRelationships.value = []
    }
  }
)

const handleFetchLastFormPlacement = async (allowanceTypeId) => {
  // Assuming you will create a store action `handleFetchLastFormPlacement`
  // that takes an allowance_type_id and returns the next placement number.
  const placement =
    await benefitsGroupsStore.getLastFormPlacement(allowanceTypeId)
  return placement.data
}

const handleDropdownChange = async (arrayRef, id, subkey) => {
  let resultObj = {}

  if (subkey == 'allowance_type') {
    if (id == 1) {
      // hide the required dependent dropdown
      isRequiredDependent.value = false
      // since the allowance type is cash allowance, revert to null
      addBenefitGroupForm.required_dependent.id = null
      // also clear the dependent type dropdown
      addBenefitGroupForm.dependent_type.id = null
    }

    resultObj = findElement(arrayRef, id, 'allowance_type_id')
    const placementId = await handleFetchLastFormPlacement(id)
    // Ensure placementId is at least 1, as placement numbers typically start from 1.
    // This handles cases where the API might return 0, null, or undefined for the first placement.
    const effectivePlacementId = Math.max(1, placementId || 0)

    // Generate an array of placement options from 1 to the returned placementId
    formPlacements.value = Array.from(
      { length: effectivePlacementId },
      (_, i) => ({
        id: i + 1,
        description: String(i + 1),
      })
    )

    addBenefitGroupForm.form_placement.id = effectivePlacementId
  } else if (subkey == 'benefit_type') {
    resultObj = findElement(arrayRef, id, 'benefit_type_id')
  } else {
    resultObj = findElement(arrayRef, id)
  }

  if (addBenefitGroupForm && addBenefitGroupForm[subkey]) {
    addBenefitGroupForm[subkey].description = resultObj.description

    if (subkey == 'allowance_type') {
      allowanceTypeIsCash.value =
        addBenefitGroupForm.allowance_type.id == 1 ? true : false
    }

    if (subkey == 'required_dependent') {
      isRequiredDependent.value =
        addBenefitGroupForm.required_dependent.description == 'Yes'
          ? true
          : false
    }

    if (subkey == 'dependent_type') {
      isDependentTypePrimary.value =
        addBenefitGroupForm.dependent_type.id == 1 ? true : false
    }
  }

  editableBenefitGroupModal.value[subkey] = {
    id: id,
    description: resultObj.description,
  }
}

const selectedPositions = ref([])

const isRequiredDependent = ref(false)
// If dependents are not required, it's valid.
// If they are, at least one relationship must be selected.
const relationshipsValid = computed(() => {
  if (!isRequiredDependent.value) {
    return true
  }
  return selectedRelationships.value.length > 0
})

allowanceTypeIsCash.value =
  parseInt(addBenefitGroupForm.allowance_type.id) === 1
isRequiredDependent.value =
  parseInt(addBenefitGroupForm.required_dependent.id) === 1

// Validation
const benefitCodeValid = computed(
  () => (addBenefitGroupForm?.benefits_code?.trim() ?? '') !== ''
)

const benefitNameValid = computed(
  () => (addBenefitGroupForm?.benefits_group?.trim() ?? '') !== ''
)

const isFormValid = computed(
  () =>
    benefitCodeValid.value &&
    benefitNameValid.value &&
    categoriesValid.value &&
    relationshipsValid.value
)

const isFormDirty = computed(() => {
  if (!initialFormState.value) {
    return false // Form hasn't loaded yet
  }

  const formChanged =
    JSON.stringify(addBenefitGroupForm) !==
    JSON.stringify(initialFormState.value.form)

  const categoriesChanged =
    JSON.stringify(selectedCategories.value.sort()) !==
    JSON.stringify(initialFormState.value.selectedCategories.sort())

  const relationshipsChanged =
    JSON.stringify(selectedRelationships.value.sort()) !==
    JSON.stringify(initialFormState.value.selectedRelationships.sort())

  return formChanged || categoriesChanged || relationshipsChanged
})

const handleAddBenefitGroup = async () => {
  if (!isFormValid.value) {
    isTemporarilyHidden.value = true
    await showModal(
      '<span class="text-sm font-semibold">Invalid Input</span>',
      '<span class="text-xs">Please fill out all required fields before updating.</span>',
      'error',
      false,
      2000
    )
    isTemporarilyHidden.value = false
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    `<span class="font-semibold text-sm">Are you sure you'd like to add this benefit group?</span>`,
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    try {
      const payload = {
        benefits_code: addBenefitGroupForm.benefits_code,
        benefits_group: addBenefitGroupForm.benefits_group,
        allowance_type_id: addBenefitGroupForm.allowance_type.id,
        is_required_dependent: addBenefitGroupForm.required_dependent.id ?? 0,
        benefit_type_id: addBenefitGroupForm.benefit_type.id,
        dependent_type_id: addBenefitGroupForm.dependent_type.id ?? null,
        sort: addBenefitGroupForm.form_placement.id,
        is_active: addBenefitGroupForm.is_active == true ? 1 : 0,
        flexben_category_id: selectedCategories.value,
        allowed_relationships: selectedRelationships.value,
        ...benefitGroupCategoryForm,
      }

      const res = await benefitsGroupsStore.createBenefitGroup(payload)
      if (res.success) {
        emit('create-successful')
        await showModal(
          '<span class="text-sm font-semibold">Benefits Group Added Successfully!</span>',
          '',
          'success',
          false,
          2000
        )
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
    } catch (error) {
      // An unexpected error occurred during sync
    } finally {
    }
  } else {
    // show again the modal
    isTemporarilyHidden.value = false
  }
}

function handleRadioClick(benefitValue) {
  // If the clicked radio is already the active one, deselect it.
  if (selectedBenefit.value === benefitValue) {
    selectedBenefit.value = null
  }
  // Otherwise, select the new one.
  else {
    selectedBenefit.value = benefitValue
  }
}

const cancel = async () => {
  // If the form has no changes, just close it.
  if (!isFormDirty.value) {
    close()
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to stop adding this Benefit group?<br>Your information will not be saved.</span>',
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

const benefitCodeInputRef = ref(null)

onMounted(async () => {
  document.documentElement.style.overflow = 'hidden'

  await flexbenCategoryStore.fetchActiveFlexbenCategory()
  await sysStore.fetchAllowanceTypes()
  await sysStore.fetchDependentTypes()
  await sysStore.fetchBenefitTypes()

  await benefitsGroupsStore.populateAllowedRelationships()

  // If an allowance type is pre-selected (e.g., in edit mode),
  // trigger the dropdown change handler to populate formPlacements.
  // We use .value for allowanceTypes because it's a ref from storeToRefs.
  if (addBenefitGroupForm.allowance_type.id) {
    await handleDropdownChange(
      allowanceTypes.value,
      addBenefitGroupForm.allowance_type.id,
      'allowance_type'
    )
  }

  // Capture a deep copy of the initial state for dirty checking AFTER data is set
  initialFormState.value = {
    form: JSON.parse(JSON.stringify(addBenefitGroupForm)),
    selectedCategories: [...selectedCategories.value],
    selectedRelationships: [...selectedRelationships.value],
    benefitGroupCategoryForm: JSON.parse(
      JSON.stringify(benefitGroupCategoryForm)
    ),
  }

  // Focus on benefit code input when modal opens
  await nextTick()
  if (benefitCodeInputRef.value?.focus) {
    benefitCodeInputRef.value.focus()
  }
})

onUnmounted(() => {
  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
})
</script>
<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur benefits-groups-modal"
  >
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-[864px] max-w-[95vw] my-[64px]"
    >
      <div
        id="add-benefit-group-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-sm">
            Add new benefit group
          </div>
          <div class="text-gray-600 text-xs">
            Enter all necessary details to continue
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

      <div id="add-benefit-group-form-content">
        <div class="flex gap-2 benefits-groups-basic-info">
          <InputWithFloatingLabel
            ref="benefitCodeInputRef"
            class="mt-2 flex"
            v-model="addBenefitGroupForm.benefits_code"
            :fieldLabel="'Benefit Code'"
          />
          <InputWithFloatingLabel
            class="mt-2 flex-1"
            v-model="addBenefitGroupForm.benefits_group"
            :fieldLabel="'Benefit Name'"
          />
        </div>

        <div class="mt-4 flex gap-2 benefits-groups-allowance-config">
          <DropdownSelect
            class="flex-1"
            label="Allowance Type"
            v-model="addBenefitGroupForm.allowance_type.id"
            @change="
              () =>
                handleDropdownChange(
                  allowanceTypes,
                  addBenefitGroupForm.allowance_type.id,
                  'allowance_type'
                )
            "
            :options="allowanceTypes"
            :optionValue="'allowance_type_id'"
          />
          <DropdownSelect
            class="flex-1"
            label="Required Dependent"
            v-model="addBenefitGroupForm.required_dependent.id"
            @change="
              () =>
                handleDropdownChange(
                  requiredDependents,
                  addBenefitGroupForm.required_dependent.id,
                  'required_dependent'
                )
            "
            :options="requiredDependents"
            :disabled="allowanceTypeIsCash"
          />
          <DropdownSelect
            class="flex-1"
            label="Benefit Type"
            v-model="addBenefitGroupForm.benefit_type.id"
            @change="
              () =>
                handleDropdownChange(
                  benefitTypes,
                  addBenefitGroupForm.benefit_type.id,
                  'benefit_type'
                )
            "
            :options="benefitTypes"
            :optionValue="'benefit_type_id'"
          />
        </div>

        <div class="mt-4 flex gap-2 benefits-groups-dependent-form-settings">
          <DropdownSelect
            v-if="isRequiredDependent"
            class="flex-1"
            label="Dependent Type"
            v-model="addBenefitGroupForm.dependent_type.id"
            @change="
              () =>
                handleDropdownChange(
                  dependentTypes,
                  addBenefitGroupForm.dependent_type.id,
                  'dependent_type'
                )
            "
            :options="dependentTypes"
            :optionValue="'dependent_type_id'"
            :optionLabel="'dependent_type'"
          />
          <DropdownSelect
            class="flex-1"
            label="Form Placement"
            v-model="addBenefitGroupForm.form_placement.id"
            @change="
              () =>
                handleDropdownChange(
                  formPlacements,
                  addBenefitGroupForm.form_placement.id,
                  'form_placement'
                )
            "
            :options="formPlacements"
          />
          <CheckToggleAndLabel
            class="flex-1"
            v-model="addBenefitGroupForm.is_active"
            :toggle="true"
            :labelDetail="'Toggle to activate group'"
          />
        </div>

        <div class="relative mt-4 benefits-groups-job-categories">
          <div>
            <label
              class="absolute left-2 -top-2 text-xs text-gray-600 bg-white dark:bg-gray-800 dark:text-white rounded-md px-1"
            >
              Job Position Category
            </label>
          </div>
          <div
            class="grid grid-cols-3 gap-4 px-3 py-3 border rounded-lg border-gray-300 dark:border-gray-700"
          >
            <div
              class="flex items-center"
              v-for="category in activeFlexbenCategories"
              :key="category.flexben_category_id"
            >
              <input
                :id="'category-' + category.flexben_category_id"
                type="checkbox"
                :value="category.flexben_category_id"
                v-model="selectedCategories"
                class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500"
              />
              <label
                :for="'category-' + category.flexben_category_id"
                class="ms-2 text-sm text-gray-800 dark:text-white whitespace-nowrap"
              >
                {{ category.description }}
              </label>
            </div>
          </div>
        </div>

        <div
          class="mt-3 relative benefits-groups-benefit-categories"
          v-if="shouldShowBenefitCategory"
        >
          <div>
            <label
              class="absolute left-2 -top-2 text-xs text-gray-600 bg-white dark:bg-gray-800 dark:text-white rounded-md px-1"
            >
              Benefit Group Category
            </label>
          </div>
          <div
            v-if="allowanceTypeIsCash"
            class="flex items-center justify-between gap-4 mb-4 px-3 py-3 border border-gray-300 rounded-lg dark:border-gray-700"
          >
            <div class="flex items-center">
              <input
                id="radio-clothing"
                type="radio"
                value="is_clothing_allowance"
                name="benefit-group"
                class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                :checked="selectedBenefit === 'is_clothing_allowance'"
                @click="handleRadioClick('is_clothing_allowance')"
              />
              <label
                for="radio-clothing"
                class="ms-2 text-sm text-gray-800 dark:text-white whitespace-nowrap"
              >
                Clothing allowance
              </label>
            </div>

            <div class="flex items-center">
              <input
                id="radio-insurance"
                type="radio"
                value="is_life_insurance"
                name="benefit-group"
                v-model="selectedBenefit"
                class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                :checked="selectedBenefit === 'is_life_insurance'"
                @click="handleRadioClick('is_life_insurance')"
              />
              <label
                for="radio-insurance"
                class="ms-2 text-sm text-gray-800 dark:text-white whitespace-nowrap"
              >
                Life Insurance
              </label>
            </div>

            <div class="flex items-center">
              <input
                id="radio-meal"
                type="radio"
                value="is_meal_allowance"
                name="benefit-group"
                v-model="selectedBenefit"
                class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                :checked="selectedBenefit === 'is_meal_allowance'"
                @click="handleRadioClick('is_meal_allowance')"
              />
              <label
                for="radio-meal"
                class="ms-2 text-sm text-gray-800 dark:text-white whitespace-nowrap"
              >
                Meal Allowance
              </label>
            </div>

            <!-- for temporary hide -->
            <!-- <div class="flex items-center">
              <input
                id="radio-vacation-leave"
                type="radio"
                value="is_vacation_leave"
                name="benefit-group"
                v-model="selectedBenefit"
                class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                :checked="selectedBenefit === 'is_vacation_leave'"
                @click="handleRadioClick('is_vacation_leave')"
              />
              <label
                for="radio-vacation-leave"
                class="ms-2 text-sm text-gray-800 dark:text-white whitespace-nowrap"
              >
                Vacation Leave
              </label>
            </div> -->

            <div class="flex items-center">
              <input
                id="radio-accident-insurance"
                type="radio"
                value="is_accident_insurance"
                name="benefit-group"
                v-model="selectedBenefit"
                class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                :checked="selectedBenefit === 'is_accident_insurance'"
                @click="handleRadioClick('is_accident_insurance')"
              />
              <label
                for="radio-accident-insurance"
                class="ms-2 text-sm text-gray-800 dark:text-white whitespace-nowrap"
              >
                Accident Insurance
              </label>
            </div>
          </div>

          <div
            v-else
            class="flex items-center gap-4 mb-4 px-3 py-3 border border-gray-300 rounded-lg dark:border-gray-700"
          >
            <div v-if="!isRequiredDependent" class="mr-10 flex items-center">
              <input
                id="radio-hmo-employee"
                type="radio"
                value="is_hmo_employee"
                name="benefit-group"
                class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500"
                :checked="selectedBenefit === 'is_hmo_employee'"
                @click="handleRadioClick('is_hmo_employee')"
              />
              <label
                for="radio-hmo-employee"
                class="ms-2 whitespace-nowrap text-sm text-gray-800 dark:text-white"
              >
                HMO Employee
              </label>
            </div>
          </div>
        </div>

        <div
          class="mt-3 relative benefits-groups-allowed-relationships"
          v-if="isRequiredDependent"
        >
          <div>
            <label
              class="absolute left-2 -top-2 text-xs text-gray-600 bg-white dark:bg-gray-800 dark:text-white rounded-md px-1"
            >
              Allowed Relationship
            </label>
          </div>
          <div
            class="mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 p-3 border rounded-lg border-gray-300 dark:border-gray-700"
            v-if="filteredRelationships.length > 0"
          >
            <div
              v-for="relationship in filteredRelationships"
              :key="relationship.dependent_policy_id"
              class="min-w-0"
            >
              <div class="flex items-start">
                <input
                  :id="'relationship-' + relationship.dependent_policy_id"
                  type="checkbox"
                  :value="relationship.dependent_policy_id"
                  v-model="selectedRelationships"
                  class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 mt-0.5 flex-shrink-0"
                />
                <label
                  :for="'relationship-' + relationship.dependent_policy_id"
                  class="ms-2 text-sm text-gray-800 dark:text-white break-words leading-tight"
                >
                  {{ relationship.civil_status_details.description }} (
                  {{ relationship.age_min }} - {{ relationship.age_max }}
                  {{ relationship.relationship_details.description }})
                </label>
              </div>
            </div>
          </div>
          <div
            class="mb-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-2 p-3 border rounded-lg border-gray-300 dark:border-gray-700"
            v-else
          >
            <p class="text-gray-500 text-sm">
              No allowed relationships available.
            </p>
          </div>
        </div>
      </div>

      <div id="add-benefit-buttons-group">
        <div class="flex gap-2 justify-end">
          <AnimatedFormButton
            :bgColor="'bg-transparent'"
            :label="'Cancel'"
            :textColor="'text-gray-600'"
            @click="cancel"
          />
          <AnimatedFormButton
            class=""
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="'Add'"
            @click="handleAddBenefitGroup"
          />
        </div>
      </div>
    </div>
  </div>
</template>
