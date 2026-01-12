<!-- src/components/FormModals/EnrolledFlexben/ViewEnrolledFlexbenModal.vue -->

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore.js'
import { useModalScrollPrevention } from '@/composables/useModalScrollPrevention.js'
import 'flowbite'

const props = defineProps({
  employeeFormData: {
    type: Object,
    default: () => ({}),
  },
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

// Use the scroll prevention composable
useModalScrollPrevention()

// Fetch employee form data on component mount if not provided as prop
onMounted(async () => {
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

// Centralized data access function to eliminate duplication
const getEmployeeData = () => {
  // Priority: flexbenHistoryData > employeeFormData > store data
  const sources = [
    props.flexbenHistoryData?.data?.personnel_information,
    props.employeeFormData?.data?.data,
    props.employeeFormData?.data?.full_name && props.employeeFormData.data,
    props.employeeFormData?.full_name && props.employeeFormData,
    employeeFlexbenFormStore.employeeFlexbenForms?.data?.data,
    employeeFlexbenFormStore.employeeFlexbenForms?.data?.full_name &&
      employeeFlexbenFormStore.employeeFlexbenForms.data,
    employeeFlexbenFormStore.employeeFlexbenForms?.full_name &&
      employeeFlexbenFormStore.employeeFlexbenForms,
  ]

  return sources.find((source) => source) || {}
}

const employeeInfo = computed(() => {
  const data = getEmployeeData()

  return {
    name: data.name || data.full_name || 'N/A',
    employeeNumber: data.employee_number || data.employee_num || 'N/A',
    gender: data.gender || 'N/A',
    civilStatus: data.civil_status || data.civil_status?.description || 'N/A',
    flexbenYear: data.flexben_year || '2024',
    availablePoints:
      parseFloat(data.available_flexben_points?.replace(/,/g, '')) ||
      data.total_available_flexben_points ||
      0,
    formStatus: data.form_status || 'N/A',
    occupation: data.occupation || data.cost_center || 'N/A',
    coverageType: data.coverage_type || 'N/A',
    conversionRate: data.convertion_rate || 1,
    pointsEquivalentToPeso: data.points_equivalent_to_peso || 0,
    dateEnrolled: data.date_enrolled || data.created_at || 'N/A',
  }
})

// Calculate total used points from benefits
const totalUsedPoints = computed(() => {
  if (
    props.flexbenYearData &&
    typeof props.flexbenYearData.total_used !== 'undefined'
  ) {
    return Number(props.flexbenYearData.total_used) || 0
  }
  return 0
})

const unusedPoints = computed(() => {
  if (
    props.flexbenYearData &&
    typeof props.flexbenYearData.unused_flex_points !== 'undefined'
  ) {
    return Number(props.flexbenYearData.unused_flex_points).toFixed(2)
  }
  const available = employeeInfo.value.availablePoints
  const used = totalUsedPoints.value
  return Math.max(0, available - used).toFixed(2)
})

const excessPoints = computed(() => {
  if (
    props.flexbenYearData &&
    typeof props.flexbenYearData.excess_points !== 'undefined'
  ) {
    return Number(props.flexbenYearData.excess_points).toFixed(2)
  }
  const available = employeeInfo.value.availablePoints
  const used = totalUsedPoints.value
  return Math.max(0, used - available).toFixed(2)
})

// Helper function to process benefits from a group
const processBenefitGroup = (benefitGroup, benefits) => {
  if (!Array.isArray(benefitGroup)) return

  benefitGroup.forEach((benefit) => {
    if (
      benefit.points &&
      Array.isArray(benefit.points) &&
      benefit.points.length > 0
    ) {
      benefit.points.forEach((point) => {
        benefits.push({
          benefit: benefit.description || 'Unknown Benefit',
          value: point.description || 'Unknown Value',
          points: point.points || 0,
        })
      })
    } else {
      benefits.push({
        benefit: benefit.description || 'Unknown Benefit',
        value: 'No options available',
        points: 0,
      })
    }
  })
}

// Transform API data to flex points benefits format
const flexPointsBenefits = computed(() => {
  // Use flexbenHistoryData if available, otherwise fall back to old structure
  if (props.flexbenHistoryData?.data?.flex_points_summary) {
    return props.flexbenHistoryData.data.flex_points_summary.map((item) => ({
      benefit: item.benefit_name,
      value: item.value,
      points: parseFloat(item.points?.replace(/,/g, '')) || 0,
    }))
  }

  // Fallback to old structure
  const data = getEmployeeData()
  const benefitsGroups = data.benefits_groups || {}
  const benefits = []

  try {
    processBenefitGroup(benefitsGroups.cash_allowance, benefits)
    processBenefitGroup(benefitsGroups.medical_benefits, benefits)
  } catch (error) {}

  return benefits
})

// Transform API data to dependents format
const dependents = computed(() => {
  // Use flexbenHistoryData if available, otherwise fall back to old structure
  if (props.flexbenHistoryData?.data?.dependents) {
    return props.flexbenHistoryData.data.dependents.map((dependent) => ({
      full_name: dependent.name,
      relationship: dependent.relationship,
      gender: dependent.gender || 'N/A',
      civil_status: dependent.civil_status,
      occupation: dependent.occupation,
      birthday: dependent.birthday || 'N/A',
      age: dependent.age,
    }))
  }

  // Fallback to old structure
  const data = getEmployeeData()
  const benefitsGroups = data.benefits_groups || {}
  const allDependents = []

  try {
    if (
      benefitsGroups.medical_benefits &&
      Array.isArray(benefitsGroups.medical_benefits)
    ) {
      benefitsGroups.medical_benefits.forEach((benefit) => {
        if (
          benefit.dependents &&
          Array.isArray(benefit.dependents) &&
          benefit.dependents.length > 0
        ) {
          benefit.dependents.forEach((dependent) => {
            allDependents.push({
              full_name:
                `${dependent.first_name || ''} ${dependent.middle_name || ''} ${dependent.last_name || ''}`.trim(),
              relationship: dependent.relationship || 'N/A',
              gender: dependent.gender || 'N/A',
              civil_status: dependent.civil_status || 'N/A',
              occupation: dependent.occupation || 'N/A',
              birthday: dependent.birthdate || 'N/A',
              age: dependent.age || 'N/A',
            })
          })
        }
      })
    }
  } catch (error) {}

  return allDependents
})

// Personnel info fields configuration
const personnelFields = computed(() => {
  const fields = [
    { label: 'Name', value: employeeInfo.value.name },
    { label: 'Date Enrolled', value: employeeInfo.value.dateEnrolled },
    { label: 'Employee Number', value: employeeInfo.value.employeeNumber },
    { label: 'Occupation', value: employeeInfo.value.occupation },
    { label: 'Gender', value: employeeInfo.value.gender },
    { label: 'Civil Status', value: employeeInfo.value.civilStatus },
    { label: 'Flex-Ben Year', value: employeeInfo.value.flexbenYear },
    {
      label: 'Available FlexBen Points',
      value: employeeInfo.value.availablePoints.toFixed(2),
    },
  ]

  return fields
})

// Summary fields configuration
const summaryFields = computed(() => {
  // Use flexbenHistoryData if available, otherwise fall back to calculated values
  if (props.flexbenHistoryData?.data?.summary) {
    const summary = props.flexbenHistoryData.data.summary
    return [
      {
        label: 'Total Available Points',
        value: summary.total_available_points || '0.00',
      },
      {
        label: 'Total Used Flex Points',
        value: summary.total_points_used || '0.00',
      },
      {
        label: 'Remaining Points',
        value: summary.remaining_points || '0.00',
      },
    ]
  }

  // Fallback to calculated values
  return [
    {
      label: 'Total Used Flex Points',
      value: Number(totalUsedPoints.value).toFixed(2),
    },
    { label: 'Unused Flex Points', value: unusedPoints.value },
    { label: 'Excess Flex Points', value: excessPoints.value },
  ]
})
</script>

<template>
  <div
    v-if="showModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
  >
    <div
      data-modal-content
      class="relative w-full max-w-4xl rounded-lg bg-white shadow-2xl overflow-hidden mx-4"
    >
      <!-- Header -->
      <div class="relative border-gray-100 px-6 py-4">
        <h2 class="text-lg font-semibold text-black">
          Flexible Enrollment Form
        </h2>
        <p class="text-sm text-gray-500">
          Please review the information before submitting
        </p>
        <button
          @click="close"
          class="absolute right-5 top-5 text-gray-400 hover:text-gray-600"
        >
          <i class="fa-solid fa-xmark text-lg"></i>
        </button>
      </div>

      <!-- Body -->
      <div class="space-y-6">
        <!-- Loading State -->
        <div v-if="isLoading" class="flex justify-center items-center py-8">
          <div
            class="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"
          ></div>
          <span class="ml-2 text-gray-600">Loading employee data...</span>
        </div>

        <!-- Personnel Information -->
        <div v-else>
          <!-- Section Header Component -->
          <div class="relative w-full">
            <svg
              class="w-full h-auto max-w-full"
              viewBox="0 0 1160 63"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <g opacity="0.7" clip-path="url(#clip0)">
                <path
                  opacity="0.05"
                  fill-rule="evenodd"
                  clip-rule="evenodd"
                  d="M-887.664 -147.984L-794.18 -218.8C-700.696 -289.615 -513.728 -431.245 -333.813 -432.965C-153.898 -434.685 18.9634 -296.494 192.91 -179.829C366.857 -63.1628 541.889 31.9783 720.719 51.7831C899.548 71.5879 1082.18 16.0563 1173.49 -11.7095L1264.8 -39.4753L1255.04 154.247L1165.35 149.726C1075.67 145.204 896.293 136.162 716.921 127.119C537.548 118.077 358.176 109.035 178.804 99.9921C-0.568253 90.9497 -179.94 81.9073 -359.313 72.8648C-538.685 63.8224 -718.057 54.78 -807.743 50.2588L-897.429 45.7375L-887.664 -147.984Z"
                  fill="#3C86CD"
                />
              </g>
            </svg>
            <div class="absolute inset-0 flex items-center">
              <h2
                class="text-md font-semibold text-gray-800 dark:text-white px-4 py-2"
              >
                Personnel Information
              </h2>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-x-8 gap-y-2 p-4 text-sm">
            <div
              v-for="field in personnelFields"
              :key="field.label"
              class="flex items-center"
            >
              <span class="font-medium w-40 block">{{ field.label }}:</span>
              <span class="text-left flex-1 ml-4">{{ field.value }}</span>
            </div>
          </div>

          <p class="mt-2 text-xs italic text-black p-6">
            <span class="font-semibold">Note:</span>
            This would serve as your confirmation of your Flexible benefit
            enrollment.
          </p>
        </div>

        <div v-if="!isLoading" class="max-h-[40vh] overflow-y-auto space-y-6">
          <!-- Flex Points Summary -->
          <div>
            <!-- Section Header (reused) -->
            <div class="relative w-full">
              <svg
                class="w-full h-auto max-w-full"
                viewBox="0 0 1160 63"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g opacity="0.7" clip-path="url(#clip0)">
                  <path
                    opacity="0.05"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M-887.664 -147.984L-794.18 -218.8C-700.696 -289.615 -513.728 -431.245 -333.813 -432.965C-153.898 -434.685 18.9634 -296.494 192.91 -179.829C366.857 -63.1628 541.889 31.9783 720.719 51.7831C899.548 71.5879 1082.18 16.0563 1173.49 -11.7095L1264.8 -39.4753L1255.04 154.247L1165.35 149.726C1075.67 145.204 896.293 136.162 716.921 127.119C537.548 118.077 358.176 109.035 178.804 99.9921C-0.568253 90.9497 -179.94 81.9073 -359.313 72.8648C-538.685 63.8224 -718.057 54.78 -807.743 50.2588L-897.429 45.7375L-887.664 -147.984Z"
                    fill="#3C86CD"
                  />
                </g>
              </svg>
              <div class="absolute inset-0 flex items-center">
                <h1
                  class="text-md font-semibold text-gray-800 dark:text-white px-4 py-2"
                >
                  Flex Points Summary
                </h1>
              </div>
            </div>

            <div class="overflow-x-auto rounded-md">
              <table
                v-if="flexPointsBenefits.length > 0"
                class="min-w-full text-sm text-gray-700"
              >
                <thead class="bg-gray-100">
                  <tr>
                    <th class="px-4 py-2 text-left font-semibold text-gray-600">
                      Benefits
                    </th>
                    <th class="px-4 py-2 text-left font-semibold text-gray-600">
                      Values
                    </th>
                    <th class="px-4 py-2 text-left font-semibold text-gray-600">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(benefit, index) in flexPointsBenefits"
                    :key="index"
                    class="odd:bg-white even:bg-gray-50"
                  >
                    <td class="px-4 py-2">{{ benefit.benefit }}</td>
                    <td class="px-4 py-2">{{ benefit.value }}</td>
                    <td class="px-4 py-2">{{ benefit.points.toFixed(2) }}</td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="text-center py-8 text-gray-500">
                <i class="fa-solid fa-info-circle text-2xl mb-2"></i>
                <p>No benefits available</p>
              </div>
            </div>

            <!-- Summary Section -->
            <div class="mt-4 border-t border-gray-200 pt-3 text-sm">
              <div class="flex flex-col items-end space-y-1 px-4">
                <div
                  v-for="field in summaryFields"
                  :key="field.label"
                  class="flex w-full max-w-xs justify-center"
                >
                  <span class="text-gray-600 text-center"
                    >{{ field.label }}:</span
                  >
                  <span class="text-right flex-1">{{ field.value }}</span>
                </div>
              </div>
            </div>
          </div>

          <!-- List of Dependents -->
          <div>
            <!-- Section Header (reused) -->
            <div class="relative w-full">
              <svg
                class="w-full h-auto max-w-full"
                viewBox="0 0 1160 63"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g opacity="0.7" clip-path="url(#clip0)">
                  <path
                    opacity="0.05"
                    fill-rule="evenodd"
                    clip-rule="evenodd"
                    d="M-887.664 -147.984L-794.18 -218.8C-700.696 -289.615 -513.728 -431.245 -333.813 -432.965C-153.898 -434.685 18.9634 -296.494 192.91 -179.829C366.857 -63.1628 541.889 31.9783 720.719 51.7831C899.548 71.5879 1082.18 16.0563 1173.49 -11.7095L1264.8 -39.4753L1255.04 154.247L1165.35 149.726C1075.67 145.204 896.293 136.162 716.921 127.119C537.548 118.077 358.176 109.035 178.804 99.9921C-0.568253 90.9497 -179.94 81.9073 -359.313 72.8648C-538.685 63.8224 -718.057 54.78 -807.743 50.2588L-897.429 45.7375L-887.664 -147.984Z"
                    fill="#3C86CD"
                  />
                </g>
              </svg>
              <div class="absolute inset-0 flex items-center">
                <h2
                  class="text-sm font-semibold text-gray-800 dark:text-white px-4 py-2"
                >
                  List of Dependents
                </h2>
              </div>
            </div>

            <div class="overflow-x-auto rounded-md mt-2">
              <table
                v-if="dependents.length > 0"
                class="min-w-full text-sm text-gray-700"
              >
                <thead class="bg-gray-100">
                  <tr>
                    <th
                      v-for="header in [
                        'Full Name',
                        'Relationship',
                        'Gender',
                        'Civil Status',
                        'Occupation',
                        'Birthday',
                        'Age',
                      ]"
                      :key="header"
                      class="px-4 py-2 text-left font-semibold text-gray-600"
                    >
                      {{ header }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(dependent, index) in dependents"
                    :key="'list-' + index"
                    class="odd:bg-white even:bg-gray-50"
                  >
                    <td class="px-4 py-2">{{ dependent.full_name }}</td>
                    <td class="px-4 py-2">{{ dependent.relationship }}</td>
                    <td class="px-4 py-2">{{ dependent.gender }}</td>
                    <td class="px-4 py-2">{{ dependent.civil_status }}</td>
                    <td class="px-4 py-2">{{ dependent.occupation }}</td>
                    <td class="px-4 py-2">{{ dependent.birthday }}</td>
                    <td class="px-4 py-2">{{ dependent.age }}</td>
                  </tr>
                </tbody>
              </table>
              <div v-else class="text-center py-8 text-gray-500">
                <i class="fa-solid fa-users text-2xl mb-2"></i>
                <p>No dependents enrolled</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div
        class="flex justify-end gap-3 border-t border-gray-200 bg-gray-50 px-6 py-4"
      >
        <button
          @click="close"
          class="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
        >
          Close
        </button>
        <button
          @click="update"
          class="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:ring-2 focus:ring-blue-400"
        >
          Update
        </button>
      </div>
    </div>
  </div>
</template>
