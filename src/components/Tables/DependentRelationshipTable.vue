<!-- src/components/tables/DependentRelationshipTable.vue-->
<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useTableColumns } from '@/composables/useTableCols'
import { useDependentRelationshipStore } from '@/stores/dependentRelationshipStore.js'
import DependentRelationshipModal from '@/components/FormModals/DependentRelationship/AddUpdateDependentRelationshipModal.vue'
import DataTable from '@/components/DataTable.vue'
import SearchInput from '@/components/SearchInput.vue'
import { useModal } from '@/composables/useModal.js'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

const { showModal } = useModal()
const dependentRelationshipStore = useDependentRelationshipStore()
const { generateColumns } = useTableColumns()

const { dependentRelationships, isDependentRelationshipLoading } = storeToRefs(
  dependentRelationshipStore
)
const { fetchDependentRelationship, deleteDependentRelationship } =
  dependentRelationshipStore

const searchQuery = ref('')
const dynamicColumns = ref([])
const isEditMode = ref(false)
const showFormModal = ref(false)

const sortField = ref(null)
const sortOrder = ref('asc')

const sortedDependentRelationship = computed(() => {
  if (!sortField.value) return dependentRelationships.value

  return [...dependentRelationships.value].sort((a, b) => {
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

const defaultForm = () => ({
  dependent_relationship_id: 0,
  description: '',
  is_active: false,
})

const dependentRelationshipForm = ref(defaultForm())

onMounted(async () => {
  await fetchDependentRelationship()
  dependentRelationships.value = dependentRelationships.value.filter(
    (r) => r.is_deleted !== 1
  )
  dynamicColumns.value = generateColumns(dependentRelationships.value, [
    'dependent_relationship_id',
    'is_deleted',
    'dt_created',
    'dt_updated',
    'created_by',
    'modified_by',
  ])
})

const openCreateModal = () => {
  dependentRelationshipForm.value = defaultForm()
  isEditMode.value = false
  showFormModal.value = true
}

const openEditModal = (row) => {
  const { dependent_relationship_id, description, is_active } = row
  dependentRelationshipForm.value = {
    dependent_relationship_id,
    description,
    original_name: description,
    is_active: is_active == 1,
  }
  isEditMode.value = true
  showFormModal.value = true
}

const closeModal = () => {
  showFormModal.value = false
}

const handleDeleteDependentRelationship = async (row) => {
  const { dependent_relationship_id } = row

  const confirmed = await showModal(
    'Are you sure you want to delete this dependent relationship? <br> This action cannot be undone.',
    '',
    'warning',
    true
  )

  if (!confirmed) return

  const res = await deleteDependentRelationship(dependent_relationship_id)
  if (res?.success) {
    await showModal('<b>Dependent Relationship Deleted</b>', '', 'success')
    await fetchDependentRelationship()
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
        class="w-full sm:w-80 dependent-relationship-search"
      />

      <div
        class="flex items-center justify-center sm:justify-start gap-2 sm:ml-2"
      >
        <SortDropdown
          :columns="dynamicColumns"
          @sort="handleSort"
          class="dependent-relationship-sort-dropdown"
        />
        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :hoverBgColor="'hover:bg-blue-700'"
          :hoverTextColor="'hover:text-white'"
          :label="'Add Dependent Relationship'"
          class="dependent-relationship-add-button"
          @click="openCreateModal"
        />
      </div>
    </div>

    <DependentRelationshipModal
      v-if="showFormModal"
      :form="dependentRelationshipForm"
      :isEdit="isEditMode"
      @close="closeModal"
    />

    <DataTable
      :rows="sortedDependentRelationship"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isDependentRelationshipLoading"
      :hasActions="true"
      :actions="['edit', 'delete']"
      class="dependent-relationship-table"
      @edit-row="openEditModal"
      @delete-row="handleDeleteDependentRelationship"
    />
  </div>
</template>
