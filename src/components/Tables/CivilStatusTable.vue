<!-- UserCivilStatusTable.vue -->
<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useTableColumns } from '@/composables/useTableCols'
import { civilStatusStore } from '@/stores/civilStatusStore.js'
import CivilStatusModal from '@/components/FormModals/CivilStatus/AddUpdateCivilStatusModal.vue'
import DataTable from '@/components/DataTable.vue'
import SearchInput from '@/components/SearchInput.vue'
import { useModal } from '@/composables/useModal.js'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

const { showModal } = useModal()
const store = civilStatusStore()
const { generateColumns } = useTableColumns()

const { civilStatus, isCivilStatusLoading } = storeToRefs(store)
const { fetchCivilStatus, deleteCivilStatusAction } = store

const sortField = ref(null)
const sortOrder = ref('asc')

const sortedCivilStatus = computed(() => {
  if (!sortField.value) return civilStatus.value

  return [...civilStatus.value].sort((a, b) => {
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
const dynamicColumns = ref([])
const isEditMode = ref(false)
const showFormModal = ref(false)

const defaultForm = () => ({
  id: 0,
  civil_status: '',
  is_active: false,
})

const civilStatusForm = ref(defaultForm())

onMounted(async () => {
  await fetchCivilStatus()
  civilStatus.value = civilStatus.value.filter((r) => r.is_deleted !== 1)

  dynamicColumns.value = generateColumns(civilStatus.value, [
    'id',
    'is_deleted',
    'dt_updated',
    'created_by',
    'modified_by',
  ])
})

const openCreateModal = () => {
  civilStatusForm.value = defaultForm()
  isEditMode.value = false
  showFormModal.value = true
}

const openEditModal = (row) => {
  const { id, civil_status, is_active } = row
  civilStatusForm.value = {
    id,
    civil_status,
    original_name: civil_status,
    is_active: is_active == 1,
  }
  isEditMode.value = true
  showFormModal.value = true
}

const closeModal = () => {
  showFormModal.value = false
}

const deleteCivilStatus = async (row) => {
  const { id } = row

  const confirmed = await showModal(
    'Are you sure you want to delete this civil status?<br>This action cannot be undone.',
    '',
    'warning',
    true
  )

  if (!confirmed) return

  const res = await deleteCivilStatusAction(id)
  if (res?.success) {
    await showModal('<b>Civil Status Deleted</b>', '', 'success')
    await fetchCivilStatus()
  } else {
    await showModal(res?.error?.message || 'Delete failed.', '', 'error')
  }
}
</script>

<template>
  <div>
    <div
      class="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-4"
    >
      <SearchInput
        v-model="searchQuery"
        placeholder="Search"
        :debounce="300"
        class="w-full sm:w-80 civil-status-search"
      />

      <div
        class="flex items-center justify-center sm:justify-start gap-2 sm:ml-2"
      >
        <SortDropdown
          :columns="dynamicColumns"
          @sort="handleSort"
          class="civil-status-sort-dropdown"
        />

        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :hoverBgColor="'hover:bg-blue-700'"
          :hoverTextColor="'hover:text-white'"
          :label="'Add Civil Status'"
          class="civil-status-add-button"
          @click="openCreateModal"
        />
      </div>
    </div>

    <CivilStatusModal
      v-if="showFormModal"
      :form="civilStatusForm"
      :isEdit="isEditMode"
      @close="closeModal"
    />

    <DataTable
      :rows="sortedCivilStatus"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isCivilStatusLoading"
      :hasActions="true"
      :actions="['edit', 'delete']"
      class="civil-status-table"
      @edit-row="openEditModal"
      @delete-row="deleteCivilStatus"
    />
  </div>
</template>
