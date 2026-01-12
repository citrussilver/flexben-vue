<!-- src/components/Tables/EnrolledDependendentsTable.vue -->
<script setup>
import { ref, onMounted, computed, defineAsyncComponent } from 'vue'
import { storeToRefs } from 'pinia'
import { useEnrolledDependentsStore } from '@/stores/enrolledDependentsStore.js'
import DataTableV2 from '@/components/DataTableV2.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import SearchInput from '@/components/SearchInput.vue'
import { formatDateUTCToPST } from '@/utils/helpers.js'

// Dynamic import for modal to reduce initial bundle size
const EnrolledDependentsModal = defineAsyncComponent(
  () =>
    import(
      '@/components/FormModals/EnrolledDependents/EnrolledDependentsModal.vue'
    )
)

const enrolledDependentsStore = useEnrolledDependentsStore()

const { enrolledDependentsMapped, isEnrolledDependentsHistoryLoading } =
  storeToRefs(enrolledDependentsStore)

const searchQuery = ref('')
const dynamicColumns = ref([])
const sortField = ref(null)
const sortOrder = ref('asc')
const dependentTypeFilter = ref('all')
const selectedYear = ref('all')
const showFormModal = ref(false)
const isEditMode = ref(false)
const selectedDependent = ref(null)

// Server-side pagination state
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecords = ref(0)
const isLoading = ref(false)

const yearOptions = computed(() => {
  if (
    !enrolledDependentsMapped.value ||
    enrolledDependentsMapped.value.length === 0
  ) {
    return [{ value: 'all', label: 'All Years' }]
  }

  const years = enrolledDependentsMapped.value
    .map((item) => {
      if (item.date_enrolled) {
        return new Date(item.date_enrolled).getFullYear()
      }
      return null
    })
    .filter(Boolean)

  const uniqueYears = [...new Set(years)].sort((a, b) => b - a)

  const options = [
    { value: 'all', label: 'All Years' },
    ...uniqueYears.map((year) => ({
      value: year.toString(),
      label: year.toString(),
    })),
  ]

  return options
})

const dependentTypeOptions = computed(() => {
  if (
    !enrolledDependentsMapped.value ||
    enrolledDependentsMapped.value.length === 0
  ) {
    return [{ value: 'all', label: 'All Types' }]
  }

  const types = enrolledDependentsMapped.value.map(
    (item) => item.dependent_type
  )
  const uniqueTypes = [...new Set(types)].filter(Boolean)

  const options = [
    { value: 'all', label: 'All Types' },
    ...uniqueTypes.map((type) => ({
      value: type,
      label: type,
    })),
  ]

  return options
})

// For server-side pagination, sorting is handled by the server
// This computed is kept for potential client-side fallback or display purposes
const sortedEnrolledDependents = computed(() => {
  // For server-side pagination, return the data as-is since sorting is handled by the server
  if (
    !enrolledDependentsMapped.value ||
    !Array.isArray(enrolledDependentsMapped.value)
  ) {
    return []
  }

  // If server-side pagination is enabled, return data without client-side sorting
  return enrolledDependentsMapped.value
})

const filteredEnrolledDependents = computed(() => {
  let filtered = sortedEnrolledDependents.value

  if (dependentTypeFilter.value !== 'all') {
    filtered = filtered.filter(
      (item) => item.dependent_type === dependentTypeFilter.value
    )
  }

  if (selectedYear.value !== 'all') {
    filtered = filtered.filter((item) => {
      if (item.date_enrolled) {
        const itemYear = new Date(item.date_enrolled).getFullYear().toString()
        return itemYear === selectedYear.value
      }
      return false
    })
  }

  return filtered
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

  // Build payload - only include search if it has a value
  const payload = {
    page: currentPage.value,
    limit: pageSize.value,
    search: searchQuery.value,
  }

  // Only add search if it has a value (some backends don't like empty strings)
  const trimmedSearch = searchQuery.value?.trim()
  if (trimmedSearch && trimmedSearch.length > 0) {
    payload.search = trimmedSearch
  }

  // sortField: sortField.value,
  // sortOrder: sortOrder.value

  try {
    const result =
      await enrolledDependentsStore.fetchEnrolledDependentsHistory(payload)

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

const openViewModal = (row) => {
  // Format the date before passing to modal
  // const formattedRow = {
  //   ...row,
  //   dt_enrolled: formatDateUTCToPST(row.dt_enrolled),
  // }

  selectedDependent.value = row
  isEditMode.value = false
  showFormModal.value = true
  // Note: The API call to fetch dependents is now handled inside the modal component
  // This provides better UX with immediate modal opening and loading state
}

const closeModal = () => {
  showFormModal.value = false
  selectedDependent.value = null
  isEditMode.value = false
}

onMounted(async () => {
  // Initialize with default pagination values
  currentPage.value = 1
  pageSize.value = 10

  // Fetch initial data
  await refetchData()

  // Generate columns after data is loaded
  dynamicColumns.value = [
    { key: 'employee_name', label: 'Employee Name', sortable: true },
    { key: 'flexben_year', label: 'Flexben Year', sortable: true },
    { key: 'civil_status', label: 'Civil Status', sortable: true },
    { key: 'no_of_dependent', label: 'Total Dependents', sortable: true },
  ]
})
</script>

<template>
  <div>
    <div
      class="flex flex-col xl:flex-row xl:justify-between xl:items-center gap-3 mb-4"
    >
      <div class="flex items-center gap-2">
        <DropdownSelect
          label="Dependent Type"
          :options="dependentTypeOptions"
          v-model="dependentTypeFilter"
          optionValue="value"
          optionLabel="label"
          class="w-48 enrolled-dependents-filters"
        />
      </div>

      <div
        class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 xl:ml-2"
      >
        <SearchInput
          v-model="searchQuery"
          placeholder="Search dependents..."
          :debounce="300"
          class="w-full sm:w-80 enrolled-dependents-search"
          @update:modelValue="handleSearchChange"
        />
        <div class="flex items-center justify-center sm:justify-start gap-2">
          <SortDropdown :columns="dynamicColumns" @sort="handleSort" />
          <DropdownSelect
            label="Year"
            :options="yearOptions"
            v-model="selectedYear"
            optionValue="value"
            optionLabel="label"
            class="w-32 sm:w-40"
          />
        </div>
      </div>
    </div>

    <DataTableV2
      :rows="filteredEnrolledDependents"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isLoading || isEnrolledDependentsHistoryLoading"
      :hasActions="true"
      :actions="['view']"
      :serverSidePagination="true"
      :totalRecords="totalRecords"
      :currentPage="currentPage"
      :pageSize="pageSize"
      class="enrolled-dependents-table enrolled-dependents-actions enrolled-dependents-pagination"
      @view-row="openViewModal"
      @page-change="handlePageChange"
      @page-size-change="handlePageSizeChange"
      @search-change="handleSearchChange"
    />

    <EnrolledDependentsModal
      v-if="showFormModal"
      :rowData="selectedDependent"
      @close="closeModal"
    />
  </div>
</template>
