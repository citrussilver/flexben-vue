<script setup>
import { ref, onMounted, computed, inject } from 'vue'
import { storeToRefs } from 'pinia'
import { useBenefitsGroupsStore } from '@/stores/benefitsGroupsStore.js'

import SearchInput from '@/components/SearchInput.vue'
import AddNewBenefitGroupModal from '@/components/FormModals/BenefitGroup/AddNewBenefitGroupModal.vue'
import BenefitGroupViewModal from '@/components/FormModals/BenefitGroup/BenefitGroupViewModal.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import { useTableColumns } from '@/composables/useTableCols'
import DataTable from '@/components/DataTable.vue'

import { useModal } from '@/composables/useModal.js'
const { showModal } = useModal()

const isModalOpenAddNewBenefit = ref(false)
const selectedBenefitGroupId = ref(null)
const isEditModeAddNewBenefit = ref(false)

const openAddNewBenefitModal = () => {
  isEditModeAddNewBenefit.value = false
  isModalOpenAddNewBenefit.value = true
}

const benefitsGroupsStore = useBenefitsGroupsStore()
const { benefitGroupsMappedFields } = storeToRefs(benefitsGroupsStore)

const { generateColumns } = useTableColumns()
const dynamicColumns = ref([])

const sortField = ref(null)
const sortOrder = ref('asc')

const sortedbenefitsGroups = computed(() => {
  if (!sortField.value) return benefitGroupsMappedFields.value

  return [...benefitGroupsMappedFields.value].sort((a, b) => {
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
const searchQuery = ref('')

const reloadBenefitGroupsList = async () => {
  await benefitsGroupsStore.fetchAllBenefitsGroups()
}

// Edit / View Benefits Group Modal
const isModalOpenBenefitGroupView = ref(false)
const isEditModeBenefitGroupView = ref(false)

const handleEditRow = (row) => {
  isEditModeBenefitGroupView.value = true
  selectedBenefitGroupId.value = row.id
  isModalOpenBenefitGroupView.value = true
}

const handleDeleteRow = async (row) => {
  const confirmed = await showModal(
    '<span class="font-semibold text-sm">Are you sure you want to delete this Benefit Group?<br>This action cannot be undone.</span>',
    '',
    'warning',
    true,
    2000
  )

  if (confirmed) {
    const res = await benefitsGroupsStore.removeBenefitGroup(row.id)

    if (res.success) {
      await showModal(
        '<span class="text-sm font-semibold">Benefit Group Deleted Successfully!</span>',
        '',
        'success',
        false,
        2000
      )
      reloadBenefitGroupsList()
    } else {
      await showModal(
        `<span class="text-sm font-semibold">${res.error.message}</span>`,
        '',
        'error',
        false,
        2000
      )
    }
  }
}

const handleAddSuccess = async () => {
  reloadBenefitGroupsList()
  isModalOpenAddNewBenefit.value = false // Close the modal
}

const handleUpdateSuccess = () => {
  reloadBenefitGroupsList()
  isModalOpenBenefitGroupView.value = false // Close the modal
}

onMounted(async () => {
  await benefitsGroupsStore.fetchAllBenefitsGroups()

  if (benefitGroupsMappedFields.value.length > 0) {
    dynamicColumns.value = generateColumns(
      benefitGroupsMappedFields.value,
      ['id', 'is_hmo_employee'],
      {
        benefits_code: 'Benefits Code',
        benefits_group: 'Benefits Name',
        is_active: 'Status',
      }
    )
  } else {
    benefitGroupsMappedFields.value = []
  }

  // benefitsGroupsStore.isReadAllBenefitsGroupsLoading = true
  // setTimeout(async () => {
  //   const res = await benefitsGroupsStore.fetchAllBenefitsGroups()

  //   if (benefitGroupsMappedFields.value.length > 0) {
  //         dynamicColumns.value = generateColumns(benefitGroupsMappedFields.value, [
  //             'id'
  //         ], {
  //         benefits_code: 'Benefits Code',
  //         benefits_group: 'Benefits Name',
  //         is_active: 'Status'
  //         });
  //     } else {
  //         benefitGroupsMappedFields.value = []
  //     }

  // //   userManageStore.isInfoLoading = false

  // }, 15500)
})
</script>
<template>
  <div class="mt-2">
    <div
      class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4"
    >
      <SearchInput
        v-model="searchQuery"
        placeholder="Search"
        :debounce="300"
        class="w-full sm:w-80 benefits-groups-search"
      />
      <div
        class="flex items-center justify-center sm:justify-start gap-2 sm:ml-2"
      >
        <SortDropdown
          :columns="dynamicColumns"
          @sort="handleSort"
          class="benefits-groups-sort-dropdown"
        />

        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :hoverBgColor="'hover:bg-blue-700'"
          :hoverTextColor="'hover:text-white'"
          :label="'Add Benefit Group'"
          class="benefits-groups-add-button"
          @click="openAddNewBenefitModal"
        />
      </div>
    </div>
    <div>
      <DataTable
        :rows="sortedbenefitsGroups"
        :cols="dynamicColumns"
        :loading="benefitsGroupsStore.isReadAllBenefitsGroupsLoading"
        :search="searchQuery"
        :hasActions="true"
        :actions="['edit', 'delete']"
        class="benefits-groups-table"
        @edit-row="handleEditRow"
        @delete-row="handleDeleteRow"
      />
    </div>
    <Teleport to="body">
      <AddNewBenefitGroupModal
        v-if="isModalOpenAddNewBenefit"
        @close="isModalOpenAddNewBenefit = false"
        @create-successful="handleAddSuccess"
      />
      <BenefitGroupViewModal
        v-if="isModalOpenBenefitGroupView"
        :benefitGroupId="selectedBenefitGroupId"
        @close="isModalOpenBenefitGroupView = false"
        @update-successful="handleUpdateSuccess"
      />
    </Teleport>
  </div>
</template>
