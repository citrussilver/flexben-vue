<script setup>
import { ref, onMounted, computed, inject } from 'vue'
import { storeToRefs } from 'pinia'

import SearchInput from '@/components/SearchInput.vue'

import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import DataTable from '@/components/DataTable.vue'

import AddUpdateFlexbenYearModal from '@/components/FormModals/FlexbenYear/AddUpdateFlexbenYearModal.vue'

import { useRouter } from 'vue-router'
const router = useRouter()

import { useFlexbenYearsStore } from '@/stores/flexbenYearsStore.js'
const flexbenYearsStore = useFlexbenYearsStore()
const { flexbenYearsMapped } = storeToRefs(flexbenYearsStore)

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

import { useTableColumnsV2 } from '@/composables/useTableColsV2.js'
const { generateColumnsV2 } = useTableColumnsV2()
const dynamicColumns = ref([])

const searchQuery = ref('')

const sortField = ref(null)
const sortOrder = ref('asc')

const sortedFlexbenYears = computed(() => {
  if (!sortField.value) return flexbenYearsMapped.value

  return [...flexbenYearsMapped.value].sort((a, b) => {
    const fieldA = String(a[sortField.value] ?? '').toLowerCase()
    const fieldB = String(b[sortField.value] ?? '').toLowerCase()

    if (sortOrder.value === 'asc') {
      return fieldA.localeCompare(fieldB)
    } else {
      return fieldB.localeCompare(fieldA)
    }
  })
})

const handleSort = ({ field, order }) => {
  sortField.value = field
  sortOrder.value = order
}

const flexbenYearData = ref({})

const reloadFlexbenYearsList = async () => {
  await flexbenYearsStore.fetchAllFlexbenYears()
}

const handleSuccess = async () => {
  reloadFlexbenYearsList()
  isModalOpenAddFlexbenYear.value = false // Close the modal
}

const handleEditRow = (row) => {
  isEditAddUpdateFlexbenYear.value = true

  flexbenYearData.value = { ...row }

  isModalOpenAddFlexbenYear.value = true
}

const handleDeleteRow = async (row) => {
  // TODO: api call to check if there are enrolled on the selected flexben year
  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to delete this FlexBen points?<br>This action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const res = await flexbenYearsStore.deleteFlexbenYear(row.flexben_year_id)

    if (res.success) {
      await showModal(
        '<span class="text-sm font-semibold">Flexben Year Deleted Successfully!</span>',
        '',
        'success',
        false,
        2000
      )

      reloadFlexbenYearsList()
    } else {
      await showModal(
        `<span class="text-sm font-semibold">${res.error.message}</span>`,
        '',
        'error',
        false,
        2000
      )
    }
  } else {
    // isTemporarilyHidden.value = false
  }
}

// Add / Edit Form
const isModalOpenAddFlexbenYear = ref(false)
const isEditAddUpdateFlexbenYear = ref(false)

const openAddUpdateFlexbenYearModal = () => {
  isEditAddUpdateFlexbenYear.value = false
  isModalOpenAddFlexbenYear.value = true
}

const closeAddUpdateFlexbenYearModal = () => {
  isModalOpenAddFlexbenYear.value = false
  isEditAddUpdateFlexbenYear.value = false
}

const handleNavigation = (tabId) => {
  closeAddUpdateFlexbenYearModal()

  // Then, perform the navigation.
  router.push({ name: 'flexben-benefit-forms', query: { tab: tabId } })
}

onMounted(async () => {
  await flexbenYearsStore.fetchAllFlexbenYears()

  if (flexbenYearsMapped.value.length > 0) {
    dynamicColumns.value = generateColumnsV2(flexbenYearsMapped.value, {
      include: ['year', 'filing_start_date', 'filing_end_date', 'is_active'],
      labels: {
        year: 'Year',
        filing_start_date: 'Enrollment Filling Start Date',
        filing_end_date: 'Enrollment Cut-off Date',
        is_active: 'Status',
      },
    })
  } else {
    flexbenYearsMapped.value = []
  }
})
</script>
<template>
  <div>
    <div
      class="mt-2 mb-2 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3"
    >
      <SearchInput
        class="w-full sm:w-80 flexben-years-search"
        v-model="searchQuery"
        placeholder="Search by FlexBen Year"
        :debounce="300"
      />
      <div
        class="flex items-center justify-center sm:justify-start gap-2 sm:ml-2"
      >
        <SortDropdown :columns="dynamicColumns" @sort="handleSort" />

        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :hoverBgColor="'hover:bg-blue-700'"
          :hoverTextColor="'hover:text-white'"
          :label="'Add FlexBen Year'"
          @click="openAddUpdateFlexbenYearModal"
          class="flexben-years-add-button"
        />
      </div>
    </div>
    <div>
      <DataTable
        :rows="sortedFlexbenYears"
        :cols="dynamicColumns"
        :loading="flexbenYearsStore.isReadAllFlexbenYearsLoading"
        :search="searchQuery"
        :hasActions="true"
        :actions="['edit', 'delete']"
        @edit-row="handleEditRow"
        @delete-row="handleDeleteRow"
        class="flexben-years-table"
      />
    </div>
    <Teleport to="body">
      <AddUpdateFlexbenYearModal
        v-if="isModalOpenAddFlexbenYear"
        :flexbenYearData="flexbenYearData"
        @close="closeAddUpdateFlexbenYearModal"
        @create-successful="handleSuccess"
        @update-successful="handleSuccess"
        :isEdit="isEditAddUpdateFlexbenYear"
        @navigate-to-tab="handleNavigation"
      />
    </Teleport>
  </div>
</template>
<style></style>
