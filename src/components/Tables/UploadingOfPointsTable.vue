<!-- src/components/Tables/UploadingOfPointsTable.vue -->

<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import { useUploadingOfPointsStore } from '@/stores/uploadingOfPointsStore.js'
import { useFlexbenYearsStore } from '@/stores/flexbenYearsStore.js'
import DataTable from '@/components/DataTable.vue'
import SearchInput from '@/components/SearchInput.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import UploadingOfPointsImportModal from '@/components/FormModals/UploadingOfPoints/UploadingOfPointsImportModal.vue'
import UploadingOfPointsUpdateModal from '@/components/FormModals/UploadingOfPoints/UploadingOfPointsUpdateModal.vue'

const store = useUploadingOfPointsStore()
const {
  fetchEmployeeFlexbenPointsByYearAction,
  isEmployeeFlexbenPointsByYearLoading,
} = store

const flexbenYearsStore = useFlexbenYearsStore()

const searchQuery = ref('')
const sortField = ref(null)
const sortOrder = ref('asc')
const showUploadingOfPointsUpdateModal = ref(false)
const uploadingOfPointsForm = ref({})
const editingId = ref(null)

const handleImportUploadingOfPoints = ref(false)
const openImportModal = () => (handleImportUploadingOfPoints.value = true)
const closeImportModal = () => (handleImportUploadingOfPoints.value = false)
const closeUpdateModal = () => {
  showUploadingOfPointsUpdateModal.value = false
}

const yearOptions = ref([])
const selectedYear = ref(null) // ✅ no default year yet

const tableData = ref([])

const dynamicColumns = ref([
  { key: 'full_name', label: 'Name' },
  { key: 'year', label: 'Year' },
  { key: 'vacation_leave_points', label: 'Vacation Leave Points' },
  { key: 'premium_points', label: 'Premium Points' },
  { key: 'additional_points', label: 'Additional Points' },
  { key: 'created_at', label: 'Created At' },
])

const fetchData = async (year) => {
  try {
    const res = await fetchEmployeeFlexbenPointsByYearAction(year)
    tableData.value = (res?.data ?? []).map((row) => ({
      ...row,
      full_name: `${row.first_name} ${row.middle_name ?? ''} ${row.last_name}`
        .replace(/\s+/g, ' ')
        .trim(),
    }))
  } catch (error) {
    // Error fetching data
  }
}

watch(selectedYear, (year) => {
  fetchData(year)
})

onMounted(async () => {
  const res = await flexbenYearsStore.fetchAllFlexbenYears()
  const years = res?.data ?? []

  yearOptions.value = years.map((item) => ({
    id: item.year,
    description: String(item.year),
    is_active: item.is_active === '1',
  }))

  const activeYear = yearOptions.value.find((y) => y.is_active)

  if (activeYear) {
    selectedYear.value = activeYear.id
  } else if (yearOptions.value.length) {
    yearOptions.value.sort((a, b) => b.id - a.id)
    selectedYear.value = yearOptions.value[0].id
  }

  fetchData(selectedYear.value)
})

const handleSort = ({ field, order }) => {
  sortField.value = field
  sortOrder.value = order
}

const sortedRows = computed(() => {
  if (!sortField.value) return tableData.value
  return [...tableData.value].sort((a, b) => {
    const fieldA = String(a[sortField.value] ?? '').toLowerCase()
    const fieldB = String(b[sortField.value] ?? '').toLowerCase()
    return sortOrder.value === 'asc'
      ? fieldA.localeCompare(fieldB)
      : fieldB.localeCompare(fieldA)
  })
})

const openEditModal = (row) => {
  editingId.value = row.employee_flexben_points_id
  uploadingOfPointsForm.value = {
    employee_number: row.employee_number,
    year: row.year,
    vacation_leave_points: row.vacation_leave_points,
    premium_points: row.premium_points,
    additional_points: row.additional_points,
  }
  showUploadingOfPointsUpdateModal.value = true
}
</script>

<template>
  <div>
    <div
      class="mt-2 mb-2 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3"
    >
      <SearchInput
        v-model="searchQuery"
        placeholder="Search"
        :debounce="300"
        class="w-full sm:w-80 uploading-points-search"
      />
      <div
        class="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:ml-2"
      >
        <SortDropdown :columns="dynamicColumns" @sort="handleSort" />
        <DropdownSelect
          label="Year"
          :options="yearOptions"
          v-model="selectedYear"
          class="w-32 sm:w-40"
        />
        <AnimatedFormButton
          :bgColor="'bg-gray-200'"
          :textColor="'text-black'"
          :hoverBgColor="'hover:bg-flexben-skyblue'"
          :hoverTextColor="'hover:text-white'"
          :label="'Upload Flex Points'"
          @click="openImportModal"
          class="uploading-points-import"
        />
      </div>
    </div>

    <UploadingOfPointsImportModal
      v-if="handleImportUploadingOfPoints"
      @close="closeImportModal"
      @imported="fetchData(selectedYear)"
    />

    <UploadingOfPointsUpdateModal
      v-if="showUploadingOfPointsUpdateModal"
      :form="uploadingOfPointsForm"
      :id="editingId"
      @close="closeUpdateModal"
      @submit="refreshTable"
    />

    <DataTable
      :rows="sortedRows"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isEmployeeFlexbenPointsByYearLoading"
      :hasActions="true"
      :actions="['edit']"
      @edit-row="openEditModal"
      class="uploading-points-table"
    />
  </div>
</template>
