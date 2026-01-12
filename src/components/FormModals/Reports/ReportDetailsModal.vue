<!-- src/components/FormModals/Reports/ReportDetailsModal.vue -->
<script setup>
import { ref, watch } from 'vue'
import DataTableV2 from '@/components/DataTableV2.vue'
import {
  getEnrolledEmployeesListAPI,
  generateReportAPI,
} from '@/https/reports-api.js'
import { useModal } from '@/composables/useModal.js'
import { useApiDownload } from '@/composables/useApiDownload.js'

const { showModal } = useModal()

const props = defineProps({
  report: Object,
  flexbenYear: [String, Number],
  isOpen: Boolean,
})

const emit = defineEmits(['close'])

const enrolledEmployees = ref([])
const isLoading = ref(false)
const totalEnrolled = ref(0)
const searchQuery = ref('')
const checkedRows = ref([])

// Initialize download composable
const { download: downloadReport, isLoading: isDownloading } = useApiDownload(
  () => {
    const employeeNumbers = checkedRows.value.map((row) => row.employee_number)
    const year = props.flexbenYear
      ? typeof props.flexbenYear === 'string'
        ? parseInt(props.flexbenYear, 10)
        : props.flexbenYear
      : null

    return generateReportAPI(
      props.report?.id,
      year,
      employeeNumbers.length > 0 ? employeeNumbers : null
    )
  }
)

// Table columns
const columns = ref([
  {
    key: 'employee_number',
    label: 'Employee Number',
    sortable: true,
  },
  {
    key: 'fullname',
    label: 'Full Name',
    sortable: true,
  },
])

// Fetch enrolled employees when modal opens
const fetchEnrolledEmployees = async () => {
  if (!props.flexbenYear) {
    await showModal('FlexBen Year is required', '', 'error')
    return
  }

  try {
    isLoading.value = true
    // Convert flexbenYear to number if it's a string
    const year =
      typeof props.flexbenYear === 'string'
        ? parseInt(props.flexbenYear, 10)
        : props.flexbenYear
    const response = await getEnrolledEmployeesListAPI(year)

    if (response.data?.status === 'success') {
      enrolledEmployees.value = response.data.data || []
      totalEnrolled.value = response.data.total_enrolled || 0
    } else {
      await showModal(
        response.data?.message || 'Failed to fetch enrolled employees',
        '',
        'error'
      )
      enrolledEmployees.value = []
    }
  } catch (error) {
    await showModal(
      'An error occurred while fetching enrolled employees. Please try again.',
      '',
      'error'
    )
    enrolledEmployees.value = []
  } finally {
    isLoading.value = false
  }
}

// Watch for modal open state
watch(
  () => props.isOpen,
  (isOpen) => {
    if (isOpen) {
      fetchEnrolledEmployees()
    } else {
      // Reset data when modal closes
      enrolledEmployees.value = []
      totalEnrolled.value = 0
      checkedRows.value = []
      searchQuery.value = ''
    }
  },
  { immediate: true }
)

const handleClose = () => {
  emit('close')
}

// Remove a selected row by employee_number
const removeSelected = (employeeNumber) => {
  checkedRows.value = checkedRows.value.filter(
    (row) => row.employee_number !== employeeNumber
  )
}

// Clear all selected rows
const clearSelection = () => {
  checkedRows.value = []
}

// Handle download functionality
const handleDownload = async () => {
  if (!props.report?.id) {
    await showModal('Report ID is missing', '', 'error')
    return
  }

  try {
    // Generate default filename with ZIP extension
    const reportTitle = props.report?.title || 'report'
    const sanitizedTitle = reportTitle.replace(/[^a-z0-9]/gi, '_').toLowerCase()
    const defaultFileName = `${sanitizedTitle}_${props.flexbenYear || 'report'}.zip`

    const result = await downloadReport(defaultFileName)
    if (result.success) {
      await showModal('Report ZIP file downloaded successfully', '', 'success')
    } else {
      await showModal(
        result.error?.message || 'Failed to download report ZIP file',
        '',
        'error'
      )
    }
  } catch (error) {
    await showModal(
      'An error occurred while downloading the report ZIP file. Please try again.',
      '',
      'error'
    )
  }
}
</script>

<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-[9999] flex items-center justify-center bg-black/30 backdrop-blur-sm p-4"
    @click.self="handleClose"
  >
    <div
      class="relative bg-white dark:bg-gray-800 rounded-lg shadow-lg max-w-6xl w-full max-h-[90vh] flex flex-col overflow-hidden"
    >
      <!-- Header -->
      <div
        class="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center flex-shrink-0"
      >
        <div>
          <h2 class="text-lg font-semibold text-gray-800 dark:text-gray-200">
            {{ report?.title || 'Enrolled Employees List' }}
          </h2>
          <p class="text-sm text-gray-500 dark:text-gray-400 mt-1">
            FlexBen Year: {{ flexbenYear }}
            <span v-if="totalEnrolled > 0" class="ml-2">
              • Total Enrolled: {{ totalEnrolled }}
            </span>
          </p>
        </div>
        <button
          @click="handleClose"
          class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-xl font-bold transition-colors"
        >
          ×
        </button>
      </div>

      <!-- Content -->
      <div class="flex-1 overflow-y-auto p-5">
        <!-- Search Input with Selected Chips + Download Button -->
        <div class="mb-4 flex items-center gap-2">
          <!-- Input with chips + clear selection inside -->
          <div class="relative flex-1">
            <div
              class="flex items-center flex-wrap gap-2 border border-gray-300 dark:border-gray-600 rounded-md px-2 py-1.5 focus-within:ring-1 focus-within:ring-blue-500 bg-white dark:bg-gray-700 min-h-[2.5rem]"
            >
              <!-- Selected employees as chips -->
              <span
                v-for="row in checkedRows"
                :key="row.employee_number"
                class="flex items-center bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 px-2 py-0.5 rounded-md text-xs"
              >
                {{ row.fullname || row.employee_number }}
                <button
                  @click="removeSelected(row.employee_number)"
                  class="ml-1 text-blue-600 dark:text-blue-400 hover:text-red-600 dark:hover:text-red-400"
                >
                  ×
                </button>
              </span>

              <!-- The input -->
              <input
                v-model="searchQuery"
                type="text"
                placeholder="Search employees..."
                class="dark:bg-gray-700 flex-1 min-w-[120px] border-0 focus:ring-0 outline-none text-sm text-gray-900 dark:text-white"
              />

              <!-- Clear selection (inside field, right side) -->
              <button
                v-if="checkedRows.length"
                type="button"
                @click="clearSelection"
                class="ml-auto px-3 py-1 text-xs bg-red-500 text-white rounded-md hover:bg-red-600"
              >
                Clear selection
              </button>
            </div>
          </div>

          <!-- Download button (aligned to right of input) -->
          <button
            type="button"
            @click="handleDownload"
            :disabled="isDownloading"
            class="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-sm rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 whitespace-nowrap text-gray-700 dark:text-gray-300 flex items-center gap-2 h-[2.5rem] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg
              v-if="!isDownloading"
              class="w-4 h-4"
              viewBox="0 0 20 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M3.33594 13.334V14.1673C3.33594 14.8304 3.59933 15.4662 4.06817 15.9351C4.53701 16.4039 5.1729 16.6673 5.83594 16.6673H14.1693C14.8323 16.6673 15.4682 16.4039 15.937 15.9351C16.4059 15.4662 16.6693 14.8304 16.6693 14.1673V13.334M13.3359 10.0007L10.0026 13.334M10.0026 13.334L6.66927 10.0007M10.0026 13.334V3.33398"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <svg
              v-else
              class="animate-spin w-4 h-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                class="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                stroke-width="4"
              ></circle>
              <path
                class="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              ></path>
            </svg>
            {{ isDownloading ? 'Downloading...' : 'Download' }}
          </button>
        </div>

        <!-- Data Table -->
        <div
          class="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden"
        >
          <DataTableV2
            :rows="enrolledEmployees"
            :search="searchQuery"
            :cols="columns"
            :loading="isLoading"
            rowKey="employee_number"
            :hasActions="false"
            :checkboxEnabled="true"
            v-model:checkedRows="checkedRows"
          />
        </div>

        <!-- Empty State -->
        <div
          v-if="!isLoading && enrolledEmployees.length === 0"
          class="text-center py-12"
        >
          <div class="text-gray-400 mb-4">
            <svg
              class="mx-auto h-12 w-12"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
          </div>
          <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
            No enrolled employees found
          </h3>
          <p class="text-gray-500 dark:text-gray-400">
            There are no enrolled employees for the selected FlexBen year.
          </p>
        </div>
      </div>

      <!-- Footer -->
      <div
        class="p-4 flex justify-end gap-2 border-t border-gray-200 dark:border-gray-700 flex-shrink-0"
      >
        <button
          type="button"
          @click="handleClose"
          class="px-4 py-2 rounded border border-gray-300 dark:border-gray-600 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        >
          Close
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped></style>
