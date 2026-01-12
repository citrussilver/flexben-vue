<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { storeToRefs } from 'pinia'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import { formatNumber, formatNumberWithCommas } from '@/utils/helpers.js'
import { useEnrolledDependentsStore } from '@/stores/enrolledDependentsStore.js'
import { formatDateUTCToPST } from '@/utils/helpers.js'

const props = defineProps({
  rowData: {
    type: Object,
    default: () => ({}),
  },
  dependentData: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['close', 'update'])
const showModal = ref(true)

const enrolledDependentsStore = useEnrolledDependentsStore()
const { selectedDependentDetails } = storeToRefs(enrolledDependentsStore)

// Loading state for fetching dependent details
const isLoadingDependents = ref(false)
const localDependentData = ref([])

const close = () => {
  showModal.value = false
  emit('close')
}

// Watch rowData to fetch dependents when modal opens with new data
watch(
  () => props.rowData,
  async (newRowData, oldRowData) => {
    // Skip if rowData hasn't actually changed (same user_id and flexben_year)
    if (
      newRowData?.user_id === oldRowData?.user_id &&
      newRowData?.flexben_year === oldRowData?.flexben_year
    ) {
      return
    }

    // Only fetch if we have the required data
    if (newRowData?.user_id && newRowData?.flexben_year) {
      // If dependentData prop is provided, use it instead of fetching
      if (props.dependentData && props.dependentData.length > 0) {
        localDependentData.value = props.dependentData
        return
      }

      // Otherwise, fetch from API
      isLoadingDependents.value = true
      try {
        await enrolledDependentsStore.loadEnrolledDependentByEmployee(
          newRowData.user_id,
          newRowData.flexben_year
        )
        // Update local data from store
        localDependentData.value = selectedDependentDetails.value || []
      } catch (error) {
        localDependentData.value = []
      } finally {
        isLoadingDependents.value = false
      }
    } else {
      // Clear data if no valid rowData
      localDependentData.value = []
    }
  },
  { immediate: true }
)

// 🔹 Employee info
const employeeInfo = computed(() => {
  const primary =
    props.rowData ||
    (Array.isArray(props.dependentData) && props.dependentData.length > 0
      ? props.dependentData[0]
      : {})
  return {
    employee_name: primary?.employee_name || 'N/A',
    employee_number: primary?.employee_number || 'N/A',
    gender: primary?.gender || 'N/A',
    civil_status: primary?.civil_status || 'N/A',
    flexben_year: primary?.flexben_year || 'N/A',
    occupation: primary?.occupation || 'N/A',
    dt_enrolled: primary?.date_enrolled || primary?.dt_enrolled || 'N/A',
  }
})

// 🔹 Dependents (use local data or props data)
const dependents = computed(() => {
  const dataSource =
    localDependentData.value.length > 0
      ? localDependentData.value
      : props.dependentData || []

  if (!dataSource || dataSource.length === 0) {
    return []
  }

  return dataSource.map((d) => ({
    full_name: d.dependent_name || 'N/A',
    relationship: d.relationship || 'N/A',
    gender: d.gender || 'N/A',
    civil_status: d.civil_status || 'N/A',
    occupation: d.occupation || 'N/A',
    birthday: d.birthdate || 'N/A',
    age: d.age || 'N/A',
    dependent_type: d.dependent_type || 'Uncategorized',
    mbl_plan: d.mbl_plan,
    flexben_points: d.flexben_points || 0,
  }))
})

// 🔹 Group dependents by dependent_type
const groupedDependents = computed(() => {
  const groups = {}
  dependents.value.forEach((d) => {
    const type = d.dependent_type || 'Uncategorized'
    if (!groups[type]) groups[type] = []
    groups[type].push(d)
  })
  return groups
})

// 🔹 Personnel info display config
const personnelFields = computed(() => [
  { label: 'Name', value: employeeInfo.value.employee_name },
  { label: 'Date Enrolled', value: employeeInfo.value.dt_enrolled },
  { label: 'Employee Number', value: employeeInfo.value.employee_number },
  { label: 'Occupation', value: employeeInfo.value.occupation },
  { label: 'Gender', value: employeeInfo.value.gender },
  { label: 'Civil Status', value: employeeInfo.value.civil_status },
  { label: 'Flex-Ben Year', value: employeeInfo.value.flexben_year },
])

const calculateAge = (birthdate) => {
  if (!birthdate || birthdate === 'N/A') return 'N/A'
  const birthDate = new Date(birthdate)
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const m = today.getMonth() - birthDate.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
    age--
  }
  return age
}

// Scroll prevention - matching BenefitGroupViewModal pattern
onMounted(() => {
  // Prevent background scrolling when modal is open
  document.documentElement.style.overflow = 'hidden'
})

onUnmounted(() => {
  // Restore background scrolling when modal is closed
  document.documentElement.style.overflow = ''
})
</script>

<template>
  <div
    v-if="showModal"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur"
    @click.self="close"
  >
    <div
      data-modal-content
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg py-4 w-[80vw] max-w-[80vw] max-h-[90vh] overflow-hidden flex flex-col"
    >
      <!-- Header -->
      <div class="px-4 flex justify-between items-center mb-2">
        <div class="flex flex-col">
          <div class="font-semibold dark:text-white text-sm">
            Enrolled Dependent Information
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
        <!-- Personnel Information -->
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
                Personnel Information
              </h2>
            </div>
          </div>

          <div class="mt-2 flex gap-15 px-4">
            <div class="flex gap-8">
              <div>
                <div class="text-xs text-gray-800 font-semibold">Name:</div>
                <div class="text-xs text-gray-800 font-semibold">
                  Employee Number:
                </div>
                <div class="text-xs text-gray-800 font-semibold">Gender:</div>
                <div class="text-xs text-gray-800 font-semibold">
                  FlexBen Year:
                </div>
              </div>
              <div>
                <div class="text-xs text-gray-600">
                  {{ employeeInfo.employee_name }}
                </div>
                <div class="text-xs text-gray-600">
                  {{ employeeInfo.employee_number }}
                </div>
                <div class="text-xs text-gray-600">
                  {{ employeeInfo.gender }}
                </div>
                <div class="text-xs text-gray-600">
                  {{ employeeInfo.flexben_year }}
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
              </div>
              <div>
                <div class="text-xs text-gray-600">
                  {{ formatDateUTCToPST(employeeInfo.dt_enrolled) }}
                </div>
                <div class="text-xs text-gray-600">
                  {{ employeeInfo.occupation ?? 'N/A' }}
                </div>
                <div class="text-xs text-gray-600">
                  {{ employeeInfo.civil_status }}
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

      <!-- Scrollable Content - Starting from Dependents List -->
      <div class="flex-1 overflow-y-auto">
        <div class="relative">
          <!-- Loading State -->
          <div v-if="isLoadingDependents" class="px-4 py-8">
            <div class="space-y-4">
              <div
                class="h-4 bg-gray-200 rounded-full dark:bg-gray-700 w-3/4 animate-pulse"
              ></div>
              <div
                class="h-4 bg-gray-200 rounded-full dark:bg-gray-700 w-1/2 animate-pulse"
              ></div>
              <div
                class="h-32 bg-gray-200 rounded-lg dark:bg-gray-700 animate-pulse"
              ></div>
            </div>
            <span class="sr-only">Loading dependents...</span>
          </div>

          <!-- Dependents List -->
          <div v-else-if="Object.keys(groupedDependents).length > 0">
            <div class="relative w-full">
              <svg
                class="w-full h-auto max-w-full"
                viewBox="0 0 1160 63"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g opacity="0.7" clip-path="url(#clip0_376_223802_dependents)">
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
                  <clipPath id="clip0_376_223802_dependents">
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
              <template v-for="(group, type) in groupedDependents" :key="type">
                <tbody v-if="group.length > 0">
                  <tr>
                    <td
                      colspan="8"
                      class="px-4 py-2 font-semibold text-gray-700 bg-gray-50"
                    >
                      {{ type }}
                    </td>
                  </tr>
                  <tr
                    v-for="(dependent, index) in group"
                    :key="index"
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
                      {{ dependent.birthday }}
                    </td>
                    <td class="px-4 py-2 text-gray-800 text-right">
                      {{ calculateAge(dependent.birthday) }}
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
                      ({{
                        parseInt(dependent.flexben_points || 0).toLocaleString(
                          'en-US',
                          { maximumFractionDigits: 0 }
                        )
                      }})
                    </td>
                  </tr>
                </tbody>
              </template>
            </table>
          </div>

          <div
            v-else-if="!isLoadingDependents"
            class="text-center py-8 text-gray-500"
          >
            <i class="fa-solid fa-users text-2xl mb-2"></i>
            <p>No dependents enrolled</p>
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
        </div>
      </div>
    </div>
  </div>
</template>
