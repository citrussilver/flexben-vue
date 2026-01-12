<!-- src/components/Tables/EnrolledDependendentsTable.vue -->
<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useEnrolledDependentsStore } from '@/stores/enrolledDependentsStore.js'
import DataTable from '@/components/DataTable.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import DropdownSelect from '@/components/DropdownSelect.vue'
import SearchInput from '@/components/SearchInput.vue'

const enrolledDependentsStore = useEnrolledDependentsStore()

const { enrolledDependents, isEnrolledDependentsLoading } = storeToRefs(
  enrolledDependentsStore
)
const { loadEnrolledDependents } = enrolledDependentsStore

import { formatDateUTCToPST } from '@/utils/helpers.js'

const searchQuery = ref('')
const dynamicColumns = ref([])
const sortField = ref(null)
const sortOrder = ref('asc')
const dependentTypeFilter = ref('all')
const selectedYear = ref('all')

const yearOptions = computed(() => {
  if (!enrolledDependents.value || enrolledDependents.value.length === 0) {
    return [{ value: 'all', label: 'All Years' }]
  }

  const years = enrolledDependents.value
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
  if (!enrolledDependents.value || enrolledDependents.value.length === 0) {
    return [{ value: 'all', label: 'All Types' }]
  }

  const types = enrolledDependents.value.map((item) => item.dependent_type)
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

const sortedEnrolledDependents = computed(() => {
  if (!sortField.value) return enrolledDependents.value

  return [...enrolledDependents.value].sort((a, b) => {
    const fieldA = String(a[sortField.value] ?? '').toLowerCase()
    const fieldB = String(b[sortField.value] ?? '').toLowerCase()

    if (sortOrder.value === 'asc') {
      return fieldA.localeCompare(fieldB)
    } else {
      return fieldB.localeCompare(fieldA)
    }
  })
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
}

onMounted(async () => {
  await loadEnrolledDependents()

  dynamicColumns.value = [
    { key: 'dependent_type', label: 'Dependent Type' },
    { key: 'dependent_name', label: 'Dependent Name' },
    { key: 'relationship', label: 'Relationship' },
    { key: 'gender', label: 'Gender' },
    { key: 'civil_status', label: 'Civil Status' },
    { key: 'age', label: 'Age' },
    { key: 'birthdate', label: 'Birthdate' },
    { key: 'occupation', label: 'Occupation' },
    {
      key: 'date_enrolled',
      label: 'Date Enrolled,',
      sortable: true,
      formatter: (value) => formatDateUTCToPST(value),
    },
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
          class="w-48 dependents-filters"
        />
      </div>

      <div
        class="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 xl:ml-2"
      >
        <SearchInput
          v-model="searchQuery"
          placeholder="Search"
          :debounce="300"
          class="w-full sm:w-80 dependents-search"
        />
        <div class="flex items-center justify-center sm:justify-start gap-2">
          <SortDropdown :columns="dynamicColumns" @sort="handleSort" />
          <DropdownSelect
            label="Year"
            :options="yearOptions"
            v-model="selectedYear"
            optionValue="value"
            optionLabel="label"
            class="w-32 sm:w-40 dependents-year-filter"
          />
        </div>
      </div>
    </div>

    <DataTable
      :rows="filteredEnrolledDependents"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isEnrolledDependentsLoading"
      :hasActions="false"
      class="dependents-table"
    />
  </div>
</template>
