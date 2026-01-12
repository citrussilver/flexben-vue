<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore.js'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import {
  formatDate,
  formatNumber,
  formatNumberWithCommas,
} from '@/utils/helpers.js'

const props = defineProps({
  flexbenYearData: {
    type: Object,
    default: () => ({}),
  },
  flexbenHistoryData: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['close', 'update'])

const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()
const showModal = ref(true)
const isLoading = ref(false)

const close = () => {
  showModal.value = false
  emit('close')
}

const update = () => {
  emit('update')
  showModal.value = false
}

// Fetch employee form data on component mount if not provided as prop
onMounted(async () => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'

  if (!props.employeeFormData?.data) {
    isLoading.value = true
    try {
      await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()
    } catch (error) {
    } finally {
      isLoading.value = false
    }
  }
})

onUnmounted(() => {
  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
})

// Centralized data access function to eliminate duplication
const getEmployeeData = () => {
  // Priority: flexbenHistoryData > employeeFormData > store data
  const sources = [
    props.flexbenHistoryData?.personnel_information,
    props.employeeFormData?.data?.data,
    props.employeeFormData?.data?.full_name && props.employeeFormData.data,
    props.employeeFormData?.full_name && props.employeeFormData,
    employeeFlexbenFormStore.employeeFlexbenForms?.data?.data,
    employeeFlexbenFormStore.employeeFlexbenForms?.data?.full_name &&
      employeeFlexbenFormStore.employeeFlexbenForms.data,
    employeeFlexbenFormStore.employeeFlexbenForms?.full_name &&
      employeeFlexbenFormStore.employeeFlexbenForms,
  ]

  let finalSource = sources.find((source) => source)
  return finalSource || {}
}

const personnelInfo = ref({})

// const resultingEnrolledDate = ref('')

// Watch for changes in props and update personnelInfo
watch(
  () => [
    props.flexbenHistoryData,
    employeeFlexbenFormStore.employeeFlexbenForms,
  ],
  () => {
    const data = getEmployeeData()

    if (!data || Object.keys(data).length === 0) {
      personnelInfo.value = {}
      // resultingEnrolledDate.value = 'N/A'
      return
    }

    personnelInfo.value = {
      full_name: data.name || data.full_name || 'N/A',
      employee_num: data.employee_number || data.employee_num || 'N/A',
      ipin: data.ipin || 'N/A',
      gender: data.gender || 'N/A',
      civil_status:
        data.civil_status?.description || data.civil_status || 'N/A',
      flexben_year: data.flexben_year || '2024',
      total_available_flexben_points:
        typeof data.available_flexben_points === 'string'
          ? parseFloat(data.available_flexben_points.replace(/,/g, '')) || 0
          : data.total_available_flexben_points || 0,
      occupation: data.occupation || data.cost_center || 'N/A',
      coverage_type: data.coverage_type || 'N/A',
      enrolled_date: data.date_enrolled || data.created_at || null,
      // Include full data for benefits_groups access
      benefits_groups: data.benefits_groups || {},
    }

    // Use enrolled_date from the personnelInfo object.
    // If it's not available or contains "Not set" (e.g., for a new enrollment not yet submitted),
    // default to the current date.
    // const enrolledDateValue = personnelInfo.value?.enrolled_date
    // const enrolledDate =
    //   enrolledDateValue &&
    //   enrolledDateValue !== '' &&
    //   enrolledDateValue !== 'Not set'
    //     ? enrolledDateValue
    //     : new Date().toISOString()

    // resultingEnrolledDate.value = formatDate(enrolledDate)
  },
  { immediate: true, deep: true }
)

const calculateAge = (birthdate) => {
  if (!birthdate) return 'N/A'
  const birthDate = new Date(birthdate)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const m = today.getMonth() - birthDate.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age
}

// Calculate total used points from benefits
const totalUsedPoints = computed(() => {
  if (
    props.flexbenYearData &&
    typeof props.flexbenYearData.total_used !== 'undefined'
  ) {
    return Number(props.flexbenYearData.total_used) || 0
  } else {
    // Sum up selectedCashAllowances and selectedMedicalBenefits
    const cashAllowancesSum = selectedCashAllowances.value.reduce(
      (sum, allowance) => {
        return sum + (Number(allowance.points) || 0)
      },
      0
    )

    const medicalBenefitsSum = selectedMedicalBenefits.value.reduce(
      (sum, benefit) => {
        return sum + (Number(benefit.points) || 0)
      },
      0
    )

    return cashAllowancesSum + medicalBenefitsSum
  }
})

const unusedPoints = computed(() => {
  if (
    props.flexbenHistoryData &&
    typeof props.flexbenHistoryData.unused_flex_points !== 'undefined'
  ) {
    return Number(props.flexbenHistoryData.unused_flex_points)
  }
  const available = personnelInfo.value.total_available_flexben_points
  const used = totalUsedPoints.value
  return Math.max(0, available - used)
})

const excessPoints = computed(() => {
  if (
    props.flexbenHistoryData &&
    typeof props.flexbenHistoryData.excess_points !== 'undefined'
  ) {
    return Math.max(0, Number(props.flexbenHistoryData.excess_points))
  }
  const available = personnelInfo.value.total_available_flexben_points
  const used = totalUsedPoints.value
  return Math.max(0, used - available)
})

// Transform API data to cash allowances format
const selectedCashAllowances = computed(() => {
  // Use flexbenHistoryData if available
  if (props.flexbenHistoryData?.flex_points_summary) {
    return props.flexbenHistoryData.flex_points_summary
      .filter((item) => {
        // Filter cash allowances (you may need to adjust this logic based on your data structure)
        const data = getEmployeeData()
        const benefitsGroups = data.benefits_groups || {}
        const cashAllowances = benefitsGroups.cash_allowance || []
        return cashAllowances.some((ca) => ca.description === item.benefit_name)
      })
      .map((item) => ({
        benefitDescription: item.benefit_name,
        pointDescription: item.value || 'None',
        points: parseFloat(item.points?.replace(/,/g, '')) || 0,
      }))
  }

  // Fallback to old structure
  const data = getEmployeeData()
  if (!data.benefits_groups?.cash_allowance) return []

  return data.benefits_groups.cash_allowance.map((allowance) => {
    const selectedPoint = allowance.points?.find((p) => p.selected === 1)
    if (selectedPoint) {
      return {
        benefitDescription: allowance.description,
        pointDescription: selectedPoint.description,
        points:
          typeof selectedPoint.points === 'string'
            ? parseFloat(selectedPoint.points.replace(/,/g, '')) || 0
            : Number(selectedPoint.points) || 0,
      }
    }
    return {
      benefitDescription: allowance.description,
      pointDescription: 'None',
      points: 0,
    }
  })
})

// Transform API data to medical benefits format
const selectedMedicalBenefits = computed(() => {
  // Use flexbenHistoryData if available
  if (props.flexbenHistoryData?.flex_points_summary) {
    const data = getEmployeeData()
    const benefitsGroups = data.benefits_groups || {}
    const medicalBenefits = benefitsGroups.medical_benefits || []

    return props.flexbenHistoryData.flex_points_summary
      .filter((item) => {
        // Filter medical benefits
        return medicalBenefits.some(
          (mb) => mb.description === item.benefit_name
        )
      })
      .flatMap((item) => {
        // Find the corresponding medical benefit to check if it requires dependents
        const benefit = medicalBenefits.find(
          (mb) => mb.description === item.benefit_name
        )

        // Check if this benefit requires dependents
        if (
          benefit &&
          (benefit.is_required_dependent === '1' ||
            benefit.is_required_dependent === 1)
        ) {
          // Get dependents for this benefit
          const dependents = benefit.dependents || []

          if (dependents.length > 0) {
            // Return one row per dependent
            return dependents.map((dependent, index) => {
              const mblPlan = dependent.mbl_plan
                ? formatNumberWithCommas(parseInt(dependent.mbl_plan)) + ' MBL'
                : 'None'
              const points = Number(dependent.flexben_points) || 0

              return {
                benefitDescription: index === 0 ? item.benefit_name : '', // Only show benefit name on first row
                pointDescription: mblPlan,
                points: points,
              }
            })
          } else {
            return [
              {
                benefitDescription: item.benefit_name,
                pointDescription: 'None',
                points: 0,
              },
            ]
          }
        } else {
          // Regular medical benefit (no dependents)
          return [
            {
              benefitDescription: item.benefit_name,
              pointDescription: item.value || 'None',
              points: parseFloat(item.points?.replace(/,/g, '')) || 0,
            },
          ]
        }
      })
  }

  // Fallback to old structure
  const data = getEmployeeData()
  if (!data.benefits_groups?.medical_benefits) return []

  const filteredBenefits = data.benefits_groups.medical_benefits.filter(
    (benefit) => {
      return benefit.points && benefit.points.length > 0
    }
  )

  return filteredBenefits.flatMap((benefit) => {
    // Check if this benefit requires dependents
    if (
      benefit.is_required_dependent === '1' ||
      benefit.is_required_dependent === 1
    ) {
      const dependents = benefit.dependents || []
      if (dependents.length > 0) {
        // Return one row per dependent
        return dependents.map((dependent, index) => {
          const mblPlan = dependent.mbl_plan
            ? formatNumberWithCommas(parseInt(dependent.mbl_plan)) + ' MBL'
            : 'None'
          const points = Number(dependent.flexben_points) || 0

          return {
            benefitDescription: index === 0 ? benefit.description : '', // Only show benefit name on first row
            pointDescription: mblPlan,
            points: points,
          }
        })
      } else {
        return [
          {
            benefitDescription: benefit.description,
            pointDescription: 'None',
            points: 0,
          },
        ]
      }
    } else {
      const selectedPoint = benefit.points?.find((p) => p.selected === 1)
      if (selectedPoint) {
        return [
          {
            benefitDescription: benefit.description,
            pointDescription: selectedPoint.description,
            points:
              typeof selectedPoint.points === 'string'
                ? parseFloat(selectedPoint.points.replace(/,/g, '')) || 0
                : Number(selectedPoint.points) || 0,
          },
        ]
      }
      return [
        {
          benefitDescription: benefit.description,
          pointDescription: 'None',
          points: 0,
        },
      ]
    }
  })
})

// Transform API data to dependents format grouped by policy
const dependentsByPolicy = computed(() => {
  const groups = {
    'PRIMARY DEPENDENT': [],
    'SECONDARY DEPENDENT': [],
  }

  // Use flexbenHistoryData if available
  if (props.flexbenHistoryData?.dependents) {
    props.flexbenHistoryData.dependents.forEach((dependent) => {
      // Try to determine policy from relationship or other field
      // This may need adjustment based on your actual data structure
      const policy = dependent.policy || 'PRIMARY DEPENDENT'
      const policyKey = policy.toUpperCase()
      if (groups.hasOwnProperty(policyKey)) {
        groups[policyKey].push({
          full_name: dependent.name,
          relationship: dependent.relationship,
          gender: dependent.gender || 'N/A',
          civil_status: dependent.civil_status || 'N/A',
          occupation: dependent.occupation || 'N/A',
          birthdate: dependent.birthday || 'N/A',
          age: dependent.age,
          mbl_plan: dependent.mbl_plan,
          flexben_points: dependent.flexben_points || 0,
        })
      }
    })
    return groups
  }

  // Fallback to old structure
  const data = getEmployeeData()
  const benefitsGroups = data.benefits_groups || {}
  const medicalBenefits = benefitsGroups.medical_benefits

  if (!Array.isArray(medicalBenefits)) return groups

  medicalBenefits.forEach((benefit) => {
    if (
      benefit.policy &&
      Array.isArray(benefit.dependents) &&
      benefit.dependents.length > 0
    ) {
      const policyKey = benefit.policy.toUpperCase()
      if (groups.hasOwnProperty(policyKey)) {
        benefit.dependents.forEach((dependent) => {
          groups[policyKey].push({
            full_name:
              `${dependent.first_name || ''} ${dependent.middle_name || ''} ${dependent.last_name || ''}`.trim() ||
              dependent.full_name,
            relationship: dependent.relationship || 'N/A',
            gender: dependent.gender || 'N/A',
            civil_status: dependent.civil_status || 'N/A',
            occupation: dependent.occupation || 'N/A',
            birthdate: dependent.birthdate || 'N/A',
            age: dependent.age,
            mbl_plan: dependent.mbl_plan,
            flexben_points: dependent.flexben_points || 0,
          })
        })
      }
    }
  })

  return groups
})

const hasDependents = computed(() => {
  // Do not show dependents list if coverage type is "Without dependent"
  if (personnelInfo.value.coverage_type?.description === 'Without dependent') {
    return false
  }

  const primary = dependentsByPolicy.value['PRIMARY DEPENDENT'] || []
  const secondary = dependentsByPolicy.value['SECONDARY DEPENDENT'] || []
  return primary.length > 0 || secondary.length > 0
})

// Calculate preview used flex points - matches BenefitsEnrollmentForm.vue (lines 530-580)
// This is what should be displayed as "Used Flex Points"
const previewUsedFlexPoints = computed(() => {
  if (!props.flexbenHistoryData) return 0

  const total = parseFloat(
    props.flexbenHistoryData.total_employee_flexben_points || 0
  )
  const used = parseFloat(props.flexbenHistoryData.total_used || 0) // This is totalUsedPointsRaw (cash + medical)
  const medicalPremium = parseFloat(
    props.flexbenHistoryData.total_medical_benefits_points || 0
  )
  const isDeductUnused = props.flexbenHistoryData.is_deduct_unused == '1'

  if (!isDeductUnused) {
    // When NOT using unused for medical: show used points minus medical premium (cash allowances only)
    // However, if the total (cash + medical) exceeds available, cap the preview at available
    const cashAllowancesOnly = used - medicalPremium
    const totalUsed = used // This is totalUsedPointsRaw (cash + medical)

    // If total (cash + medical) exceeds available, cap the preview at available
    // This shows the user that they've exceeded their limit
    if (totalUsed > total) {
      return total
    } else if (cashAllowancesOnly > total) {
      // Otherwise, show cash allowances only (medical is shown separately)
      // But still cap at total available if cash alone exceeds total
      return total
    } else {
      return cashAllowancesOnly
    }
  } else {
    // When using unused for medical: show used points as-is (up to total)
    if (used > total) {
      return total
    } else {
      return used
    }
  }
})

// Calculate adjusted excess flex points - matches BenefitsEnrollmentForm.vue (lines 388-465)
// Strategy: Use previewUsedFlexPoints for initial comparison (what user sees)
// - Excess = 0 if Preview Used Flex < Total Flex
// - Excess > 0 if Preview Used Flex >= Total Flex
//
// When previewUsedFlexPoints >= total:
// 1. If using unused flex points: excess = totalUsedPointsRaw - total
// 2. If using salary deduction: excess = (previewUsedFlexPoints + medicalPremium) - total
const adjustedExcessFlexPoints = computed(() => {
  if (!props.flexbenHistoryData) return 0

  const total = parseFloat(
    props.flexbenHistoryData.total_employee_flexben_points || 0
  )
  const used = parseFloat(props.flexbenHistoryData.total_used || 0) // This is totalUsedPointsRaw
  const medicalPremium = parseFloat(
    props.flexbenHistoryData.total_medical_benefits_points || 0
  )
  const isDeductUnused = props.flexbenHistoryData.is_deduct_unused == '1'

  // Use previewUsedFlexPoints for initial comparison (what user sees)
  const previewUsed = previewUsedFlexPoints.value

  let excess = 0

  // First check: If previewUsedFlexPoints < total, no excess
  if (previewUsed < total) {
    excess = 0
  } else {
    // Preview used >= total, calculate actual excess
    if (isDeductUnused) {
      // When using unused flex points: previewUsed may be capped at total
      // Use 'used' (totalUsedPointsRaw) to get the actual excess
      excess = used - total
    } else {
      // When using salary deduction: previewUsedFlexPoints excludes medical premium
      // Add medical premium back to calculate total excess
      const totalUsedWithMedical = previewUsed + medicalPremium
      excess = totalUsedWithMedical - total
    }
  }

  // Ensure excess is non-negative (excess can't be negative)
  return excess > 0 ? parseFloat(excess) : 0
})
</script>

<template>
  <div
    v-if="showModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <div
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg py-4 w-[80vw] max-w-[80vw] max-h-[90vh] overflow-hidden flex flex-col"
    >
      <!-- Header -->
      <div class="px-4 flex justify-between items-center mb-2">
        <div class="flex flex-col">
          <div class="font-semibold dark:text-white text-sm">
            Flexible Enrollment Form
          </div>
          <div class="text-gray-600 text-xs">
            Please review the information before submitting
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

      <!-- Personnel Information Section - Fixed (Not Scrollable) -->
      <div class="px-4">
        <!-- Loading State -->
        <div v-if="isLoading" class="flex justify-center items-center py-8">
          <div
            class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"
          ></div>
          <span class="ml-2 text-gray-600">Loading employee data...</span>
        </div>

        <!-- Personnel Information -->
        <div v-else>
          <div class="relative w-full">
            <svg
              class="w-full h-auto max-w-full"
              viewBox="0 0 1160 63"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g opacity="0.7" clip-path="url(#clip0_376_223802)">
                <path
                  opacity="0.05"
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M-887.664 -158.984L-794.18 -229.8C-700.696 -300.615 -513.728 -442.245 -333.814 -443.965C-153.899 -445.685 18.9629 -307.494 192.91 -190.829C366.856 -74.1628 541.888 20.9783 720.718 40.7831C899.548 60.5879 1082.18 5.05631 1173.49 -22.7095L1264.8 -50.4753L1255.04 143.247L1165.35 138.726C1075.66 134.204 896.292 125.162 716.92 116.119C537.548 107.077 358.176 98.0346 178.803 88.9921C-0.568741 79.9497 -179.941 70.9073 -359.313 61.8648C-538.685 52.8224 -718.058 43.78 -807.744 39.2588L-897.43 34.7375L-887.664 -158.984Z"
                  fill="#7C3AED"
                />
                <path
                  opacity="0.05"
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M-931.797 -120.009L-838.313 -190.824C-744.829 -261.639 -557.861 -403.269 -377.946 -404.989C-198.032 -406.709 -25.1699 -268.519 148.777 -151.853C322.724 -35.1872 497.756 59.9539 676.585 79.7587C855.415 99.5635 1038.04 44.0319 1129.36 16.2661L1220.67 -11.4997L1210.9 182.222L1121.22 177.701C1031.53 173.18 852.16 164.137 672.787 155.095C493.415 146.053 314.043 137.01 134.671 127.968C-44.7016 118.925 -224.074 109.883 -403.446 100.84C-582.818 91.798 -762.19 82.7556 -851.877 78.2343L-941.563 73.7131L-931.797 -120.009Z"
                  fill="#7C3AED"
                />
                <path
                  opacity="0.05"
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M-974.148 -74.6027L-880.664 -145.418C-787.181 -216.233 -600.213 -357.863 -420.298 -359.583C-240.383 -361.303 -67.5215 -223.113 106.425 -106.447C280.372 10.2191 455.404 105.36 634.234 125.165C813.063 144.97 995.691 89.4381 1087 61.6724L1178.32 33.9066L1168.55 227.629L1078.87 223.107C989.18 218.586 809.808 209.544 630.436 200.501C451.064 191.459 271.691 182.416 92.3191 173.374C-87.0531 164.332 -266.425 155.289 -445.798 146.247C-625.17 137.204 -804.542 128.162 -894.228 123.641L-983.914 119.119L-974.148 -74.6027Z"
                  fill="#7C3AED"
                />
              </g>
              <defs>
                <clipPath id="clip0_376_223802">
                  <rect
                    width="864"
                    height="64"
                    fill="white"
                    transform="translate(0 -12)"
                  />
                </clipPath>
              </defs>
            </svg>
            <div class="absolute inset-0 -top-2 flex items-center">
              <h2
                class="text-sm font-semibold text-blue-800 dark:text-white px-4"
              >
                Personnel Information
              </h2>
            </div>
          </div>

          <div class="mt-2 flex gap-15 px-4">
            <div class="flex gap-8">
              <div>
                <div class="text-xs text-gray-800 font-semibold">Name:</div>
                <div class="text-xs text-gray-800 font-semibold">IPIN:</div>
                <!-- <div class="text-xs text-gray-800 font-semibold">
                  Employee Number:
                </div> -->
                <div class="text-xs text-gray-800 font-semibold">Gender:</div>
                <div class="text-xs text-gray-800 font-semibold">
                  FlexBen Year:
                </div>
              </div>
              <div>
                <div class="text-xs text-gray-600">
                  {{ personnelInfo.full_name }}
                </div>
                <div class="text-xs text-gray-600">
                  {{ personnelInfo.ipin || 'N/A' }}
                </div>
                <!-- <div class="text-xs text-gray-600">
                  {{ personnelInfo.employee_num }}
                </div> -->
                <div class="text-xs text-gray-600">
                  {{ personnelInfo.gender }}
                </div>
                <div class="text-xs text-gray-600">
                  {{ personnelInfo.flexben_year }}
                </div>
              </div>
            </div>
            <div class="flex gap-8">
              <div>
                <div class="text-xs text-gray-800 font-semibold">
                  Date Enrolled:
                </div>
                <div class="text-xs text-gray-800 font-semibold">
                  Occupation:
                </div>
                <div class="text-xs text-gray-800 font-semibold">
                  Civil Status:
                </div>
                <div class="text-xs text-gray-800 font-semibold">
                  Available FlexBen Points:
                </div>
              </div>
              <div>
                <div class="text-xs text-gray-600">N/A</div>
                <div class="text-xs text-gray-600">
                  {{ personnelInfo.occupation ?? 'N/A' }}
                </div>
                <div class="text-xs text-gray-600">
                  {{ personnelInfo.civil_status }}
                </div>
                <div class="text-xs text-gray-600">
                  {{
                    formatNumber(personnelInfo.total_available_flexben_points)
                  }}
                </div>
              </div>
            </div>
          </div>

          <div class="mt-4 py-2 border-t-1 border-gray-200 px-4">
            <span class="text-xs">
              <span class="font-semibold">Note:</span>
              <span class="italic ml-2"
                >This would serve as your confirmation of your Flexible benefit
                enrollment.</span
              >
            </span>
          </div>
        </div>
      </div>

      <!-- Scrollable Content - Starting from Flex Points Summary -->
      <div v-if="!isLoading" class="flex-1 overflow-y-auto">
        <div class="relative">
          <div>
            <div class="relative w-full">
              <svg
                class="w-full h-auto max-w-full"
                viewBox="0 0 1160 63"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g opacity="0.7" clip-path="url(#clip0_376_223802)">
                  <path
                    opacity="0.05"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M-887.664 -158.984L-794.18 -229.8C-700.696 -300.615 -513.728 -442.245 -333.814 -443.965C-153.899 -445.685 18.9629 -307.494 192.91 -190.829C366.856 -74.1628 541.888 20.9783 720.718 40.7831C899.548 60.5879 1082.18 5.05631 1173.49 -22.7095L1264.8 -50.4753L1255.04 143.247L1165.35 138.726C1075.66 134.204 896.292 125.162 716.92 116.119C537.548 107.077 358.176 98.0346 178.803 88.9921C-0.568741 79.9497 -179.941 70.9073 -359.313 61.8648C-538.685 52.8224 -718.058 43.78 -807.744 39.2588L-897.43 34.7375L-887.664 -158.984Z"
                    fill="#7C3AED"
                  />
                  <path
                    opacity="0.05"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M-931.797 -120.009L-838.313 -190.824C-744.829 -261.639 -557.861 -403.269 -377.946 -404.989C-198.032 -406.709 -25.1699 -268.519 148.777 -151.853C322.724 -35.1872 497.756 59.9539 676.585 79.7587C855.415 99.5635 1038.04 44.0319 1129.36 16.2661L1220.67 -11.4997L1210.9 182.222L1121.22 177.701C1031.53 173.18 852.16 164.137 672.787 155.095C493.415 146.053 314.043 137.01 134.671 127.968C-44.7016 118.925 -224.074 109.883 -403.446 100.84C-582.818 91.798 -762.19 82.7556 -851.877 78.2343L-941.563 73.7131L-931.797 -120.009Z"
                    fill="#7C3AED"
                  />
                  <path
                    opacity="0.05"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M-974.148 -74.6027L-880.664 -145.418C-787.181 -216.233 -600.213 -357.863 -420.298 -359.583C-240.383 -361.303 -67.5215 -223.113 106.425 -106.447C280.372 10.2191 455.404 105.36 634.234 125.165C813.063 144.97 995.691 89.4381 1087 61.6724L1178.32 33.9066L1168.55 227.629L1078.87 223.107C989.18 218.586 809.808 209.544 630.436 200.501C451.064 191.459 271.691 182.416 92.3191 173.374C-87.0531 164.332 -266.425 155.289 -445.798 146.247C-625.17 137.204 -804.542 128.162 -894.228 123.641L-983.914 119.119L-974.148 -74.6027Z"
                    fill="#7C3AED"
                  />
                </g>
                <defs>
                  <clipPath id="clip0_376_223802">
                    <rect
                      width="864"
                      height="64"
                      fill="white"
                      transform="translate(0 -12)"
                    />
                  </clipPath>
                </defs>
              </svg>

              <div class="absolute inset-0 -top-2 flex items-center">
                <h2
                  class="text-sm font-semibold text-blue-800 dark:text-white px-4"
                >
                  Flex Points Summary
                </h2>
              </div>
            </div>
            <table class="w-full text-xs -mt-2">
              <thead class="bg-gray-100">
                <tr>
                  <th class="w-5/12 px-4 py-3 font-semibold text-left">
                    Benefits
                  </th>
                  <th class="w-4/12 px-4 py-3 font-semibold text-left">
                    Value
                  </th>
                  <th class="w-3/12 px-4 py-3 font-semibold text-right">
                    Points
                  </th>
                </tr>
              </thead>
              <tbody>
                <!-- Display Selected Cash Allowances -->
                <tr
                  class="border-b border-gray-100"
                  v-if="selectedCashAllowances.length > 0"
                >
                  <td class="px-4 py-2 text-gray-600 font-semibold">
                    Cash Allowances
                  </td>
                </tr>
                <tr
                  v-for="allowance in selectedCashAllowances"
                  :key="allowance.benefitDescription"
                  class="border-b border-gray-100"
                >
                  <td class="px-4 py-2 text-gray-800">
                    {{ allowance.benefitDescription }}
                  </td>
                  <td class="px-4 py-2 text-gray-800 text-left">
                    {{ allowance.pointDescription }}
                  </td>
                  <td class="px-4 py-2 text-gray-800 text-right">
                    {{
                      Number(allowance.points).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    }}
                  </td>
                </tr>
                <!-- Display Selected Medical Benefits -->
                <tr
                  class="border-b border-gray-100"
                  v-if="selectedMedicalBenefits.length > 0"
                >
                  <td class="px-4 py-2 text-gray-600 font-semibold">
                    Medical Benefits
                  </td>
                </tr>
                <tr
                  v-for="benefit in selectedMedicalBenefits"
                  :key="benefit.benefitDescription"
                  class="border-b border-gray-100"
                >
                  <td class="px-4 py-2 text-gray-800">
                    {{ benefit.benefitDescription }}
                  </td>
                  <td class="px-4 py-2 text-gray-800 text-left">
                    {{ benefit.pointDescription }}
                  </td>
                  <td class="px-4 py-2 text-gray-800 text-right">
                    {{
                      benefit.points > 0
                        ? Number(benefit.points).toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : '-'
                    }}
                  </td>
                </tr>
              </tbody>
              <tfoot>
                <tr>
                  <td
                    colspan="2"
                    class="pl-4 pr-1 py-3 font-semibold text-right"
                  >
                    Available Flex Points:
                  </td>
                  <td class="pl-1 pr-4 py-3 font-semibold text-right">
                    {{
                      (
                        Number(personnelInfo.total_available_flexben_points) ||
                        0
                      ).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    }}
                  </td>
                </tr>
                <tr>
                  <td
                    colspan="2"
                    class="pl-4 pr-1 py-3 font-semibold text-right"
                  >
                    Total Used Flex Points:
                  </td>
                  <td class="pl-1 pr-4 py-3 font-semibold text-right">
                    {{
                      props.flexbenHistoryData?.total_used != ''
                        ? formatNumber(props.flexbenHistoryData?.total_used)
                        : '0.00'
                    }}
                  </td>
                </tr>
                <tr>
                  <td
                    colspan="2"
                    class="pl-4 pr-1 py-3 font-semibold text-right"
                  >
                    Unused Flex Points:
                  </td>
                  <td class="pl-1 pr-4 py-3 font-semibold text-right">
                    {{
                      props.flexbenHistoryData?.unused_flex_points != ''
                        ? props.flexbenHistoryData?.unused_flex_points
                        : '0.00'
                    }}
                  </td>
                </tr>
                <tr v-if="props.flexbenHistoryData?.is_deduct_unused != '1'">
                  <td
                    colspan="2"
                    class="pl-4 pr-1 py-3 font-semibold text-right"
                  >
                    Total Medical Premium:
                  </td>
                  <td class="pr-4 py-3 font-semibold text-right">
                    {{
                      props.flexbenHistoryData.total_medical_benefits_points > 0
                        ? '(' +
                          (
                            props.flexbenHistoryData
                              .total_medical_benefits_points || 0
                          ).toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }) +
                          ')'
                        : '(0.00)'
                    }}
                  </td>
                </tr>
                <tr>
                  <td
                    colspan="2"
                    class="pl-4 pr-1 py-3 font-semibold text-right"
                  >
                    Excess Flex Points:
                  </td>
                  <td class="pr-4 py-3 font-semibold text-right">
                    {{
                      props.flexbenHistoryData?.excess_points != ''
                        ? (
                            props.flexbenHistoryData?.excess_points || 0
                          ).toLocaleString('en-US', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })
                        : '(0.00)'
                    }}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <div v-if="hasDependents" class="mt-2">
            <div class="relative w-full">
              <svg
                class="w-full h-auto max-w-full"
                viewBox="0 0 1160 63"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g opacity="0.7" clip-path="url(#clip0_376_223802)">
                  <path
                    opacity="0.05"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M-887.664 -158.984L-794.18 -229.8C-700.696 -300.615 -513.728 -442.245 -333.814 -443.965C-153.899 -445.685 18.9629 -307.494 192.91 -190.829C366.856 -74.1628 541.888 20.9783 720.718 40.7831C899.548 60.5879 1082.18 5.05631 1173.49 -22.7095L1264.8 -50.4753L1255.04 143.247L1165.35 138.726C1075.66 134.204 896.292 125.162 716.92 116.119C537.548 107.077 358.176 98.0346 178.803 88.9921C-0.568741 79.9497 -179.941 70.9073 -359.313 61.8648C-538.685 52.8224 -718.058 43.78 -807.744 39.2588L-897.43 34.7375L-887.664 -158.984Z"
                    fill="#7C3AED"
                  />
                  <path
                    opacity="0.05"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M-931.797 -120.009L-838.313 -190.824C-744.829 -261.639 -557.861 -403.269 -377.946 -404.989C-198.032 -406.709 -25.1699 -268.519 148.777 -151.853C322.724 -35.1872 497.756 59.9539 676.585 79.7587C855.415 99.5635 1038.04 44.0319 1129.36 16.2661L1220.67 -11.4997L1210.9 182.222L1121.22 177.701C1031.53 173.18 852.16 164.137 672.787 155.095C493.415 146.053 314.043 137.01 134.671 127.968C-44.7016 118.925 -224.074 109.883 -403.446 100.84C-582.818 91.798 -762.19 82.7556 -851.877 78.2343L-941.563 73.7131L-931.797 -120.009Z"
                    fill="#7C3AED"
                  />
                  <path
                    opacity="0.05"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M-974.148 -74.6027L-880.664 -145.418C-787.181 -216.233 -600.213 -357.863 -420.298 -359.583C-240.383 -361.303 -67.5215 -223.113 106.425 -106.447C280.372 10.2191 455.404 105.36 634.234 125.165C813.063 144.97 995.691 89.4381 1087 61.6724L1178.32 33.9066L1168.55 227.629L1078.87 223.107C989.18 218.586 809.808 209.544 630.436 200.501C451.064 191.459 271.691 182.416 92.3191 173.374C-87.0531 164.332 -266.425 155.289 -445.798 146.247C-625.17 137.204 -804.542 128.162 -894.228 123.641L-983.914 119.119L-974.148 -74.6027Z"
                    fill="#7C3AED"
                  />
                </g>
                <defs>
                  <clipPath id="clip0_376_223802">
                    <rect
                      width="864"
                      height="64"
                      fill="white"
                      transform="translate(0 -12)"
                    />
                  </clipPath>
                </defs>
              </svg>
              <div class="absolute inset-0 -top-2 flex items-center">
                <h2
                  class="text-sm font-semibold text-blue-800 dark:text-white px-4"
                >
                  List of Dependents
                </h2>
              </div>
            </div>
            <table class="w-full text-xs -mt-2">
              <thead class="bg-gray-100">
                <tr>
                  <th class="px-4 py-3 font-semibold text-left">Full Name</th>
                  <th class="px-4 py-3 font-semibold text-left">
                    Relationship
                  </th>
                  <th class="px-4 py-3 font-semibold text-left">Gender</th>
                  <th class="px-4 py-3 font-semibold text-left">
                    Civil Status
                  </th>
                  <th class="px-4 py-3 font-semibold text-left">Occupation</th>
                  <th class="px-4 py-3 font-semibold text-left">Birthday</th>
                  <th class="px-4 py-3 font-semibold text-right">Age</th>
                  <th class="px-4 py-3 font-semibold text-right">MBL Plan</th>
                </tr>
              </thead>
              <template
                v-for="(dependents, policy) in dependentsByPolicy"
                :key="policy"
              >
                <tbody v-if="dependents.length > 0">
                  <tr>
                    <td
                      colspan="8"
                      class="px-4 py-2 font-semibold text-gray-700 bg-gray-50"
                    >
                      {{
                        policy === 'PRIMARY DEPENDENT'
                          ? 'Primary Dependents'
                          : 'Secondary Dependents'
                      }}
                    </td>
                  </tr>
                  <tr
                    v-for="dependent in dependents"
                    :key="dependent.id || dependent.full_name"
                    class="border-b border-gray-100"
                  >
                    <td class="px-4 py-2 text-gray-800">
                      {{ dependent.full_name }}
                    </td>
                    <td class="px-4 py-2 text-gray-800">
                      {{ dependent.relationship }}
                    </td>
                    <td class="px-4 py-2 text-gray-800">
                      {{ dependent.gender }}
                    </td>
                    <td class="px-4 py-2 text-gray-800">
                      {{ dependent.civil_status }}
                    </td>
                    <td class="px-4 py-2 text-gray-800">
                      {{ dependent.occupation }}
                    </td>
                    <td class="px-4 py-2 text-gray-800">
                      {{ dependent.birthdate }}
                    </td>
                    <td class="px-4 py-2 text-gray-800 text-right">
                      {{ calculateAge(dependent.birthdate) }}
                    </td>
                    <td class="px-4 py-2 text-gray-800 text-right">
                      {{
                        dependent?.mbl_plan
                          ? formatNumberWithCommas(
                              parseInt(dependent?.mbl_plan)
                            ) + ' MBL'
                          : ''
                      }}
                      <br />
                      ({{ formatNumber(dependent.flexben_points) || 0 }})
                    </td>
                  </tr>
                </tbody>
              </template>
            </table>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="mt-4 shrink-0 border-t border-gray-200">
        <div class="flex gap-2 justify-end px-4 py-3 bg-white dark:bg-gray-800">
          <AnimatedFormButton
            :bgColor="'bg-transparent'"
            :label="'Close'"
            :textColor="'text-gray-600'"
            @click="close"
          />
          <AnimatedFormButton
            class=""
            :bgColor="'bg-flexben-skyblue'"
            :textColor="'text-white'"
            :label="'Update'"
            @click="update"
          />
        </div>
      </div>
    </div>
  </div>
</template>
