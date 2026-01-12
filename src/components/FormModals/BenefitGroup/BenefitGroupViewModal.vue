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
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import SearchInput from '@/components/SearchInput.vue'
import DataTable from '@/components/DataTable.vue'
import LogoProcessStats from '@/components/LogoProcessStats.vue'
import ComponentsGroupSkeletonLoader from '@/components/SkeletonLoaders/ComponentsGroupSkeletonLoader.vue'
import AddNewFlexbenPoints from '@/components/FormModals/BenefitGroup/AddNewFlexbenPoints.vue'
import UpdateFlexbenPoints from '@/components/FormModals/BenefitGroup/UpdateFlexbenPoints.vue'
import PointLimitations from '@/components/FormModals/BenefitGroup/PointLimitations.vue'

import { formatNumber } from '@/utils/helpers.js'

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

import { useFlexbenPointsStore } from '@/stores/flexbenPointsStore.js'
const flexbenPointsStore = useFlexbenPointsStore()

import { useTableColumnsV2 } from '@/composables/useTableColsV2.js'
const { generateColumnsV2 } = useTableColumnsV2()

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

const emit = defineEmits(['close', 'update-successful'])

// for v-model of Job Position Category
const selectedCategories = ref([])
// validation
const categoriesValid = computed(() => selectedCategories.value.length > 0)

const shouldShowBenefitCategory = computed(() => {
  // The section should show if it's a cash allowance (which always shows options)
  // OR if the other condition for showing a radio button is met.
  return !isRequiredDependent.value
  // return allowanceTypeIsCash.value || isRequiredDependent.value;
})

const allowedRelationships = ref([
  { id: 1, description: 'Single (18-70 Parent)' },
  { id: 2, description: 'Single (0-24 Sibling)' },
  { id: 3, description: 'Married (18-65 Spouse)' },
  { id: 4, description: 'Married (0-24 Children)' },
  { id: 5, description: 'Single Parent (0-24 Children)' },
])

const selectedRelationships = ref([])

const formPlacements = ref([])
const requiredDependents = [
  { id: 1, description: 'Yes' },
  { id: 0, description: 'No' },
]

const isRequiredDependent = ref(true)

// const isRequiredDependent = computed(() => {
//   // Check if the data exists and if the selected 'id' is 1 ('Yes')
//   // The '?' are optional chaining to prevent errors if the data hasn't loaded yet.
//   return parsedBenefitGroupData.value?.required_dependent?.id === 1;
// });

// If dependents are not required, it's valid.
// If they are, at least one relationship must be selected.
const relationshipsValid = computed(() => {
  if (!isRequiredDependent.value) {
    return true
  }
  return selectedRelationships.value.length > 0
})

const searchQuery = ref('')
const benefitCodeInputRef = ref(null)

const editableBenefitGroupModal = ref({})

const getInitialBenefitGroupDataState = () => ({
  benefits_group_id: null,
  benefit_type_id: null,
})

const benefitGroupData = reactive(getInitialBenefitGroupDataState())

const close = () => {
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

// Benefit Group Category Radio buttons logic
const benefitGroupCategoryForm = reactive({
  is_clothing_allowance: '0',
  is_life_insurance: '0',
  is_meal_allowance: '0',
  is_moda: '0',
  is_vacation_leave: '0', // temporary hide 'Vacation Leave' option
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
  'is_moda',
  'is_vacation_leave', // Keep this for backend compatibility
  'is_accident_insurance',
  'is_hmo_employee',
  'is_hmo_primary_dependent',
  'is_hmo_secondary_below',
  'is_hmo_secondary_up',
]

// Keys that should be displayed in the UI (excluding vacation leave)
const visibleBenefitKeys = [
  'is_clothing_allowance',
  'is_life_insurance',
  'is_meal_allowance',
  'is_moda',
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

const benefitGroupForViewEditing = ref(null)

const isParsedBenefitGroupLoading = ref(false)
// const parsedBenefitGroupData = ref(null)

const getInitialFormState = () => ({
  allowance_type: { id: null, description: '' },
  allowance_type_id: '',
  allowed_civil_status: null,
  allowed_relationships: '',
  allowed_relationships_details: [],
  benefit_type: { id: null, description: '' },
  benefit_type_id: '',
  benefits_code: '',
  benefits_group: '',
  benefits_group_id: '',
  created_by: '',
  dependent_type: { id: null, description: '' },
  dependent_type_id: '',
  dt_created: '',
  dt_updated: '',
  flexben_categories_details: [],
  flexben_category: { id: null, description: '' },
  flexben_category_id: '',
  flexben_points: [],
  form_placement: { id: null, description: '' },
  id: '',
  required_dependent: { id: null, description: '' }, // <-- Ensures this is always an object
  sort: '',
  updated_by: '',
})

// Initialize your ref with this function
const parsedBenefitGroupData = ref(getInitialFormState())

// To track unsaved changes
const initialFormState = ref(null)

const flexbenPointsColumns = ref([])

// watch(() => parsedBenefitGroupData.value.dependent_type?.id, (newId, oldId) => {
// }, { deep: true }); // Use deep watch just in case

const filteredRelationships = computed(() => {
  // Get the ID from the selected dependent type dropdown
  const selectedTypeId = parsedBenefitGroupData.value?.dependent_type?.id

  // If no type is selected, return an empty list
  if (!selectedTypeId) {
    return []
  }
  // Filter the master list from the store based on the selected ID
  return allowedRelationshipsChoices.value.filter(
    (relationship) => relationship.dependent_type_id == selectedTypeId
  )
})

const thisBenefitGroupIsHmoEmployee = ref(false)

const handleDataParser = (data, newId) => {
  benefitGroupForViewEditing.value = data

  // is_required_dependent

  let processedData = Object.fromEntries(
    Object.entries(benefitGroupForViewEditing.value).map(([key, value]) => {
      if (key === 'benefit_type' && value) {
        return [key, { id: parseInt(value.id), description: value.description }]
      }

      if (key === 'is_active') {
        return [key, value === '1']
      }

      // if (key === 'is_required_dependent') {
      //   const id = parseInt(value, 10);
      //   // Find the corresponding object from your `requiredDependents` array
      //   const dependentObject = requiredDependents.find(d => d.id === id);
      //   // Rename the key and set its value to the full object
      //   return ['required_dependent', dependentObject];
      // }

      return [key, value]
    })
  )

  // ✅ Manually add the 'id' to the processed object.
  // This is the key that makes the v-if condition in the template work correctly.
  processedData.id = newId

  // Form Placement, Flexben Category, etc.
  if (processedData.sort) {
    const currentSortValue = parseInt(processedData.sort, 10)
    if (!isNaN(currentSortValue) && currentSortValue > 0) {
      formPlacements.value = Array.from(
        { length: currentSortValue },
        (_, i) => ({ id: i + 1, description: String(i + 1) })
      )

      processedData.form_placement = {
        id: currentSortValue,
        description: String(currentSortValue),
      }
    } else {
      processedData.form_placement = null
    }
  }

  const jobPositionCategoriesFromBackend = processedData.flexben_category_id

  let finaljobPositionCategoryIDs = []

  if (jobPositionCategoriesFromBackend) {
    // Check if it's the current string format ("1,2,5")
    if (
      typeof jobPositionCategoriesFromBackend === 'string' &&
      jobPositionCategoriesFromBackend.length > 0
    ) {
      finaljobPositionCategoryIDs = jobPositionCategoriesFromBackend
        .split(',')
        .map((id) => parseInt(id.trim(), 10))
    }
    // Check if it's the future, correct array format ([1, 2, 5])
    else if (Array.isArray(jobPositionCategoriesFromBackend)) {
      finaljobPositionCategoryIDs = jobPositionCategoriesFromBackend.map((id) =>
        parseInt(id, 10)
      )
    }
  }

  selectedCategories.value = finaljobPositionCategoryIDs

  if (processedData.is_required_dependent != null) {
    const isReq = parseInt(processedData.is_required_dependent, 10)
    processedData.required_dependent = {
      id: isReq,
      description: isReq === 1 ? 'Yes' : 'No',
    }

    // if Allowance Type is Cash Allowance,
    // and since the Required dependent is disabled on this case,
    // then force return object with id of null

    if (processedData.allowance_type_id == '1') {
      processedData.required_dependent = {
        id: null,
        description: 'Not selected',
      }
    }
  } else {
    processedData.required_dependent = null
  }

  if (processedData.allowance_type_id && allowanceTypes.value.length) {
    const foundType = allowanceTypes.value.find(
      (t) => t.allowance_type_id == processedData.allowance_type_id
    )
    // Allowance Type is Cash Allowance, force return object with id of null

    if (foundType) {
      processedData.allowance_type = {
        id: foundType.allowance_type_id,
        description: foundType.description,
      }
    } else {
      // return an object like this instead of plain null,
      // the skeleton will load forever and error will keep crashing the modal
      processedData.allowance_type = { id: null, description: 'Not selected' }
    }
  } else {
    // return an object like this instead of plain null,
    // the skeleton will load forever and error will keep crashing the modal
    processedData.allowance_type = { id: null, description: 'Not selected' }
  }

  if (processedData.benefit_type_id && benefitTypes.value.length) {
    const foundType = benefitTypes.value.find(
      (t) => t.benefit_type_id == processedData.benefit_type_id
    )
    if (foundType) {
      processedData.benefit_type = {
        id: foundType.benefit_type_id,
        description: foundType.description,
      }
    } else {
      // return an object like this instead of plain null,
      // the skeleton will load forever and error will keep crashing the modal
      processedData.benefit_type = { id: null, description: 'Not selected' }
    }
  } else {
    // return an object like this instead of plain null,
    // the skeleton will load forever and error will keep crashing the modal
    processedData.benefit_type = { id: null, description: 'Not selected' }
  }

  if (processedData.dependent_type_id && dependentTypes.value.length) {
    const foundType = dependentTypes.value.find(
      (t) => t.dependent_type_id == processedData.dependent_type_id
    )

    if (foundType) {
      processedData.dependent_type = {
        id: foundType.dependent_type_id,
        description: foundType.dependent_type_id,
      }
      processedData.dependent_type = {
        id: foundType.dependent_type_id,
        description: foundType.dependent_type,
      }
    } else {
      processedData.dependent_type = { id: null, description: 'Not selected' }
    }
  } else {
    processedData.dependent_type = { id: null, description: 'Not selected' }
  }

  if (processedData) {
    const isolatedBenefitData = benefitKeys.reduce((accumulator, key) => {
      if (processedData.hasOwnProperty(key)) {
        accumulator[key] = processedData[key]
      }
      return accumulator
    }, {})
    Object.assign(benefitGroupCategoryForm, isolatedBenefitData)
  }

  const relationshipsFromBackend = processedData.allowed_relationships

  let finalRelationshipIDs = [] // Default to an empty array

  if (relationshipsFromBackend) {
    // Check if it's the current string format ("1,2,5")
    if (
      typeof relationshipsFromBackend === 'string' &&
      relationshipsFromBackend.length > 0
    ) {
      finalRelationshipIDs = relationshipsFromBackend
        .split(',')
        .map((id) => parseInt(id.trim(), 10))
    }
    // Check if it's the future, correct array format ([1, 2, 5])
    else if (Array.isArray(relationshipsFromBackend)) {
      finalRelationshipIDs = relationshipsFromBackend.map((id) =>
        parseInt(id, 10)
      )
    }
  }

  selectedRelationships.value = finalRelationshipIDs

  allowanceTypeIsCash.value = parseInt(processedData.allowance_type_id) === 1

  isRequiredDependent.value =
    parseInt(processedData.is_required_dependent) === 1

  // Finally, assign the fully processed data
  parsedBenefitGroupData.value = processedData

  // Store a deep copy of the initial state for dirty checking
  initialFormState.value = {
    parsedData: JSON.parse(JSON.stringify(parsedBenefitGroupData.value)),
    selectedCategories: [...selectedCategories.value],
    selectedRelationships: [...selectedRelationships.value],
    benefitGroupCategoryForm: JSON.parse(
      JSON.stringify(benefitGroupCategoryForm)
    ),
  }

  thisBenefitGroupIsHmoEmployee.value =
    parsedBenefitGroupData.value.is_hmo_employee === '1' ? true : false

  // add is_hmo_employee to identify what modal should be opened
  flexbenPointsData.value = parsedBenefitGroupData.value.flexben_points.map(
    (item) => ({
      flexben_points_id: item.flexben_points_id,
      description: item.description,
      amount: item.amount,
      points: item.points,
      is_default: item.is_default,
    })
  )

  // Store benefit group metadata separately
  benefitGroupMetadata.value = {
    is_required_dependent:
      parsedBenefitGroupData.value.is_required_dependent === '1' ||
      parsedBenefitGroupData.value.is_required_dependent === true,
    benefits_group_id: parsedBenefitGroupData.value.benefits_group_id,
    benefit_type_id: parsedBenefitGroupData.value.benefit_type?.id,
  }

  flexbenPointsColumns.value = generateColumnsV2(
    parsedBenefitGroupData.value.flexben_points,
    {
      // Configuration for generateColumnsV2
      include: ['description', 'amount', 'points'],
      labels: {
        description: 'Description',
        amount: 'Amount',
        points: 'Points',
      },
    }
  ) // Find the 'description' column and add the html property
  const descriptionColumn = flexbenPointsColumns.value.find(
    (col) => col.key === 'description'
  )
  if (descriptionColumn) {
    descriptionColumn.html = true
  }

  benefitGroupData.benefits_group_id = props.benefitGroupId
  benefitGroupData.benefit_type_id =
    parsedBenefitGroupData.value.benefit_type.id
}

// main entry point for this modal
watch(
  () => props.benefitGroupId,
  async (newId) => {
    // to apply skeleton
    // solve the problem of reading id undefined
    isParsedBenefitGroupLoading.value = true

    parsedBenefitGroupData.value = getInitialFormState()
    selectedRelationships.value = [] // Also clear related v-models
    initialFormState.value = null // Reset dirty check state
    selectedCategories.value = []

    try {
      if (!newId) {
        return
      }

      await Promise.all([
        sysStore.fetchAllowanceTypes(),
        sysStore.fetchDependentTypes(),
        sysStore.fetchBenefitTypes(),
        flexbenCategoryStore.fetchActiveFlexbenCategory(),
        dependentRelationshipStore.fetchDependentRelationship(),
      ])

      const res = await benefitsGroupsStore.fetchBenefitGroupById(newId)

      if (res.success && res.data) {
        handleDataParser(res.data, newId)
      } else {
        // Handle the case where the user fetch fails
        benefitGroupForViewEditing.value = null
        parsedBenefitGroupData.value = {}
      }
    } catch (error) {
      // An exception occurred while fetching benefit group data
    } finally {
      isParsedBenefitGroupLoading.value = false
    }
  },
  { immediate: true }
)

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
    id: parseInt(foundObject[targetId]),
    description: foundObject[targetDesc],
  }
}

const allowanceTypeIsCash = ref(false)

const isDependentTypePrimary = ref(false)

const flexbenPointsData = ref([])

// Metadata object to store benefit group properties
const benefitGroupMetadata = ref({
  is_required_dependent: false,
  benefits_group_id: null,
  benefit_type_id: null,
})

const selectedFlexbenPointData = ref({})

const handleDropdownChange = async (arrayRef, id, subkey) => {
  let resultObj = {}

  if (subkey == 'allowance_type') {
    if (id == 1) {
      // hide the required dependent dropdown
      isRequiredDependent.value = false
      // since the allowance type is cash allowance, revert to null
      parsedBenefitGroupData.value.required_dependent.id = null
      // also clear the dependent type dropdown
      parsedBenefitGroupData.value.dependent_type.id = null
    }

    resultObj = findElement(arrayRef, id, 'allowance_type_id')
    // fetchLastPlacementSort
    const res = await sysStore.fetchLastPlacementSort(
      parsedBenefitGroupData.value.allowance_type.id
    )

    if (res && res.data) {
      formPlacements.value = Array.from({ length: res.data }, (_, i) => ({
        id: i + 1,
        description: String(i + 1),
      }))
      parsedBenefitGroupData.value.form_placement.id = res.data
    }
  } else {
    resultObj = findElement(arrayRef, id)
  }

  if (parsedBenefitGroupData.value && parsedBenefitGroupData.value[subkey]) {
    parsedBenefitGroupData.value[subkey].description = resultObj.description

    if (subkey == 'allowance_type') {
      allowanceTypeIsCash.value =
        parseInt(parsedBenefitGroupData.value.allowance_type.id) == 1
          ? true
          : false

      const isReq = parseInt(parsedBenefitGroupData.is_required_dependent, 10)
      parsedBenefitGroupData.required_dependent = {
        id: isReq,
        description: isReq === 1 ? 'Yes' : 'No',
      }

      // if Allowance Type is Cash Allowance,
      // and since the Required dependent is disabled on this case,
      // then force return object with id of null

      if (parsedBenefitGroupData.allowance_type_id == '1') {
        parsedBenefitGroupData.required_dependent = {
          id: null,
          description: 'Not selected',
        }
      }
    }

    if (subkey == 'required_dependent') {
      isRequiredDependent.value =
        parsedBenefitGroupData.value.required_dependent.description == 'Yes'
          ? true
          : false
    }

    if (subkey == 'benefit_type') {
      benefitGroupData.benefit_type_id = id
    }

    if (subkey == 'dependent_type') {
      isDependentTypePrimary.value =
        parsedBenefitGroupData.dependent_type.id == 1 ? true : false
    }
  }

  editableBenefitGroupModal.value[subkey] = {
    id: id,
    description: resultObj.description,
  }
}

// Validation

const benefitCodeValid = computed(
  () => (parsedBenefitGroupData.value?.benefits_code?.trim() ?? '') !== ''
)
const benefitNameValid = computed(
  () => (parsedBenefitGroupData.value?.benefits_group?.trim() ?? '') !== ''
)

// Overall form validition check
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

  const parsedDataChanged =
    JSON.stringify(parsedBenefitGroupData.value) !==
    JSON.stringify(initialFormState.value.parsedData)

  const categoriesChanged =
    JSON.stringify(selectedCategories.value.sort()) !==
    JSON.stringify(initialFormState.value.selectedCategories.sort())

  const relationshipsChanged =
    JSON.stringify(selectedRelationships.value.sort()) !==
    JSON.stringify(initialFormState.value.selectedRelationships.sort())

  return parsedDataChanged || categoriesChanged || relationshipsChanged
})

const reloadBenefitGroupData = async () => {
  const updatedDataRes = await benefitsGroupsStore.fetchBenefitGroupById(
    props.benefitGroupId
  )
  if (updatedDataRes.success && updatedDataRes.data) {
    // Use your existing parser to update the component's state
    handleDataParser(updatedDataRes.data, props.benefitGroupId)
  }
}

const handleUpdate = async () => {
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
    '<span class="text-sm font-semibold">Are you sure you want to modify this benefit group?<br>This action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    try {
      const payload = {
        benefits_code: parsedBenefitGroupData.value.benefits_code,
        benefits_group: parsedBenefitGroupData.value.benefits_group,
        allowance_type_id: parsedBenefitGroupData.value.allowance_type.id,
        is_required_dependent:
          parsedBenefitGroupData.value.required_dependent.id,
        benefit_type_id: parsedBenefitGroupData.value.benefit_type.id,
        dependent_type_id:
          parsedBenefitGroupData.value.dependent_type.id ?? null,
        sort: parsedBenefitGroupData.value.form_placement.id,
        is_active: parsedBenefitGroupData.value.is_active,
        flexben_category_id: selectedCategories.value, // array version
        allowed_relationships: selectedRelationships.value,
        ...benefitGroupCategoryForm,
      }

      const res = await benefitsGroupsStore.updateBenefitGroup(
        props.benefitGroupId,
        payload
      )
      if (res.success) {
        emit('update-successful')
        await showModal(
          '<span class="text-sm font-semibold">Benefits Group Updated Successfully!</span>',
          '',
          'success',
          false,
          2000
        )
      } else {
        close()
        await showModal(
          `<span class="font-semibold">${res.error.message}</span>`,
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
    }
  } else {
    // show again the modal
    isTemporarilyHidden.value = false
  }
}

const handleDeleteFlexbenPoints = async (row) => {
  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to delete this FlexBen points?<br>This action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const res = await flexbenPointsStore.deleteFlexbenPoints(
      row.flexben_points_id
    )

    if (res.success) {
      await showModal(
        '<span class="font-semibold text-sm">Flexben Points Deleted Successfully!</span>',
        '',
        'success',
        false,
        2000
      )

      reloadBenefitGroupData()

      isTemporarilyHidden.value = false
    }
  } else {
    isTemporarilyHidden.value = false
  }
}

const isModalOpenAddNewFlexbenPoints = ref(false)

const openAddNewFlexbenPointsModal = () => {
  isTemporarilyHidden.value = true
  isModalOpenAddNewFlexbenPoints.value = true
}

const closeAddNewFlexbenPointsModal = () => {
  isModalOpenAddNewFlexbenPoints.value = false
  isTemporarilyHidden.value = false
}

const handleCreateFlexbenPointSuccess = async () => {
  reloadBenefitGroupData()
  closeAddNewFlexbenPointsModal()
}

const isModalOpenUpdateFlexbenPoints = ref(false)

const isModalOpenAddPointsToLimits = ref(false)

const openAddPointsToLimitsModal = () => {
  isTemporarilyHidden.value = true
  isModalOpenAddPointsToLimits.value = true
}

const closeAddPointsToLimitsModal = async () => {
  isModalOpenAddPointsToLimits.value = false
  isTemporarilyHidden.value = false

  const res = await benefitsGroupsStore.fetchBenefitGroupById(
    props.benefitGroupId
  )

  handleDataParser(res.data, props.benefitGroupId)
}

const handleEdit = (row) => {
  // update the props for update of flexben points
  selectedFlexbenPointData.value = {
    ...row,
    ...benefitGroupMetadata.value, // Include metadata in the selected data
  }

  isTemporarilyHidden.value = true

  if (thisBenefitGroupIsHmoEmployee.value) {
    openAddPointsToLimitsModal()
  } else {
    isModalOpenUpdateFlexbenPoints.value = true
  }
}

const closeUpdateFlexbenPointsModal = () => {
  isTemporarilyHidden.value = false
  isModalOpenUpdateFlexbenPoints.value = false
}

const handleUpdateFlexbenPointSuccess = async () => {
  const res = await benefitsGroupsStore.fetchBenefitGroupById(
    props.benefitGroupId
  )

  handleDataParser(res.data, props.benefitGroupId)
  closeUpdateFlexbenPointsModal()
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

onMounted(async () => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'
  // moved to watch() since watch() is set to immediate:true
  await benefitsGroupsStore.populateAllowedRelationships()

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

const cancel = async () => {
  // If the form has no changes, just close it.
  if (!isFormDirty.value) {
    close()
    return
  }

  isTemporarilyHidden.value = true

  const confirmed = await showModal(
    '<span class="text-sm font-semibold">Are you sure you want to stop editing this Benefit group?<br>Your information will not be saved.</span>',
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
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 w-11/12 max-w-4xl my-8 max-h-[90vh] flex flex-col"
    >
      <div
        id="view-benefit-group-header"
        class="flex justify-between items-center mb-2"
      >
        <div
          v-if="!isParsedBenefitGroupLoading && parsedBenefitGroupData.id"
          class="flex flex-col"
        >
          <div class="font-semibold dark:text-white text-sm">
            Benefit group information
          </div>
          <div class="text-gray-600 text-xs">
            Review the information and ensure it's up to date.
          </div>
        </div>
        <div v-else class="flex items-center mt-4">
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

      <div class="overflow-y-auto flex-grow pr-2">
        <div
          v-if="!isParsedBenefitGroupLoading && parsedBenefitGroupData.id"
          id="view-benefit-group-form-content"
        >
          <div class="flex gap-2">
            <InputWithFloatingLabel
              ref="benefitCodeInputRef"
              class="mt-2 flex"
              v-model="parsedBenefitGroupData.benefits_code"
              :fieldLabel="'Benefit Code'"
              :fieldValidation="benefitCodeValid"
            />
            <InputWithFloatingLabel
              class="mt-2 flex-1"
              v-model="parsedBenefitGroupData.benefits_group"
              :fieldLabel="'Benefit Name'"
              :fieldValidation="benefitNameValid"
            />
          </div>
          <div class="mt-4 flex gap-2">
            <DropdownSelect
              class="flex-1"
              label="Allowance Type"
              v-model="parsedBenefitGroupData.allowance_type.id"
              @change="
                () =>
                  handleDropdownChange(
                    allowanceTypes,
                    parsedBenefitGroupData.allowance_type.id,
                    'allowance_type'
                  )
              "
              :options="allowanceTypes"
              :optionValue="'allowance_type_id'"
            />
            <DropdownSelect
              class="flex-1"
              label="Required Dependent"
              v-model="parsedBenefitGroupData.required_dependent.id"
              @change="
                () =>
                  handleDropdownChange(
                    requiredDependents,
                    parsedBenefitGroupData.required_dependent.id,
                    'required_dependent'
                  )
              "
              :options="requiredDependents"
              :disabled="allowanceTypeIsCash"
            />
            <DropdownSelect
              class="flex-1"
              label="Benefit Type"
              v-model="parsedBenefitGroupData.benefit_type.id"
              @change="
                () =>
                  handleDropdownChange(
                    benefitTypes,
                    parsedBenefitGroupData.benefit_type.id,
                    'benefit_type'
                  )
              "
              :options="benefitTypes"
              :optionValue="'benefit_type_id'"
            />
          </div>
          <div class="mt-4 flex gap-2">
            <DropdownSelect
              v-if="isRequiredDependent"
              class="flex-1"
              label="Dependent Type"
              v-model="parsedBenefitGroupData.dependent_type.id"
              @change="
                () =>
                  handleDropdownChange(
                    dependentTypes,
                    parsedBenefitGroupData.dependent_type.id,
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
              v-model="parsedBenefitGroupData.form_placement.id"
              @change="
                () =>
                  handleDropdownChange(
                    formPlacements,
                    parsedBenefitGroupData.form_placement.id,
                    'form_placement'
                  )
              "
              :options="formPlacements"
            />
            <CheckToggleAndLabel
              class="flex-1"
              v-model="parsedBenefitGroupData.is_active"
              :toggle="true"
              :labelDetail="'Toggle to activate group'"
            />
          </div>
          <div class="relative mt-2">
            <div>
              <label
                class="absolute left-2 -top-2 text-xs text-gray-600 bg-white dark:bg-gray-800 dark:text-white rounded-md px-1"
              >
                Job Position Category
              </label>
            </div>
            <div
              class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 px-3 py-3 border rounded-lg"
              :class="{
                'border-red-500': !categoriesValid,
                'border-gray-300 dark:border-gray-700': categoriesValid,
              }"
            >
              <div
                v-for="category in activeFlexbenCategories"
                :key="category.flexben_category_id"
                class="flex items-center"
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

          <div class="relative mt-3" v-if="shouldShowBenefitCategory">
            <div>
              <label
                class="absolute left-2 -top-2 text-xs text-gray-600 bg-white dark:bg-gray-800 dark:text-white rounded-md px-1"
              >
                Benefit Group Category
              </label>
            </div>
            <div
              v-if="allowanceTypeIsCash"
              class="grid grid-cols-3 gap-4 mb-4 px-3 py-3 border border-gray-300 rounded-lg dark:border-gray-700"
            >
              <div
                class="flex items-center"
                v-for="key in visibleBenefitKeys.slice(0, 5)"
                :key="key"
              >
                <input
                  :id="'radio-' + key"
                  type="radio"
                  :value="key"
                  name="benefit-group"
                  class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                  :checked="selectedBenefit === key"
                  @click="handleRadioClick(key)"
                />
                <label
                  :for="'radio-' + key"
                  class="ms-2 text-sm text-gray-800 dark:text-white whitespace-nowrap"
                >
                  {{
                    key
                      .replace('is_', '')
                      .replace(/_/g, ' ')
                      .replace(/\b\w/g, (l) => l.toUpperCase())
                  }}
                </label>
              </div>
            </div>

            <div
              v-else
              class="flex items-center gap-4 mb-4 px-3 py-3 border border-gray-300 rounded-lg dark:border-gray-700"
            >
              <div v-if="!isRequiredDependent" class="flex items-center">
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

          <div class="relative mt-3" v-if="isRequiredDependent">
            <div>
              <label
                class="absolute left-2 -top-2 text-xs text-gray-600 bg-white dark:bg-gray-800 dark:text-white rounded-md px-1"
              >
                Allowed Relationship
              </label>
            </div>
            <div
              class="mb-4 grid grid-cols-2 gap-x-4 gap-y-2 p-3 border rounded-lg border-gray-300 dark:border-gray-700"
              v-if="filteredRelationships.length > 0"
            >
              <div
                v-for="relationship in filteredRelationships"
                :key="relationship.dependent_policy_id"
              >
                <div class="flex items-center">
                  <input
                    :id="'relationship-' + relationship.dependent_policy_id"
                    type="checkbox"
                    :value="relationship.dependent_policy_id"
                    v-model="selectedRelationships"
                    class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500"
                  />
                  <label
                    :for="'relationship-' + relationship.dependent_policy_id"
                    class="ms-2 text-sm text-gray-800 whitespace-nowrap dark:text-white"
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
        <div v-else>
          <ComponentsGroupSkeletonLoader />
        </div>

        <div
          id="view-benefit-group-add-new-flexben-points-form-content"
          class="px-3 py-3 border border-gray-300 rounded-lg dark:border-gray-700"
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
              :label="'Add New Flexben Points'"
              @click="openAddNewFlexbenPointsModal"
            />
          </div>
          <div class="overflow-y-auto">
            <DataTable
              :rows="flexbenPointsData"
              :cols="flexbenPointsColumns"
              :search="searchQuery"
              :inlineBadge="'Point'"
              :hasActions="true"
              :actions="['edit', 'delete']"
              @edit-row="handleEdit"
              @delete-row="handleDeleteFlexbenPoints"
            />
          </div>
        </div>
      </div>

      <div id="add-benefit-buttons-group" class="mt-4">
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
            :label="'Update'"
            @click="handleUpdate"
          />
        </div>
      </div>
    </div>
    <!-- <div v-else class="flex items-center justify-center p-16">
        <LogoProcessStats 
            :screenReaderText="'Loading...'"
        />
      </div> -->
    <Teleport to="body">
      <AddNewFlexbenPoints
        v-if="isModalOpenAddNewFlexbenPoints"
        :benefitGroupData="benefitGroupData"
        @close="closeAddNewFlexbenPointsModal"
        @create-successful="handleCreateFlexbenPointSuccess"
      />
      <UpdateFlexbenPoints
        v-if="isModalOpenUpdateFlexbenPoints"
        :flexbenPointsData="selectedFlexbenPointData"
        @close="closeUpdateFlexbenPointsModal"
        @update-successful="handleUpdateFlexbenPointSuccess"
      />
      <PointLimitations
        v-if="isModalOpenAddPointsToLimits"
        :flexbenPointsData="selectedFlexbenPointData"
        @close="closeAddPointsToLimitsModal"
        @update-successful="handleUpdateFlexbenPointSuccess"
      />
    </Teleport>
  </div>
</template>
