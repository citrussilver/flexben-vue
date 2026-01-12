<!-- src/components/tables/FlexbenPolicyTable.vue-->
<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useTableColumns } from '@/composables/useTableCols'
import { usePolicyStore } from '@/stores/policyStore.js'
import PolicyModal from '@/components/FormModals/FlexbenPolicy/AddUpdateFlexbenPolicyModal.vue'
import DataTable from '@/components/DataTable.vue'
import SearchInput from '@/components/SearchInput.vue'
import { useModal } from '@/composables/useModal.js'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import { useColumnLabels } from '@/composables/useColumnLabels.js'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

const { showModal } = useModal()
const store = usePolicyStore()
const { generateColumns } = useTableColumns()

const { policies, isPolicyLoading } = storeToRefs(store)
// Rename imported deletePolicy to storeDeletePolicy to avoid redeclaration
const { fetchPolicies, deletePolicy: storeDeletePolicy } = store

const searchQuery = ref('')
const dynamicColumns = ref([])
const isEditMode = ref(false)
const showFormModal = ref(false)

const sortField = ref(null)
const sortOrder = ref('asc')
const { applyLabels } = useColumnLabels()

const sortedPolicy = computed(() => {
  if (!sortField.value) return policies.value

  return [...policies.value].sort((a, b) => {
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
  dependent_policy_id: 0,
  description: '',
  is_active: false,
})

const policyForm = ref(defaultForm())

onMounted(async () => {
  await fetchPolicies()
  policies.value = policies.value.filter((r) => r.is_deleted !== 1)

  let cols = generateColumns(policies.value, [
    'dependent_policy_id',
    'dependent_type_id',
    'civil_status_id',
    'dependent_relationship_id',
    'created_by',
    'dt_updated',
    'updated_by',
    'is_deleted',
  ])

  dynamicColumns.value = applyLabels(cols)
})

const openCreateModal = () => {
  policyForm.value = defaultForm()
  isEditMode.value = false
  showFormModal.value = true
}

const openEditModal = (row) => {
  const {
    dependent_policy_id,
    dependent_type_id,
    civil_status_id,
    dependent_relationship_id,
    age_min,
    age_max,
    is_active,
  } = row

  policyForm.value = {
    dependent_policy_id: dependent_policy_id || 0,
    dependent_type: dependent_type_id || '',
    civil_status: civil_status_id || '',
    dependent_relationship: dependent_relationship_id || '',
    age_min: age_min || '',
    age_max: age_max || '',
    is_active: is_active == 1,
  }

  isEditMode.value = true
  showFormModal.value = true
}

const closeModal = () => {
  showFormModal.value = false
}

// Rename this function to handleDeletePolicy to avoid redeclaration
const handleDeletePolicy = async (row) => {
  const { dependent_policy_id } = row

  const confirmed = await showModal(
    'Are you sure you want to delete this dependent policy? <br> This action cannot be undone.',
    '',
    'warning',
    true
  )

  if (!confirmed) return

  const res = await storeDeletePolicy(dependent_policy_id)
  if (res?.success) {
    await showModal('<b>Dependent Policy Deleted</b>', '', 'success')
    await fetchPolicies()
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
        class="w-full sm:w-80 flexben-policy-search"
      />

      <div
        class="flex items-center justify-center sm:justify-start gap-2 sm:ml-2"
      >
        <SortDropdown
          :columns="dynamicColumns"
          @sort="handleSort"
          class="flexben-policy-sort-dropdown"
        />
        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :hoverBgColor="'hover:bg-blue-700'"
          :hoverTextColor="'hover:text-white'"
          :label="'Add New Policy'"
          class="flexben-policy-add-button"
          @click="openCreateModal"
        />
      </div>
    </div>

    <PolicyModal
      v-if="showFormModal"
      :form="policyForm"
      :isEdit="isEditMode"
      @close="closeModal"
    />

    <DataTable
      :rows="sortedPolicy"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isPolicyLoading"
      :hasActions="true"
      :actions="['edit', 'delete']"
      class="flexben-policy-table"
      @edit-row="openEditModal"
      @delete-row="handleDeletePolicy"
    />
  </div>
</template>
