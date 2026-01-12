<!-- src/components/tables/ReportsTable.vue -->
<script setup>
import { ref, computed, onMounted } from 'vue'
import { getReportsAPI, generateReportAPI } from '@/https/reports-api.js'
import { readAllFlexbenYearsAPI } from '@/https/flexben-years-api.js'
import { useApiDownload } from '@/composables/useApiDownload.js'
import SearchInput from '@/components/SearchInput.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import ReportDetailsModal from '@/components/FormModals/Reports/ReportDetailsModal.vue'

const searchTerm = ref('')
const flexBenYear = ref('')
const reports = ref([])
const allReports = ref([]) // Store original reports
const flexBenYears = ref([]) // Store FlexBen years data
const loading = ref(false)
const selectedReport = ref(null)
const showReportModal = ref(false)

// Initialize download composable
const { download: downloadReport, isLoading: isDownloading } = useApiDownload(
  () => generateReportAPI(selectedReport.value?.id, flexBenYear.value || null)
)

// Filter reports based on search term
const filteredReports = computed(() => {
  if (!searchTerm.value) {
    return reports.value
  }

  const term = searchTerm.value.toLowerCase()
  return reports.value.filter((report) =>
    report.title.toLowerCase().includes(term)
  )
})

const loadFlexBenYears = async () => {
  try {
    const response = await readAllFlexbenYearsAPI()

    if (response.data?.status === 'success' && response.data?.data) {
      flexBenYears.value = response.data.data.map((year) => {
        const isActive = year.is_active === '1' || year.is_active === 1
        return {
          id: year.flexben_year_id,
          year: year.year,
          description: `${year.year}${!isActive ? ' (Inactive)' : ''}`,
          isActive: isActive,
          filingStartDate: year.filing_start_date,
          filingEndDate: year.filing_end_date,
        }
      })

      // Set the first year as default
      if (flexBenYears.value.length > 0) {
        flexBenYear.value = flexBenYears.value[0].year
      }
    }
  } catch (error) {
    // Failed to load FlexBen years
  }
}

const loadReports = async () => {
  try {
    loading.value = true
    const response = await getReportsAPI()

    if (response.data?.status === 'success' && response.data?.data) {
      const mappedReports = response.data.data.map((report) => ({
        id: report.report_id,
        title: report.report_name,
        isActive: report.is_active === '1',
        icon: report.icon || null,
      }))
      reports.value = mappedReports
      allReports.value = mappedReports // Store original data
    }
  } catch (error) {
    // Failed to load reports
  } finally {
    loading.value = false
  }
}

const selectReport = async (report) => {
  if (!report.isActive) return

  // Only show modal for Enrolled Flexben report (report_id = 4)
  if (report.id === '4') {
    selectedReport.value = report
    showReportModal.value = true
    const isEnrolledFlexben = report.title
      .toLowerCase()
      .includes('enrolled flexben')
  } else {
    // For other reports, select them and generate immediately
    await generateReportById(report.id)
  }
}

const closeReportModal = () => {
  showReportModal.value = false
  selectedReport.value = null
}

async function generateReportById(reportId) {
  try {
    loading.value = true

    // Find the report by ID
    const report = reports.value.find((r) => r.id === reportId)
    if (!report) {
      alert('Report not found')
      return
    }

    // Set the selected report for the download composable
    selectedReport.value = report

    // Generate filename based on report title and current date
    const currentDate = new Date().toISOString().split('T')[0]
    const fileName = `${report.title.replace(/\s+/g, '_')}_${currentDate}.xlsx`

    // Download the Excel file
    const result = await downloadReport(fileName)

    if (result.success) {
      // Success is handled by the download composable
    } else {
      alert('Failed to generate report. Please try again.')
    }
  } catch (error) {
    alert('Failed to generate report. Please try again.')
  } finally {
    loading.value = false
  }
}

// generateReport function removed since generate button is removed

// Helper function to render SVG icon
const renderIcon = (icon) => {
  if (!icon) return null

  // Check if it's a full SVG string
  if (icon.trim().startsWith('<svg')) {
    return icon
  }

  // If it's just a path, wrap it in an SVG element with proper viewBox
  // Most paths seem to be within a 200x100 or similar viewBox based on the data
  return `<svg width="200" height="100" viewBox="0 0 200 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="${icon}" fill="#F2F2F2"/>
  </svg>`
}

onMounted(async () => {
  await Promise.all([loadReports(), loadFlexBenYears()])
})
</script>

<template>
  <div class="p-6 bg-gray-50 min-h-screen">
    <!-- Header -->
    <div class="mb-6">
      <h2 class="text-xl font-semibold text-gray-800">Reports Center</h2>
      <p class="text-sm text-gray-500 italic">Last updated 9/17/25</p>
      <p class="text-gray-600 mt-1">
        Access and manage all your reports in one place. Search for reports,
        apply your preferred filters, and click on any report to generate Excel
        files.
      </p>
    </div>

    <!-- Filters -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 mb-6">
      <div class="flex flex-col">
        <label class="block mb-1 text-sm font-medium text-gray-700"
          >Search Reports</label
        >
        <SearchInput v-model="searchTerm" placeholder="" :debounce="300" />
      </div>

      <div class="flex flex-col">
        <label class="block mb-1 text-sm font-medium text-gray-700 invisible"
          >FlexBen Year</label
        >
        <DropdownSelect
          v-model="flexBenYear"
          :options="flexBenYears"
          option-value="year"
          option-label="description"
          label="FlexBen Year"
          :is-required="true"
          :disabled="flexBenYears.length === 0"
        />
      </div>
    </div>

    <!-- Reports Grid -->
    <div
      v-if="loading"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
    >
      <div
        v-for="i in 7"
        :key="i"
        class="bg-white border border-gray-200 rounded-xl shadow-sm"
      >
        <div class="p-6 flex flex-col h-full">
          <div class="flex-1">
            <div
              class="w-full h-24 bg-gray-200 rounded-lg mb-4 animate-pulse"
            ></div>
            <div class="h-4 bg-gray-200 rounded mb-2 animate-pulse"></div>
            <div class="h-3 bg-gray-200 rounded mb-4 animate-pulse"></div>
          </div>
          <div class="h-8 bg-gray-200 rounded animate-pulse"></div>
        </div>
      </div>
    </div>

    <div
      v-else-if="filteredReports.length > 0"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
    >
      <div
        v-for="(report, i) in filteredReports"
        :key="report.id"
        class="group bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition-all"
        :class="{ 'opacity-50': !report.isActive }"
      >
        <div class="p-6 flex flex-col h-full">
          <div class="flex-1">
            <div
              class="w-full h-40 bg-gray-100 group-hover:bg-blue-500 rounded-lg mb-4 flex items-center justify-center overflow-hidden pt-2 px-2 transition-colors"
            >
              <div
                v-if="report.icon"
                v-html="renderIcon(report.icon)"
                class="report-icon-container"
              ></div>
              <div
                v-else
                class="w-full h-full flex items-center justify-center text-gray-400"
              >
                <svg
                  class="w-12 h-12"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
              </div>
            </div>
            <h3 class="font-medium text-gray-800 text-sm mb-1">
              {{ report.title }}
            </h3>
            <p class="text-sm text-gray-500 mb-4">{{ report.desc }}</p>
          </div>
          <button
            @click="selectReport(report)"
            :disabled="!report.isActive"
            class="mt-auto py-2 text-sm font-medium rounded-lg transition"
            :class="
              report.isActive
                ? 'bg-blue-50 text-blue-600 hover:bg-blue-100'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            "
          >
            {{
              report.isActive
                ? report.id === '4'
                  ? 'Generate Files'
                  : 'Generate Excel'
                : 'Inactive'
            }}
          </button>
        </div>
      </div>
    </div>

    <!-- No results found -->
    <div v-else class="text-center py-12">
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
            d="M9.172 16.172a4 4 0 015.656 0M9 12h6m-6-4h6m2 5.291A7.962 7.962 0 0112 15c-2.34 0-4.29-1.009-5.824-2.709M15 7a3 3 0 11-6 0 3 3 0 016 0z"
          />
        </svg>
      </div>
      <h3 class="text-lg font-medium text-gray-900 mb-2">No reports found</h3>
      <p class="text-gray-500 mb-4">
        No reports match your search criteria. Try adjusting your search terms.
      </p>
      <button
        @click="searchTerm = ''"
        class="text-blue-600 hover:text-blue-800 font-medium"
      >
        Clear search
      </button>
    </div>

    <!-- Report Details Modal -->
    <ReportDetailsModal
      v-if="selectedReport"
      :report="selectedReport"
      :flexbenYear="flexBenYear"
      :isOpen="showReportModal"
      @close="closeReportModal"
    />
  </div>
</template>

<style scoped>
.report-icon-container {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.report-icon-container :deep(svg) {
  width: 100%;
  height: 100%;
  object-fit: contain;
}
</style>
