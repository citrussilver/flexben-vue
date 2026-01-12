<script setup>
import {
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  inject,
  nextTick,
} from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import InteractiveInputWithFloatingLabel from '@/components/InteractiveInputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import Tabs from '@/flowbite/Tabs.vue'
import EnrollmentBenefitTabs from '@/components/Forms/BenefitEnrollmentForms/EnrollmentBenefitTabs.vue'
import CheckToggleAndLabel from '@/components/CheckToggleAndLabel.vue'
import AllowanceGroup from '@/components/Forms/BenefitEnrollmentForms/AllowanceGroup.vue'
import MedicalBenefits from '@/components/Forms/BenefitEnrollmentForms/MedicalBenefits.vue'
import DataTable from '@/components/DataTable.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import UpdateCivilStatus from '@/components/FormModals/EmployeeBenefitEnrollment/UpdateCivilStatus.vue'
import UpdateCoverageType from '@/components/FormModals/EmployeeBenefitEnrollment/UpdateCoverageType.vue'
import AddUpdateDependent from '@/components/FormModals/EmployeeBenefitEnrollment/AddUpdateDependent.vue'
import EnrollmentSummary from '@/components/FormModals/EmployeeBenefitEnrollment/EnrollmentSummary.vue'
import SubmittedEnrollmentFormPDF from '@/components/FormModals/EmployeeBenefitEnrollment/SubmittedEnrollmentFormPDF.vue'
import PreviewEnrollmentPDF from '@/components/FormModals/EmployeeBenefitEnrollment/PreviewEnrollmentPDF.vue'
import EnrollmentHeader from '@/components/EnrollmentHeader.vue'
import AnimatedButton from '@/components/Buttons/AnimatedButton.vue'

import { findElement, replaceSpacesWithUnderscores } from '@/utils/helpers.js'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useToast } from '@/composables/useToast'
const { handleShowToast } = useToast()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { civilStatuses } = storeToRefs(sysStore)

import { useAuthStore } from '@/stores/authStore.js'
const authStore = useAuthStore()
const { isFirstLogin, user, oLogin } = storeToRefs(authStore)

import { useUserStore } from '@/stores/userStore.js'
const userStore = useUserStore()

import { useProfileStore } from '@/stores/profileStore'
const profileStore = useProfileStore()

import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore'
const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()
const { employeeFlexbenForms } = storeToRefs(employeeFlexbenFormStore)

import { useBenefitsGroupsStore } from '@/stores/benefitsGroupsStore.js'
const benefitsGroupStore = useBenefitsGroupsStore()

import { useHistoryStore } from '@/stores/historyStore.js'
const historyStore = useHistoryStore()
const { historyData, historyDataMapped, isHistoryLoading } =
  storeToRefs(historyStore)

import { useUserGuideStore } from '@/stores/userGuideStore'
const userGuideStore = useUserGuideStore()

import { benefitsEnrollmentFormTour } from '@/config/tours.js'

// User Guide Components
import UserGuide from '@/components/UserGuide/UserGuide.vue'

// User Guide Composable
import { useUserGuide } from '@/composables/useUserGuide'

const openPrivacyStatement = inject('openPrivacyStatement')

const personnelInformation = ref({})

// Use a reactive object to store keys for each DataTable in MedicalBenefits.
// This allows us to reload a specific dependent list.
const medicalDataTableKeys = reactive({})

const flexPointsSummary = ref({})

const coverageTypes = [
  { id: 1, description: 'With dependent' },
  { id: 2, description: 'Without dependent' },
]

const activeTab = ref('cash-allowances')
const tabItems = ref([
  {
    id: 'cash-allowances',
    label: 'Cash Allowances',
  },
  {
    id: 'medical-benefits',
    label: 'Medical Benefits',
  },
])

// / --- MOCK DATA  ---
const employeeBenefitsEnrollmentForm = ref({
  // add the data structure first because it errors due to the data will be fetched from api
  employee_flexben_form_id: 0,
  employee_num: '',
  full_name: '',
  gender: '',
  civil_status: { id: null, description: '' },
  cost_center: '',
  coverage_type: '',
  flexben_year: '',
  is_active: '',
  total_available_flexben_points: 0,
  points_equivalent_to_peso: 0.0,
  preview_used_flex_points: 0.0,
  used_flex_points: 0.0,
  unused_flex_points: 0.0,
  excess_flex_points: 0.0,
  excess_points_php_equiv: 0.0,
  convertion_rate: 0,
})

const cashAllowancesData = ref([]) // holds the structure from the backend
const selectedCashAllowances = reactive({}) // holds the user's selections, e.g., { laundry_allowance: 'php_3600' }

// A computed property to pre-filter allowances that are valid for rendering.
// This keeps the template logic clean.
const renderableCashAllowances = computed(() => {
  if (!Array.isArray(cashAllowancesData.value)) return []
  // Only include allowances that have a non-empty 'options' array.
  return cashAllowancesData.value.filter(
    (allowance) =>
      Array.isArray(allowance.points) && allowance.points.length > 0
  )
})

const renderableMedicalBenefits = computed(() => {
  if (!Array.isArray(medicalBenefitsData.value)) return []
  // Only include allowances that have a non-empty 'options' array.
  return medicalBenefitsData.value.filter(
    (allowance) =>
      Array.isArray(allowance.points) && allowance.points.length > 0
  )
})

// Sum of used points across Cash Allowances
const totalUsedPointsCash = computed(() => {
  let total = 0
  const selectedCount = Object.keys(selectedCashAllowances).filter(
    (key) => selectedCashAllowances[key] !== 'none'
  ).length

  for (const allowanceKey in selectedCashAllowances) {
    const selectedOptionKey = selectedCashAllowances[allowanceKey]

    // If the selection for this group is 'none', skip it.
    if (selectedOptionKey === 'none') {
      continue
    }

    const allowanceGroup = cashAllowancesData.value.find(
      (a) => a.id === allowanceKey
    )
    if (allowanceGroup) {
      const selectedOption = allowanceGroup.points?.find(
        (o) => o.id === selectedOptionKey
      )
      if (selectedOption) {
        total += Number(selectedOption.points) || 0
      }
    }
  }

  // DEBUG: Log cash allowances calculation
  // if (process.env.NODE_ENV === 'development') {
  //   console.log('💰 Cash Allowances Points Calculation:', {
  //     total,
  //     selectedCount,
  //     totalAllowances: cashAllowancesData.value?.length || 0
  //   })
  // }

  return total
})

const medicalBenefitsData = ref([]) // holds the structure from the backend
const selectedMedicalBenefitsData = reactive({}) // holds the user's selections

const filteredMedicalBenefitDataWDependent = ref({})

// Sum of used points across Medical Benefits
const totalUsedPointsMedical = computed(() => {
  let total = 0
  let selectedOptionsTotal = 0
  let dependentsTotal = 0
  const isWithoutDependent =
    employeeBenefitsEnrollmentForm.value.coverage_type.description ===
    'Without dependent'

  // 1. Calculate points from selected medical benefit options
  for (const benefitKey in selectedMedicalBenefitsData) {
    const selectedOptionKey = selectedMedicalBenefitsData[benefitKey]

    // Skip if selection is 'none' or invalid
    if (!selectedOptionKey || selectedOptionKey === 'none') {
      continue
    }

    // Convert both IDs to strings for comparison to avoid type mismatch
    // benefitKey is always a string (from object keys), but a.id might be a number
    const benefitGroup = renderableMedicalBenefits.value.find(
      (a) => String(a.id) === String(benefitKey)
    )
    if (benefitGroup) {
      // If coverage is 'Without dependent', skip any dependent-related policies.
      if (
        isWithoutDependent &&
        (benefitGroup.policy === 'PRIMARY DEPENDENT' ||
          benefitGroup.policy === 'SECONDARY DEPENDENT')
      ) {
        continue
      }
      // Convert both IDs to strings for comparison
      const selectedOption = benefitGroup.points.find(
        (o) => String(o.id) === String(selectedOptionKey)
      )
      if (selectedOption) {
        const points = Number(selectedOption.points) || 0
        selectedOptionsTotal += points
        total += points
      }
    }
  }

  // 2. Add points from all dependents' flexben_points
  if (Array.isArray(medicalBenefitsData.value)) {
    medicalBenefitsData.value.forEach((benefit) => {
      // If coverage is 'Without dependent', skip any dependent-related policies.
      if (
        isWithoutDependent &&
        (benefit.policy === 'PRIMARY DEPENDENT' ||
          benefit.policy === 'SECONDARY DEPENDENT')
      ) {
        return
      }

      // Sum flexben_points from all dependents in this benefit
      if (Array.isArray(benefit.dependents) && benefit.dependents.length > 0) {
        benefit.dependents.forEach((dependent) => {
          const dependentPoints = parseFloat(dependent.flexben_points) || 0
          dependentsTotal += dependentPoints
          total += dependentPoints
        })
      }
    })
  }

  // DEBUG: Log medical benefits calculation
  // if (process.env.NODE_ENV === 'development') {
  //   console.log('🏥 Medical Benefits Points Calculation:', {
  //     selectedOptionsTotal,
  //     dependentsTotal,
  //     total,
  //     isWithoutDependent,
  //     dependentsCount: medicalBenefitsData.value?.reduce((count, benefit) => {
  //       return count + (Array.isArray(benefit.dependents) ? benefit.dependents.length : 0)
  //     }, 0) || 0
  //   })
  // }

  return total
})

const sortField = ref(null)
const sortOrder = ref('asc')

const getSortedDependents = (dependents) => {
  if (!Array.isArray(dependents)) return []
  if (!sortField.value) return dependents

  return [...dependents].sort((a, b) => {
    const fieldA = String(a[sortField.value] ?? '').toLowerCase()
    const fieldB = String(b[sortField.value] ?? '').toLowerCase()
    return sortOrder.value === 'asc'
      ? fieldA.localeCompare(fieldB)
      : fieldB.localeCompare(fieldA)
  })
}

// Helper function to calculate used points from dependents for a specific benefit
const getUsedPointsFromDependents = (dependents) => {
  if (!Array.isArray(dependents) || dependents.length === 0) return 0
  return dependents.reduce((sum, dependent) => {
    const points = parseFloat(dependent.flexben_points) || 0
    return sum + points
  }, 0)
}

// Helper function to check if a benefit has dependents (checks all possible locations)
const benefitHasDependents = (benefit) => {
  if (!benefit) return false

  // Check all possible locations where dependents might be stored
  const dependentsArray =
    benefit.dependents ||
    benefit.dependents_data ||
    (benefit.dependents_data?.dependents
      ? benefit.dependents_data.dependents
      : null)

  return Array.isArray(dependentsArray) && dependentsArray.length > 0
}

// Combined total used points (as number for calculations)
const totalUsedPointsRaw = computed(
  () => totalUsedPointsCash.value + totalUsedPointsMedical.value
)

// Formatted version for display (string)
const totalUsedPoints = computed(() => totalUsedPointsRaw.value.toFixed(2))

const excessFlexPoints = computed(() => {
  const total =
    parseFloat(
      employeeBenefitsEnrollmentForm.value.total_available_flexben_points
    ) || 0
  const used =
    parseFloat(employeeBenefitsEnrollmentForm.value.used_flex_points) || 0

  const excess = used - total > 0 ? used - total : 0

  // DEBUG: Log excess flex points calculation
  // if (process.env.NODE_ENV === 'development') {
  //   console.group('🔍 Excess Flex Points Calculation')
  //   console.log('Total Available:', total)
  //   console.log('Used Points:', used)
  //   console.log('Excess Points:', excess)
  //   console.log('Used Points Type:', typeof used, 'Value:', employeeBenefitsEnrollmentForm.value.used_flex_points)
  //   console.log('Total Available Type:', typeof total, 'Value:', employeeBenefitsEnrollmentForm.value.total_available_flexben_points)
  //   console.log('Computed Total Used (Raw):', totalUsedPointsRaw.value)
  //   console.log('Computed Total Used (Formatted):', totalUsedPoints.value)
  //   console.log('Cash Allowances Total:', totalUsedPointsCash.value)
  //   console.log('Medical Benefits Total:', totalUsedPointsMedical.value)

  //   // Check if there's a mismatch
  //   if (Math.abs(used - totalUsedPointsRaw.value) > 0.01) {
  //     console.warn('⚠️ MISMATCH: used_flex_points does not match computed totalUsedPoints!')
  //     console.warn('Difference:', Math.abs(used - totalUsedPointsRaw.value))
  //   }

  //   if (excess === 0 && used > total) {
  //     console.warn('⚠️ WARNING: Excess is 0 but used > total. This should not happen!')
  //   }

  //   console.groupEnd()
  // }

  return excess
})

const totalMedicalPremium = computed(() => {
  const medicalPoints = totalUsedPointsMedical.value

  // totalMedicalPremium just returns the medical points
  // The unusedFlexPoints computed property handles the subtraction
  return medicalPoints
})

/**
 * Computed property: Calculate adjusted excess flex points
 *
 * This calculates excess flex points based on what the user sees in the UI (previewUsedFlexPoints).
 * The rule is simple:
 * - Excess = 0 if Preview Used Flex < Total Flex
 * - Excess > 0 if Preview Used Flex >= Total Flex
 *
 * STRATEGY:
 * We use `previewUsedFlexPoints` for the initial comparison because it matches what the user sees.
 * However, when calculating the actual excess amount, we need to account for:
 *
 * 1. When using salary deduction:
 *    - previewUsedFlexPoints excludes medical premium
 *    - If previewUsedFlexPoints < total: excess = 0
 *    - If previewUsedFlexPoints >= total: excess = (previewUsedFlexPoints + medicalPremium) - total
 *
 * 2. When using unused flex points:
 *    - previewUsedFlexPoints includes everything (but may be capped at total)
 *    - If previewUsedFlexPoints < total: excess = 0
 *    - If previewUsedFlexPoints >= total (capped): excess = totalUsedPointsRaw - total
 *
 * Excess points represent the amount that will be deducted from the employee's salary.
 */
const adjustedExcessFlexPoints = computed(() => {
  const totalAvailable =
    parseFloat(
      employeeBenefitsEnrollmentForm.value.total_available_flexben_points
    ) || 0

  // Use previewUsedFlexPoints for initial comparison (what user sees in UI)
  const previewUsed = previewUsedFlexPoints.value

  const isUsingUnusedFlexPoints = useUnusedFlexPointsForMedicalBenefits.value
  const medicalPremium = totalMedicalPremium.value
  const actualUsedFlexPoints =
    parseFloat(employeeBenefitsEnrollmentForm.value.used_flex_points) || 0
  const totalUsedPointsRawValue = totalUsedPointsRaw.value

  // Debug logs
  // console.log(
  //   `[adjustedExcessFlexPoints] useUnusedFlexPointsForMedicalBenefits:`,
  //   isUsingUnusedFlexPoints
  // )
  // console.log(`[adjustedExcessFlexPoints] totalAvailable:`, totalAvailable)
  // console.log(
  //   `[adjustedExcessFlexPoints] previewUsedFlexPoints (for comparison):`,
  //   previewUsed
  // )
  // console.log(
  //   `[adjustedExcessFlexPoints] actualUsedFlexPoints (used_flex_points):`,
  //   actualUsedFlexPoints
  // )
  // console.log(
  //   `[adjustedExcessFlexPoints] totalUsedPointsRaw:`,
  //   totalUsedPointsRawValue
  // )
  // console.log(
  //   `[adjustedExcessFlexPoints] unusedFlexPoints:`,
  //   unusedFlexPoints.value
  // )
  // console.log(`[adjustedExcessFlexPoints] totalMedicalPremium:`, medicalPremium)

  let excess = 0

  // First check: If previewUsedFlexPoints < total, no excess
  if (previewUsed < totalAvailable) {
    // console.log(
    //   `[adjustedExcessFlexPoints] Preview Used (${previewUsed}) < Total (${totalAvailable}), excess = 0`
    // )
    excess = 0
  } else {
    // Preview used >= total, calculate actual excess
    if (isUsingUnusedFlexPoints) {
      // When using unused flex points: previewUsed may be capped at total
      // Use totalUsedPointsRaw to get the actual excess
      excess = totalUsedPointsRawValue - totalAvailable
      // console.log(
      //   `[adjustedExcessFlexPoints] Using unused flex points - Preview Used (${previewUsed}) >= Total (${totalAvailable})`
      // )
      // console.log(
      //   `[adjustedExcessFlexPoints] Total Used Raw (${totalUsedPointsRawValue}) - Total (${totalAvailable}) = Excess (${excess})`
      // )
    } else {
      // When using salary deduction: previewUsed excludes medical premium
      // Add medical premium back to calculate total excess
      const totalUsedWithMedical = previewUsed + medicalPremium
      excess = totalUsedWithMedical - totalAvailable
      // console.log(
      //   `[adjustedExcessFlexPoints] Using salary deduction - Preview Used (${previewUsed}) >= Total (${totalAvailable})`
      // )
      // console.log(
      //   `[adjustedExcessFlexPoints] Preview Used (${previewUsed}) + Medical Premium (${medicalPremium}) = Total Used (${totalUsedWithMedical})`
      // )
      // console.log(
      //   `[adjustedExcessFlexPoints] Total Used (${totalUsedWithMedical}) - Total (${totalAvailable}) = Excess (${excess})`
      // )
    }
  }

  // Ensure excess is non-negative (excess can't be negative)
  const finalExcess = excess > 0 ? parseFloat(excess) : 0

  // console.log(`[adjustedExcessFlexPoints] calculated excess:`, excess)
  // console.log(`[adjustedExcessFlexPoints] final excess:`, finalExcess)

  return finalExcess
})

// keeps track the answer of user if they want to use
// total medical premium instead of unused flex points
// const useUnusedFlexPointsForMedicalBenefits = ref(false)

const useUnusedFlexPointsForMedicalBenefits = computed(() => {
  return employeeBenefitsEnrollmentForm.value.is_deduct_unused == 1
    ? true
    : false
})

const unusedFlexPoints = computed(() => {
  const total =
    parseFloat(
      employeeBenefitsEnrollmentForm.value.total_available_flexben_points
    ) || 0
  const used =
    parseFloat(employeeBenefitsEnrollmentForm.value.used_flex_points) || 0
  const medicalPremium = totalUsedPointsMedical.value

  // Base unused flex points calculation
  const baseUnused = total - used

  // When useUnusedFlexPointsForMedicalBenefits is true, deduct medical premium from unused flex points
  // This shows the remaining unused points after allocating unused points to cover medical benefits
  // Note: Since 'used' already includes medicalPremium, we're effectively showing:
  // (total - used) - medicalPremium = total - used - medicalPremium
  // This represents: "unused points minus what we allocated to medical"

  if (useUnusedFlexPointsForMedicalBenefits.value && medicalPremium > 0) {
    const adjustedUnused = baseUnused
    return Math.max(0, adjustedUnused)
  } else {
    // user will be allowed to change tabs
    // and the modal will show everytime they click the "Medical Benefits" tab
    // therefore, we should return it

    const adjustedUnused = baseUnused + medicalPremium
    return Math.max(0, adjustedUnused)
  }
})

const pointsEquivalentToPeso = computed(() => {
  // const excess = excessFlexPoints.value || 0
  const excess = adjustedExcessFlexPoints.value || 0
  const rate = employeeBenefitsEnrollmentForm.value.convertion_rate || 0
  return excess * rate
})

// Preview used flex points: mirrors used_flex_points but shows capped value if it exceeds total_available_flexben_points
const previewUsedFlexPoints = computed(() => {
  const totalAvailable =
    parseFloat(
      employeeBenefitsEnrollmentForm.value.total_available_flexben_points
    ) || 0

  // salary deduction
  if (!useUnusedFlexPointsForMedicalBenefits.value) {
    // In salary deduction mode: previewUsedFlexPoints = cash allowances only (excludes medical)
    // This is what gets displayed as "Used Flex Points" while medical is shown separately
    // However, if the total (cash + medical) exceeds available, cap the preview at available
    const cashAllowancesOnly =
      totalUsedPointsRaw.value - totalMedicalPremium.value
    const totalUsed = totalUsedPointsRaw.value

    // console.log(`[previewUsedFlexPoints] Salary Deduction Mode:`)
    // console.log(
    //   `[previewUsedFlexPoints] totalUsedPointsRaw:`,
    //   totalUsedPointsRaw.value
    // )
    // console.log(
    //   `[previewUsedFlexPoints] totalMedicalPremium:`,
    //   totalMedicalPremium.value
    // )
    // console.log(
    //   `[previewUsedFlexPoints] cashAllowancesOnly (raw):`,
    //   cashAllowancesOnly
    // )
    // console.log(
    //   `[previewUsedFlexPoints] totalUsed (cash + medical):`,
    //   totalUsed
    // )
    // console.log(`[previewUsedFlexPoints] totalAvailable:`, totalAvailable)

    // If total (cash + medical) exceeds available, cap the preview at available
    // This shows the user that they've exceeded their limit
    if (totalUsed > totalAvailable) {
      // console.log(
      //   `[previewUsedFlexPoints] Total exceeds available, capping preview at:`,
      //   totalAvailable
      // )
      return totalAvailable
    }

    // Otherwise, show cash allowances only (medical is shown separately)
    // But still cap at total available if cash alone exceeds total
    if (cashAllowancesOnly > totalAvailable) {
      // console.log(
      //   `[previewUsedFlexPoints] Cash exceeds available, capping at:`,
      //   totalAvailable
      // )
      return totalAvailable
    } else {
      // console.log(
      //   `[previewUsedFlexPoints] Returning cashAllowancesOnly:`,
      //   cashAllowancesOnly
      // )
      return cashAllowancesOnly
    }
  } else {
    // When using unused flex points: previewUsedFlexPoints = all used points (cash + medical)
    // console.log(`[previewUsedFlexPoints] Unused Flex Points Mode:`)
    // console.log(
    //   `[previewUsedFlexPoints] totalUsedPointsRaw:`,
    //   totalUsedPointsRaw.value
    // )
    // console.log(`[previewUsedFlexPoints] totalAvailable:`, totalAvailable)

    // Cap at total available if total used exceeds total
    if (totalUsedPointsRaw.value > totalAvailable) {
      // console.log(
      //   `[previewUsedFlexPoints] Capping at totalAvailable:`,
      //   totalAvailable
      // )
      return totalAvailable
    } else {
      // console.log(
      //   `[previewUsedFlexPoints] Returning totalUsedPointsRaw:`,
      //   totalUsedPointsRaw.value
      // )
      return totalUsedPointsRaw.value
    }
  }
})

// Computed property that checks if user currently has excess flex points
// Returns true if used points exceed available points and user is not enrolled
const hasExcessFlexPoints = computed(() => {
  if (isEnrolled.value) {
    return false // If enrolled, never show the warning
  }

  const total =
    parseFloat(
      employeeBenefitsEnrollmentForm.value.total_available_flexben_points
    ) || 0
  const used =
    parseFloat(employeeBenefitsEnrollmentForm.value.used_flex_points) || 0

  return used > total
})

// Computed property that returns a function to check if adding points would exceed available points
// Usage: wouldExceedFlexPoints(pointsToAdd, currentPointsForGroup)
// Returns true if adding the points would exceed total available points and user is not enrolled
//
// IMPORTANT: Uses previewUsedFlexPoints (what user sees in UI) instead of totalUsedPointsRaw
// to ensure the warning matches what the user sees. This prevents confusion when:
// - previewUsedFlexPoints shows 48,600 (less than total)
// - but totalUsedPointsRaw is 63,496 (more than total)
// The modal should only show when previewUsedFlexPoints + new points > total
const wouldExceedFlexPoints = computed(() => {
  return (pointsToAdd, currentPointsForGroup = 0) => {
    if (isEnrolled.value) {
      return false // If enrolled, never show the warning
    }

    // Use previewUsedFlexPoints (what user sees) instead of totalUsedPointsRaw
    // This ensures the warning matches what's displayed to the user
    const previewUsed = previewUsedFlexPoints.value
    const totalAvailablePoints =
      parseFloat(
        employeeBenefitsEnrollmentForm.value.total_available_flexben_points
      ) || 0

    // Calculate: (current preview used - current group points) + new points
    // This gives us what the preview would show after the selection
    const currentUsedPointsExcludingGroup = previewUsed - currentPointsForGroup
    const newPreviewUsed = currentUsedPointsExcludingGroup + pointsToAdd

    // console.log(`[wouldExceedFlexPoints] previewUsed:`, previewUsed)
    // console.log(
    //   `[wouldExceedFlexPoints] currentPointsForGroup:`,
    //   currentPointsForGroup
    // )
    // console.log(`[wouldExceedFlexPoints] pointsToAdd:`, pointsToAdd)
    // console.log(
    //   `[wouldExceedFlexPoints] currentUsedPointsExcludingGroup:`,
    //   currentUsedPointsExcludingGroup
    // )
    // console.log(`[wouldExceedFlexPoints] newPreviewUsed:`, newPreviewUsed)
    // console.log(
    //   `[wouldExceedFlexPoints] totalAvailablePoints:`,
    //   totalAvailablePoints
    // )
    // console.log(
    //   `[wouldExceedFlexPoints] wouldExceed:`,
    //   newPreviewUsed > totalAvailablePoints
    // )

    return newPreviewUsed > totalAvailablePoints
  }
})

const selectedBenefitGroups = computed(() => {
  const selections = []

  // 1. Process selected Cash Allowances
  for (const benefitId in selectedCashAllowances) {
    const selectedPointId = selectedCashAllowances[benefitId]
    if (selectedPointId !== 'none') {
      const benefitGroup = cashAllowancesData.value.find(
        (b) => b.id === benefitId
      )
      const pointInfo = benefitGroup?.points.find(
        (p) => p.id === selectedPointId
      )

      if (benefitGroup && pointInfo) {
        selections.push({
          benefits_group_id: benefitGroup.id,
          flexben_points_id: pointInfo.id,
          points: String(pointInfo.points),
        })
      }
    }
  }

  // 2. Process selected Medical Benefits
  for (const medBenefitId in selectedMedicalBenefitsData) {
    const selectedPointId = selectedMedicalBenefitsData[medBenefitId]
    if (selectedPointId !== 'none') {
      const benefitGroup = medicalBenefitsData.value.find(
        (b) => b.id === medBenefitId
      )
      const pointInfo = benefitGroup?.points.find(
        (p) => p.id === selectedPointId
      )

      if (benefitGroup && pointInfo) {
        selections.push({
          benefits_group_id: benefitGroup.id,
          flexben_points_id: pointInfo.id,
          points: String(pointInfo.points),
        })
      }
    }
  }

  return selections
})

// Keep the form's used_flex_points in sync with the computed total
watch(
  totalUsedPointsRaw,
  (newTotal) => {
    if (employeeBenefitsEnrollmentForm.value) {
      const formattedTotal = Number(newTotal.toFixed(2))
      const previousValue =
        employeeBenefitsEnrollmentForm.value.used_flex_points

      // DEBUG: Log when used_flex_points is updated
      // if (process.env.NODE_ENV === 'development') {
      //   console.log('📊 Updating used_flex_points:', {
      //     previous: previousValue,
      //     new: formattedTotal,
      //     raw: newTotal,
      //     difference: Math.abs(parseFloat(previousValue) - formattedTotal)
      //   })
      // }

      employeeBenefitsEnrollmentForm.value.used_flex_points = formattedTotal
    }
  },
  { immediate: true }
)

// Keep the form's unused_flex_points in sync with the computed total
watch(
  unusedFlexPoints,
  (newTotal) => {
    if (employeeBenefitsEnrollmentForm.value) {
      employeeBenefitsEnrollmentForm.value.unused_flex_points = newTotal
    }
  },
  { immediate: true }
)

// Keep the form's excess_flex_points in sync with the computed total
// Keep the form's excess_flex_points in sync with the computed total
watch(
  excessFlexPoints,
  (newTotal) => {
    if (employeeBenefitsEnrollmentForm.value) {
      employeeBenefitsEnrollmentForm.value.excess_flex_points = newTotal
    }
  },
  { immediate: true }
)

watch(
  adjustedExcessFlexPoints,
  (newTotal) => {
    if (employeeBenefitsEnrollmentForm.value) {
      employeeBenefitsEnrollmentForm.value.excess_flex_points = newTotal
    }
  },
  { immediate: true }
)

const handleMedicalBenefitsUpdate = (newBenefits) => {
  // The 'newBenefits' event payload is the complete, updated array.
  if (Array.isArray(newBenefits)) {
    medicalBenefitsData.value = newBenefits
  }
}

const dependentData = ref({})

// Add / Edit

const isModalOpenAddUpdateDependent = ref(false)
const isEditAddUpdateDependent = ref(false)

const selectedBenefitGroupId = ref([])

const medicalBenefitsIsRequiredDependentIDs = ref([])

const openAddUpdateDependent = async (medBenefit) => {
  selectedBenefitGroupId.value.push(medBenefit.id)

  isEditAddUpdateDependent.value = false

  // if (hasExcessFlexPoints.value) {
  //   const confirmed = await showModal(
  //     '<span class="text-sm font-semibold">Insufficient Flexible Benefits Credits!</span>',
  //     `By proceeding, you confirm your consent to salary deduction for excess points for the year ${employeeBenefitsEnrollmentForm.value.flexben_year}.`,
  //     '',
  //     true,
  //     2000
  //   )

  //   // If the user cancels, do not proceed with the selection
  //   if (!confirmed) {
  //     return // Exit the function, preventing the selection
  //   }
  // }

  // Add new needs the benefit group id
  // Include the selected HMO point for filtering dependent benefit options
  dependentData.value = {
    form_status_id: employeeBenefitsEnrollmentForm.value.form_status_id,
    flexben_year: employeeBenefitsEnrollmentForm.value.flexben_year,
    employee_civil_status: employeeBenefitsEnrollmentForm.value.civil_status,
    // lu_benefits_group_id: selectedHmoBenefit.id,
    lu_benefits_group_id: selectedParentHmoBenefit.value.id,
    lu_benefit_group: selectedParentHmoBenefit.value,
    benefits_group_id: medBenefit.id,
    benefit_group_description: medBenefit.description,
    policy: medBenefit.policy,
    allowed_relationships: medBenefit.allowed_relationships,
    selected_parent_hmo_benefit: selectedHmoPoint.value
      ? { ...selectedHmoPoint.value }
      : null,
    flexpoints_summary: {
      total_available_flexben_points:
        employeeBenefitsEnrollmentForm.value.total_available_flexben_points,
      used_flex_points: employeeBenefitsEnrollmentForm.value.used_flex_points,
      excess_flex_points: excessFlexPoints.value,
      unused_flex_points: unusedFlexPoints.value,
    },
  }
  isModalOpenAddUpdateDependent.value = true
}

const handleEditRow = ({ row, medBenefit }) => {
  isEditAddUpdateDependent.value = true

  // Filter points based on selected HMO point value for edit mode as well
  const filteredPoints =
    Array.isArray(medBenefit.points) && selectedHmoPoint.value
      ? medBenefit.points.filter((point) => {
          const pointValue = Number(point.points) || 0
          const hmoPointValue = Number(selectedHmoPoint.value.points) || 0
          return pointValue <= hmoPointValue
        })
      : []

  dependentData.value = { ...row }
  dependentData.value.benefits_group_id = medBenefit.id
  dependentData.value.policy = medBenefit.policy
  // Preserve the dependent's civil_status if it exists in the row, otherwise use employee's civil_status
  if (!dependentData.value.civil_status) {
    dependentData.value.civil_status =
      employeeBenefitsEnrollmentForm.value.civil_status
  }
  dependentData.value.employee_civil_status =
    employeeBenefitsEnrollmentForm.value.civil_status

  dependentData.value.allowed_relationships = medBenefit.allowed_relationships
  ;((dependentData.value.lu_benefits_group_id =
    selectedParentHmoBenefit.value.id),
    // Include the selected HMO point for filtering dependent benefit options
    (dependentData.value.selected_parent_hmo_benefit = selectedHmoPoint.value
      ? { ...selectedHmoPoint.value }
      : null))
  // Also pass the summary when editing - use same property name as add mode for consistency
  dependentData.value.flexpoints_summary = {
    total_available_flexben_points:
      employeeBenefitsEnrollmentForm.value.total_available_flexben_points,
    used_flex_points: employeeBenefitsEnrollmentForm.value.used_flex_points,
    excess_flex_points: excessFlexPoints.value,
    unused_flex_points: unusedFlexPoints.value,
  }
  dependentData.value.filteredPoints = filteredPoints

  isModalOpenAddUpdateDependent.value = true
}

const isModalOpenUpdateCivilStatus = ref(false)

const openUpdateCivilStatus = () => {
  isModalOpenUpdateCivilStatus.value = true
}

const isModalOpenUpdateCoverageType = ref(false)

const openUpdateCoverageType = () => {
  isModalOpenUpdateCoverageType.value = true
}

// TODO: for change
const isUserAdmin = ref(false)

const refetchData = async (options = {}) => {
  // await call api to fetch data again.
  // This will re-initialize the form data, including benefit selections from the server.

  const res = await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()

  await handleDataParser({ ...res.data.data }, options)
}

const handleCivilStatusUpdateSuccess = () => {
  isModalOpenUpdateCivilStatus.value = false

  // 1. Manually reset all selected medical benefits to 'none'.
  // This will turn off all toggles in the UI immediately.
  Object.keys(selectedMedicalBenefitsData).forEach((key) => {
    selectedMedicalBenefitsData[key] = 'none'
  })

  // 2. Refetch data but pass an option to skip repopulating medical and allowances selections.
  // This prevents the reset from being overwritten by old data from the server.
  refetchData({ skipMedicalSelection: true, skipAllowancesSelection: true })

  handleShowToast(
    'Civil Status is successfully updated',
    "Submit or save your form as draft so your updates won't be lost.",
    'success',
    5000,
    // Custom classes to position the toast at the bottom-left
    'fixed bottom-4 left-4 w-[354px]'
  )
}

const handleCoverageTypeUpdateSuccess = () => {
  isModalOpenUpdateCoverageType.value = false
  refetchData({ skipMedicalSelection: true, skipAllowancesSelection: true })
  handleShowToast(
    'Coverage Type is successfully updated',
    "Submit or save your form as draft so your updates won't be lost.",
    'success',
    5000,
    'fixed bottom-4 left-4 w-[364px]'
  )
}

const handleAddUpdateDependentSuccess = async (allDependentData) => {
  isModalOpenAddUpdateDependent.value = false

  // The API response contains the complete updated list of dependents for the benefit group
  const benefitGroupId = allDependentData.benefits_group_id

  // Process the dependents to ensure they have the 'full_name' field
  const processedDependents = allDependentData.dependents.map((dependent) => ({
    ...dependent,
    full_name: [
      dependent.first_name,
      dependent.middle_name,
      dependent.last_name,
    ]
      .filter(Boolean)
      .join(' '),
  }))

  // Update the dependents array with processed data
  const benefitIndex = medicalBenefitsData.value.findIndex(
    (b) => b.id == benefitGroupId
  )

  if (benefitIndex > -1) {
    medicalBenefitsData.value[benefitIndex].dependents = processedDependents
    // Force reactivity by creating a new array reference
    medicalBenefitsData.value = [...medicalBenefitsData.value]
  }

  // Preserve the current is_deduct_unused value before refreshing data
  // This ensures the user's choice to use "Unused Flex Points" is maintained
  // even after refetchData replaces the form data
  const currentIsDeductUnused =
    employeeBenefitsEnrollmentForm.value?.is_deduct_unused ?? 0

  // Refetch data from backend to get updated points values
  // The backend recalculates points based on the new dependent count
  await refetchData({
    reloadBenefitId: benefitGroupId,
    preserveMedicalSelections: true,
    preserveAllowancesSelections: true,
    skipPreserveUsedPoints: true,
    preserveHmoSelection: true,
  })

  // Restore the preserved is_deduct_unused value after data is loaded
  // This ensures the unused flex points calculation remains consistent with user's choice
  if (employeeBenefitsEnrollmentForm.value) {
    employeeBenefitsEnrollmentForm.value.is_deduct_unused =
      currentIsDeductUnused
  }

  // Ensure used_flex_points is updated from the computed total after data is loaded
  // Use nextTick to ensure all reactive updates have completed
  await nextTick()
  await nextTick() // Wait for one more tick to ensure all computed properties have updated

  if (employeeBenefitsEnrollmentForm.value) {
    const recalculatedTotal = totalUsedPointsRaw.value
    const formattedTotal = Number(recalculatedTotal.toFixed(2))

    // DEBUG: Log update after dependent operation
    // if (process.env.NODE_ENV === 'development') {
    //   console.log('🔄 Updating used_flex_points after dependent operation:', {
    //     recalculated: formattedTotal,
    //     raw: recalculatedTotal
    //   })
    // }

    employeeBenefitsEnrollmentForm.value.used_flex_points = formattedTotal
  }

  handleShowToast(
    'Dependent details are successfully added!',
    'Changes have been successfully applied.',
    'success',
    5000,
    'fixed bottom-4 left-4 w-[364px]'
  )
}

const reloadMedicalDataTable = (benefitId) => {
  if (benefitId) {
    // Increment the key for the specific DataTable to force its re-render.
    medicalDataTableKeys[benefitId] = (medicalDataTableKeys[benefitId] || 0) + 1
  }
}

const parsedUserData = ref(null)

const isEnrolled = ref(false)

const handleDataParser = async (
  data,
  options = {
    preserveMedicalSelections: false,
    preserveAllowancesSelections: false,
    skipPreserveUsedPoints: false,
    preserveHmoSelection: false,
  }
) => {
  // Preserve the current HMO selection before refreshing data
  // This ensures the selected HMO benefit doesn't change when refetchData is called
  const currentHmoBenefit = selectedParentHmoBenefit.value
  const currentHmoSelection = currentHmoBenefit
    ? selectedMedicalBenefitsData[currentHmoBenefit.id]
    : null

  // Preserve the current used_flex_points value before refreshing data
  // Skip preservation if skipPreserveUsedPoints is true (e.g., after dependent operations)
  const currentUsedFlexPoints = options.skipPreserveUsedPoints
    ? null
    : employeeBenefitsEnrollmentForm.value.used_flex_points

  // DEBUG: Log data preservation state
  // if (process.env.NODE_ENV === 'development') {
  //   console.group('🔄 handleDataParser - Data Preservation')
  //   console.log('Options:', options)
  //   console.log('Current used_flex_points before parse:', currentUsedFlexPoints)
  //   console.log('skipPreserveUsedPoints:', options.skipPreserveUsedPoints)
  // }

  employeeBenefitsEnrollmentForm.value = Object.fromEntries(
    Object.entries(data).map(([key, value]) => {
      let newValue = value ?? 'Not set'

      if (key == 'coverage_type') {
        if (value == 'Without dependent') {
          newValue = { id: 2, description: 'Without dependent' }
        } else {
          newValue = { id: 1, description: 'With dependent' }
        }
        return [key, newValue]
      }

      if (key == 'form_status') {
        if (value == 'Enrolled') {
          isEnrolled.value = true
        } else {
          newValue = 'You have not yet enrolled'
          isEnrolled.value = false
        }

        // FOR TESTING PDF
        // isEnrolled.value = true

        return [key, newValue]
      }

      return [key, newValue]
    })
  )

  // get the civil_status objet, this is important for AddUpdateDependent modal
  employeeBenefitsEnrollmentForm.value.civil_status = data.civil_status

  employeeBenefitsEnrollmentForm.value.occupation = data.occupation

  if (employeeBenefitsEnrollmentForm.value.occupation == '') {
    await showModal(
      '<span class="font-semibold text-sm">Please contact HR to properly set your "Occupation" in your profile.</span>',
      '',
      'error',
      false,
      2000
    )
  }

  // FIX: Don't restore preserved used_flex_points if we're preserving selections
  // The computed property will recalculate it correctly after selections are loaded
  // Only restore if we're NOT preserving selections (initial load or full refresh)
  const shouldRestoreUsedPoints =
    currentUsedFlexPoints !== null &&
    !options.preserveMedicalSelections &&
    !options.preserveAllowancesSelections

  if (shouldRestoreUsedPoints) {
    // DEBUG: Log when restoring preserved value
    // if (process.env.NODE_ENV === 'development') {
    //   console.log('✅ Restoring preserved used_flex_points:', currentUsedFlexPoints)
    // }
    employeeBenefitsEnrollmentForm.value.used_flex_points =
      parseFloat(currentUsedFlexPoints) || 0
  } else {
    // DEBUG: Log when NOT restoring (will be recalculated)
    // if (process.env.NODE_ENV === 'development') {
    //   console.log('⏭️ Skipping restore - will recalculate from selections')
    // }
  }

  // employeeBenefitsEnrollmentForm.value.total_flex_points = total_available_flexben_points

  cashAllowancesData.value =
    employeeBenefitsEnrollmentForm.value.benefits_groups.cash_allowance

  // Initialize keys for all medical benefits
  employeeBenefitsEnrollmentForm.value.benefits_groups.medical_benefits?.forEach(
    (medBenefit) => {
      if (medicalDataTableKeys[medBenefit.id] === undefined) {
        medicalDataTableKeys[medBenefit.id] = 0
      }
    }
  )

  // Only populate allowances selections if the 'skipAllowancesSelection' option is not set.
  // Also, do not repopulate if we are preserving selections after an update.
  if (
    !options.skipAllowancesSelection &&
    !options.preserveAllowancesSelections
  ) {
    // Initialize the selections model. Default each to 'none' or load saved user data.
    employeeBenefitsEnrollmentForm.value.benefits_groups.cash_allowance?.forEach(
      (allowance) => {
        const preSelectedOption = allowance.points?.find(
          (p) => p.selected === 1
        )
        // If a pre-selected option is found, use its ID. Otherwise, default to 'none'.
        selectedCashAllowances[allowance.id] = preSelectedOption
          ? preSelectedOption.id
          : 'none'
      }
    )
  }

  // Update medical benefits data
  medicalBenefitsData.value =
    employeeBenefitsEnrollmentForm.value.benefits_groups.medical_benefits

  // Always add full_name to all dependents in all medical benefits
  // This ensures full_name is available even after refetchData
  employeeBenefitsEnrollmentForm.value.benefits_groups.medical_benefits?.forEach(
    (medBenefit) => {
      if (medBenefit.dependents && Array.isArray(medBenefit.dependents)) {
        medBenefit.dependents.forEach((dependent) => {
          dependent.full_name = [
            dependent.first_name,
            dependent.middle_name,
            dependent.last_name,
          ]
            .filter(Boolean)
            .join(' ')
        })
      }
    }
  )

  // Force reactivity by creating a new array reference
  if (medicalBenefitsData.value) {
    medicalBenefitsData.value = [...medicalBenefitsData.value]
  }

  filteredMedicalBenefitDataWDependent.value = Array.isArray(
    medicalBenefitsData.value
  )
    ? medicalBenefitsData.value.filter((benefit) =>
        Object.prototype.hasOwnProperty.call(benefit, 'dependents_data')
      )
    : []

  // Only populate medical selections if the 'skipMedicalSelection' option is not set.
  // Also, do not repopulate if we are preserving selections after a dependent update.
  if (!options.skipMedicalSelection && !options.preserveMedicalSelections) {
    employeeBenefitsEnrollmentForm.value.benefits_groups.medical_benefits?.forEach(
      (medBenefit) => {
        const preSelectedOption = medBenefit.points?.find(
          (p) => p.selected === 1
        )
        // If a pre-selected option is found, use its ID. Otherwise, default to 'none'.
        selectedMedicalBenefitsData[medBenefit.id] = preSelectedOption
          ? preSelectedOption.id
          : 'none'
      }
    )
  }

  // Restore the preserved HMO selection if the option is set
  // This must happen after medical benefits data is updated but before other operations
  if (
    options.preserveHmoSelection &&
    currentHmoBenefit &&
    currentHmoSelection &&
    currentHmoSelection !== 'none'
  ) {
    // Find the HMO benefit in the newly fetched data
    const hmoBenefit = medicalBenefitsData.value.find(
      (b) => b.is_hmo_employee == '1'
    )

    if (hmoBenefit) {
      // Verify that the selected point still exists in the new data
      const pointExists =
        Array.isArray(hmoBenefit.points) &&
        hmoBenefit.points.some((point) => point.id === currentHmoSelection)

      if (pointExists) {
        // Restore the HMO selection
        selectedMedicalBenefitsData[hmoBenefit.id] = currentHmoSelection

        // Also update the 'selected' property in the points array to keep data consistent
        hmoBenefit.points = hmoBenefit.points.map((point) => {
          const newPoint = { ...point }
          if (point.id === currentHmoSelection) {
            newPoint.selected = 1
          } else if (point.selected === 1) {
            delete newPoint.selected
          }
          return newPoint
        })
      }
    }
  }

  // After parsing, if a specific benefit group needs reloading (e.g., after an update),
  // trigger it now that the data is fresh.
  const benefitIdToReload = options.reloadBenefitId
  if (benefitIdToReload) {
    reloadMedicalDataTable(benefitIdToReload)
  }

  // FIX: Always recalculate used_flex_points after data is loaded and selections are populated
  // This ensures the value is correct even when preserving selections
  // Use nextTick to ensure all reactive updates (selections, dependents) have completed
  await nextTick()

  // Wait for one more tick to ensure all computed properties have updated
  await nextTick()

  if (employeeBenefitsEnrollmentForm.value) {
    const recalculatedTotal = totalUsedPointsRaw.value
    const formattedTotal = Number(recalculatedTotal.toFixed(2))
    const previousValue = employeeBenefitsEnrollmentForm.value.used_flex_points

    // DEBUG: Log recalculation
    // if (process.env.NODE_ENV === 'development') {
    //   console.log('🔄 Recalculating used_flex_points after data load:', {
    //     previous: previousValue,
    //     recalculated: formattedTotal,
    //     raw: recalculatedTotal,
    //     cashAllowances: totalUsedPointsCash.value,
    //     medicalBenefits: totalUsedPointsMedical.value,
    //     skipPreserveUsedPoints: options.skipPreserveUsedPoints
    //   })
    // }

    // Update used_flex_points with recalculated value
    // This ensures it matches the computed total, especially after dependent operations
    employeeBenefitsEnrollmentForm.value.used_flex_points = formattedTotal
  }

  if (isEnrolled.value) {
    await historyStore.fetchHistory()

    const filtered = ref({})

    // use find since, one signed-in user can only have one enrollment form per year
    filtered.value = historyData.value.find(
      (item) =>
        item.flexben_year === data.flexben_year &&
        item.employee_number === data.employee_num
    )

    // Set is_deduct_unused in the form so the computed property useUnusedFlexPointsForMedicalBenefits can read it
    employeeBenefitsEnrollmentForm.value.is_deduct_unused =
      filtered.value.is_deduct_unused == '1' ? 1 : 0

    // updating employeeBenefitsEnrollmentForm.total_available_flexben_points and employeeBenefitsEnrollmentForm.value.used_flex_points
    // will auto recompute computed values for excessFlexPoints, unusedFlexPoints
    // coz these computed values depends from these two values

    employeeBenefitsEnrollmentForm.value.total_available_flexben_points =
      parseFloat(filtered.value.total_employee_flexben_points) || 0
    employeeBenefitsEnrollmentForm.value.used_flex_points =
      parseFloat(filtered.value.total_used) || 0
  }
}

const isModalOpenEnrollmentSummary = ref(false)

const enrollmentData = ref({})

const openEnrollmentSummary = () => {
  enrollmentData.value = { ...employeeBenefitsEnrollmentForm.value }

  enrollmentData.value.total_medical_premium = totalMedicalPremium.value
  enrollmentData.value.useUnusedFlexPointsForMedicalBenefits =
    useUnusedFlexPointsForMedicalBenefits.value
  enrollmentData.value.preview_used_flex_points = previewUsedFlexPoints.value

  isModalOpenEnrollmentSummary.value = true
}

const isModalOpenSubmittedEnrollmentFormPDF = ref(false)

const openSubmittedEnrollmentFormPDF = () => {
  isModalOpenSubmittedEnrollmentFormPDF.value = true
}

const closeSubmittedEnrollmentFormPDF = () => {
  isModalOpenSubmittedEnrollmentFormPDF.value = false
  refetchData()
}

const isModalOpenPreviewEnrollmentPDF = ref(false)

const openPreviewEnrollmentPDF = () => {
  isModalOpenPreviewEnrollmentPDF.value = true
}

const closePreviewEnrollmentPDF = () => {
  isModalOpenPreviewEnrollmentPDF.value = false
}

const handlePdfGenerated = async (pdfBlob) => {
  try {
    // since from SubmittedEnrollmentFormPDF, we made sure we passed a pdfBlob, not a jspdf instance,
    // then we can use pdfBlob and add it as a parameter to formData as is,

    // Create FormData for the backend endpoint
    const formData = new FormData()
    formData.append(
      'file',
      pdfBlob,
      `enrollment_${employeeBenefitsEnrollmentForm.value.employee_num}_${employeeBenefitsEnrollmentForm.value.flexben_year}.pdf`
    )
    formData.append(
      'employee_number',
      employeeBenefitsEnrollmentForm.value.employee_num
    )
    formData.append(
      'flexben_year',
      employeeBenefitsEnrollmentForm.value.flexben_year
    )

    await employeeFlexbenFormStore.uploadEnrollmentPDF(formData)

    // if (res.success) {
    //   // Show success message
    //   handleShowToast(
    //     'PDF Generated Successfully!',
    //     'PDF is ready for upload to the server.',
    //     'success',
    //     3000,
    //     'fixed bottom-4 left-4 w-[364px]'
    //   )
    // }
  } catch (error) {
    // PDF Upload Error
  }
}

const errorRequireFillUpFields = ref('')
const hasErrorRequireFillUpFields = ref(false)

const formattedErrorRequireFillUpFields = computed(() => {
  if (!errorRequireFillUpFields.value) {
    hasErrorRequireFillUpFields.value = false
    return ''
  }

  hasErrorRequireFillUpFields.value = true
  const errorMessage = errorRequireFillUpFields.value
  const hasCivilStatus = errorMessage.includes('Civil Status')
  const hasCoverageType = errorMessage.includes('Coverage type')

  let replacementText
  if (hasCivilStatus || hasCoverageType) {
    replacementText = 'Please complete the fields for: '
  } else {
    replacementText = 'Please contact HR to complete your data for: '
  }

  return errorMessage.replace(
    'The following fields are empty: ',
    replacementText
  )
})

const handleDeleteRow = async (row) => {
  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to delete this dependent?<br>This action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    // Preserve the current is_deduct_unused value before refreshing data
    // This ensures the user's choice to use "Unused Flex Points" is maintained
    // even after refetchData replaces the form data
    const currentIsDeductUnused =
      employeeBenefitsEnrollmentForm.value?.is_deduct_unused ?? 0

    // We need to know which benefit group this dependent belongs to.
    // Let's assume the `row` object contains a `benefits_group_id`.
    const res = await employeeFlexbenFormStore.removeDependent(row.id)

    if (res.success) {
      await showModal(
        '<span class="text-sm font-semibold">Dependent Deleted Successfully!</span>',
        '',
        'success',
        false,
        2000
      )
      // Refetch data and trigger a reload for the specific benefit group.
      await refetchData({
        reloadBenefitId: row.benefits_group_id,
        preserveMedicalSelections: true,
        preserveAllowancesSelections: true,
        skipPreserveUsedPoints: true,
        preserveHmoSelection: true,
      })

      // Restore the preserved is_deduct_unused value after data is loaded
      // This ensures the unused flex points calculation remains consistent with user's choice
      if (employeeBenefitsEnrollmentForm.value) {
        employeeBenefitsEnrollmentForm.value.is_deduct_unused =
          currentIsDeductUnused
      }
    } else {
      await showModal(
        `<span class="text-sm font-semibold">${res.error.message}</span>`,
        '',
        'error',
        false,
        2000
      )

      await refetchData({
        reloadBenefitId: row.benefits_group_id,
        preserveMedicalSelections: true,
        preserveAllowancesSelections: true,
        preserveHmoSelection: true,
      })

      // Restore the preserved is_deduct_unused value after data is loaded
      // This ensures the unused flex points calculation remains consistent with user's choice
      if (employeeBenefitsEnrollmentForm.value) {
        employeeBenefitsEnrollmentForm.value.is_deduct_unused =
          currentIsDeductUnused
      }
    }
  }
}

const handleOptionsUpdate = (allowanceId, newOptions) => {
  const allowance = cashAllowancesData.value.find((a) => a.id === allowanceId)
  if (allowance) {
    // Directly update the 'points' array for the specific allowance.
    // Vue's reactivity will handle the rest.
    allowance.points = newOptions
  }
}

const handleCashAllowanceSelect = async (allowanceId, { option }) => {
  if (!option) return

  const isCurrentlySelected = selectedCashAllowances[allowanceId] === option.id
  const newSelectedId = isCurrentlySelected ? 'none' : option.id

  // If we are selecting a new option (not deselecting)
  if (!isCurrentlySelected) {
    const pointsForThisSelection = Number(option.points) || 0
    // Calculate current used points *without* the current selection for this group
    const currentSelection = cashAllowancesData.value
      .find((a) => a.id === allowanceId)
      ?.points.find((p) => p.id === selectedCashAllowances[allowanceId])
    const currentPointsForGroup = currentSelection
      ? Number(currentSelection.points)
      : 0

    // Check if this new selection will exceed the total available points
    if (
      wouldExceedFlexPoints.value(pointsForThisSelection, currentPointsForGroup)
    ) {
      const confirmed = await showModal(
        '<span class="text-sm font-semibold">Insufficient Flexible Benefits Credits!</span>',
        `By proceeding, you confirm your consent to salary deduction for excess points for the year ${employeeBenefitsEnrollmentForm.value.flexben_year}.`,
        '',
        true,
        2000
      )

      // If the user cancels, do not proceed with the selection
      if (!confirmed) {
        return // Exit the function, preventing the selection
      }
    }
  }

  // Proceed with selection
  selectedCashAllowances[allowanceId] = newSelectedId

  // Also update the 'selected' property in the main cashAllowancesData array
  const allowanceGroup = cashAllowancesData.value.find(
    (b) => b.id === allowanceId
  )
  if (allowanceGroup && Array.isArray(allowanceGroup.points)) {
    allowanceGroup.points = allowanceGroup.points.map((point) => {
      const newPoint = { ...point }
      if (point.id === newSelectedId) {
        newPoint.selected = 1
      } else if (point.selected === 1) {
        delete newPoint.selected
      }
      return newPoint
    })
  }
}

const isDraft = ref(false)

const handleSaveDraft = async () => {
  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to save this draft? <br>Previous details will be replaced and <br>this action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const payload = {
      employee_flexben_form_id:
        employeeBenefitsEnrollmentForm.value.employee_flexben_form_id,
      employee_number: employeeBenefitsEnrollmentForm.value.employee_num,
      flexben_year: employeeBenefitsEnrollmentForm.value.flexben_year,
      total_employee_flexben_points:
        employeeBenefitsEnrollmentForm.value.total_available_flexben_points,
      total_used: employeeBenefitsEnrollmentForm.value.used_flex_points ?? 0,
      form_status: 1,
      benefit_group: selectedBenefitGroups.value,
      is_deduct_unused: useUnusedFlexPointsForMedicalBenefits.value ? 1 : 0,
    }

    const res = await employeeFlexbenFormStore.submitFlexbenForm(payload)

    if (res.success) {
      const res = await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()

      handleShowToast(
        'Enrollment Form Successfully Drafted!',
        'Ensure all details are correct before submitting.',
        'success',
        5000,
        'fixed bottom-4 left-4 w-[364px]'
      )

      refetchData({
        skipMedicalSelection: false,
        skipAllowancesSelection: false,
      })
    } else {
      await showModal(
        `<span class="text-sm font-semibold">${res.error.message}</span>`,
        '',
        'error',
        false,
        2000
      )
    }
  }
}

const handleSubmit = async (draft) => {
  if (employeeBenefitsEnrollmentForm.value.occupation == '') {
    await showModal(
      '<span class="text-sm font-semibold">Please contact HR to properly set your "Occupation" in your profile.</span>',
      '',
      'error',
      false,
      2000
    )

    return
  }

  // Validation: An HMO plan must be selected only if there are active medical benefits
  // Check if there are any medical benefits with allowance_type_id = "2" and is_active = "1"

  const hasActiveMedicalBenefits = medicalBenefitsData.value.some((benefit) => {
    // Check if it's a medical benefit with points
    const hasPoints = benefit.points && benefit.points.length > 0

    if (!hasPoints) return false

    // Check if any point in the benefit has selected: 1
    const hasSelectedPoint = benefit.points.some(
      (point) => point.selected === 1
    )

    return hasSelectedPoint
  })

  // Check if there are medical benefits with points but none selected
  const hasMedicalBenefitsWithPoints = medicalBenefitsData.value.some(
    (benefit) => benefit.points && benefit.points.length > 0
  )

  const hasAnyMedicalSelection = Object.values(
    selectedMedicalBenefitsData
  ).some((selection) => selection && selection !== 'none')

  // If there are medical benefits with points but none are selected, show error
  if (hasMedicalBenefitsWithPoints && !hasAnyMedicalSelection) {
    await showModal(
      '<span class="text-sm font-semibold">Medical Benefits Required</span>',
      '<span class="text-sm">You must select at least one medical benefit option to proceed.</span>',
      'error',
      false,
      4000
    )
    return // Stop the submission process
  }

  const hmo = medicalBenefitsData.value.find((b) => b.is_hmo_employee == '1')
  const hmoIsSelected =
    hmo &&
    selectedMedicalBenefitsData[hmo.id] &&
    selectedMedicalBenefitsData[hmo.id] !== 'none'

  // Only require HMO selection if there are active medical benefits
  if (hasActiveMedicalBenefits && !hmoIsSelected) {
    await showModal(
      '<span class="text-sm font-semibold">Required Benefit Missing</span>',
      '<span class="text-sm">You must select an HMO plan to proceed.</span>',
      'error',
      false,
      4000
    )
    return // Stop the submission process
  }

  // Validation for "With dependent" coverage type
  if (
    employeeBenefitsEnrollmentForm.value.coverage_type.description ===
    'With dependent'
  ) {
    // Find ALL primary dependent benefits (not just the first one)
    const primaryDependentBenefits = medicalBenefitsData.value.filter(
      (b) => b.policy === 'PRIMARY DEPENDENT'
    )

    // Check if at least one primary dependent benefit has dependents
    const atLeastOnePrimaryDependentHasDependents =
      primaryDependentBenefits.some((benefit) => benefitHasDependents(benefit))

    // Check if at least one primary dependent benefit is selected
    const atLeastOnePrimaryDependentIsSelected = primaryDependentBenefits.some(
      (benefit) =>
        selectedMedicalBenefitsData[benefit.id] &&
        selectedMedicalBenefitsData[benefit.id] !== 'none'
    )

    // Only require primary dependent validation if there are active medical benefits
    // At least one primary dependent benefit must have dependents when coverage is "With dependent"
    if (
      hasActiveMedicalBenefits &&
      primaryDependentBenefits.length > 0 &&
      !atLeastOnePrimaryDependentHasDependents
    ) {
      await showModal(
        '<span class="text-sm font-semibold">Required Benefit Missing</span>',
        '<span class="text-sm">You must add at least one dependent for a Primary Dependent medical benefit when your coverage is "With dependent"</span>',
        'error',
        false,
        4000
      )
      return // Stop the submission process
    }

    // New validation: Check for medical benefits with is_required_dependent == '1' that have zero used points
    for (const benefit of medicalBenefitsData.value) {
      if (benefit.is_required_dependent == '1') {
        const isSelected =
          selectedMedicalBenefitsData[benefit.id] &&
          selectedMedicalBenefitsData[benefit.id] !== 'none'

        // Get dependents from all possible locations
        const dependentsArray =
          benefit.dependents ||
          benefit.dependents_data ||
          (benefit.dependents_data?.dependents
            ? benefit.dependents_data.dependents
            : [])

        // Calculate used points from dependents (points are no longer used for these benefits)
        const usedPoints = getUsedPointsFromDependents(dependentsArray)

        // If benefit is selected and has zero used points, require adding a dependent
        if (isSelected && usedPoints === 0) {
          await showModal(
            '<span class="text-sm font-semibold">Dependent Required</span>',
            `<span class="text-sm">You must add at least one dependent for the selected ${benefit.description || 'benefit'} benefit.</span>`,
            'error',
            false,
            4000
          )
          return // Stop the submission process
        }
      }
    }
  }

  // Validation: Check for dependents if dependent benefits are selected
  for (const benefit of medicalBenefitsData.value) {
    const isSelected =
      selectedMedicalBenefitsData[benefit.id] &&
      selectedMedicalBenefitsData[benefit.id] !== 'none'
    const hasNoDependents = !benefitHasDependents(benefit)

    if (isSelected && hasNoDependents) {
      if (benefit.policy === 'PRIMARY DEPENDENT') {
        await showModal(
          '<span class="text-sm font-semibold">Dependent Missing</span>',
          '<span class="text-sm">You must add at least one dependent for a Primary Dependent medical benefit when your coverage is "With dependent"</span>',
          'error',
          false,
          4000
        )
        return
      }
      if (benefit.policy === 'SECONDARY DEPENDENT') {
        await showModal(
          '<span class="text-sm font-semibold">Dependent Missing</span>',
          '<span class="text-sm">You must add at least one dependent for the selected Secondary Dependent benefit.</span>',
          'error',
          false,
          4000
        )
        return
      }
    }
  }

  // if (unusedFlexPoints.value > 0) {
  //   const confirmed = await showModal(
  //     '<span class="font-semibold text-sm">You still have unused Flex Points</span>',
  //     '<span class="font-semibold text-sm">By proceeding, you may not maximize your benefits. Please ensure your Flex Points are properly allocated.</span>',
  //     'warning',
  //     true,
  //     2000
  //   )

  //   if (!confirmed) {
  //     return
  //   }
  // }

  // Before opening the summary, ensure the main data object has the latest benefit selections.
  if (employeeBenefitsEnrollmentForm.value.benefits_groups) {
    // Update cash allowances data with current selections before passing to summary
    // Ensure all selections are properly reflected in the points array
    const updatedCashAllowances = cashAllowancesData.value.map((allowance) => {
      const selectedPointId = selectedCashAllowances[allowance.id]
      if (selectedPointId && selectedPointId !== 'none') {
        // Update the points array to reflect the current selection
        const updatedPoints = allowance.points.map((point) => {
          const updatedPoint = { ...point }
          if (point.id === selectedPointId) {
            updatedPoint.selected = 1
          } else if (point.selected === 1) {
            delete updatedPoint.selected
          }
          return updatedPoint
        })
        return { ...allowance, points: updatedPoints }
      } else {
        // If no selection or deselected, clear all selected flags
        const updatedPoints = allowance.points.map((point) => {
          const updatedPoint = { ...point }
          if (point.selected === 1) {
            delete updatedPoint.selected
          }
          return updatedPoint
        })
        return { ...allowance, points: updatedPoints }
      }
    })

    employeeBenefitsEnrollmentForm.value.benefits_groups.cash_allowance =
      updatedCashAllowances

    // Update medical benefits data with current selections before passing to summary
    const updatedMedicalBenefits = medicalBenefitsData.value.map((benefit) => {
      const selectedPointId = selectedMedicalBenefitsData[benefit.id]
      if (selectedPointId && selectedPointId !== 'none') {
        // Update the points array to reflect the current selection
        const updatedPoints = benefit.points.map((point) => {
          const updatedPoint = { ...point }
          if (point.id === selectedPointId) {
            updatedPoint.selected = 1
          } else if (point.selected === 1) {
            delete updatedPoint.selected
          }
          return updatedPoint
        })
        return { ...benefit, points: updatedPoints }
      } else {
        // If no selection or deselected, clear all selected flags
        const updatedPoints = benefit.points.map((point) => {
          const updatedPoint = { ...point }
          if (point.selected === 1) {
            delete updatedPoint.selected
          }
          return updatedPoint
        })
        return { ...benefit, points: updatedPoints }
      }
    })

    employeeBenefitsEnrollmentForm.value.benefits_groups.medical_benefits =
      updatedMedicalBenefits

    // Debug: Log the updated medical benefits to verify selections are properly set
  }

  openEnrollmentSummary()
}

const handleAgreeCertifyAuthorize = async (confirmed) => {
  // from enrollment summary, it will go here

  if (confirmed) {
    const payload = {
      employee_flexben_form_id:
        employeeBenefitsEnrollmentForm.value.employee_flexben_form_id,
      employee_number: employeeBenefitsEnrollmentForm.value.employee_num,
      flexben_year: employeeBenefitsEnrollmentForm.value.flexben_year,
      total_employee_flexben_points:
        employeeBenefitsEnrollmentForm.value.total_available_flexben_points,
      total_used: employeeBenefitsEnrollmentForm.value.used_flex_points ?? 0,
      form_status: 2,
      benefit_group: selectedBenefitGroups.value,
      is_deduct_unused: useUnusedFlexPointsForMedicalBenefits.value ? 1 : 0,
    }

    const res = await employeeFlexbenFormStore.submitFlexbenForm(payload)

    if (res.success) {
      await showModal(
        '<span class="font-semibold text-sm">Your Flexible Enrollment Form has been successfully submitted!</span>',
        '',
        'success',
        false,
        2000
      )
      const res = await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()

      // Open the PDF modal - this will be the first and last for the submission
      // the pdf modal will emit a separate event to save the pdf file to backend
      openSubmittedEnrollmentFormPDF()
    } else {
      await showModal(
        `<span class="text-sm font-semibold">${res.error.message}</span>`,
        '',
        'error',
        false,
        2000
      )
    }
  }
}

const pdfData = ref({
  employeeNumber: '',
  flexbenYear: '',
  fullName: '',
  pdfPreviewUrl: '',
})

const openRetrievedEnrollmentFormPDF = (pdfUrl) => {
  pdfData.value.pdfPreviewUrl = pdfUrl
  pdfData.value.employeeNumber =
    employeeBenefitsEnrollmentForm.value.employee_num
  pdfData.value.flexbenYear = employeeBenefitsEnrollmentForm.value.flexben_year
  pdfData.value.fullName = replaceSpacesWithUnderscores(
    employeeBenefitsEnrollmentForm.value.full_name
  )
  isModalOpenPreviewEnrollmentPDF.value = true
}

const handlePreviewAndDownloadPDF = async () => {
  // utilize the one from backend
  const payload = {
    employee_number: employeeBenefitsEnrollmentForm.value.employee_num,
    flexben_year: employeeBenefitsEnrollmentForm.value.flexben_year,
  }

  const res = await employeeFlexbenFormStore.downloadEnrollmentPDF(payload)

  if (res.success && res.data.data) {
    const pdfBase64 = res.data.data.fileContent
    const mimeType = res.data.data.mimeType || 'application/pdf'
    const cleanBase64 = pdfBase64.replace(/\s/g, '')
    const dataUrl = `data:${mimeType};base64,${cleanBase64}`
    openRetrievedEnrollmentFormPDF(dataUrl)
  } else {
    // handle error
  }
}

const getUsedPointsFor = (points, selectedId) => {
  if (!selectedId || selectedId === 'none' || !Array.isArray(points)) {
    return '0.00'
  }
  const selectedOption = points.find((p) => p.id === selectedId)
  if (!selectedOption) {
    return '0.00'
  }
  return Number(selectedOption.points).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const splitOptionsTwoColumns = (options) => {
  if (!Array.isArray(options)) {
    return { left: [], right: [] }
  }
  const midIndex = Math.ceil(options.length / 2)
  const left = options.slice(0, midIndex)
  const right = options.slice(midIndex)
  return { left, right }
}

const handleMedicalBenefitSelect = async ({ benefitId, option }) => {
  if (!option) return

  // Convert benefitId to string for consistent key access (object keys are strings)
  const benefitIdStr = String(benefitId)
  const optionIdStr = String(option.id)

  const isCurrentlySelected =
    String(selectedMedicalBenefitsData[benefitIdStr]) === optionIdStr

  // Check if changing selection and benefit has dependents
  // This check must happen FIRST before any other validations
  const currentBenefit = medicalBenefitsData.value.find(
    (b) => String(b.id) === benefitIdStr
  )

  // Check if there's currently a selection (not 'none')
  // If there's a current selection, any click is a change (either selecting different option or deselecting)
  const currentSelection = selectedMedicalBenefitsData[benefitIdStr]
  const hasCurrentSelection =
    currentSelection !== undefined &&
    currentSelection !== null &&
    String(currentSelection) !== 'none'

  // Check if the current benefit has dependents - check multiple possible locations
  const dependentsArray =
    currentBenefit?.dependents ||
    currentBenefit?.dependents_data ||
    (currentBenefit?.dependents_data?.dependents
      ? currentBenefit.dependents_data.dependents
      : null)

  const currentBenefitHasDependents =
    currentBenefit &&
    Array.isArray(dependentsArray) &&
    dependentsArray.length > 0

  // Also check if any related dependent benefits have dependents
  // This is important because changing HMO might affect Primary/Secondary Dependent benefits
  // OR changing any medical benefit that has dependents should trigger the warning
  let relatedBenefitHasDependents = false
  if (hasCurrentSelection) {
    // When changing any selection, check all medical benefits for dependents
    // This ensures we catch cases where changing HMO affects Primary/Secondary Dependent benefits
    for (const benefit of medicalBenefitsData.value) {
      // Skip the current benefit (already checked above)
      if (String(benefit.id) === benefitIdStr) continue

      // Check if this benefit has dependents
      const benefitDependents =
        benefit.dependents ||
        benefit.dependents_data ||
        (benefit.dependents_data?.dependents
          ? benefit.dependents_data.dependents
          : null)

      // If any benefit has dependents, we should warn the user
      // This is especially important for PRIMARY/SECONDARY DEPENDENT benefits
      if (Array.isArray(benefitDependents) && benefitDependents.length > 0) {
        relatedBenefitHasDependents = true
        break
      }
    }
  }

  const primaryDependentBenefit = ref({})

  primaryDependentBenefit.value = medicalBenefitsData.value.find(
    (b) => b.policy === 'PRIMARY DEPENDENT'
  )

  const hasDependents =
    currentBenefitHasDependents || relatedBenefitHasDependents

  // If changing selection (has current selection means we're changing it) and has dependents, show warning
  // This must be checked BEFORE the insufficient credits check
  // IMPORTANT: This check must complete and the modal must be fully resolved before proceeding
  if (hasDependents && hasCurrentSelection) {
    // Show the dependent warning modal first and wait for user response
    const dependentConfirmed = await showModal(
      '<span class="text-sm font-semibold">Changing MBL will delete dependents, Continue?</span>',
      '',
      'warning',
      true,
      2000
    )

    // If the user cancels, do not proceed with the selection
    if (dependentConfirmed) {
      medicalBenefitsIsRequiredDependentIDs.value = medicalBenefitsData.value
        .filter((b) => b.is_required_dependent == '1')
        .map((b) => b.id)

      const successDeleteCounter = ref(0)

      for (const id of medicalBenefitsIsRequiredDependentIDs.value) {
        let res = await employeeFlexbenFormStore.deleteDependentsByGroupId({
          flexben_year: employeeBenefitsEnrollmentForm.value.flexben_year,
          benefits_group_id: id,
        })

        if (res.success) {
          successDeleteCounter.value++
        }
      }

      if (successDeleteCounter.value > 0) {
        await showModal(
          '<span class="text-sm font-semibold">Dependent(s) deleted successfully!</span>',
          '',
          'success',
          false,
          2000
        )
        refetchData({
          skipMedicalSelection: false,
          skipAllowancesSelection: true,
        })
      } else {
        await showModal(
          '<span class="text-sm font-semibold">Some dependent(s) has some issues during deleting. Please contact the web administrator.</span>',
          '',
          'error',
          false,
          2000
        )
        refetchData({
          skipMedicalSelection: false,
          skipAllowancesSelection: true,
        })
      }
    } else {
      return // Exit the function, preventing the selection
    }

    // Small delay to ensure the modal is fully closed before proceeding
    // This prevents any potential race conditions with subsequent modals
    await new Promise((resolve) => setTimeout(resolve, 100))
  }

  // Find the HMO benefit (where is_hmo_employee == '1')
  const hmoBenefitForValidation = medicalBenefitsData.value.find(
    (b) => b.is_hmo_employee == '1'
  )

  // Check if the benefit being selected is not the HMO benefit itself
  const isSelectingNonHmoBenefit =
    hmoBenefitForValidation &&
    String(benefitId) !== String(hmoBenefitForValidation.id)
  const isSelectingHmoBenefit =
    hmoBenefitForValidation &&
    String(benefitId) === String(hmoBenefitForValidation.id)

  // If we are selecting a new option (not deselecting)
  if (!isCurrentlySelected) {
    const pointsForThisSelection = Number(option.points) || 0
    const currentSelection = medicalBenefitsData.value
      .find((b) => String(b.id) === benefitIdStr)
      ?.points.find(
        (p) =>
          String(p.id) === String(selectedMedicalBenefitsData[benefitIdStr])
      )
    const currentPointsForGroup = currentSelection
      ? Number(currentSelection.points)
      : 0

    // Validation: Check if non-HMO medical benefits exceed HMO benefit points
    if (isSelectingNonHmoBenefit && hmoBenefitForValidation) {
      const hmoSelectedId =
        selectedMedicalBenefitsData[hmoBenefitForValidation.id]

      // Check if HMO benefit is selected
      if (hmoSelectedId && String(hmoSelectedId) !== 'none') {
        const hmoSelectedOption = hmoBenefitForValidation.points?.find(
          (p) => String(p.id) === String(hmoSelectedId)
        )
        const hmoPoints = hmoSelectedOption
          ? Number(hmoSelectedOption.points) || 0
          : 0

        // Calculate total points of all non-HMO medical benefits (excluding current selection)
        let totalNonHmoPoints = 0
        for (const benefitKey in selectedMedicalBenefitsData) {
          // Skip the HMO benefit itself and the current benefit being modified
          if (
            String(benefitKey) === String(hmoBenefitForValidation.id) ||
            String(benefitKey) === benefitIdStr
          ) {
            continue
          }

          const selectedOptionKey = selectedMedicalBenefitsData[benefitKey]
          if (selectedOptionKey && String(selectedOptionKey) !== 'none') {
            const benefitGroup = medicalBenefitsData.value.find(
              (b) => String(b.id) === String(benefitKey)
            )
            if (benefitGroup) {
              const selectedOption = benefitGroup.points?.find(
                (o) => String(o.id) === String(selectedOptionKey)
              )
              if (selectedOption) {
                totalNonHmoPoints += Number(selectedOption.points) || 0
              }
            }
          }
        }

        // Check if adding the new selection would exceed HMO points
        const totalAfterSelection = totalNonHmoPoints + pointsForThisSelection
        if (totalAfterSelection > hmoPoints) {
          await showModal(
            '<span class="text-md font-semibold">Medical Benefits Exceed HMO Limit!</span>',
            `<span class="text-sm">The total points of other medical benefits (${totalAfterSelection.toFixed(2)}) cannot exceed the selected HMO benefit points (${hmoPoints.toFixed(2)}). Please adjust your selections.</span>`,
            'error',
            false,
            4000
          )
          return // Prevent the selection
        }
      }
    }

    // Validation: When HMO benefit is being changed, check if existing non-HMO benefits exceed the new HMO limit
    if (isSelectingHmoBenefit && hmoBenefitForValidation) {
      const newHmoPoints = pointsForThisSelection

      // Calculate total points of all currently selected non-HMO medical benefits
      let totalNonHmoPoints = 0
      for (const benefitKey in selectedMedicalBenefitsData) {
        // Skip the HMO benefit itself
        if (String(benefitKey) === String(hmoBenefitForValidation.id)) {
          continue
        }

        const selectedOptionKey = selectedMedicalBenefitsData[benefitKey]
        if (selectedOptionKey && String(selectedOptionKey) !== 'none') {
          const benefitGroup = medicalBenefitsData.value.find(
            (b) => String(b.id) === String(benefitKey)
          )
          if (benefitGroup) {
            const selectedOption = benefitGroup.points?.find(
              (o) => String(o.id) === String(selectedOptionKey)
            )
            if (selectedOption) {
              totalNonHmoPoints += Number(selectedOption.points) || 0
            }
          }
        }
      }

      // TODO: Re-enable validation when needed in the future
      // Disabled in favor of new implementation in Benefit group maintenance
      // Check if existing non-HMO benefits exceed the new HMO points
      // if (totalNonHmoPoints > newHmoPoints) {
      //   await showModal(
      //     '<span class="text-md font-semibold">Medical Benefits Exceed HMO Limit!</span>',
      //     `<span class="text-sm">The total points of other medical benefits (${totalNonHmoPoints.toFixed(2)}) cannot exceed the selected HMO benefit points (${newHmoPoints.toFixed(2)}). Please adjust your other medical benefit selections first.</span>`,
      //     'error',
      //     false,
      //     4000
      //   )
      //   return // Prevent the selection
      // }
    }

    // Check if this new selection will exceed the total available points
    if (
      wouldExceedFlexPoints.value(pointsForThisSelection, currentPointsForGroup)
    ) {
      const confirmed = await showModal(
        '<span class="text-md font-semibold">Insufficient Flexible Benefits Credits!</span>',
        `<span class="text-sm">By proceeding, you confirm your consent to salary deduction for excess points for the year ${employeeBenefitsEnrollmentForm.value.flexben_year}.</span>`,
        '',
        true,
        2000
      )

      // If the user cancels, do not proceed with the selection
      if (!confirmed) {
        return // Exit the function, preventing the selection
      }
    }
  }

  const newSelectedId = isCurrentlySelected ? 'none' : optionIdStr

  // If the clicked option is already selected, deselect it. Otherwise, select it.
  // Use benefitIdStr as key to ensure consistent string-based key access
  selectedMedicalBenefitsData[benefitIdStr] = newSelectedId

  // Also update the 'selected' property in the main medicalBenefitsData array
  // to ensure data consistency, especially for saving drafts.
  const benefitGroup = medicalBenefitsData.value.find(
    (b) => String(b.id) === benefitIdStr
  )
  if (benefitGroup && Array.isArray(benefitGroup.points)) {
    benefitGroup.points = benefitGroup.points.map((point) => {
      const newPoint = { ...point }
      // If this point is the newly selected one, set selected = 1
      // Convert both to strings for comparison
      if (String(point.id) === newSelectedId) {
        newPoint.selected = 1
      }
      // If this point was previously selected but now isn't, remove the key
      else if (point.selected === 1) {
        delete newPoint.selected
      }
      return newPoint
    })
  }
}

// Find the HMO benefit to check its selection status
const selectedParentHmoBenefit = computed(() =>
  medicalBenefitsData.value.find((b) => b.is_hmo_employee == '1')
)

// Find the selected HMO point
// to be used for medical benefits that requires a parent HMO
// and is usually a primary or secondary dependent benefit
const selectedHmoPoint = computed(() => {
  if (
    !selectedParentHmoBenefit.value ||
    !Array.isArray(selectedParentHmoBenefit.value.points)
  ) {
    return null
  }
  return (
    selectedParentHmoBenefit.value.points.find((p) => p.selected === 1) || null
  )
})

// Check if the HMO benefit is selected
const isHmoBenefitSelected = computed(() => {
  if (!selectedParentHmoBenefit.value) return false
  const hmoSelection =
    selectedMedicalBenefitsData[selectedParentHmoBenefit.value.id]
  return hmoSelection && hmoSelection !== 'none'
})

// Watch for changes on the HMO benefit selection
watch(isHmoBenefitSelected, (isSelected) => {
  if (!isSelected) {
    // If HMO is deselected, turn off all dependent-required benefits
    medicalBenefitsData.value.forEach((benefit) => {
      if (
        benefit.is_required_dependent == '1' &&
        benefit.is_hmo_employee != '1'
      ) {
        selectedMedicalBenefitsData[benefit.id] = 'none'
      }
    })
  }
})

// Note: The selected HMO point is now passed directly to AddUpdateDependent modal
// via dependentData.selected_parent_hmo_benefit when opening the modal,
// rather than being added to every medical benefit object.

// Watch for changes in coverage type to reset dependent benefits if needed
watch(
  () => employeeBenefitsEnrollmentForm.value.coverage_type.description,
  (newCoverageType) => {
    if (newCoverageType === 'Without dependent') {
      medicalBenefitsData.value.forEach((benefit) => {
        if (
          benefit.policy === 'PRIMARY DEPENDENT' ||
          benefit.policy === 'SECONDARY DEPENDENT'
        ) {
          // Reset the selection for this dependent-related benefit
          selectedMedicalBenefitsData[benefit.id] = 'none'

          // Also remove the 'selected: 1' flag from the points array to keep data consistent
          if (Array.isArray(benefit.points)) {
            benefit.points.forEach((point) => {
              if (point.selected === 1) {
                delete point.selected
              }
            })
          }
        }
      })
    }
  },
  { deep: true }
)

const userChoiceString = ref('')
const showUserChoiceString = ref(false)

// Watch for tab changes and show modal if switching to Medical Benefits with unused flex points
watch(activeTab, async (newTab, oldTab) => {
  // Show modal every time when switching TO medical-benefits tab (not on initial load)

  if (newTab === 'medical-benefits' && oldTab && !isEnrolled.value) {
    // Check if there are unused flex points (using threshold to avoid floating point precision issues)
    // Since we display with 2 decimal places, check if value is meaningfully greater than 0
    if (unusedFlexPoints.value > 0.01) {
      const userChoice = await showModal(
        '<span class="text-sm font-semibold">Medical Benefits Confirmation</span>',
        '<span class="mt-2 text-xs !text-left"><p>Topping up your medical premium or adding a dependent may come with charges.</p><br><p>Would you like these charges to be deducted from your <span class="font-semibold">Unused Flex Points</span> or through <span class="font-semibold">Salary Deduction</span>?</p><br><p>Note: If you select Unused Flex Points, any amount that exceeds your balance will be considered Excess Flex Points and deducted from your salary.</p><br>',
        'warning',
        true,
        4000,
        ['Salary Deduction', 'Unused Flex Points'],
        true
      )

      userChoiceString.value = userChoice
        ? 'Unused Flex Points'
        : 'Salary Deduction'
      // Set is_deduct_unused in the form so the computed property useUnusedFlexPointsForMedicalBenefits can read it
      // true = user selected "Unused Flex Points" (confirm button), false = user selected "Salary Deduction" (cancel button)
      employeeBenefitsEnrollmentForm.value.is_deduct_unused = userChoice ? 1 : 0

      // Show the badge when user makes a choice (they've now created a draft)
      showUserChoiceString.value = true

      // Store original values before the user makes a choice
      const originalMedicalPoints = totalUsedPointsMedical.value

      // console.log('🔍 Original Values (Before User Choice):', {
      //   originalUnusedFlexPoints: baseUnusedFlexPoints.toFixed(2),
      //   originalMedicalPoints: originalMedicalPoints.toFixed(2),
      //   totalAvailableFlexPoints: total,
      //   usedFlexPoints: used,
      // })

      // Wait for computed properties to update after user choice
      await nextTick()

      // Log the updated values after the choice
      // const updatedUnusedFlexPoints = unusedFlexPoints.value
      // console.log('✅ Updated Values (After User Choice):', {
      //   userChoice: useUnusedFlexPointsForMedicalBenefits.value
      //     ? 'Yes - Use Unused Flex Points for Medical Benefits'
      //     : 'No - Keep Original Unused Flex Points',
      //   originalUnusedFlexPoints: baseUnusedFlexPoints.toFixed(2),
      //   updatedUnusedFlexPoints: updatedUnusedFlexPoints.toFixed(2),
      //   medicalPremium: originalMedicalPoints.toFixed(2),
      //   adjustment: useUnusedFlexPointsForMedicalBenefits.value
      //     ? `-${originalMedicalPoints.toFixed(2)} (subtracted medical premium)`
      //     : 'No change',
      // })
    }
  }
})

const medDependentCols = ref([
  { key: 'full_name', label: 'Full Name' },
  { key: 'relationship', label: 'Relationship' },
  { key: 'gender', label: 'Gender' },
  { key: 'birthdate', label: 'Birthdate' },
])

const noActiveEnrollment = ref(false)

// Store interval reference for cleanup
const privacyCheckInterval = ref(null)
const privacyCheckTimeout = ref(null)

// ============================================================================
// USER GUIDE SETUP
// ============================================================================
const {
  isActive: guideIsActive,
  currentStep: guideCurrentStep,
  currentStepNumber: guideCurrentStepNumber,
  totalSteps: guideTotalSteps,
  isFirstStep: guideIsFirstStep,
  isLastStep: guideIsLastStep,
  progress: guideProgress,
  targetRect: guideTargetRect,
  tooltipPosition: guideTooltipPosition,
  tooltipPlacement: guideTooltipPlacement,
  start: startGuide,
  next: nextGuide,
  previous: previousGuide,
  skip: skipGuide,
} = useUserGuide({
  tourId: benefitsEnrollmentFormTour.id,
  steps: benefitsEnrollmentFormTour.steps,
  autoStart: false,
  showOnlyOnce: false,
})

const guideProps = computed(() => ({
  isActive: guideIsActive.value,
  currentStep: guideCurrentStep.value,
  currentStepNumber: guideCurrentStepNumber.value,
  totalSteps: guideTotalSteps.value,
  isFirstStep: guideIsFirstStep.value,
  isLastStep: guideIsLastStep.value,
  progress: guideProgress.value,
  targetRect: guideTargetRect.value,
  tooltipPosition: guideTooltipPosition.value,
  tooltipPlacement: guideTooltipPlacement.value,
}))

const tourAutoStart = async (forceWaitForPrivacy = false) => {
  // Auto-start the Benefits Enrollment Form tour
  // Wait for the privacy statement modal to be closed before starting the tour
  await nextTick()

  const PRIVACY_STATEMENT_SEEN_KEY = 'privacy_statement_seen'
  const PRIVACY_HANDLED_FLAG = 'privacy_statement_handled_in_session'

  // Check if privacy statement has already been seen
  const checkPrivacyStatement = () => {
    return sessionStorage.getItem(PRIVACY_STATEMENT_SEEN_KEY) === 'true'
  }

  // Check if privacy statement was already handled in this session
  const privacyAlreadyHandled =
    sessionStorage.getItem(PRIVACY_HANDLED_FLAG) === 'true'

  // Get initial state of privacy statement
  const initialPrivacyState = checkPrivacyStatement()

  // Cleanup function
  const cleanup = () => {
    if (privacyCheckInterval.value) {
      clearInterval(privacyCheckInterval.value)
      privacyCheckInterval.value = null
    }
    if (privacyCheckTimeout.value) {
      clearTimeout(privacyCheckTimeout.value)
      privacyCheckTimeout.value = null
    }
  }

  // Start tour function
  const startTour = () => {
    if (!userGuideStore.isTourCompleted(benefitsEnrollmentFormTour.id)) {
      userGuideStore.startTour(benefitsEnrollmentFormTour.id)
    }
  }

  // If privacy statement was already handled in this session, don't start the tour
  // Tour should only start if privacy statement was just shown and closed
  if (privacyAlreadyHandled && !forceWaitForPrivacy) {
    return
  }

  // If not forcing wait (not first login), don't auto-start the tour
  // Tours should only start when the user actively closes the privacy statement on first login
  // This prevents tours from appearing "out of nowhere" when navigating to the form
  if (!forceWaitForPrivacy) {
    return
  }

  // Only set up interval and timeout when we're explicitly waiting for privacy statement (first login)
  // Poll sessionStorage every 500ms until privacy statement is seen (user clicks "Agree and Continue")
  // IMPORTANT: Only start tour if the state CHANGES from initial state to 'true'
  privacyCheckInterval.value = setInterval(() => {
    const currentState = checkPrivacyStatement()
    // Only trigger if the state changed from initial to 'true' (user just clicked the button)
    if (currentState && !initialPrivacyState) {
      // console.log('>> Privacy statement closed! Starting tour in 1 second...')
      cleanup()
      // Wait a bit after privacy statement is closed before starting tour
      // This ensures the modal is fully closed and UI is ready
      setTimeout(() => {
        // console.log('>> Starting tour now')
        startTour()
      }, 1000)
    }
  }, 500)

  // Safety timeout: only set up when we're actually waiting for privacy statement to be closed (first login)
  // This prevents unexpected tour starts when user navigates to the form without interacting
  privacyCheckTimeout.value = setTimeout(() => {
    // console.log('>> Safety timeout reached, checking if tour should start')
    cleanup()
    // Only start if tour hasn't been completed and we were actually waiting for privacy statement
    if (!userGuideStore.isTourCompleted(benefitsEnrollmentFormTour.id)) {
      // console.log('>> Starting tour via safety timeout')
      startTour()
    } else {
      // console.log('>> Tour already completed, skipping safety timeout start')
    }
  }, 30000)
}

const tooltipText = ref(
  'Excess Flex points = Used Flex Points - (Total Flex Points - Unused Flex Points)'
)

// Simulate fetching data when the component mounts
onMounted(async () => {
  if (isFirstLogin.value) {
    // Wait a bit to ensure the modal ref is initialized in App.vue
    await nextTick()
    setTimeout(() => {
      const PRIVACY_STATEMENT_SEEN_KEY = 'privacy_statement_seen'
      const PRIVACY_HANDLED_FLAG = 'privacy_statement_handled_in_session'

      // Check if privacy statement was already handled in this session
      // If it was handled, don't show it again even if isFirstLogin is true
      const alreadyHandled =
        sessionStorage.getItem(PRIVACY_HANDLED_FLAG) === 'true'

      // if (alreadyHandled) {
      //   // Privacy statement already handled in this session, don't show modal or start tour
      //   console.log(
      //     '>> Privacy statement already handled in this session, skipping modal and tour'
      //   )
      //   return
      // }

      // If not handled yet, check if keys exist and clear them only if needed
      // This ensures isFirstLogin is the single source of truth for NEW sessions
      // But respects the handled flag for the current session
      const hasSeenKey =
        sessionStorage.getItem(PRIVACY_STATEMENT_SEEN_KEY) === 'true'

      if (hasSeenKey) {
        sessionStorage.removeItem(PRIVACY_STATEMENT_SEEN_KEY)
      }

      // Since isFirstLogin is true and privacy hasn't been handled in this session,
      // we can directly open the privacy statement and start the tour
      openPrivacyStatement()

      // Start the tour auto-start process which will ALWAYS wait for privacy statement to be closed
      // Pass true to forceWaitForPrivacy to ensure we wait for the user to click "Agree and Continue"
      tourAutoStart(true)
    }, 100)
  } else {
    // If not first login, check if we should start the tour anyway
    tourAutoStart(false)
  }

  // DEBUG: Log initial mount state
  // if (process.env.NODE_ENV === 'development') {
  //   console.group('🚀 Component Mount - Initial State')
  //   console.log('Initial used_flex_points:', employeeBenefitsEnrollmentForm.value.used_flex_points)
  //   console.log('Initial total_available_flexben_points:', employeeBenefitsEnrollmentForm.value.total_available_flexben_points)
  // }

  // FIX: Don't set used_flex_points to 0 on mount - let the watcher handle it
  // The watcher will update it based on computed totalUsedPoints once data is loaded
  // Setting it to 0 here can cause issues if data is loaded asynchronously
  // employeeBenefitsEnrollmentForm.value.used_flex_points = 0

  try {
    // Check if user has user_id before proceeding
    if (!user.value?.user_id) {
      // Wait a bit for the user data to be loaded
      await new Promise((resolve) => setTimeout(resolve, 1000))
    }

    const userStoreRes = await userStore.fetchUserById(user.value?.user_id)

    // Check if the response has the expected structure
    if (userStoreRes && userStoreRes.data) {
      isUserAdmin.value = userStoreRes.data.user.is_admin == '1' ? true : false
    } else {
      isUserAdmin.value = false
    }
  } catch (error) {
    isUserAdmin.value = false
  }

  // if (isUserAdmin.value) {
  //   handleShowToast(
  //     'This enrollment form is read-only for admins and cannot be edited or submitted.',
  //     '',
  //     'success',
  //     5000,
  //     // Custom classes to position the toast at the bottom-left
  //     'fixed top-35 left-180 !w-auto animate-pulse'
  //   )
  // }

  // Check for any ongoing sync jobs when the component mounts
  sysStore.checkAndResumePolling()

  const res = await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()

  if (res.success) {
    // load benefit groups data - important for validation of active medical benefits
    await benefitsGroupStore.fetchAllBenefitsGroups()

    noActiveEnrollment.value = false

    // DEBUG: Log before data parsing
    // if (process.env.NODE_ENV === 'development') {
    //   console.log('📥 Data fetched successfully, parsing...')
    //   console.log('Backend used_flex_points:', res.data.data?.used_flex_points)
    //   console.log('Backend total_available_flexben_points:', res.data.data?.total_available_flexben_points)
    // }

    // Only show badge if there's a draft (both form_status_id and is_deduct_unused are present)
    // If they're not present, it means it's a new enrollment and we don't show the badge
    if (
      res.data.data.form_status_id &&
      res.data.data.is_deduct_unused !== undefined &&
      res.data.data.is_deduct_unused !== null
    ) {
      showUserChoiceString.value = true
      // Set userChoiceString only if there's a draft
      userChoiceString.value =
        res.data.data.is_deduct_unused == '1' ||
        res.data.data.is_deduct_unused == 1
          ? 'Unused Flex Points'
          : 'Salary Deduction'
    } else {
      // New enrollment - don't show badge
      showUserChoiceString.value = false
      userChoiceString.value = ''
    }

    await handleDataParser({ ...res.data.data })

    // DEBUG: Log after data parsing
    // if (process.env.NODE_ENV === 'development') {
    //   console.log('✅ Data parsing complete')
    //   console.log('Final used_flex_points:', employeeBenefitsEnrollmentForm.value.used_flex_points)
    //   console.log('Final total_available_flexben_points:', employeeBenefitsEnrollmentForm.value.total_available_flexben_points)
    //   console.log('Computed totalUsedPoints:', totalUsedPointsRaw.value)
    //   console.groupEnd()
    // }
  } else {
    errorRequireFillUpFields.value = res.error.message
    hasErrorRequireFillUpFields.value = true

    // await showModal(
    //   `<span class="text-sm font-semibold">${res.error.message}</span>`,
    //   '',
    //   'error',
    //   false,
    //   2000
    // )

    // if (res.error.message.includes('empty: Cost center.')) {
    //   await showModal(
    //     'Please verify and set up a Cost center to your profile.',
    //     '',
    //     'error',
    //     false,
    //     2000
    //   )
    // }

    // if (res.error.message == 'No active flexben year found') {
    //   noActiveEnrollment.value = true
    // }
  }
})

// Cleanup intervals and timeouts on component unmount
onBeforeUnmount(() => {
  if (privacyCheckInterval.value) {
    clearInterval(privacyCheckInterval.value)
    privacyCheckInterval.value = null
  }
  if (privacyCheckTimeout.value) {
    clearTimeout(privacyCheckTimeout.value)
    privacyCheckTimeout.value = null
  }
})
</script>
<template>
  <!-- This main wrapper div establishes the scrolling context for the entire form -->
  <div>
    <!-- Enrollment Header -->
    <EnrollmentHeader />

    <div v-if="!noActiveEnrollment">
      <div class="relative w-full">
        <svg
          class="w-full h-auto max-w-full"
          viewBox="0 0 1160 63"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g opacity="0.7" clip-path="url(#clip0_5217_165853)">
            <path
              opacity="0.05"
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M-887.664 -147.984L-794.18 -218.8C-700.696 -289.615 -513.728 -431.245 -333.813 -432.965C-153.898 -434.685 18.9634 -296.494 192.91 -179.829C366.857 -63.1628 541.889 31.9783 720.719 51.7831C899.548 71.5879 1082.18 16.0563 1173.49 -11.7095L1264.8 -39.4753L1255.04 154.247L1165.35 149.726C1075.67 145.204 896.293 136.162 716.921 127.119C537.548 118.077 358.176 109.035 178.804 99.9921C-0.568253 90.9497 -179.94 81.9073 -359.313 72.8648C-538.685 63.8224 -718.057 54.78 -807.743 50.2588L-897.429 45.7375L-887.664 -147.984Z"
              fill="#3C86CD"
            />
            <path
              opacity="0.05"
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M-931.794 -109.008L-838.31 -179.823C-744.827 -250.638 -557.859 -392.268 -377.944 -393.988C-198.029 -395.708 -25.1674 -257.518 148.779 -140.852C322.726 -24.1862 497.758 70.9549 676.588 90.7597C855.417 110.564 1038.04 55.0329 1129.36 27.2671L1220.67 -0.498704L1210.91 193.223L1121.22 188.702C1031.53 184.181 852.162 175.138 672.79 166.096C493.418 157.054 314.045 148.011 134.673 138.969C-44.6991 129.926 -224.071 120.884 -403.444 111.841C-582.816 102.799 -762.188 93.7565 -851.874 89.2353L-941.56 84.7141L-931.794 -109.008Z"
              fill="#3C86CD"
            />
            <path
              opacity="0.05"
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M-974.147 -63.6027L-880.663 -134.418C-787.179 -205.233 -600.211 -346.863 -420.296 -348.583C-240.382 -350.303 -67.52 -212.113 106.427 -95.4467C280.373 21.2191 455.405 116.36 634.235 136.165C813.065 155.97 995.692 100.438 1087.01 72.6724L1178.32 44.9066L1168.55 238.629L1078.87 234.107C989.182 229.586 809.809 220.544 630.437 211.501C451.065 202.459 271.693 193.416 92.3206 184.374C-87.0517 175.332 -266.424 166.289 -445.796 157.247C-625.168 148.204 -804.541 139.162 -894.227 134.641L-983.913 130.119L-974.147 -63.6027Z"
              fill="#3C86CD"
            />
          </g>
          <defs>
            <clipPath id="clip0_5217_165853">
              <rect
                width="1200"
                height="76"
                fill="white"
                transform="translate(0 -13)"
              />
            </clipPath>
          </defs>
        </svg>
        <div class="absolute inset-0 flex items-center">
          <h2
            class="text-sm font-semibold text-gray-800 dark:text-white px-4 py-2 personnel-information"
          >
            Personnel Information
          </h2>
        </div>
      </div>
      <div>
        <!-- Responsive Grid Layout for Personnel Information -->
        <div class="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div class="flex gap-2">
            <InputWithFloatingLabel
              class="flex-1"
              v-model="employeeBenefitsEnrollmentForm.employee_num"
              :fieldLabel="'Employee number'"
              :disabled="true"
            />
            <InputWithFloatingLabel
              class="flex-1"
              v-model="employeeBenefitsEnrollmentForm.ipin"
              :fieldLabel="'IPIN'"
              :disabled="true"
            />
          </div>
          <InputWithFloatingLabel
            v-model="employeeBenefitsEnrollmentForm.full_name"
            :fieldLabel="'Employee Name'"
            :disabled="true"
          />
          <InputWithFloatingLabel
            v-model="employeeBenefitsEnrollmentForm.gender"
            :fieldLabel="'Gender'"
            :disabled="true"
          />
          <div class="relative">
            <InputWithFloatingLabel
              class="w-full"
              v-model="employeeBenefitsEnrollmentForm.civil_status.description"
              :fieldLabel="'Civil Status'"
              :disabled="true"
            />
            <div class="absolute right-3 top-1/2 -translate-y-1/2">
              <button
                class="text-xs"
                :class="
                  isEnrolled
                    ? 'text-blue-300 dark:text-gray-500'
                    : 'text-blue-500 dark:text-white'
                "
                @click="openUpdateCivilStatus"
                :disabled="isEnrolled || isUserAdmin"
              >
                Update
              </button>
            </div>
          </div>
        </div>
        <div class="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <InputWithFloatingLabel
            v-model="employeeBenefitsEnrollmentForm.cost_center"
            :fieldLabel="'Cost Center'"
            :disabled="true"
          />
          <div class="relative">
            <InputWithFloatingLabel
              v-model="employeeBenefitsEnrollmentForm.coverage_type.description"
              :fieldLabel="'Coverage Type'"
              :disabled="true"
            />
            <div class="absolute right-3 top-1/2 -translate-y-1/2">
              <button
                class="text-xs"
                :class="
                  isEnrolled
                    ? 'text-blue-300 dark:text-gray-500'
                    : 'text-blue-500 dark:text-white'
                "
                @click="openUpdateCoverageType"
                :disabled="isEnrolled || isUserAdmin"
              >
                Update
              </button>
            </div>
          </div>
          <!-- <DropdownSelect 
                      class="flex-1" 
                      label="Coverage Type" 
                      v-model="employeeBenefitsEnrollmentForm.coverage_type.id" 
                      :options="coverageTypes"
                      :disabled="true"
                  /> -->
          <InputWithFloatingLabel
            class="flex-1 min-w-[calc(50%-0.25rem)] lg:min-w-0"
            v-model="employeeBenefitsEnrollmentForm.flexben_year"
            :fieldLabel="'FlexBen Year'"
            :disabled="true"
          />
          <InteractiveInputWithFloatingLabel
            class="flex-1 min-w-[calc(50%-0.25rem)] lg:min-w-0"
            v-model="employeeBenefitsEnrollmentForm.form_status"
            :fieldLabel="'FlexBen Status'"
            :forceBorder="
              employeeBenefitsEnrollmentForm.form_status !== 'Enrolled'
                ? 'border-red-500'
                : ''
            "
            :disabled="true"
          />
        </div>
      </div>
      <!-- Sticky container for summary and tabs -->
      <div class="sticky top-[60px] z-10 bg-white dark:bg-gray-800 pt-2 pb-1">
        <div class="relative w-full">
          <svg
            class="w-full h-auto max-w-full"
            viewBox="0 0 1160 63"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <g opacity="0.7" clip-path="url(#clip0_5217_165853)">
              <path
                opacity="0.05"
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M-887.664 -147.984L-794.18 -218.8C-700.696 -289.615 -513.728 -431.245 -333.813 -432.965C-153.898 -434.685 18.9634 -296.494 192.91 -179.829C366.857 -63.1628 541.889 31.9783 720.719 51.7831C899.548 71.5879 1082.18 16.0563 1173.49 -11.7095L1264.8 -39.4753L1255.04 154.247L1165.35 149.726C1075.67 145.204 896.293 136.162 716.921 127.119C537.548 118.077 358.176 109.035 178.804 99.9921C-0.568253 90.9497 -179.94 81.9073 -359.313 72.8648C-538.685 63.8224 -718.057 54.78 -807.743 50.2588L-897.429 45.7375L-887.664 -147.984Z"
                fill="#3C86CD"
              />
              <path
                opacity="0.05"
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M-931.794 -109.008L-838.31 -179.823C-744.827 -250.638 -557.859 -392.268 -377.944 -393.988C-198.029 -395.708 -25.1674 -257.518 148.779 -140.852C322.726 -24.1862 497.758 70.9549 676.588 90.7597C855.417 110.564 1038.04 55.0329 1129.36 27.2671L1220.67 -0.498704L1210.91 193.223L1121.22 188.702C1031.53 184.181 852.162 175.138 672.79 166.096C493.418 157.054 314.045 148.011 134.673 138.969C-44.6991 129.926 -224.071 120.884 -403.444 111.841C-582.816 102.799 -762.188 93.7565 -851.874 89.2353L-941.56 84.7141L-931.794 -109.008Z"
                fill="#3C86CD"
              />
              <path
                opacity="0.05"
                fill-rule="evenodd"
                clip-rule="evenodd"
                d="M-974.147 -63.6027L-880.663 -134.418C-787.179 -205.233 -600.211 -346.863 -420.296 -348.583C-240.382 -350.303 -67.52 -212.113 106.427 -95.4467C280.373 21.2191 455.405 116.36 634.235 136.165C813.065 155.97 995.692 100.438 1087.01 72.6724L1178.32 44.9066L1168.55 238.629L1078.87 234.107C989.182 229.586 809.809 220.544 630.437 211.501C451.065 202.459 271.693 193.416 92.3206 184.374C-87.0517 175.332 -266.424 166.289 -445.796 157.247C-625.168 148.204 -804.541 139.162 -894.227 134.641L-983.913 130.119L-974.147 -63.6027Z"
                fill="#3C86CD"
              />
            </g>
            <defs>
              <clipPath id="clip0_5217_165853">
                <rect
                  width="1200"
                  height="76"
                  fill="white"
                  transform="translate(0 -13)"
                />
              </clipPath>
            </defs>
          </svg>
          <div class="absolute inset-0 flex items-center">
            <h2
              class="text-sm font-semibold text-gray-800 px-4 py-2 dark:text-white flex-points-summary"
            >
              Flex Points Summary
            </h2>
          </div>
        </div>
        <div
          v-if="isEnrolled && !isUserAdmin"
          class="bg-amber-50 dark:bg-gray-500 rounded-md px-4 py-2 text-xs dark:text-white mt-2"
        >
          You've already submitted an enrollment form for this year. If you'd
          like to check its details, go to FlexBen History, and choose your
          submitted form.
        </div>
        <div
          v-if="isUserAdmin"
          class="bg-amber-50 dark:bg-gray-500 rounded-md px-4 py-2 text-xs dark:text-white mt-2"
        >
          This enrollment form is read-only for admins and cannot be edited or
          submitted.
        </div>
        <div class="mt-4">
          <!-- Responsive Grid Layout for Flex Points Summary -->
          <div
            class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3"
          >
            <InputWithFloatingLabel
              v-model="
                employeeBenefitsEnrollmentForm.total_available_flexben_points
              "
              :fieldLabel="'Total Flex Points'"
              :showCommas="true"
              :disabled="true"
            />
            <InputWithFloatingLabel
              :modelValue="previewUsedFlexPoints.toFixed(2)"
              :fieldLabel="'Used Flex Points'"
              :showCommas="true"
              :disabled="true"
            />
            <InputWithFloatingLabel
              v-show="false"
              v-model="employeeBenefitsEnrollmentForm.used_flex_points"
              :fieldLabel="'Used Flex Pointszzzz'"
              :showCommas="true"
              :disabled="true"
            />
            <InputWithFloatingLabel
              :modelValue="unusedFlexPoints.toFixed(2)"
              :fieldLabel="'Unused Flex Points'"
              :showCommas="true"
              :disabled="true"
            />
            <InputWithFloatingLabel
              :modelValue="adjustedExcessFlexPoints.toFixed(2)"
              :fieldLabel="'Excess Flex Points'"
              :showCommas="true"
              :encloseParenthesis="true"
              :disabled="true"
            >
              <div class="absolute right-3 top-1/2 -translate-y-1/2">
                <AnimatedButton class="cursor-pointer" :tooltip="tooltipText">
                  <span>
                    <svg
                      class="w-4 h-4 text-gray-400 dark:text-white"
                      aria-hidden="true"
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      fill="none"
                      viewBox="0 0 24 24"
                    >
                      <path
                        stroke="currentColor"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M10 11h2v5m-2 0h4m-2.592-8.5h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
                      />
                    </svg>
                  </span>
                  <span class="sr-only">Show tooltip</span>
                </AnimatedButton>
              </div>
            </InputWithFloatingLabel>
            <InputWithFloatingLabel
              v-if="!useUnusedFlexPointsForMedicalBenefits"
              :modelValue="totalMedicalPremium.toFixed(2)"
              :fieldLabel="'Total Medical Premium'"
              :showCommas="true"
              :encloseParenthesis="true"
              :disabled="true"
            />
            <InputWithFloatingLabel
              class="flex-1"
              :modelValue="pointsEquivalentToPeso.toFixed(2)"
              :fieldLabel="'Excess Flex Points Equivalent To Pesos'"
              :disabled="true"
              :showCommas="true"
              :encloseParenthesis="true"
              :isCurrency="true"
            />
          </div>
        </div>
        <!-- This instance of EnrollmentBenefitTabs is for the sticky headers ONLY. Note the empty slots. -->
        <!-- put to have user choice badge :miscBadge="userChoiceString" -->
        <EnrollmentBenefitTabs
          v-if="!hasErrorRequireFillUpFields"
          class="mt-4 benefit-tabs"
          :tabItems="tabItems"
          v-model="activeTab"
          :generalTab="false"
          :miscBadge="userChoiceString"
          :showMiscBadge="showUserChoiceString"
        />
        <div v-else>
          <p class="mt-2 ml-5 text-center text-red-500">
            {{ formattedErrorRequireFillUpFields }}
          </p>
        </div>
      </div>
      <!-- This container holds the tab content, which will scroll underneath the sticky header -->
      <div class="mt-4">
        <div
          v-show="activeTab === 'cash-allowances'"
          class="cash-allowances-section"
        >
          <AllowanceGroup
            v-for="allowance in renderableCashAllowances"
            :key="allowance.id"
            :title="allowance.description"
            :options="allowance.points"
            v-model="selectedCashAllowances[allowance.id]"
            :disabled="isEnrolled"
            :isUserAdmin="isUserAdmin"
            :is_moda="allowance.is_moda"
            :default_points_id="allowance.default_points_id"
            @update:options="
              (newOptions) => handleOptionsUpdate(allowance.id, newOptions)
            "
            @before-select="
              (payload) => handleCashAllowanceSelect(allowance.id, payload)
            "
          />
        </div>
        <div
          v-show="activeTab === 'medical-benefits'"
          class="medical-benefits-section"
        >
          <MedicalBenefits
            :dataTableKeys="medicalDataTableKeys"
            :benefits="medicalBenefitsData"
            :coverageType="
              employeeBenefitsEnrollmentForm.coverage_type.description
            "
            :isUserAdmin="isUserAdmin"
            :selectedBenefits="selectedMedicalBenefitsData"
            :isEnrolled="isEnrolled"
            @update:benefits="handleMedicalBenefitsUpdate"
            @add-dependent="openAddUpdateDependent"
            @edit-dependent="
              ({ row, medBenefit }) => handleEditRow({ row, medBenefit })
            "
            @delete-dependent="handleDeleteRow"
            @before-select="handleMedicalBenefitSelect"
          />
        </div>
      </div>
      <div class="mt-4">
        <div
          id="button-group"
          class="py-3 flex justify-end gap-2"
          v-if="!isUserAdmin"
        >
          <AnimatedFormButton
            class="save-draft-button"
            v-if="!isEnrolled"
            :bgColor="'bg-transparent'"
            :textColor="'text-gray-600'"
            :label="'Save as Draft'"
            @click="handleSaveDraft((isDraft = true))"
            :disabled="hasErrorRequireFillUpFields"
          />
          <AnimatedFormButton
            class="submit-button"
            v-if="!isEnrolled"
            :bgColor="'bg-blue-500'"
            :textColor="'text-white'"
            :label="'Submit'"
            @click="handleSubmit((isDraft = false))"
            :disabled="hasErrorRequireFillUpFields"
          />
          <AnimatedFormButton
            v-if="isEnrolled"
            :bgColor="'bg-blue-700'"
            :textColor="'text-white'"
            :label="'Download Form'"
            @click="handlePreviewAndDownloadPDF()"
          >
            <div>
              <svg
                class="ml-2 w-[20px] h-[21px]"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3.33594 13.334V14.1673C3.33594 14.8304 3.59933 15.4662 4.06817 15.9351C4.53701 16.4039 5.1729 16.6673 5.83594 16.6673H14.1693C14.8323 16.6673 15.4682 16.4039 15.937 15.9351C16.4059 15.4662 16.6693 14.8304 16.6693 14.1673V13.334M13.3359 10.0007L10.0026 13.334M10.0026 13.334L6.66927 10.0007M10.0026 13.334V3.33398"
                  stroke="white"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </AnimatedFormButton>
        </div>
        <!-- temporary hide the Download Form for admin -->
        <!-- <div v-else>
          <AnimatedFormButton
            :bgColor="'bg-blue-700'"
            :textColor="'text-white'"
            :label="'Download Form'"
            @click="handlePreviewAndDownloadPDF()"
          >
            <div>
              <svg
                class="ml-2 w-[20px] h-[21px]"
                viewBox="0 0 20 20"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M3.33594 13.334V14.1673C3.33594 14.8304 3.59933 15.4662 4.06817 15.9351C4.53701 16.4039 5.1729 16.6673 5.83594 16.6673H14.1693C14.8323 16.6673 15.4682 16.4039 15.937 15.9351C16.4059 15.4662 16.6693 14.8304 16.6693 14.1673V13.334M13.3359 10.0007L10.0026 13.334M10.0026 13.334L6.66927 10.0007M10.0026 13.334V3.33398"
                  stroke="white"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
          </AnimatedFormButton>
        </div> -->
      </div>
    </div>
    <div v-else>
      <p>No active flexben year found</p>
    </div>
    <Teleport to="body">
      <AddUpdateDependent
        v-if="isModalOpenAddUpdateDependent"
        :dependentData="dependentData"
        :isEdit="isEditAddUpdateDependent"
        @close="isModalOpenAddUpdateDependent = false"
        @update-successful="handleAddUpdateDependentSuccess"
        @draft-status="handleSaveDraft((isDraft = true))"
      />
      <UpdateCivilStatus
        v-if="isModalOpenUpdateCivilStatus"
        :civilStatusData="employeeBenefitsEnrollmentForm.civil_status"
        @close="isModalOpenUpdateCivilStatus = false"
        @update-successful="handleCivilStatusUpdateSuccess"
      />
      <UpdateCoverageType
        v-if="isModalOpenUpdateCoverageType"
        :coverageTypeData="employeeBenefitsEnrollmentForm.coverage_type"
        @close="isModalOpenUpdateCoverageType = false"
        @update-successful="handleCoverageTypeUpdateSuccess"
      />
      <EnrollmentSummary
        v-if="isModalOpenEnrollmentSummary"
        :enrollmentData="enrollmentData"
        @close="isModalOpenEnrollmentSummary = false"
        @agree-certify-authorize="handleAgreeCertifyAuthorize"
      />
      <SubmittedEnrollmentFormPDF
        v-if="isModalOpenSubmittedEnrollmentFormPDF"
        :enrollmentData="enrollmentData"
        @close="closeSubmittedEnrollmentFormPDF"
        @pdf-generated="handlePdfGenerated"
      />
      <PreviewEnrollmentPDF
        v-if="isModalOpenPreviewEnrollmentPDF"
        :pdfData="pdfData"
        @close="closePreviewEnrollmentPDF"
      />
    </Teleport>

    <!-- User Guide Components -->
    <UserGuide
      v-bind="guideProps"
      @next="nextGuide"
      @previous="previousGuide"
      @skip="skipGuide"
      @goToStep="(index) => userGuideStore.goToStep(index)"
    />
  </div>
</template>
