<!-- Enrolled Employees page -->
<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import DataTableV2 from '@/components/DataTableV2.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import EnrolledFlexbenModal from '@/components/FormModals/EnrolledFlexben/ViewEnrolledFlexbenModal.vue'
import SearchInput from '@/components/SearchInput.vue'
import PreviewEnrollmentPDF from '@/components/FormModals/EmployeeBenefitEnrollment/PreviewEnrollmentPDF.vue'

import { useEnrolledFlexbenStore } from '@/stores/enrolledFlexbenStore.js'
const enrolledFlexbenStore = useEnrolledFlexbenStore()
const { enrolledEmployeesMapped } = storeToRefs(enrolledFlexbenStore)

import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore.js'
const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()

import {
  formatNumber,
  replaceSpacesWithUnderscores,
  formatDateUTCToPST,
} from '@/utils/helpers.js'

const searchQuery = ref('')
const dynamicColumns = ref([])
const isEditMode = ref(false)
const showFormModal = ref(false)
const employeeFormData = ref(null)
const currentEmployeeFlexbenFormId = ref(null)
const router = useRouter()

const sortField = ref(null)
const sortOrder = ref('asc')
const yearFilter = ref('all')
const statusFilter = ref('all')

// Server-side pagination state
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecords = ref(0)
const isLoading = ref(false)

const yearOptions = computed(() => [
  { value: 'all', label: 'All' },
  ...uniqueYears.value.map((year) => ({
    value: year,
    label: year.toString(),
  })),
])

// For server-side pagination, sorting is handled by the server
// This computed is kept for potential client-side fallback or display purposes
const sortedEnrolledFlexben = computed(() => {
  // For server-side pagination, return the data as-is since sorting is handled by the server
  if (
    !enrolledEmployeesMapped.value ||
    !Array.isArray(enrolledEmployeesMapped.value)
  ) {
    return []
  }

  // If server-side pagination is enabled, return data without client-side sorting
  return enrolledEmployeesMapped.value
})

const uniqueYears = computed(() => {
  const years = enrolledEmployeesMapped.value
    .map((item) => item.flexben_year)
    .filter(Boolean)
  return [...new Set(years)].sort((a, b) => b - a)
})

const filteredEnrolledFlexben = computed(() => {
  let filtered = sortedEnrolledFlexben.value

  if (yearFilter.value !== 'all') {
    filtered = filtered.filter((item) => item.flexben_year === yearFilter.value)
  }

  if (statusFilter.value !== 'all') {
    filtered = filtered.filter(
      (item) => item.form_status === statusFilter.value
    )
  }

  // apply 2 decimal places for table viewing
  let formattedData = filtered

  formattedData = formattedData.map((item) => {
    // Helper function to remove commas and parse to float
    const parseNumericValue = (value) => {
      if (value === null || value === undefined) return 0
      // Convert to string, remove commas, then parse to float
      const cleanedValue = String(value).replace(/,/g, '')
      return parseFloat(cleanedValue) || 0
    }

    // Convert to numbers first for accurate calculations
    // Remove commas from string values before parsing
    const total = parseNumericValue(item.total_employee_flexben_points)
    const used = parseNumericValue(item.total_used)
    const medicalPremium = parseNumericValue(item.total_medical_benefits_points)
    const isDeductUnused = parseInt(item.is_deduct_unused) === 1

    // Calculate unused flex points - matches BenefitsEnrollmentForm.vue (lines 401-430)
    // Base unused flex points calculation
    const baseUnused = total - used

    let unusedFlexPoints = 0
    if (isDeductUnused && medicalPremium > 0) {
      // When using unused flex points for medical benefits
      // unused = total - used (medical premium is already included in used)
      // The form returns Math.max(0, baseUnused)
      unusedFlexPoints = Math.max(0, baseUnused)
    } else {
      // When NOT using unused flex points for medical benefits
      // unused = total - used + medicalPremium (add medical premium back)
      // The form returns Math.max(0, baseUnused + medicalPremium)
      unusedFlexPoints = Math.max(0, baseUnused + medicalPremium)
    }

    // Format to 2 decimal places
    const formattedUnused = parseFloat(unusedFlexPoints.toFixed(2))

    // Calculate preview used flex points - matches BenefitsEnrollmentForm.vue (lines 530-580)
    // This is what should be displayed as "Used Flex Points"
    let previewUsedFlexPoints = 0
    if (!isDeductUnused) {
      // When NOT using unused for medical: show used points minus medical premium (cash allowances only)
      // However, if the total (cash + medical) exceeds available, cap the preview at available
      const cashAllowancesOnly = used - medicalPremium
      const totalUsed = used // This is totalUsedPointsRaw (cash + medical)

      // If total (cash + medical) exceeds available, cap the preview at available
      // This shows the user that they've exceeded their limit
      if (totalUsed > total) {
        previewUsedFlexPoints = total
      } else if (cashAllowancesOnly > total) {
        // Otherwise, show cash allowances only (medical is shown separately)
        // But still cap at total available if cash alone exceeds total
        previewUsedFlexPoints = total
      } else {
        previewUsedFlexPoints = cashAllowancesOnly
      }
    } else {
      // When using unused for medical: show used points as-is (up to total)
      if (used > total) {
        previewUsedFlexPoints = total
      } else {
        previewUsedFlexPoints = used
      }
    }

    // Calculate adjusted excess flex points - matches BenefitsEnrollmentForm.vue (lines 388-465)
    // Strategy: Use previewUsedFlexPoints for initial comparison (what user sees)
    // - Excess = 0 if Preview Used Flex < Total Flex
    // - Excess > 0 if Preview Used Flex >= Total Flex
    //
    // When previewUsedFlexPoints >= total:
    // 1. If using unused flex points: excess = totalUsedPointsRaw - total
    // 2. If using salary deduction: excess = (previewUsedFlexPoints + medicalPremium) - total
    //
    // In enrolled: 'used' represents totalUsedPointsRaw (total cash + medical points)
    let excess = 0

    // First check: If previewUsedFlexPoints < total, no excess
    if (previewUsedFlexPoints < total) {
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
        const totalUsedWithMedical = previewUsedFlexPoints + medicalPremium
        excess = totalUsedWithMedical - total
      }
    }

    // Ensure excess is non-negative (excess can't be negative)
    const formattedAdjustedExcessFlexPoints =
      excess > 0 ? parseFloat(excess) : 0

    return {
      ...item,
      total_employee_flexben_points: formatNumber(
        item.total_employee_flexben_points
      ),
      total_used: formatNumber(previewUsedFlexPoints),
      unused_flex_points: formatNumber(formattedUnused),
      excess_points: `(${formatNumber(formattedAdjustedExcessFlexPoints)})`,
      total_medical_benefits_points: isDeductUnused
        ? 'N/A'
        : `(${formatNumber(item.total_medical_benefits_points)})`,
    }
  })

  return formattedData
})

const statusOptions = computed(() => {
  if (
    !enrolledEmployeesMapped.value ||
    enrolledEmployeesMapped.value.length === 0
  ) {
    return [{ value: 'all', label: 'All' }]
  }

  const statuses = enrolledEmployeesMapped.value.map((item) => item.form_status)
  const uniqueStatuses = [...new Set(statuses)].filter(Boolean)

  const options = [
    { value: 'all', label: 'All' },
    ...uniqueStatuses.map((status) => ({
      value: status,
      label: status,
    })),
  ]

  return options
})

const handleSort = ({ field, order }) => {
  sortField.value = field
  sortOrder.value = order
  // For server-side pagination, we would need to refetch data with sort parameters
  // This would require updating the API call to include sort parameters
  refetchData()
}

// Pagination event handlers
const handlePageChange = (page) => {
  currentPage.value = page
  refetchData()
}

const handlePageSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1 // Reset to first page when changing page size
  refetchData()
}

const handleSearchChange = (query) => {
  searchQuery.value = query
  currentPage.value = 1 // Reset to first page when searching
  refetchData()
}

const refetchData = async () => {
  isLoading.value = true

  const payload = {
    page: currentPage.value,
    limit: pageSize.value,
    search: searchQuery.value,
    // sortField: sortField.value,
    // sortOrder: sortOrder.value
  }

  try {
    const result =
      await enrolledFlexbenStore.fetchEnrolledFlexbenHistory(payload)

    // Update pagination metadata
    if (result) {
      totalRecords.value = result.total || 0
      currentPage.value = result.currentPage || 1
      pageSize.value = result.pageSize || 10
    }
  } catch (error) {
    // Error fetching data
  } finally {
    isLoading.value = false
  }
}

onMounted(async () => {
  // Initialize with default pagination values
  currentPage.value = 1
  pageSize.value = 10

  // Fetch initial data
  await refetchData()

  // Generate columns after data is loaded
  dynamicColumns.value = [
    { key: 'employee_name', label: 'Name', sortable: true },
    { key: 'flexben_year', label: 'Year', sortable: true },
    {
      key: 'total_employee_flexben_points',
      label: 'Total Points',
      sortable: true,
    },
    { key: 'total_used', label: 'Used Points', sortable: true },
    { key: 'unused_flex_points', label: 'Unused Points', sortable: true },
    { key: 'excess_points', label: 'Excess Points', sortable: true },
    {
      key: 'total_medical_benefits_points',
      label: 'Total Medical Premium',
      sortable: true,
    },
    {
      key: 'dt_enrolled',
      label: 'Date Enrolled',
      sortable: true,
      formatter: (value) => formatDateUTCToPST(value),
    },
  ]
})

const openEditModal = (row) => {
  isEditMode.value = true
  showFormModal.value = true
}

const openViewModal = async (row) => {
  isEditMode.value = false

  try {
    // Call the API with employee_flexben_form_id
    const employeeFlexbenFormId = row.employee_flexben_form_id
    currentEmployeeFlexbenFormId.value = employeeFlexbenFormId

    const response = await enrolledFlexbenStore.fetchEnrolledFlexbenByID(
      employeeFlexbenFormId
    )

    // Store the API response data for the modal
    employeeFormData.value = response

    // You can also keep the existing call if needed
    const employeeResponse =
      await employeeFlexbenFormStore.fetchEmployeeEnrollmentForm()
    // employeeFormData.value = employeeResponse
  } catch (error) {
    employeeFormData.value = null
  }

  showFormModal.value = true
}

const isModalOpenPreviewEnrollmentPDF = ref(false)

const openPreviewEnrollmentPDF = () => {
  isModalOpenPreviewEnrollmentPDF.value = true
}

const closePreviewEnrollmentPDF = () => {
  isModalOpenPreviewEnrollmentPDF.value = false
}

const pdfData = ref({
  employeeFlexbenFormId: '',
  employeeNumber: '',
  flexbenYear: '',
  fullName: '',
  pdfPreviewUrl: '',
})

const openRetrievedEnrollmentFormPDF = (pdfUrl, id) => {
  pdfData.value.pdfPreviewUrl = pdfUrl
  pdfData.value.employeeFlexbenFormId = id
  isModalOpenPreviewEnrollmentPDF.value = true
}

const handlePreviewAndDownloadPDF = async (row) => {
  // utilize the one from backend
  const payload = {
    employee_number: row.employee_number,
    flexben_year: row.flexben_year,
  }

  const res = await employeeFlexbenFormStore.downloadEnrollmentPDF(payload)

  if (res.success && res.data.data) {
    const pdfBase64 = res.data.data.fileContent
    const mimeType = res.data.data.mimeType || 'application/pdf'
    const cleanBase64 = pdfBase64.replace(/\s/g, '')
    const dataUrl = `data:${mimeType};base64,${cleanBase64}`

    pdfData.value.employeeNumber = row.employee_number
    pdfData.value.flexbenYear = row.flexben_year
    pdfData.value.fullName = replaceSpacesWithUnderscores(row.employee_name)

    // row.employee_flexben_form_id is needed for resetting the enrollment form
    openRetrievedEnrollmentFormPDF(dataUrl, row.employee_flexben_form_id)
    // You can also set a ref value (e.g., pdfPreviewUrl.value = pdfUrl)
    // or emit to your modal to show the downloaded PDF!
  } else {
    // handle error
  }
}

const goToEnrollment = () => {
  showFormModal.value = false
  router.push({
    name: 'flexben-benefit-forms',
    query: { tab: 'flexben-enrollment-form' },
  })
}

const closeModal = () => {
  showFormModal.value = false
}

const handleResetSuccess = async () => {
  // Refresh the enrolled flexben data after successful reset
  await refetchData()

  showFormModal.value = false
}
</script>

<template>
  <div>
    <div
      class="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-3 mb-4"
    >
      <div class="flex items-center gap-2">
        <DropdownSelect
          label="Status"
          :options="statusOptions"
          v-model="statusFilter"
          optionValue="value"
          optionLabel="label"
          class="w-40 enrolled-employees-filters"
        />
      </div>

      <div
        class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 xl:ml-2"
      >
        <SearchInput
          v-model="searchQuery"
          placeholder="Search"
          :debounce="300"
          class="w-full sm:w-80 enrolled-employees-search"
          @update:modelValue="handleSearchChange"
        />
        <div class="flex items-center justify-center sm:justify-start gap-2">
          <SortDropdown
            :columns="dynamicColumns"
            @sort="handleSort"
            class="enrolled-employees-sort"
          />
          <DropdownSelect
            label="Year"
            :options="yearOptions"
            v-model="yearFilter"
            optionValue="value"
            optionLabel="label"
            class="w-32 sm:w-40"
          />
        </div>
      </div>
    </div>

    <EnrolledFlexbenModal
      v-if="showFormModal"
      :isEdit="isEditMode"
      :enrollmentData="employeeFormData"
      :employeeFlexbenFormId="currentEmployeeFlexbenFormId"
      @close="closeModal"
      @update="goToEnrollment"
      @update-successful="handleResetSuccess"
    />

    <DataTableV2
      :rows="filteredEnrolledFlexben"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="
        isLoading || enrolledFlexbenStore.isEnrolledFlexbenHistoryLoading
      "
      :hasActions="true"
      :actions="['view']"
      :serverSidePagination="true"
      :totalRecords="totalRecords"
      :currentPage="currentPage"
      :pageSize="pageSize"
      class="enrolled-employees-table enrolled-employees-actions enrolled-employees-pagination"
      @view-row="handlePreviewAndDownloadPDF"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @search-change="handleSearchChange"
    />

    <Teleport to="body">
      <PreviewEnrollmentPDF
        v-if="isModalOpenPreviewEnrollmentPDF"
        :pdfData="pdfData"
        @close="closePreviewEnrollmentPDF"
        @reset-successful="handleResetSuccess"
      />
    </Teleport>
  </div>
</template>
