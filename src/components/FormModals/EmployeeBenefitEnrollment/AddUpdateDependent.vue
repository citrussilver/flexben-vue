<script setup>
import {
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onUnmounted,
  unref,
  nextTick,
} from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import DatePicker from '@/components/DatePicker.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import {
  findElement,
  findByDescription,
  formatNumber,
} from '@/utils/helpers.js'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { civilStatuses } = storeToRefs(sysStore)

import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore'
const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()

import { usePolicyStore } from '@/stores/policyStore.js'
const policyStore = usePolicyStore()
const { policies } = storeToRefs(policyStore)

const props = defineProps({
  isEdit: {
    type: Boolean,
    default: false, // Default to false (disabled)
  },
  dependentData: {
    type: Object,
    default: {
      id: null,
      description: '',
    },
  },
})

const emit = defineEmits([
  'close',
  'create-successful',
  'update-successful',
  'draft-status',
])

const close = () => {
  emit('close')
  // Restore scrolling when modal closes
  document.documentElement.style.overflow = ''
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

// TODO: remove after confirmed from backend
const genders = [
  { id: 1, description: 'Male' },
  { id: 2, description: 'Female' },
]

// To track unsaved changes
const initialFormState = ref(null)

const dependentForm = ref({
  first_name: '',
  middle_name: '',
  lastName: '',
  gender: {
    id: null,
    description: '',
  },
  birthdate: '',
  occupation: '',
  civil_status: {
    id: null,
    description: '',
  },
  dependent_relationship: {
    id: null,
    description: '',
  },
  filteredPoints: [],
  selectedPoint: null, // Will be { mbl_plan: string, points: number } or null
})

// const dependentForm = reactive(getInitialdependentFormState());

const civil_statuses = ref([])

// Filter civil statuses to exclude 'Widow' when gender is 'Male'
const filteredCivilStatuses = computed(() => {
  return civil_statuses.value.filter((status) => status.is_active == '1')
})

const handleMblChange = async (
  arrayRef,
  newId,
  subkey,
  optionValue = 'id',
  optionLabel = 'description'
) => {
  const selectedObject = unref(arrayRef).find(
    (item) => item[optionValue] === newId
  )

  if (!selectedObject) {
    return
  }

  // Get the summary - handle both property name variations
  const summary =
    props.dependentData.flexpoints_summary ||
    props.dependentData.flex_points_summary

  if (!summary) {
    return
  }

  const newPoints = Number(selectedObject.points) || 0
  const currentUsedPoints = Number(summary.used_flex_points) || 0
  const totalAvailable = Number(summary.total_available_flexben_points) || 0
  const currentExcessPoints = Number(summary.excess_flex_points) || 0

  // When editing, subtract the original points of this dependent to get the "used points without this dependent"
  const usedPointsWithoutCurrentDependent = props.isEdit
    ? currentUsedPoints - originalPoints.value
    : currentUsedPoints

  // Check if adding the new points would exceed the total available
  // OR if we're already in excess (excessFlexPoints > 0)
  const wouldExceed =
    usedPointsWithoutCurrentDependent + newPoints > totalAvailable ||
    currentExcessPoints > 0

  if (wouldExceed) {
    isTemporarilyHidden.value = true

    const confirmed = await showModal(
      '<span class="text-sm font-semibold">Insufficient Flexible Benefits Credits!</span>',
      `Using this MBL exceeds your points. By proceeding, you confirm your consent to salary deduction for excess points for the year ${props.dependentData.flexben_year}.`,
      '',
      true,
      2000,
      ['No', 'Yes']
    )

    isTemporarilyHidden.value = false

    // If the user cancels, restore the original selection
    if (!confirmed) {
      // Restore the previous value using the tracked previousSelectedPointsValue
      // The watcher has already stored the previous value before the change
      if (
        previousSelectedPointsValue.value !== null &&
        previousSelectedPointsValue.value !== undefined
      ) {
        isRestoringValue.value = true
        selectedPointsValue.value = previousSelectedPointsValue.value
        // Use nextTick to ensure the reactive update is applied
        await nextTick()
        isRestoringValue.value = false
      } else {
        // Fallback: if previous value not tracked, set to null
        selectedPointsValue.value = null
      }
      return // Exit the function, preventing the selection
    } else {
      // User confirmed, so we ensure the selection is applied.
      selectedPointsValue.value = selectedObject.flexben_points_id
    }
  }
}

const handleDropdownChange = (
  arrayRef,
  newId,
  subkey,
  optionValue = 'id',
  optionLabel = 'description'
) => {
  const selectedObject = findElement({
    arrayRef: arrayRef,
    paramId: newId,
    targetId: optionValue,
    targetDesc: optionLabel,
  })

  if (dependentForm.value && dependentForm.value[subkey]) {
    dependentForm.value[subkey] = selectedObject
  }
}

const handleDataParser = (data) => {
  // Find the relationship object from the policies list
  // Check if data has relationship property, otherwise use the relationship from dependent_relationship
  const relationshipValue =
    data.relationship ||
    data.dependent_relationship?.relationship ||
    data.dependent_relationship?.description ||
    ''

  // Try to find by relationship string first
  let relationshipObj = filteredPolicies.value.find(
    (p) => p.relationship === relationshipValue
  )

  // If not found, try by dependent_relationship_id
  if (!relationshipObj && data.dependent_relationship_id) {
    relationshipObj = filteredPolicies.value.find(
      (p) => p.dependent_relationship_id == data.dependent_relationship_id
    )
  }

  // If still not found, try in the full policies list (fallback)
  if (!relationshipObj && relationshipValue) {
    relationshipObj = policies.value.find(
      (p) =>
        p.relationship === relationshipValue &&
        parseInt(p.dependent_type_id) == dependentTypeId.value
    )
    if (relationshipObj) {
      relationshipObj = {
        ...relationshipObj,
        description: relationshipObj.relationship,
      }
    }
  }

  // Final fallback
  if (!relationshipObj) {
    relationshipObj = {
      dependent_relationship_id: data.dependent_relationship_id || null,
      relationship: relationshipValue,
    }
  }

  // Find the gender object
  const genderObj = findByDescription(genders, data.gender) || {
    id: null,
    description: data.gender,
  }

  // Find the civil status object
  // Handle multiple possible formats: string, object with description, object with civil_status property, or object with id
  let civilStatusValue = null
  let civilStatusId = null

  // First, check if we have a civil_status_id directly
  if (data.civil_status_id) {
    civilStatusId = data.civil_status_id
  }

  if (typeof data.civil_status === 'string') {
    // If it's a string, use it directly
    civilStatusValue = data.civil_status
  } else if (data.civil_status && typeof data.civil_status === 'object') {
    // If it's an object, try different property names
    civilStatusId = civilStatusId || data.civil_status.id || null
    civilStatusValue =
      data.civil_status.civil_status ||
      data.civil_status.description ||
      data.civil_status.civil_status_description ||
      ''
  }

  // Find matching civil status from the list - try by ID first, then by description
  // Use local filtered array first, fallback to global store if local is empty
  const civilStatusList =
    civil_statuses.value.length > 0
      ? civil_statuses.value
      : civilStatuses.value.filter((status) => status.is_active == '1')

  let civilStatusObj = null
  if (civilStatusId && civilStatusList.length > 0) {
    civilStatusObj = civilStatusList.find(
      (cs) => String(cs.id) === String(civilStatusId)
    )
  }

  // If not found by ID, try by description
  if (!civilStatusObj && civilStatusValue && civilStatusList.length > 0) {
    civilStatusObj = civilStatusList.find(
      (cs) =>
        cs.civil_status &&
        cs.civil_status.toLowerCase() === civilStatusValue.toLowerCase()
    )
  }

  // If still not found, create a fallback object
  if (!civilStatusObj) {
    civilStatusObj = {
      id: civilStatusId || null,
      civil_status: civilStatusValue || '',
    }
  }

  // Find the matching points option and create selectedPoint object with mbl_plan and points
  let selectedPointValue = null
  if (data.flexben_points_id && pointsDetailsOptions.value.length > 0) {
    const flexbenPointsId = data.flexben_points_id
    const matchingOption = pointsDetailsOptions.value.find(
      (option) =>
        String(option.flexben_points_id) === String(flexbenPointsId) ||
        String(option.id) === String(flexbenPointsId)
    )
    if (matchingOption && matchingOption.points !== undefined) {
      selectedPointValue = {
        mbl_plan: matchingOption.description || '',
        points: matchingOption.points,
      }
    }
  } else if (
    data.flexben_points !== undefined &&
    data.flexben_points !== null
  ) {
    // If flexben_points (the actual points value) is provided directly,
    // try to find the exact matching option to ensure type consistency
    const pointsValue = parseFloat(data.flexben_points)
    if (pointsDetailsOptions.value.length > 0) {
      // Find the option with matching points value (handle floating point precision)
      const matchingOption = pointsDetailsOptions.value.find((option) => {
        const optionPoints = parseFloat(option.points)
        return Math.abs(optionPoints - pointsValue) < 0.0001 // Handle floating point comparison
      })
      if (matchingOption && matchingOption.points !== undefined) {
        selectedPointValue = {
          mbl_plan: matchingOption.description || '',
          points: matchingOption.points,
        }
      } else {
        // If no exact match found, use the provided value with mbl_plan from data if available
        selectedPointValue = {
          mbl_plan: data.mbl_plan || '',
          points: pointsValue,
        }
      }
    } else {
      // If options not loaded yet, use the provided value with mbl_plan from data if available
      selectedPointValue = {
        mbl_plan: data.mbl_plan || '',
        points: pointsValue,
      }
    }
  } else if (data.selectedPoint) {
    // Handle if selectedPoint is already an object
    if (typeof data.selectedPoint === 'object' && data.selectedPoint !== null) {
      selectedPointValue = {
        mbl_plan: data.selectedPoint.mbl_plan || '',
        points: parseFloat(data.selectedPoint.points) || 0,
      }
    } else {
      // Try to match with options if available
      const pointsValue = parseFloat(data.selectedPoint)
      if (pointsDetailsOptions.value.length > 0) {
        const matchingOption = pointsDetailsOptions.value.find((option) => {
          const optionPoints = parseFloat(option.points)
          return Math.abs(optionPoints - pointsValue) < 0.0001
        })
        if (matchingOption && matchingOption.points !== undefined) {
          selectedPointValue = {
            mbl_plan: matchingOption.description || '',
            points: matchingOption.points,
          }
        } else {
          selectedPointValue = {
            mbl_plan: data.mbl_plan || '',
            points: pointsValue,
          }
        }
      } else {
        selectedPointValue = {
          mbl_plan: data.mbl_plan || '',
          points: pointsValue,
        }
      }
    }
  }

  dependentForm.value = {
    first_name: data.first_name || '',
    middle_name: data.middle_name || '',
    // The incoming prop seems to be `full_name`, but the form uses first/middle/last.
    // Let's assume `lastName` is part of the full name or needs to be derived.
    // For now, I'll use `last_name` if it exists, otherwise, we might need to adjust.
    // The form has `lastName`, but the payload uses `last_name`. Let's stick to the form's `lastName`.
    lastName: data.last_name || '', // Assuming `last_name` comes from the data
    birthdate: data.birthdate || '',
    occupation: data.occupation || '',
    dependent_relationship: {
      id: relationshipObj.dependent_relationship_id,
      description: relationshipObj.relationship,
    },
    gender: {
      id: genderObj.id,
      description: genderObj.description,
    },
    civil_status: {
      id: civilStatusObj.id,
      description: civilStatusObj.civil_status,
    },
    // Also map the full name if it's needed elsewhere, though the form fields are separate
    full_name: data.full_name || '',
    // Carry over other important IDs
    id: data.id,
    benefits_group_id: data.benefits_group_id,
    filteredPoints: data.filteredPoints || [],
    selectedPoint: selectedPointValue,
  }

  // Clear 'Widow' civil status if gender is 'Male'
  if (
    (dependentForm.value.gender?.id === 1 ||
      dependentForm.value.gender?.description === 'Male') &&
    (dependentForm.value.civil_status?.description?.toLowerCase() === 'widow' ||
      dependentForm.value.civil_status?.civil_status?.toLowerCase() === 'widow')
  ) {
    dependentForm.value.civil_status = {
      id: null,
      description: '',
    }
  }
}

const filteredPolicies = ref([])

const filterByAllowedRelationships = ref([])

// Track original points when editing to correctly calculate excess
const originalPoints = ref(0)

const dependentTypeId = computed(() => {
  return props.dependentData?.policy?.includes('PRIMARY') ? 1 : 2
})

const calculatedAge = computed(() => {
  if (!dependentForm.value.birthdate) {
    return null
  }

  const birthdate = new Date(dependentForm.value.birthdate)
  const today = new Date()

  // Check if birthdate is valid
  if (isNaN(birthdate.getTime())) {
    return null
  }

  let age = today.getFullYear() - birthdate.getFullYear()
  const monthDiff = today.getMonth() - birthdate.getMonth()

  // Adjust age if birthday hasn't occurred this year
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birthdate.getDate())
  ) {
    age--
  }

  return age
})

const pointsDetailsOptions = ref([])

const formattedPointsOptions = computed(() => {
  return pointsDetailsOptions.value.map((point) => ({
    ...point,
    formattedDescription: `${point.description} - ${formatNumber(point.points)} pts`,
  }))
})

// Track the previous selectedPointsValue to restore on cancel
const previousSelectedPointsValue = ref(null)
// Flag to prevent watcher from updating during restoration
const isRestoringValue = ref(false)

// Computed property for the points value to use with v-model
const selectedPointsValue = computed({
  get() {
    // Find the option that matches the current selectedPoint's points value
    const currentPointValue = dependentForm.value.selectedPoint?.points
    if (currentPointValue === null || currentPointValue === undefined)
      return null

    const matchingOption = formattedPointsOptions.value.find(
      (option) =>
        Math.abs(parseFloat(option.points) - parseFloat(currentPointValue)) <
        0.0001
    )
    return matchingOption ? matchingOption.flexben_points_id : null
  },
  set(value) {
    // 'value' is the flexben_points_id from the dropdown
    const selectedOption = formattedPointsOptions.value.find(
      (option) => option.flexben_points_id === value
    )

    if (selectedOption) {
      dependentForm.value.selectedPoint = {
        mbl_plan: selectedOption.description || '',
        points: selectedOption.points,
      }
    } else {
      dependentForm.value.selectedPoint = null
    }
  },
})

// Watch selectedPointsValue to track the previous value for restoration
watch(
  () => selectedPointsValue.value,
  (newValue, oldValue) => {
    // Don't update if we're in the middle of restoring a value
    if (isRestoringValue.value) {
      return
    }
    // Store the previous value before it changes
    if (oldValue !== undefined && oldValue !== null) {
      previousSelectedPointsValue.value = oldValue
    }
  }
)

// Watch for pointsDetailsOptions changes to ensure selectedPoint matches an available option
watch(
  () => pointsDetailsOptions.value,
  (newOptions) => {
    // Only sync if in edit mode and we have a selectedPoint value
    if (
      props.isEdit &&
      dependentForm.value.selectedPoint !== null &&
      dependentForm.value.selectedPoint !== undefined &&
      newOptions.length > 0
    ) {
      // Handle both object and number formats for backward compatibility
      const currentPoints =
        typeof dependentForm.value.selectedPoint === 'object'
          ? parseFloat(dependentForm.value.selectedPoint?.points)
          : parseFloat(dependentForm.value.selectedPoint)

      // Find the exact matching option to ensure type consistency
      const matchingOption = newOptions.find((option) => {
        const optionPoints = parseFloat(option.points)
        return Math.abs(optionPoints - currentPoints) < 0.0001
      })
      if (matchingOption && matchingOption.points !== undefined) {
        // Update to the exact object structure from options to ensure match
        dependentForm.value.selectedPoint = {
          mbl_plan: matchingOption.description || '',
          points: matchingOption.points,
        }
        // Initialize previousSelectedPointsValue with the current value
        previousSelectedPointsValue.value = matchingOption.flexben_points_id
      }
    }

    // Initialize previousSelectedPointsValue if not already set and we have a selectedPoint
    if (
      previousSelectedPointsValue.value === null &&
      dependentForm.value.selectedPoint !== null &&
      dependentForm.value.selectedPoint !== undefined
    ) {
      const currentValue = selectedPointsValue.value
      if (currentValue !== null && currentValue !== undefined) {
        previousSelectedPointsValue.value = currentValue
      }
    }

    // Capture a deep copy of the initial state for dirty checking AFTER data is set
    initialFormState.value = {
      form: JSON.parse(JSON.stringify(dependentForm.value)),
    }
  },
  { deep: true }
)

watch(
  () => props.dependentData,
  async (newObject) => {
    try {
      if (!newObject) {
        return
      }

      await Promise.all([
        policyStore.fetchPolicies(),
        sysStore.fetchCivilStatuses(),
      ])

      const allowedRelationships = newObject.allowed_relationships
        ? newObject.allowed_relationships.split(',').map((s) => s.trim())
        : []

      // Get the employee's civil_status_id for filtering (principal policy holder)
      const employeeCivilStatusId = newObject.employee_civil_status?.id || null

      // In edit mode, we also need to get the dependent's current relationship
      // to ensure it's included in the filtered list even if it doesn't match employee's civil status
      let dependentRelationshipId = null
      if (props.isEdit) {
        dependentRelationshipId =
          newObject.dependent_relationship_id ||
          newObject.dependent_relationship?.id ||
          null
      }

      // Filter policies based on employee's civil status (principal policy holder)
      filterByAllowedRelationships.value = policies.value
        .filter(
          (item) =>
            parseInt(item.dependent_type_id) == dependentTypeId.value &&
            allowedRelationships.includes(item.dependent_policy_id) &&
            (employeeCivilStatusId
              ? item.civil_status_id == employeeCivilStatusId
              : true)
        )
        .map((p) => ({ ...p, description: p.relationship }))

      // In edit mode, if the dependent's current relationship is not in the filtered list,
      // add it to ensure it's available in the dropdown
      if (props.isEdit && dependentRelationshipId) {
        const dependentRelationshipInList =
          filterByAllowedRelationships.value.find(
            (p) => p.dependent_relationship_id == dependentRelationshipId
          )
        if (!dependentRelationshipInList) {
          // Find the relationship in the full policies list and add it
          const fullRelationship = policies.value.find(
            (p) =>
              p.dependent_relationship_id == dependentRelationshipId &&
              parseInt(p.dependent_type_id) == dependentTypeId.value &&
              allowedRelationships.includes(p.dependent_policy_id)
          )
          if (fullRelationship) {
            filterByAllowedRelationships.value.push({
              ...fullRelationship,
              description: fullRelationship.relationship,
            })
          }
        }
      }

      filteredPolicies.value = filterByAllowedRelationships.value

      // updated filter based from the civil status of principal policy holder

      if (!props.isEdit) {
        filteredPolicies.value = filterByAllowedRelationships.value.filter(
          (item) =>
            employeeCivilStatusId
              ? item.civil_status_id == employeeCivilStatusId
              : true
        )
        // Initialize filteredPoints from props when adding a new dependent
        if (
          newObject.filteredPoints &&
          Array.isArray(newObject.filteredPoints)
        ) {
          dependentForm.value.filteredPoints = newObject.filteredPoints
        }
      }

      // Get all unique civil_status_ids from the filtered policies that are for primary dependents
      const uniqueCivilStatusIds = [
        ...new Set(filteredPolicies.value.map((p) => p.civil_status_id)),
      ]

      // Map the unique IDs to the full civil status objects from the global store
      // civil_statuses.value = civilStatuses.value.filter((status) =>
      //   uniqueCivilStatusIds.includes(String(status.id))
      // )

      const payload = {
        lu_benefits_group_id: newObject.lu_benefits_group_id,
        lu_flexben_points_id: newObject.selected_parent_hmo_benefit.id,
        benefits_group_id: newObject.benefits_group_id,
      }

      const res =
        await employeeFlexbenFormStore.fetchFlexbenPointsDetails(payload)

      if (res.success) {
        pointsDetailsOptions.value = res.data.data
      }

      // Populate civil_statuses from the global store and filter active ones
      civil_statuses.value = civilStatuses.value.filter(
        (status) => status.is_active == '1'
      )

      // Parse data first if in edit mode (after civil_statuses is populated)
      if (props.isEdit) {
        handleDataParser(props.dependentData)
        // Store the original points for correct excess calculation during edit
        originalPoints.value = Number(newObject.flexben_points) || 0
      }

      // In edit mode, ensure the current civil status from the dependent is correctly matched
      if (props.isEdit && dependentForm.value.civil_status) {
        const currentCivilStatusObj = dependentForm.value.civil_status
        const currentDescription =
          currentCivilStatusObj.description ||
          currentCivilStatusObj.civil_status ||
          ''

        // Try to find the civil status by description (case-insensitive)
        const civilStatusInList = civil_statuses.value.find(
          (status) =>
            status.civil_status &&
            status.civil_status.toLowerCase() ===
              currentDescription.toLowerCase()
        )

        // Only update if we found a match and it's different from what we have
        if (civilStatusInList) {
          // Update to ensure we have the correct ID and description
          if (
            civilStatusInList.id !== currentCivilStatusObj.id ||
            civilStatusInList.civil_status !== currentDescription
          ) {
            dependentForm.value.civil_status = {
              id: civilStatusInList.id,
              description: civilStatusInList.civil_status,
            }
          }
        }
        // If not found, keep the current value (it might be inactive but still valid for display)
      }
    } catch (error) {
      // Error filtering policies
    }
  },
  { immediate: true }
)

const handleAddUpdatePrimaryDependent = async () => {
  // Validate required fields
  const missingFields = []

  // not included daw as per original specs pero if in the future maglagay, we can reuse this
  // const isAgeValid = await validateAgeIfReady()
  // if (!isAgeValid) {
  //   return
  // }

  if (!dependentForm.value.selectedPoint) {
    missingFields.push('Points')
  }

  if (!dependentForm.value.dependent_relationship?.id) {
    missingFields.push('Relationship')
  }

  if (
    !dependentForm.value.first_name ||
    !dependentForm.value.first_name.trim()
  ) {
    missingFields.push('First Name')
  }

  if (!dependentForm.value.lastName || !dependentForm.value.lastName.trim()) {
    missingFields.push('Last Name')
  }

  if (!dependentForm.value.gender?.id) {
    missingFields.push('Gender')
  }

  if (!dependentForm.value.birthdate) {
    missingFields.push('Birthdate')
  }

  if (
    !dependentForm.value.occupation ||
    !dependentForm.value.occupation.trim()
  ) {
    missingFields.push('Occupation')
  }

  if (!dependentForm.value.civil_status?.id) {
    missingFields.push('Civil Status')
  }

  isTemporarilyHidden.value = true

  // If any fields are missing, show validation modal and return
  if (missingFields.length > 0) {
    const missingFieldsList = missingFields
      .map((field) => `• ${field}`)
      .join('<br/>')
    await showModal(
      `<span class="text-sm font-semibold">Please fill in the required field(s)</span>`,
      `<span class="text-sm">${missingFieldsList}</span>`,
      '',
      false,
      2000,
      ''
    )
    isTemporarilyHidden.value = false
    return
  }

  const confirmed = await showModal(
    '<span class="text-sm font-semibold">Are you sure that all details of this dependent are all correct?</span>',
    '',
    'warning',
    true,
    2000,
    ''
  )

  if (confirmed) {
    // Construct full_name from first_name, middle_name, and lastName
    const full_name = [
      dependentForm.value.first_name,
      dependentForm.value.middle_name,
      dependentForm.value.lastName,
    ]
      .filter((name) => name && name.trim())
      .join(' ')

    const payload = {
      dependent_relationship_id: dependentForm.value.dependent_relationship.id, // get from filteredPolicies, find more details on how to identify if Parents or Siblings
      first_name: dependentForm.value.first_name,
      middle_name: dependentForm.value.middle_name,
      last_name: dependentForm.value.lastName,
      full_name: full_name, // Include full_name in the payload
      gender: dependentForm.value.gender.description,
      birthdate: dependentForm.value.birthdate,
      occupation: dependentForm.value.occupation,
      civil_status_id: dependentForm.value.civil_status.id,
      benefits_group_id: parseInt(props.dependentData.benefits_group_id),
      flexben_points: dependentForm.value.selectedPoint
        ? parseFloat(dependentForm.value.selectedPoint.points)
        : null,
      mbl_plan: dependentForm.value.selectedPoint?.mbl_plan
        ? String(dependentForm.value.selectedPoint.mbl_plan)
            .replace(/,/g, '')
            .replace(/MBL/gi, '')
            .trim()
        : null,
    }

    let res = {
      success: false,
    }

    if (props.isEdit) {
      res = await employeeFlexbenFormStore.updateDependent(
        dependentForm.value.id,
        payload
      )
    } else {
      res = await employeeFlexbenFormStore.createDependent(payload)
    }

    // if (props.dependentData?.form_status_id == 1) {
    //   emit('draft-status')
    // }

    if (res.success) {
      // Include the benefits_group_id in the emitted data
      // The API response structure may vary, so we need to handle different possible structures
      let dependentsData = []

      // Check if the response has the expected structure
      if (res.data && res.data.reset_div && res.data.reset_div.dependents) {
        dependentsData = res.data.reset_div.dependents
      } else if (res.data && res.data.dependents) {
        dependentsData = res.data.dependents
      } else if (Array.isArray(res.data)) {
        dependentsData = res.data
      } else if (res.data && res.data.data && Array.isArray(res.data.data)) {
        dependentsData = res.data.data
      } else {
        // If we can't find dependents in the response, create a single dependent from the form data
        dependentsData = [
          {
            id: dependentForm.value.id || Date.now(), // Use existing ID or generate a temporary one
            first_name: dependentForm.value.first_name,
            middle_name: dependentForm.value.middle_name,
            last_name: dependentForm.value.lastName,
            full_name: full_name, // Include full_name in the dependent data
            gender: dependentForm.value.gender.description,
            birthdate: dependentForm.value.birthdate,
            occupation: dependentForm.value.occupation,
            flexben_points:
              dependentForm.value.selectedPoint?.points ||
              dependentForm.value.selectedPoint,
            civil_status: dependentForm.value.civil_status,
            dependent_relationship: dependentForm.value.dependent_relationship,
            benefits_group_id: parseInt(props.dependentData.benefits_group_id),
          },
        ]
      }

      const dependentDataWithGroupId = {
        dependents: dependentsData,
        benefits_group_id: parseInt(props.dependentData.benefits_group_id),
        lu_flexben_points_id: parseInt(
          props.dependentData.lu_flexben_points_id
        ),
      }

      emit('update-successful', dependentDataWithGroupId)
      close()
    } else {
      // close()
      await showModal(
        `<span class="text-sm font-semibold">${res?.error?.message}</span>`,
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

// Helper function to check if all required fields for age validation are present
const hasAllRequiredFieldsForAgeValidation = () => {
  const birthdate = dependentForm.value?.birthdate
  const relationshipId = dependentForm.value?.dependent_relationship?.id
  const civilStatusId = dependentForm.value?.civil_status?.id

  // Check if birthdate is valid and complete
  if (!birthdate || !/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) {
    return false
  }

  // Validate that it's a real date
  const dateObj = new Date(birthdate)
  if (isNaN(dateObj.getTime())) {
    return false
  }

  // Check if we have relationship and civil status
  if (!relationshipId || !civilStatusId) {
    return false
  }

  return true
}

// Find the matched policy based on current form values
const findMatchedPolicy = () => {
  const relationshipId = dependentForm.value?.dependent_relationship?.id
  const civilStatusId = dependentForm.value?.civil_status?.id

  if (!relationshipId || !civilStatusId) {
    return null
  }

  // we can expect we'll get more than one match here, so use filter() is recommended here
  const policyMatches = policies.value.filter(
    (item) =>
      parseInt(item.dependent_type_id) == dependentTypeId.value &&
      item.dependent_relationship_id == relationshipId &&
      item.civil_status_id == civilStatusId
  )

  let matchedPolicy = null

  // since we only need to get only one, find() is recommended here
  matchedPolicy = policyMatches.find(
    (item) =>
      calculatedAge.value >= item.age_min && calculatedAge.value <= item.age_max
  )

  if (matchedPolicy) {
    matchedPolicy.description = matchedPolicy.relationship
  }

  // if still nothing matches, the initial value null will be passed
  // it means there's no match on the second layer of filtering
  // we will rely on backend validation after here

  return matchedPolicy
}

// Validate age against policy requirements
const validateAgeIfReady = async () => {
  // Wait for next tick to ensure v-model has updated
  await nextTick()

  // Check if all required fields are present
  if (!hasAllRequiredFieldsForAgeValidation()) {
    return true // Allow submission if fields aren't ready yet
  }

  // Find the matched policy
  const matchedPolicy = findMatchedPolicy()
  if (!matchedPolicy) {
    return true // Allow submission if no policy matched
  }

  // Validate age
  if (calculatedAge.value === null) {
    return true // Allow submission if age can't be calculated
  }

  const ageMin = parseInt(matchedPolicy.age_min)
  const ageMax = parseInt(matchedPolicy.age_max)
  const isAgeValid =
    calculatedAge.value >= ageMin && calculatedAge.value <= ageMax

  // Show error if age is invalid
  if (!isAgeValid) {
    await showModal(
      `<span class="text-sm font-semibold">Age is not valid. Age must be between ${matchedPolicy.age_min} and ${matchedPolicy.age_max}</span>`,
      '',
      'error',
      false,
      2000
    )
    return false
  }

  return true // Age is valid
}

// const handleBirthdateChange = async () => {
//   await validateAgeIfReady()
// }

// const handleCivilStatusChange = async () => {
//   await validateAgeIfReady()
// }

// Watch for gender changes and clear civil_status if it's 'Widow' when gender is 'Male'
watch(
  () => [
    dependentForm.value.gender?.id,
    dependentForm.value.gender?.description,
  ],
  () => {
    if (
      dependentForm.value.gender?.id === 1 ||
      dependentForm.value.gender?.description === 'Male'
    ) {
      const currentCivilStatus =
        dependentForm.value.civil_status?.description ||
        dependentForm.value.civil_status?.civil_status
      if (currentCivilStatus && currentCivilStatus.toLowerCase() === 'widow') {
        dependentForm.value.civil_status = {
          id: null,
          description: '',
        }
      }
    }
  }
)

const isFormDirty = computed(() => {
  if (!initialFormState.value) {
    return false // Form hasn't loaded yet
  }

  // Compare the rest of the form fields
  const formChanged =
    JSON.stringify(dependentForm.value) !==
    JSON.stringify(initialFormState.value.form)

  return formChanged
})

const firstNameInputRef = ref(null)

onMounted(async () => {
  await Promise.all([
    policyStore.fetchPolicies(),
    sysStore.fetchCivilStatuses(),
  ])

  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'

  // Focus on first name input when modal opens
  await nextTick()
  if (firstNameInputRef.value?.focus) {
    firstNameInputRef.value.focus()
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
      <div
        id="add-primary-dependent-header"
        class="flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-xs">
            {{ isEdit ? 'Update' : 'Add' }}
            {{ dependentTypeId === 1 ? 'Primary' : 'Secondary' }} Dependent
          </div>
          <div class="text-gray-600 text-xs">
            Please ensure that all details provided are correct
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

      <div id="add-primary-dependent-form-content">
        <div class="flex flex-col gap-2">
          <DropdownSelect
            class="mt-2"
            label="MBL Plan"
            v-model="selectedPointsValue"
            @change="
              (newValue) =>
                handleMblChange(
                  formattedPointsOptions,
                  newValue,
                  'description',
                  'flexben_points_id',
                  'description'
                )
            "
            :isSelectLabelBold="true"
            :options="formattedPointsOptions"
            :optionLabel="'formattedDescription'"
            :optionValue="'flexben_points_id'"
          />

          <DropdownSelect
            class="mt-2"
            label="Relationship"
            v-model="dependentForm.dependent_relationship.id"
            @change="
              (newId) =>
                handleDropdownChange(
                  filteredPolicies,
                  newId,
                  'dependent_relationship',
                  'dependent_relationship_id',
                  'description'
                )
            "
            :options="filteredPolicies"
            :optionLabel="'relationship'"
            :optionValue="'dependent_relationship_id'"
          />
          <InputWithFloatingLabel
            ref="firstNameInputRef"
            class="mt-2"
            v-model="dependentForm.first_name"
            :fieldLabel="'First Name'"
          />
          <InputWithFloatingLabel
            class="mt-2"
            v-model="dependentForm.middle_name"
            :fieldLabel="'Middle Name'"
            :isRequired="false"
          />
          <InputWithFloatingLabel
            class="mt-2"
            v-model="dependentForm.lastName"
            :fieldLabel="'Last Name'"
          />
          <DropdownSelect
            class="mt-2"
            label="Gender"
            v-model="dependentForm.gender.id"
            @change="
              (newId) =>
                handleDropdownChange(
                  genders,
                  newId,
                  'gender',
                  'id',
                  'description'
                )
            "
            :options="genders"
            :optionValue="'id'"
          />
          <div class="flex gap-2">
            <DatePicker
              class="mt-2"
              v-model="dependentForm.birthdate"
              label="Birthdate"
            />
            <InputWithFloatingLabel
              class="mt-2"
              v-model="calculatedAge"
              :isAge="true"
              :fieldLabel="'Age'"
              :disabled="true"
              :isRequired="false"
              autofocus
            />
          </div>
          <InputWithFloatingLabel
            class="mt-2"
            v-model="dependentForm.occupation"
            :fieldLabel="'Occupation'"
            autofocus
          />
          <DropdownSelect
            class="mt-2"
            label="Civil Status"
            v-model="dependentForm.civil_status.id"
            @change="
              (newId) => {
                handleDropdownChange(
                  filteredCivilStatuses,
                  newId,
                  'civil_status',
                  'id',
                  'civil_status'
                )
              }
            "
            :options="filteredCivilStatuses"
            :optionLabel="'civil_status'"
            :optionValue="'id'"
          />
        </div>
      </div>

      <div id="add-primary-dependent-buttons-group" class="mt-3">
        <div class="flex gap-2">
          <AnimatedFormButton
            class="flex-1"
            :bgColor="'bg-transparent'"
            :label="'Cancel'"
            :textColor="'text-gray-600'"
            @click="cancel"
          />
          <AnimatedFormButton
            class="flex-1"
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="`${isEdit ? 'Update' : 'Add'}`"
            @click="handleAddUpdatePrimaryDependent"
          />
        </div>
      </div>
    </div>
  </div>
</template>
<style></style>
