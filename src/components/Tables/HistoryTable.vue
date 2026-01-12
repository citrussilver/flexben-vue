<!-- src/components/tables/HistoryTable.vue-->

<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'

import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import DataTable from '@/components/DataTable.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import HistoryModal from '@/components/FormModals/History/ViewHistoryModal.vue'
import ViewPDFHistoryModal from '@/components/FormModals/History/ViewPDFHistoryModal.vue'
import SearchInput from '@/components/SearchInput.vue'
import HistorySummaryModal from '@/components/FormModals/History/HistorySummaryModal.vue'
import PreviewEnrollmentPDF from '@/components/FormModals/EmployeeBenefitEnrollment/PreviewEnrollmentPDF.vue'
import {
  formatNumber,
  replaceSpacesWithUnderscores,
  formatDateUTCToPST,
} from '@/utils/helpers.js'

import { useHistoryStore } from '@/stores/historyStore.js'
const historyStore = useHistoryStore()
const { historyData, historyDataMapped, isHistoryLoading } =
  storeToRefs(historyStore)

import { useEmployeeFlexbenFormStore } from '@/stores/employeeFlexbenFormStore'
const employeeFlexbenFormStore = useEmployeeFlexbenFormStore()

const searchQuery = ref('')
const dynamicColumns = ref([])
const isEditMode = ref(false)
const showFormModal = ref(false)
const showPDFModal = ref(false)
const employeeHistoryData = ref(null)
const currentEmployeeFlexbenFormId = ref(null)
const router = useRouter()

const yearFilter = ref('all')
const statusFilter = ref('all')

const uniqueYears = computed(() => {
  if (!historyDataMapped.value || historyDataMapped.value.length === 0)
    return []
  const years = historyDataMapped.value.map((item) => item.flexben_year)
  return [...new Set(years)].filter(Boolean).sort((a, b) => b - a)
})

const yearOptions = computed(() => [
  { value: 'all', label: 'All' },
  ...uniqueYears.value.map((year) => ({
    value: year,
    label: year.toString(),
  })),
])

const filteredHistory = computed(() => {
  let filtered = historyDataMapped.value || []

  if (yearFilter.value !== 'all') {
    filtered = filtered.filter((item) => item.flexben_year === yearFilter.value)
  }

  if (statusFilter.value !== 'all') {
    filtered = filtered.filter(
      (item) => item.form_status === statusFilter.value
    )
  }

  // ensure that the unused_flex_points value is never negative
  const nonNegativeColumns = filtered.map((item) => ({
    ...item,
    unused_flex_points: Math.max(
      0,
      (item.total_employee_flexben_points || 0) - (item.total_used || 0)
    ),
  }))

  // apply 2 decimal places for table viewing

  const formattedData = nonNegativeColumns.map((item) => {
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
    // In history: 'used' represents totalUsedPointsRaw (total cash + medical points)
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
  if (!historyDataMapped.value || historyDataMapped.value.length === 0) {
    return [{ value: 'all', label: 'All' }]
  }

  const statuses = historyDataMapped.value.map((item) => item.form_status)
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

onMounted(async () => {
  await historyStore.fetchHistory()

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
    { key: 'form_status', label: 'Form Status', sortable: true },
    {
      key: 'dt_enrolled',
      label: 'Date Enrolled',
      sortable: true,
      formatter: (value) => formatDateUTCToPST(value),
    },
  ]
})

const openEditModal = (row) => {
  // isEditMode.value = true
  // showFormModal.value = true
  openHistorySummaryModal(row)
}

const handleViewRow = (row) => {
  if (row.form_status === 'Draft') {
    openViewModal(row)
  } else {
    handlePreviewAndDownloadPDF(row)
  }
}

const openViewModal = async (row) => {
  isEditMode.value = false

  try {
    const employeeFlexbenFormId = row.employee_flexben_form_id
    currentEmployeeFlexbenFormId.value = employeeFlexbenFormId

    const response = await historyStore.fetchHistoryByID(employeeFlexbenFormId)

    employeeHistoryData.value = response

    // Check if form status is 'submitted' to show PDF modal, otherwise show regular modal
    if (row.form_status?.toLowerCase() === 'submitted') {
      // showPDFModal.value = true
      handlePreviewAndDownloadPDF(row)
    }
  } catch (error) {
    employeeHistoryData.value = null
    showFormModal.value = true
  }
}

const isModalOpenPreviewEnrollmentPDF = ref(false)

const openPreviewEnrollmentPDF = () => {
  isModalOpenPreviewEnrollmentPDF.value = true
}

const closePreviewEnrollmentPDF = () => {
  isModalOpenPreviewEnrollmentPDF.value = false
}

const pdfData = ref({
  employeeNumber: '',
  flexbenYear: '',
  fullName: '',
  pdfPreviewUrl: '',
})

const openRetrievedEnrollmentFormPDF = (pdfUrl) => {
  pdfData.value.pdfPreviewUrl = pdfUrl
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

    openRetrievedEnrollmentFormPDF(dataUrl)
    // You can also set a ref value (e.g., pdfPreviewUrl.value = pdfUrl)
    // or emit to your modal to show the downloaded PDF!
  } else {
    // handle error
  }
}

const isModalOpenHistorySummaryModal = ref(false)

const openHistorySummaryModal = (row) => {
  isModalOpenHistorySummaryModal.value = true

  employeeHistoryData.value = { ...historyDataMapped.value[0] }

  // Helper function to safely parse numeric values that may contain parentheses and commas
  const parseNumericValue = (value) => {
    if (value === null || value === undefined || value === '') return 0
    // Remove parentheses, commas, and whitespace, then parse
    const cleaned = String(value).replace(/[(),\s]/g, '')
    const parsed = parseFloat(cleaned)
    return isNaN(parsed) ? '(' + 0.0 + ')' : '(' + formatNumber(parsed) + ')'
  }

  employeeHistoryData.value.total_used = String(row.total_used).replace(
    /,/g,
    ''
  )
  employeeHistoryData.value.excess_points = parseNumericValue(row.excess_points)
  employeeHistoryData.value.unused_flex_points = row.unused_flex_points
}

const closeHistorySummaryModal = () => {
  isModalOpenHistorySummaryModal.value = false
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

const closePDFModal = () => {
  showPDFModal.value = false
}

const handleResetSuccess = async () => {
  // Refresh the history data after successful reset
  await historyStore.fetchHistory()
  showPDFModal.value = false
}

const handleSort = (sortConfig) => {
  // Sort config
}

// Function to get actions for each row based on form_status
const getRowActions = (row) => {
  const status = row.form_status?.toLowerCase()

  if (status === 'draft') {
    return ['editText']
  } else {
    return ['viewText']
  }

  // Default: return empty array or handle other statuses as needed
  return []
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
          class="w-40 flexben-history-filters"
        />
      </div>

      <div
        class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 xl:ml-2"
      >
        <SearchInput
          v-model="searchQuery"
          placeholder="Search"
          :debounce="300"
          class="w-full sm:w-80 flexben-history-search"
        />
        <div class="flex items-center justify-center sm:justify-start gap-2">
          <SortDropdown
            :columns="dynamicColumns"
            @sort="handleSort"
            class="flexben-history-sort"
          />
          <DropdownSelect
            label="Year"
            :options="yearOptions"
            v-model="yearFilter"
            optionValue="value"
            optionLabel="label"
            class="w-32 sm:w-40 flexben-history-year-filter"
          />
        </div>
      </div>
    </div>
    <DataTable
      :rows="filteredHistory"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isHistoryLoading"
      :hasActions="true"
      :getRowActions="getRowActions"
      @edit-row="openEditModal"
      @view-row="handleViewRow"
    />

    <Teleport to="body">
      <PreviewEnrollmentPDF
        v-if="isModalOpenPreviewEnrollmentPDF"
        :pdfData="pdfData"
        @close="closePreviewEnrollmentPDF"
      />

      <HistorySummaryModal
        v-if="isModalOpenHistorySummaryModal"
        :flexbenHistoryData="employeeHistoryData"
        @close="closeHistorySummaryModal"
        @update="goToEnrollment"
      />

      <HistoryModal
        v-if="showFormModal"
        :isEdit="isEditMode"
        :flexbenHistoryData="employeeHistoryData"
        @close="closeModal"
        @update="goToEnrollment"
      />

      <ViewPDFHistoryModal
        v-if="showPDFModal"
        :enrollmentData="employeeHistoryData"
        :isEditMode="false"
        :employeeFlexbenFormId="currentEmployeeFlexbenFormId"
        @close="closePDFModal"
        @update-successful="handleResetSuccess"
      />
    </Teleport>
  </div>
</template>
