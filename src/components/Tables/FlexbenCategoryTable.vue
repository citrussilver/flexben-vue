<!-- src\components\tables\FlexbenCategoryTable.vue -->

<script setup>
import { ref, onMounted, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useModal } from '@/composables/useModal.js'
import { useFlexbenCategoryStore } from '@/stores/flexbenCategoryStore.js'
import CategoryModal from '@/components/FormModals/FlexbenCategory/AddUpdateCategoryModal.vue'
import DataTable from '@/components/DataTable.vue'
import SearchInput from '@/components/SearchInput.vue'
import SortDropdown from '@/components/Buttons/SortDropdown.vue'
import AnimatedFormButton from '@/components/Buttons/AnimatedFormButton.vue'

const { showModal } = useModal()
const store = useFlexbenCategoryStore()
const { flexbenCategory, isFlexbenCategoryLoading } = storeToRefs(store)
const { fetchFlexbenCategory, deleteFlexbenCategory } = store

const sortField = ref(null)
const sortOrder = ref('asc')
const searchQuery = ref('')
const isEditMode = ref(false)
const showFormModal = ref(false)
const dynamicColumns = ref([])

const defaultForm = () => ({
  flexben_category_id: 0,
  category_code: '',
  description: '',
  is_active: 1,
})

const categoryForm = ref(defaultForm())

const sortedCategories = computed(() => {
  if (!sortField.value) return flexbenCategory.value
  return [...flexbenCategory.value].sort((a, b) => {
    const fieldA = String(a[sortField.value] ?? '').toLowerCase()
    const fieldB = String(b[sortField.value] ?? '').toLowerCase()
    return sortOrder.value === 'asc'
      ? fieldA.localeCompare(fieldB)
      : fieldB.localeCompare(fieldA)
  })
})

const handleSort = ({ field, order }) => {
  sortField.value = field
  sortOrder.value = order
}

onMounted(async () => {
  await fetchFlexbenCategory()
  dynamicColumns.value = [
    { key: 'category_code', label: 'Category Code' },
    { key: 'description', label: 'Description' },
    {
      key: 'is_active',
      label: 'Status',
      format: (v) => (v == 1 ? 'Yes' : 'No'),
    },
  ]
})

const openCreateModal = () => {
  categoryForm.value = defaultForm()
  isEditMode.value = false
  showFormModal.value = true
}

const openEditModal = (row) => {
  const { flexben_category_id, category_code, description, is_active } = row
  categoryForm.value = {
    flexben_category_id,
    category_code,
    description,
    is_active: is_active == 1,
  }
  isEditMode.value = true
  showFormModal.value = true
}

const closeModal = () => {
  showFormModal.value = false
}

const deleteCategory = async (row) => {
  const { flexben_category_id } = row
  const confirmed = await showModal(
    'Are you sure you want to delete this category?<br>This action cannot be undone.',
    '',
    'warning',
    true
  )
  if (!confirmed) return

  const res = await deleteFlexbenCategory(flexben_category_id)
  if (res?.success) {
    await showModal('<b>Category Deleted</b>', '', 'success')
    await fetchFlexbenCategory()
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
        class="w-full sm:w-80 flexben-category-search"
      />
      <div
        class="flex items-center justify-center sm:justify-start gap-2 sm:ml-2"
      >
        <SortDropdown
          :columns="dynamicColumns"
          @sort="handleSort"
          class="flexben-category-sort-dropdown"
        />
        <AnimatedFormButton
          :bgColor="'bg-blue-500'"
          :textColor="'text-white'"
          :hoverBgColor="'hover:bg-blue-700'"
          :hoverTextColor="'hover:text-white'"
          :label="'Add Category'"
          class="flexben-category-add-button"
          @click="openCreateModal"
        />
      </div>
    </div>

    <CategoryModal
      v-if="showFormModal"
      :form="categoryForm"
      :isEdit="isEditMode"
      @close="closeModal"
      @submit="fetchFlexbenCategory"
    />

    <DataTable
      :rows="sortedCategories"
      :cols="dynamicColumns"
      :search="searchQuery"
      :loading="isFlexbenCategoryLoading"
      :hasActions="true"
      :actions="['edit', 'delete']"
      class="flexben-category-table"
      @edit-row="openEditModal"
      @delete-row="deleteCategory"
    />
  </div>
</template>
