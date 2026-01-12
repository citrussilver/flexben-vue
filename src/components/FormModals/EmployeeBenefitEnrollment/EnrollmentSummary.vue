<script setup>
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import InputWithFloatingLabel from '@/components/InputWithFloatingLabel.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import {
  formatDate,
  formatNumber,
  formatNumberWithCommas,
} from '@/utils/helpers.js'

import appConstants from '@/constants/index.js'
const enrollmentFormImportantNote = appConstants.ENROLLMENT_FORM_IMPORTANT_NOTE

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useSysStore } from '@/stores/systemStore'
const sysStore = useSysStore()
const { globalSysSettings } = storeToRefs(sysStore)

const props = defineProps({
  enrollmentData: {
    type: Object,
    default: null,
  },
  isEditMode: {
    type: Boolean,
    default: false, // Default to false (disabled)
  },
})

const emit = defineEmits([
  'close',
  'create-successful',
  'update-successful',
  'agree-certify-authorize',
])

const close = () => {
  emit('close')
}

// control the visibility of this modal, when confirmation modal shows
const isTemporarilyHidden = ref(false)

// State for the confirmation checkboxes
const isCertified = ref(false)
const isAuthorized = ref(false)

// const getInitialPersonnelInfoFormState = () => ({
//     employee_flexben_form_id: 0,
//     employee_num: '',
//     full_name: '',
//     gender: '',
//     flexben_year: '',
//     date_enrolled: '',
//     occupation: '',
//     civil_status: { id: null, description: '' },
//     cost_center: '',
//     coverage_type: '',
//     is_active: '',
//     total_available_flexben_points: 0,
//     points_equivalent_to_peso: 0.0,
//     used_flex_points: 0.0,
//     excess_flex_points: 0.0,
//     excess_points_php_equiv: 0.0,
//     convertion_rate: 0,
// })

// const reactiveForm = reactive(getInitialPersonnelInfoFormState());

// Computed property to determine if the submit button should be disabled
const isSubmitDisabled = computed(() => {
  return (
    !isCertified.value ||
    (personnelInfo.value.excess_flex_points > 0 && !isAuthorized.value)
  )
})

const personnelInfo = ref({})

const resultingEnrolledDate = ref('')

watch(
  () => props.enrollmentData,
  (newObject) => {
    if (!newObject) return

    personnelInfo.value = { ...newObject }

    // Use enrolled_date from the personnelInfo object.
    // If it's not available or contains "Not set" (e.g., for a new enrollment not yet submitted),
    // default to the current date.
    const enrolledDateValue = personnelInfo.value?.enrolled_date
    const enrolledDate =
      enrolledDateValue &&
      enrolledDateValue !== '' &&
      enrolledDateValue !== 'Not set'
        ? enrolledDateValue
        : new Date().toISOString()

    resultingEnrolledDate.value = formatDate(enrolledDate)
  },
  { immediate: true, deep: true }
)

const selectedCashAllowances = computed(() => {
  if (!personnelInfo.value?.benefits_groups?.cash_allowance) return []
  // Always include all cash allowances. If not selected, show 0 points.
  return personnelInfo.value.benefits_groups.cash_allowance.map((allowance) => {
    const selectedPoint = allowance.points.find((p) => p.selected === 1)
    // If a point is selected, return a new object with the needed details.
    if (selectedPoint) {
      return {
        benefitDescription: allowance.description,
        pointDescription: selectedPoint.description,
        points: selectedPoint.points,
      }
    }
    // If no point is selected, show it as not availed with 0 points.
    return {
      benefitDescription: allowance.description,
      pointDescription: 'None',
      // pointDescription: 'Not Availed',
      points: '0.00',
    }
  })
})

const selectedMedicalBenefits = computed(() => {
  if (!personnelInfo.value?.benefits_groups?.medical_benefits) return []
  // Filter out medical benefits with no points configured
  const filteredBenefits =
    personnelInfo.value.benefits_groups.medical_benefits.filter((benefit) => {
      const hasNoPoints = !benefit.points || benefit.points.length === 0
      const shouldHide = hasNoPoints
      // )
      return !shouldHide
    })

  // Always include all filtered medical benefits. If not selected, show 0 points.
  return filteredBenefits.flatMap((benefit) => {
    // Check if this benefit requires dependents
    if (
      benefit.is_required_dependent === '1' ||
      benefit.is_required_dependent === 1
    ) {
      // For benefits that require dependents, calculate from dependents array
      const dependents = benefit.dependents || []

      if (dependents.length > 0) {
        // Return one row per dependent, each showing its individual points
        return dependents.map((dependent, index) => {
          const mblPlan =
            (dependent.mbl_plan ?? '')
              ? formatNumberWithCommas(parseInt(dependent.mbl_plan)) + ' MBL'
              : 'None'

          return {
            benefitDescription: index === 0 ? benefit.description : '',
            pointDescription: mblPlan,
            points: (Number(dependent.flexben_points) || 0).toFixed(2),
          }
        })
      } else {
        // No dependents, show as not availed
        return [
          {
            benefitDescription: benefit.description,
            pointDescription: 'None',
            points: '0.00',
          },
        ]
      }
    } else {
      // Original logic for benefits that don't require dependents
      const selectedPoint = benefit.points.find((p) => p.selected === 1)

      // If a point is selected, return a new object with the needed details.
      if (selectedPoint) {
        return [
          {
            benefitDescription: benefit.description,
            pointDescription: selectedPoint.description,
            points: selectedPoint.points,
          },
        ]
      }
      // If no point is selected, show it as not availed with 0 points.
      return [
        {
          benefitDescription: benefit.description,
          pointDescription: 'None',
          points: '0.00',
        },
      ]
    }
  })
})

const dependentsByPolicy = computed(() => {
  const groups = {
    'PRIMARY DEPENDENT': [],
    'SECONDARY DEPENDENT': [],
  }

  const medicalBenefits = personnelInfo.value?.benefits_groups?.medical_benefits
  if (!Array.isArray(medicalBenefits)) return groups

  medicalBenefits.forEach((benefit) => {
    // Check if the benefit has a policy and a dependents array
    if (
      benefit.policy &&
      Array.isArray(benefit.dependents) &&
      benefit.dependents.length > 0
    ) {
      const policyKey = benefit.policy.toUpperCase()
      if (groups.hasOwnProperty(policyKey)) {
        groups[policyKey].push(...benefit.dependents)
      }
    }
  })

  return groups
})

const hasDependents = computed(() => {
  // Do not show dependents list if coverage type is "Without dependent"
  if (personnelInfo.value?.coverage_type?.description === 'Without dependent') {
    return false
  }

  // Original logic to check if there are any dependents to display
  const primary = dependentsByPolicy.value['PRIMARY DEPENDENT'] || []
  const secondary = dependentsByPolicy.value['SECONDARY DEPENDENT'] || []
  return primary.length > 0 || secondary.length > 0
})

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

const handleSubmit = async () => {
  isTemporarilyHidden.value = true

  close()
  emit('agree-certify-authorize', true)

  // Nov 20 - Client temporarily doesn't want to show this modal
  // const confirmed = await showModal(
  //   '<span class="font-semibold text-sm">Confirm your details before submission.Once submitted, changes may require HR approval.</span>',
  //   '',
  //   'warning',
  //   true,
  //   2000
  // )

  // if (confirmed) {
  //   close()
  //   emit('agree-certify-authorize', confirmed)
  // } else {
  //   isTemporarilyHidden.value = true

  //   const confirmed = await showModal(
  //     '<span class="font-semibold text-sm">Are you sure you want to stop submitting this Enrollment Form?<br>Your information will not be saved.</span>',
  //     '',
  //     'warning',
  //     true,
  //     2000
  //   )
  //   if (confirmed) {
  //     isTemporarilyHidden.value = true
  //     close()
  //   } else {
  //     isTemporarilyHidden.value = false
  //   }
  // }
}

onMounted(async () => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'

  await sysStore.fetchSysSettings()
})

onUnmounted(() => {
  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
})
</script>
<template>
  <div
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
  >
    <div
      v-if="!isTemporarilyHidden"
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg py-4 w-[80vw] max-w-[80vw] max-h-[90vh] overflow-hidden flex flex-col"
    >
      <div
        id="enrollment-summary-header"
        class="px-4 flex justify-between items-center mb-2"
      >
        <!-- insert store variable here -->
        <div v-if="true" class="flex flex-col">
          <div class="font-semibold dark:text-white text-sm">
            Flexible Enrollment Form
          </div>
          <div class="text-gray-600 text-xs">
            Please review the information before submitting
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
      <!-- Personnel Information Section - Fixed (Not Scrollable) -->
      <div class="px-4">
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
                {{ personnelInfo.ipin }}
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
              <div class="text-xs text-gray-800 font-semibold">Occupation:</div>
              <div class="text-xs text-gray-800 font-semibold">
                Civil Status:
              </div>
              <div class="text-xs text-gray-800 font-semibold">
                Available FlexBen Points:
              </div>
            </div>
            <div>
              <div class="text-xs text-gray-600">
                {{ resultingEnrolledDate }}
              </div>
              <div class="text-xs text-gray-600">
                {{ personnelInfo.occupation || 'N/A' }}
              </div>
              <div class="text-xs text-gray-600">
                {{ personnelInfo.civil_status.description }}
              </div>
              <div class="text-xs text-gray-600">
                {{ formatNumber(personnelInfo.total_available_flexben_points) }}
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

        <div
          v-if="globalSysSettings.is_reminder_summary_view == '1'"
          class="bg-amber-50 dark:bg-gray-500 rounded-md px-4 py-2 text-sm dark:text-white mt-2 top-0 z-10"
        >
          {{ globalSysSettings.reminder_details }}
        </div>
      </div>

      <!-- Scrollable Content - Starting from Flex Points Summary -->
      <div
        id="enrollment-summary-form-content"
        class="mt-2 px-4 flex-1 overflow-y-auto"
      >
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
                      (
                        Number(personnelInfo.preview_used_flex_points) || 0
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
                    Unused Flex Points:
                  </td>
                  <td class="pl-1 pr-4 py-3 font-semibold text-right">
                    {{
                      (
                        Number(personnelInfo.unused_flex_points) || 0
                      ).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })
                    }}
                  </td>
                </tr>
                <tr v-if="!personnelInfo.useUnusedFlexPointsForMedicalBenefits">
                  <td
                    colspan="2"
                    class="pl-4 pr-1 py-3 font-semibold text-right"
                  >
                    Total Medical Premium:
                  </td>
                  <td class="pr-4 py-3 font-semibold text-right">
                    {{
                      '(' +
                      (
                        Number(personnelInfo.total_medical_premium) || 0
                      ).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      }) +
                      ')'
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
                      personnelInfo.excess_flex_points > 0
                        ? '(' +
                          (
                            Number(personnelInfo.excess_flex_points) || 0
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
                    colspan="3"
                    class="text-xs text-gray-600 italic text-right"
                  >
                    <span class="font-semibold">Important Note:</span>
                    {{ enrollmentFormImportantNote }}
                  </td>
                </tr>
              </tfoot>
            </table>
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
                    <th class="px-4 py-3 font-semibold text-left">
                      Occupation
                    </th>
                    <th class="px-4 py-3 font-semibold text-left">Birthday</th>
                    <th class="px-4 py-3 font-semibold text-right">Age</th>
                    <th class="px-4 py-3 font-semibold text-right">MBL Plan</th>
                  </tr>
                </thead>
                <tbody
                  v-for="(dependents, policy) in dependentsByPolicy"
                  :key="policy"
                >
                  <tr v-if="dependents.length > 0">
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
                    :key="dependent.id"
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
              </table>
            </div>
            <div class="mt-5 px-4 py-5">
              <div class="flex gap-2">
                <input
                  v-model="isCertified"
                  type="checkbox"
                  value=""
                  class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                />
                <div class="text-xs font-semibold italic">
                  I hereby certify that the information provided above is true,
                  accurate, and complete to the best of my knowledge. I
                  understand that any misrepresentation, falsification, or
                  omission of facts may result in disciplinary action, including
                  but not limited to administrative sanctions, termination of
                  employment, or legal consequences, in accordance with company
                  policies and applicable laws
                </div>
              </div>
              <div
                v-if="personnelInfo.excess_flex_points > 0"
                class="mt-2 flex gap-2"
              >
                <input
                  v-model="isAuthorized"
                  type="checkbox"
                  value=""
                  class="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded-sm focus:ring-blue-500 dark:focus:ring-blue-600 dark:ring-offset-gray-800 focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
                />
                <div class="text-xs font-semibold italic">
                  I hereby authorize the deduction from my salary the amount
                  above, representing my medical benefit enrollment and my
                  dependents. This authorization is given voluntarily and with
                  full understanding of its implications. I acknowledge that
                  this deduction is in accordance with company policies and
                  applicable labor laws
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div
        id="enrollment-summary-button-group"
        class="mt-4 shrink-0 border-t border-gray-200"
      >
        <div class="flex gap-2 justify-end px-4 py-3 bg-white dark:bg-gray-800">
          <AnimatedFormButton
            :bgColor="'bg-transparent'"
            :label="'Cancel'"
            :textColor="'text-gray-600'"
            @click="close"
          />
          <AnimatedFormButton
            class=""
            :bgColor="'bg-flexben-skyblue'"
            :textColor="'text-white'"
            :label="'Submit'"
            @click="handleSubmit"
            :disabled="isSubmitDisabled"
          />
        </div>
      </div>
    </div>
  </div>
</template>
